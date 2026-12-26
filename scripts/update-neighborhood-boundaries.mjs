// Keeps data/neighborhood-boundaries/<city>.geojson in sync with each city's neighborhood list.
// Every listed neighborhood gets exactly one feature: a verified OpenStreetMap boundary polygon,
// or a Point (map pin) with a `reason` explaining why no boundary is drawn.
//
//   bun scripts/update-neighborhood-boundaries.mjs                 # report only
//   bun scripts/update-neighborhood-boundaries.mjs --write         # write GeoJSON + README coverage
//   --city <id>          limit to one city
//   --refresh            re-download geometry for existing boundaries
//   --retry-pins         search OSM again for neighborhoods that currently only have a pin
//   --use "<city>:<name>=relation/123[,way/456]"   force specific OSM objects (union) for a neighborhood
//   --note "<city>:<name>=<text>"                  explain a --use selection (stored as the feature's note)
//   --pin "<city>:<name>=<lng>,<lat>"              force a pin (no boundary) at the given coordinates
// Boundaries with `boundary: "official"` come from government datasets (see README) and are never re-fetched.
import { existsSync } from 'node:fs'
import { readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import cityProfiles from '../data/city-profiles.ts'

const boundaryDir = resolve('data/neighborhood-boundaries')
const readmePath = resolve(boundaryDir, 'README.md')
const args = process.argv.slice(2)
const hasFlag = (name) => args.includes(name)
const optionValues = (name) => args.flatMap((arg, index) => (arg === name && args[index + 1] ? [args[index + 1]] : []))

export const CATEGORY_COLORS = { Tourist: '#f59e0b', Residential: '#0f766e', Hip: '#f43f5e' }
// Neighborhood-scale outlines only: smaller areas are plazas/buildings, larger ones are whole municipalities.
export const LIMITS = { maxDistanceKm: 30, minAreaKm2: 0.05, minAdministrativeAreaKm2: 0.02, maxAreaKm2: 60 }
const USER_AGENT = 'LatAmities neighborhood boundary updater (https://latamities.com)'
const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
  'https://overpass.private.coffee/api/interpreter'
]
const NAME_KEYS = ['name', 'alt_name', 'official_name']
const GENERIC_PREFIX = /^((comuna|localidad|distrito|zona|sector) \d+|barrio|bairro|colonia|col|urbanizacion|urb|fraccionamiento|fracc|residencial|distrito de|distrito|comuna de|comuna|sector|parroquia urbana|parroquia|ciudadela|zona|conjunto|localidad|municipio) /
const STRIPPABLE_TARGET_PREFIX = /^(barrio|bairro|colonia|urbanizacion|fraccionamiento) /
const AREA_PLACES = new Set(['neighbourhood', 'suburb', 'quarter', 'borough', 'city_block', 'locality', 'hamlet', 'village', 'isolated_dwelling'])
const POINT_PLACES = new Set([...AREA_PLACES, 'town', 'square', 'plot'])

export const normalize = (value) => `${value ?? ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

export function parseNeighborhood(label) {
  const [category, ...rest] = label.split(':')
  return rest.length ? { label, category: category.trim(), name: rest.join(':').trim() } : { label, category: '', name: label.trim() }
}

export function namesMatch(candidateName, neighborhoodName) {
  // OSM separates multiple names with semicolons, e.g. alt_name=Casco Viejo;Casco Antiguo.
  if (`${candidateName ?? ''}`.includes(';')) return candidateName.split(';').some((name) => namesMatch(name, neighborhoodName))
  const value = normalize(candidateName)
  const target = normalize(neighborhoodName)
  if (!value || !target) return false
  if (value === target || value.replace(GENERIC_PREFIX, '') === target) return true
  const strippedTarget = target.replace(STRIPPABLE_TARGET_PREFIX, '')
  return strippedTarget !== target && strippedTarget.length >= 5 && value === strippedTarget
}

export function distanceKm([lng1, lat1], [lng2, lat2]) {
  const rad = (value) => (value * Math.PI) / 180
  const h = Math.sin(rad(lat2 - lat1) / 2) ** 2 + Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(rad(lng2 - lng1) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

const polygonsOf = (geometry) =>
  geometry?.type === 'Polygon' ? [geometry.coordinates] : geometry?.type === 'MultiPolygon' ? geometry.coordinates : []

const ringAreaM2 = (ring, lat0) => {
  const k = 111320 * Math.cos((lat0 * Math.PI) / 180)
  let sum = 0
  for (let i = 0; i < ring.length - 1; i++) {
    sum += ring[i][0] * k * ring[i + 1][1] * 110540 - ring[i + 1][0] * k * ring[i][1] * 110540
  }
  return Math.abs(sum / 2)
}

export function geometryStats(geometry) {
  const polygons = polygonsOf(geometry)
  const outerPoints = polygons.flatMap((polygon) => polygon[0] ?? [])
  if (!outerPoints.length) return null
  const lat0 = outerPoints.reduce((sum, point) => sum + point[1], 0) / outerPoints.length
  const areaKm2 = polygons.reduce((sum, polygon) => {
    const [outer, ...holes] = polygon
    return sum + ringAreaM2(outer, lat0) - holes.reduce((holeSum, hole) => holeSum + ringAreaM2(hole, lat0), 0)
  }, 0) / 1e6
  const lngs = outerPoints.map((point) => point[0])
  const lats = outerPoints.map((point) => point[1])
  const center = [(Math.min(...lngs) + Math.max(...lngs)) / 2, (Math.min(...lats) + Math.max(...lats)) / 2]
  return { areaKm2, center }
}

// Accepts administrative boundaries and place/residential areas near the city; rejects businesses,
// sports pitches, single buildings, tiny plots, distant namesakes and whole municipalities.
export function isBoundaryCandidate(city, neighborhoodName, candidate) {
  const tags = candidate.tags ?? {}
  if (!NAME_KEYS.some((key) => namesMatch(tags[key], neighborhoodName))) return { ok: false, reason: 'name mismatch' }
  const isAdministrative = ['administrative', 'place', 'neighborhood', 'neighbourhood'].includes(tags.boundary)
  const isPlaceArea = AREA_PLACES.has(tags.place)
  const isResidential = tags.landuse === 'residential'
  if (!isAdministrative && !isPlaceArea && !isResidential) return { ok: false, reason: `not a neighborhood area (${describeTags(tags) || 'untagged'})` }
  if (tags.building || tags.amenity || tags.shop || tags.leisure || tags.office) return { ok: false, reason: `not a neighborhood area (${describeTags(tags)})` }
  const stats = geometryStats(candidate.geometry)
  if (!stats) return { ok: false, reason: 'no polygon geometry' }
  const distance = distanceKm(city.coordinates, stats.center)
  if (distance > LIMITS.maxDistanceKm) return { ok: false, reason: `${distance.toFixed(0)} km from the city center` }
  const minArea = tags.boundary === 'administrative' ? LIMITS.minAdministrativeAreaKm2 : isResidential && !isPlaceArea ? 0.1 : LIMITS.minAreaKm2
  if (stats.areaKm2 < minArea) return { ok: false, reason: `too small (${stats.areaKm2.toFixed(3)} km²)` }
  if (stats.areaKm2 > LIMITS.maxAreaKm2) return { ok: false, reason: `only the whole district is mapped (${stats.areaKm2.toFixed(0)} km²), too large to outline the neighborhood` }
  return { ok: true, areaKm2: stats.areaKm2, distanceKm: distance }
}

export function describeTags(tags = {}) {
  return ['boundary', 'admin_level', 'place', 'landuse', 'leisure', 'amenity', 'highway', 'building', 'tourism']
    .filter((key) => tags[key])
    .map((key) => `${key}=${tags[key]}`)
    .join(' ')
}

const osmRef = (element) => `${element.type}/${element.id}`
const osmUrl = (ref) => `https://www.openstreetmap.org/${ref}`
const today = () => new Date().toISOString().slice(0, 10)
const round = (value) => Number(value.toFixed(6))
const roundGeometry = (value) => (typeof value === 'number' ? round(value) : value.map(roundGeometry))
const wait = (ms) => new Promise((done) => setTimeout(done, ms))

async function fetchJson(url, options = {}, timeoutMs = 60000) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const response = await fetch(url, { ...options, headers: { 'user-agent': USER_AGENT, ...(options.headers ?? {}) }, signal: controller.signal })
    return response.ok ? await response.json() : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

const regexAlternatives = (name) =>
  [...new Set([name, name.normalize('NFD').replace(/[\u0300-\u036f]/g, '')])]
    .map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[ -]+'))

// Names to search OSM for: listed names plus, as namesMatch accepts, the bare name without a generic prefix
// (OSM maps "Barrio Escalante" as "Escalante").
export const searchNames = (names) =>
  [...new Set(names.flatMap((name) => {
    const bare = name.replace(/^(barrio|bairro|colonia|urbanizaci[oó]n|fraccionamiento)\s+/i, '')
    return bare !== name && normalize(bare).length >= 5 ? [name, bare] : [name]
  }))]

// One Overpass query per city: name-regex search over boundary/place/residential objects only (fast on public servers).
async function discover(city, names) {
  const [lng, lat] = city.coordinates
  const r = 0.25
  const bbox = [lat - r, lng - r, lat + r, lng + r].map((value) => value.toFixed(5)).join(',')
  const prefixes = 'barrio|bairro|colonia|col\\.|urbanizaci[oó]n|urb\\.|fraccionamiento|fracc\\.|residencial|distrito( de)?|comuna( de)?|sector|parroquia|ciudadela|zona|conjunto'
  const re = `(^|;) *((${prefixes})[ ]+)?(${searchNames(names).flatMap(regexAlternatives).join('|')}) *(;|$)`.replace(/\\/g, '\\\\').replace(/"/g, '\\"')
  const statements = NAME_KEYS.flatMap((key) => [
    `rel["boundary"]["${key}"~"${re}",i](${bbox});`,
    `way["boundary"]["${key}"~"${re}",i](${bbox});`,
    `nwr["place"]["${key}"~"${re}",i](${bbox});`
  ]).join('') + `way["landuse"="residential"]["name"~"${re}",i](${bbox});`
  const query = `[out:json][timeout:50];(${statements});out tags bb;`

  for (let attempt = 0; attempt < OVERPASS_ENDPOINTS.length * 2; attempt++) {
    const endpoint = OVERPASS_ENDPOINTS[attempt % OVERPASS_ENDPOINTS.length]
    const result = await fetchJson(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ data: query })
    }, 90000)
    if (result?.elements) return result.elements
    await wait(3000 * (attempt + 1))
  }
  throw new Error(`Overpass search failed for ${city.name}; no changes written. Retry later.`)
}

const samePoint = (a, b) => a && b && a[0] === b[0] && a[1] === b[1]

const pointInRing = ([x, y], ring) => {
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i]
    const [xj, yj] = ring[j]
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

// Joins an Overpass `out geom` way or multipolygon relation into GeoJSON rings. Relations whose member ways leave
// small gaps (broken OSM data) are bridged across gaps up to MAX_RING_GAP_KM instead of losing the ring.
const MAX_RING_GAP_KM = 0.2

export function assembleOverpassGeometry(element) {
  if (element.type === 'way') {
    const ring = (element.geometry ?? []).map((point) => [point.lon, point.lat])
    return ring.length >= 4 && samePoint(ring[0], ring[ring.length - 1]) ? { type: 'Polygon', coordinates: [ring] } : null
  }
  const ways = (element.members ?? []).filter((member) => member.type === 'way' && member.geometry?.length >= 2)
  const build = (role) => {
    const segments = ways.filter((way) => (way.role || 'outer') === role).map((way) => way.geometry.map((point) => [point.lon, point.lat]))
    const rings = []
    const open = []
    while (segments.length) {
      let ring = segments.shift()
      while (!samePoint(ring[0], ring[ring.length - 1])) {
        const end = ring[ring.length - 1]
        const index = segments.findIndex((segment) => samePoint(segment[0], end) || samePoint(segment[segment.length - 1], end))
        if (index < 0) break
        const [segment] = segments.splice(index, 1)
        ring = ring.concat((samePoint(segment[0], end) ? segment : [...segment].reverse()).slice(1))
      }
      if (!samePoint(ring[0], ring[ring.length - 1])) open.push(ring)
      else if (ring.length >= 4) rings.push(ring)
    }
    while (open.length) {
      let chain = open.shift()
      for (;;) {
        const end = chain[chain.length - 1]
        let best = { distance: chain.length >= 3 ? distanceKm(end, chain[0]) : Infinity, index: -1, reverse: false }
        open.forEach((other, index) => {
          const toStart = distanceKm(end, other[0])
          const toEnd = distanceKm(end, other[other.length - 1])
          if (toStart < best.distance) best = { distance: toStart, index, reverse: false }
          if (toEnd < best.distance) best = { distance: toEnd, index, reverse: true }
        })
        if (best.distance > MAX_RING_GAP_KM) break
        if (best.index < 0) {
          chain = [...chain, chain[0]]
          break
        }
        const [other] = open.splice(best.index, 1)
        chain = chain.concat(best.reverse ? [...other].reverse() : other)
      }
      if (chain.length >= 4 && samePoint(chain[0], chain[chain.length - 1])) rings.push(chain)
    }
    return rings
  }
  const polygons = build('outer').map((ring) => [ring])
  if (!polygons.length) return null
  for (const inner of build('inner')) polygons.find((polygon) => pointInRing(inner[0], polygon[0]))?.push(inner)
  return polygons.length === 1 ? { type: 'Polygon', coordinates: polygons[0] } : { type: 'MultiPolygon', coordinates: polygons }
}

async function overpassGeometries(refs) {
  const relations = refs.filter((ref) => ref.startsWith('relation/')).map((ref) => ref.split('/')[1])
  const ways = refs.filter((ref) => ref.startsWith('way/')).map((ref) => ref.split('/')[1])
  const query = `[out:json][timeout:60];(${relations.length ? `relation(id:${relations.join(',')});` : ''}${ways.length ? `way(id:${ways.join(',')});` : ''});out geom;`
  for (let attempt = 0; attempt < OVERPASS_ENDPOINTS.length * 2; attempt++) {
    const result = await fetchJson(OVERPASS_ENDPOINTS[attempt % OVERPASS_ENDPOINTS.length], {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ data: query })
    }, 90000)
    if (result?.elements) return result.elements
    await wait(3000 * (attempt + 1))
  }
  return []
}

// Nominatim assembles relation/way polygons (50 objects per request); Overpass fills in objects Nominatim does not index.
async function lookupGeometries(refs) {
  const geometries = new Map()
  const unique = [...new Set(refs)]
  for (let index = 0; index < unique.length; index += 50) {
    const ids = unique.slice(index, index + 50).map((ref) => `${ref[0].toUpperCase()}${ref.split('/')[1]}`)
    const results = await fetchJson(`https://nominatim.openstreetmap.org/lookup?format=json&polygon_geojson=1&polygon_threshold=0.00001&extratags=1&namedetails=1&osm_ids=${ids.join(',')}`)
    await wait(1100)
    if (!results) throw new Error('Nominatim lookup failed; no changes written. Retry later.')
    for (const item of results) {
      if (!polygonsOf(item.geojson).length) continue
      const ref = `${item.osm_type}/${item.osm_id}`
      geometries.set(ref, {
        geometry: item.geojson,
        tags: { ...(item.extratags ?? {}), ...(item.namedetails ?? {}), name: item.namedetails?.name ?? item.name, [item.class]: item.type }
      })
    }
  }
  const missing = unique.filter((ref) => !geometries.has(ref) && !ref.startsWith('node/'))
  if (missing.length) {
    for (const element of await overpassGeometries(missing)) {
      const geometry = assembleOverpassGeometry(element)
      if (geometry) geometries.set(`${element.type}/${element.id}`, { geometry, tags: element.tags ?? {} })
    }
  }
  return geometries
}

async function nominatimPoint(city, name) {
  const [lng, lat] = city.coordinates
  const r = 0.25
  const viewbox = [lng - r, lat + r, lng + r, lat - r].join(',')
  const results = await fetchJson(`https://nominatim.openstreetmap.org/search?format=json&limit=10&bounded=1&viewbox=${viewbox}&q=${encodeURIComponent(`${name}, ${city.name}`)}`)
  await wait(1100)
  const match = (results ?? []).find((item) => namesMatch(item.name, name) && distanceKm(city.coordinates, [Number(item.lon), Number(item.lat)]) <= LIMITS.maxDistanceKm)
  return match ? { coordinates: [round(Number(match.lon)), round(Number(match.lat))], source: osmUrl(`${match.osm_type}/${match.osm_id}`) } : null
}

export const boundaryFeature = (hood, refs, geometry, tags, selection, note) => ({
  type: 'Feature',
  properties: {
    name: hood.name,
    category: hood.category,
    boundary: 'osm',
    osm: refs.length === 1 ? refs[0] : refs,
    source: refs.length === 1 ? osmUrl(refs[0]) : refs.map(osmUrl),
    osmTags: describeTags(tags),
    selection,
    ...(note ? { note } : {}),
    retrievedAt: today(),
    stroke: CATEGORY_COLORS[hood.category] ?? '#0f766e',
    'stroke-width': 2,
    'stroke-opacity': 0.95,
    fill: CATEGORY_COLORS[hood.category] ?? '#0f766e',
    'fill-opacity': 0.16
  },
  geometry: { type: geometry.type, coordinates: roundGeometry(geometry.coordinates) }
})

export const pinFeature = (hood, coordinates, reason, source, rejected = []) => ({
  type: 'Feature',
  properties: {
    name: hood.name,
    category: hood.category,
    boundary: 'unavailable',
    reason,
    ...(source ? { source } : {}),
    ...(rejected.length ? { rejected } : {}),
    'marker-color': CATEGORY_COLORS[hood.category] ?? '#0f766e'
  },
  geometry: { type: 'Point', coordinates: [round(coordinates[0]), round(coordinates[1])] }
})

// Re-applies the current name/category styling to a stored feature.
export const restyle = (feature, hood) => {
  const properties = { ...feature.properties, name: hood.name, category: hood.category }
  const color = CATEGORY_COLORS[hood.category] ?? '#0f766e'
  if (feature.geometry.type === 'Point') properties['marker-color'] = color
  else Object.assign(properties, { stroke: color, fill: color })
  return { ...feature, properties }
}

export async function loadCollection(cityId) {
  const path = resolve(boundaryDir, `${cityId}.geojson`)
  if (!existsSync(path)) return { type: 'FeatureCollection', features: [] }
  const parsed = JSON.parse(await readFile(path, 'utf8'))
  return Array.isArray(parsed.features) ? parsed : { type: 'FeatureCollection', features: [] }
}

const overrideMap = (name, parse) => new Map(optionValues(name).map((value) => {
  const [key, target] = value.split('=')
  const [cityId, ...hood] = key.split(':')
  return [`${cityId}|${normalize(hood.join(':'))}`, parse(target)]
}))

async function updateCity(city, overrides) {
  const collection = await loadCollection(city.id)
  const hoods = city.details.neighborhoods.map(parseNeighborhood)
  const features = []
  const notes = []
  let elements = null

  for (const hood of hoods) {
    const key = `${city.id}|${normalize(hood.name)}`
    const existing = collection.features.find((feature) => normalize(feature.properties?.name) === normalize(hood.name))
    const forcedRefs = overrides.use.get(key)
    const forcedPin = overrides.pin.get(key)
    const existingIsBoundary = existing && existing.geometry?.type !== 'Point'
    // --refresh re-downloads OSM geometry only; official dataset boundaries have no OSM object to refresh.
    const keepExisting = existingIsBoundary
      ? !hasFlag('--refresh') || existing.properties?.boundary === 'official'
      : !hasFlag('--retry-pins')

    if (forcedPin) {
      features.push(pinFeature(hood, forcedPin, existing?.properties?.reason ?? 'Boundary set manually as unavailable', existing?.properties?.source))
      continue
    }
    if (!forcedRefs && existing && keepExisting) {
      features.push(restyle(existing, hood))
      continue
    }

    const refs = forcedRefs ?? (existingIsBoundary ? [existing.properties.osm].flat() : null)
    if (refs) {
      const geometries = await lookupGeometries(refs)
      const parts = refs.map((ref) => geometries.get(ref)).filter((item) => item && polygonsOf(item.geometry).length)
      if (parts.length === refs.length) {
        const geometry = parts.length === 1 ? parts[0].geometry : { type: 'MultiPolygon', coordinates: parts.flatMap((part) => polygonsOf(part.geometry)) }
        const note = forcedRefs ? overrides.note.get(key) : existing?.properties?.note
        features.push(boundaryFeature(hood, refs, geometry, parts[0].tags, forcedRefs ? 'manual' : existing?.properties?.selection ?? 'auto', note))
        continue
      }
      notes.push(`${hood.name}: could not refresh ${refs.join(', ')}`)
      if (existing) { features.push(restyle(existing, hood)); continue }
    }

    elements ??= await discover(city, hoods.map((item) => item.name))
    const rejected = new Set(existing?.properties?.rejected ?? [])
    const matches = elements.filter((element) => NAME_KEYS.some((nameKey) => namesMatch(element.tags?.[nameKey], hood.name)))
    const areaCandidates = matches
      .filter((element) => element.type !== 'node' && !rejected.has(osmRef(element)))
      .map((element) => {
        const tags = element.tags ?? {}
        const rank = tags.boundary === 'administrative' ? 1 : ['neighbourhood', 'suburb', 'quarter'].includes(tags.place) ? 2 : tags.boundary === 'place' ? 3 : tags.place ? 4 : 5
        const b = element.bounds
        const center = b ? [(b.minlon + b.maxlon) / 2, (b.minlat + b.maxlat) / 2] : city.coordinates
        return { element, rank, distance: distanceKm(city.coordinates, center) }
      })
      .filter((candidate) => candidate.distance <= LIMITS.maxDistanceKm)
      .sort((a, b) => a.rank - b.rank || a.distance - b.distance)
      .slice(0, 4)

    const geometries = areaCandidates.length ? await lookupGeometries(areaCandidates.map((candidate) => osmRef(candidate.element))) : new Map()
    const reasons = []
    let chosen = null
    for (const candidate of areaCandidates) {
      const ref = osmRef(candidate.element)
      const found = geometries.get(ref)
      const verdict = found ? isBoundaryCandidate(city, hood.name, { tags: candidate.element.tags, geometry: found.geometry }) : { ok: false, reason: 'no polygon geometry' }
      if (verdict.ok) { chosen = { ref, ...found }; break }
      reasons.push(`${ref}: ${verdict.reason}`)
      rejected.add(ref)
    }

    if (chosen) {
      features.push(boundaryFeature(hood, [chosen.ref], chosen.geometry, chosen.tags, 'auto'))
      continue
    }

    const placeNode = matches
      .filter((element) => element.type === 'node' && POINT_PLACES.has(element.tags?.place))
      .sort((a, b) => distanceKm(city.coordinates, [a.lon, a.lat]) - distanceKm(city.coordinates, [b.lon, b.lat]))[0]
    const point = existing?.geometry?.type === 'Point'
      ? { coordinates: existing.geometry.coordinates, source: existing.properties?.source }
      : placeNode
        ? { coordinates: [placeNode.lon, placeNode.lat], source: osmUrl(osmRef(placeNode)) }
        : await nominatimPoint(city, hood.name)
    const reason = existing?.properties?.reason
      ?? (reasons.length ? `OSM boundary rejected (${reasons.join('; ')})` : 'No neighbourhood boundary mapped in OpenStreetMap')
    if (point) features.push(pinFeature(hood, point.coordinates, reason, point.source, [...rejected]))
    else notes.push(`${hood.name}: NO boundary and NO pin found — add one manually with --pin`)
  }

  return { collection: { type: 'FeatureCollection', features }, notes, changed: JSON.stringify(features) !== JSON.stringify(collection.features) }
}

export function coverageMarkdown(entries) {
  const total = entries.reduce((sum, entry) => sum + entry.features.length, 0)
  const bounded = entries.reduce((sum, entry) => sum + entry.features.filter((feature) => feature.geometry.type !== 'Point').length, 0)
  const lines = [
    `${bounded} of ${total} listed neighborhoods have a verified boundary; ${total - bounded} use a pin.`,
    '',
    '| City | Boundaries | Pins (no verified boundary) |',
    '| --- | --- | --- |'
  ]
  for (const { city, features } of entries) {
    const pins = features.filter((feature) => feature.geometry.type === 'Point')
    lines.push(`| ${city.name} | ${features.length - pins.length}/${features.length} | ${pins.map((feature) => feature.properties.name).join(', ') || 'None'} |`)
  }
  lines.push('', '### Neighborhoods without a verified boundary', '')
  for (const { city, features } of entries) {
    for (const feature of features.filter((item) => item.geometry.type === 'Point')) {
      lines.push(`- **${city.name}** — ${feature.properties.name} (${feature.properties.category}): ${feature.properties.reason}`)
    }
  }
  return lines.join('\n')
}

async function writeReadme(entries) {
  const readme = await readFile(readmePath, 'utf8')
  const start = '<!-- coverage:start -->'
  const end = '<!-- coverage:end -->'
  const section = `${start}\n${coverageMarkdown(entries)}\n${end}`
  const next = readme.includes(start)
    ? readme.replace(new RegExp(`${start}[\\s\\S]*${end}`), section)
    : `${readme.trimEnd()}\n\n## Coverage\n\n${section}\n`
  await writeFile(readmePath, next.endsWith('\n') ? next : `${next}\n`)
}

if (import.meta.main) {
  const selected = optionValues('--city')[0]?.toLowerCase()
  const cities = selected ? cityProfiles.filter((city) => city.id === selected || city.name.toLowerCase() === selected) : cityProfiles
  if (!cities.length) throw new Error('No matching cities found')
  const overrides = {
    use: overrideMap('--use', (target) => target.split(',').map((ref) => ref.trim())),
    note: overrideMap('--note', (target) => target.trim()),
    pin: overrideMap('--pin', (target) => target.split(',').map(Number))
  }

  const results = []
  for (const city of cities) {
    const result = await updateCity(city, overrides)
    results.push({ city, ...result })
    const pins = result.collection.features.filter((feature) => feature.geometry.type === 'Point').length
    console.log(`${city.name}: ${result.collection.features.length - pins} boundaries, ${pins} pins${result.changed ? ' (changed)' : ''}`)
    for (const note of result.notes) console.log(`  ! ${note}`)
  }

  if (hasFlag('--write')) {
    for (const { city, collection, changed } of results) {
      if (changed) await writeFile(resolve(boundaryDir, `${city.id}.geojson`), `${JSON.stringify(collection, null, 2)}\n`)
    }
    const allEntries = await Promise.all(cityProfiles.map(async (city) => ({ city, features: (results.find((item) => item.city.id === city.id)?.collection ?? await loadCollection(city.id)).features })))
    await writeReadme(allEntries)
    console.log('Wrote GeoJSON and README coverage.')
  }
}
