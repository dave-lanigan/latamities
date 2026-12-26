import simplify from 'simplify-js'
import cityProfiles, { type CityProfile } from '../../data/city-profiles'

// One feature per listed neighborhood: a verified boundary (Polygon/MultiPolygon) or a pin (Point).
export interface BoundaryFeature {
  properties?: {
    name?: string
    [key: string]: unknown
  }
  geometry:
    | { type: 'Polygon'; coordinates: number[][][] }
    | { type: 'MultiPolygon'; coordinates: number[][][][] }
    | { type: 'Point'; coordinates: number[] }
}

export interface BoundaryCollection {
  features: BoundaryFeature[]
}

export type NeighborhoodDisplay = 'boundary' | 'pin' | 'none'

export interface CityMapNeighborhood {
  label: string
  name: string
  category: string
  color: string
  display: NeighborhoodDisplay
}

export interface CityMapMarker {
  label: string
  color: string
  coordinates: [number, number]
  x: number
  y: number
}

export type CityMapViewport =
  | { mode: 'bounds'; bounds: [number, number, number, number] }
  | { mode: 'center'; center: [number, number]; zoom: number }

export interface NeighborhoodLayer {
  neighborhood: CityMapNeighborhood
  feature?: BoundaryFeature
  coordinates?: [number, number]
}

type CityLike = Pick<CityProfile, 'id' | 'coordinates' | 'details'>

const MAP_STYLE = 'mapbox/light-v11'
const DEFAULT_ZOOM = 11.6
const DEFAULT_COLOR = '#0f766e'
// Mapbox Static Images rejects URLs over 8,192 characters; leave room for the base URL and token.
const MAX_OVERLAY_LENGTH = 7000
const RING_POINT_BUDGETS = [120, 80, 50, 32, 20]
// Neighborhoods listed by district name (e.g. a 600 km² Peruvian district) are outlined in full, but only their
// part nearest the city centre frames the map; fitting the whole district would zoom out to its rural edges.
// The same applies to long districts that reach up a volcano and to far-off islands of a neighborhood.
const LARGE_AREA_KM2 = 60
const LARGE_EXTENT_KM = 12
const FOCUS_HALF_SIZE_KM = 2
const KM_PER_DEGREE_LAT = 110.574
const KM_PER_DEGREE_LNG = 111.32

export const NEIGHBORHOOD_CATEGORY_COLORS: Record<string, string> = {
  Tourist: '#f59e0b',
  Residential: '#0f766e',
  Hip: '#f43f5e'
}

const isCoordinate = (value: unknown): value is [number, number] =>
  Array.isArray(value) &&
  typeof value[0] === 'number' &&
  typeof value[1] === 'number' &&
  Number.isFinite(value[0]) &&
  Number.isFinite(value[1])

const roundCoordinate = (value: number) => Number(value.toFixed(5))

export const normalizeNeighborhoodName = (value: unknown) =>
  String(value ?? '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

export const parseNeighborhoodLabel = (label: string) => {
  const [category, ...rest] = label.split(':')
  return rest.length
    ? { category: (category ?? '').trim(), name: rest.join(':').trim() }
    : { category: '', name: label.trim() }
}

// Accepts the shapes server-asset storage returns: parsed JSON (dev), a string, or raw bytes (production bundle).
export const parseBoundaryCollection = (value: unknown): BoundaryCollection | null => {
  let parsed = value
  if (parsed instanceof Uint8Array) parsed = new TextDecoder().decode(parsed)
  if (typeof parsed === 'string') {
    try {
      parsed = JSON.parse(parsed)
    } catch {
      return null
    }
  }
  return parsed && typeof parsed === 'object' && Array.isArray((parsed as BoundaryCollection).features)
    ? (parsed as BoundaryCollection)
    : null
}

const hasPolygon = (feature: BoundaryFeature | undefined): feature is BoundaryFeature => {
  const geometry = feature?.geometry
  if (geometry?.type === 'Polygon') return geometry.coordinates.some((ring) => ring.length >= 4)
  if (geometry?.type === 'MultiPolygon') return geometry.coordinates.some((polygon) => polygon.some((ring) => ring.length >= 4))
  return false
}

// One layer per listed neighborhood: its verified boundary polygon, otherwise its pin.
// Colors always come from the neighborhood's current category, never from stored GeoJSON styling.
export const resolveNeighborhoodLayers = (city: CityLike, boundary: BoundaryCollection | null): NeighborhoodLayer[] =>
  city.details.neighborhoods.map((label) => {
    const { category, name } = parseNeighborhoodLabel(label)
    const key = normalizeNeighborhoodName(name)
    const color = NEIGHBORHOOD_CATEGORY_COLORS[category] ?? DEFAULT_COLOR
    const matches = (boundary?.features ?? []).filter((item) => normalizeNeighborhoodName(item.properties?.name) === key)
    const polygon = matches.find(hasPolygon)
    const pin = matches.find((item) => item.geometry?.type === 'Point' && isCoordinate(item.geometry.coordinates))

    if (polygon) {
      return { neighborhood: { label, name, category, color, display: 'boundary' }, feature: polygon }
    }
    if (pin) {
      const [lng, lat] = pin.geometry.coordinates as number[]
      return { neighborhood: { label, name, category, color, display: 'pin' }, coordinates: [lng, lat] }
    }
    return { neighborhood: { label, name, category, color, display: 'none' } }
  })

const OSM_ATTRIBUTION = '© OpenStreetMap contributors'

// Boundary/pin data sources for a city's listed neighborhoods; their licenses require a visible credit.
export const boundaryAttribution = (city: CityLike, boundary: BoundaryCollection | null) => {
  const listed = new Set(city.details.neighborhoods.map((label) => normalizeNeighborhoodName(parseNeighborhoodLabel(label).name)))
  const credits = (boundary?.features ?? [])
    .filter((feature) => listed.has(normalizeNeighborhoodName(feature.properties?.name)))
    .map(({ properties = {} }) => {
      if (typeof properties.attribution === 'string') return properties.attribution
      return properties.boundary === 'osm' || String(properties.source ?? '').includes('openstreetmap.org') ? OSM_ATTRIBUTION : null
    })
  return [...new Set(credits.filter((credit): credit is string => Boolean(credit)))]
}

const paddedBounds = (points: number[][]): [number, number, number, number] => {
  const lngs = points.map((point) => point[0])
  const lats = points.map((point) => point[1])
  const spanX = Math.max(...lngs) - Math.min(...lngs)
  const spanY = Math.max(...lats) - Math.min(...lats)
  const padX = Math.max(0.01, spanX * 0.08)
  const padY = Math.max(0.01, spanY * 0.08)

  return [
    roundCoordinate(Math.min(...lngs) - padX),
    roundCoordinate(Math.min(...lats) - padY),
    roundCoordinate(Math.max(...lngs) + padX),
    roundCoordinate(Math.max(...lats) + padY)
  ]
}

const ringArea = (ring: number[][]) => {
  let area = 0
  for (let index = 0; index < ring.length - 1; index += 1) {
    area += ring[index][0] * ring[index + 1][1] - ring[index + 1][0] * ring[index][1]
  }
  return area / 2
}

const polygonsOf = (geometry: BoundaryFeature['geometry']): number[][][][] =>
  geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.type === 'MultiPolygon' ? geometry.coordinates : []

const outerRing = (polygon: number[][][]) => [...polygon].sort((a, b) => Math.abs(ringArea(b)) - Math.abs(ringArea(a)))[0]

type LngLat = [number, number]
const xy = (point: number[] | undefined): LngLat => [point?.[0] ?? 0, point?.[1] ?? 0]

const areaKm2 = (geometry: BoundaryFeature['geometry']) =>
  polygonsOf(geometry).reduce((total, polygon) => {
    const outer = outerRing(polygon)
    if (!outer?.length) return total
    const latitude = outer.reduce((sum, point) => sum + xy(point)[1], 0) / outer.length
    const degrees = polygon.reduce((sum, ring) => sum + (ring === outer ? 1 : -1) * Math.abs(ringArea(ring)), 0)
    return total + degrees * KM_PER_DEGREE_LAT * KM_PER_DEGREE_LNG * Math.cos((latitude * Math.PI) / 180)
  }, 0)

const pointInRing = ([x, y]: LngLat, ring: number[][]) => {
  let inside = false
  for (let index = 0, previous = ring.length - 1; index < ring.length; previous = index++) {
    const [xi, yi] = xy(ring[index])
    const [xj, yj] = xy(ring[previous])
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

// The point of the polygon closest to `target` (the target itself when it lies inside).
const nearestPoint = (geometry: BoundaryFeature['geometry'], target: LngLat): LngLat => {
  const polygons = polygonsOf(geometry)
  const contains = polygons.some((polygon) => {
    const outer = outerRing(polygon)
    return outer !== undefined && pointInRing(target, outer) && !polygon.some((ring) => ring !== outer && pointInRing(target, ring))
  })
  if (contains) return target
  const scaleX = Math.cos((target[1] * Math.PI) / 180)
  let best: LngLat = target
  let bestDistance = Infinity
  for (const ring of polygons.flat()) {
    for (let index = 0; index < ring.length - 1; index += 1) {
      const [ax, ay] = xy(ring[index])
      const [bx, by] = xy(ring[index + 1])
      const dx = (bx - ax) * scaleX
      const dy = by - ay
      const length = dx * dx + dy * dy
      const t = length ? Math.max(0, Math.min(1, (((target[0] - ax) * scaleX) * dx + (target[1] - ay) * dy) / length)) : 0
      const point: LngLat = [ax + (bx - ax) * t, ay + (by - ay) * t]
      const distance = ((point[0] - target[0]) * scaleX) ** 2 + (point[1] - target[1]) ** 2
      if (distance < bestDistance) {
        bestDistance = distance
        best = point
      }
    }
  }
  return best
}

const focusBox = ([lng, lat]: LngLat) => {
  const dLat = FOCUS_HALF_SIZE_KM / KM_PER_DEGREE_LAT
  const dLng = FOCUS_HALF_SIZE_KM / (KM_PER_DEGREE_LNG * Math.cos((lat * Math.PI) / 180))
  return [[lng - dLng, lat - dLat], [lng + dLng, lat + dLat]]
}

const extentKm = (ring: number[][]) => {
  const points = ring.map(xy)
  const lngs = points.map(([lng]) => lng)
  const lats = points.map(([, lat]) => lat)
  const latitude = (Math.min(...lats) + Math.max(...lats)) / 2
  const width = (Math.max(...lngs) - Math.min(...lngs)) * KM_PER_DEGREE_LNG * Math.cos((latitude * Math.PI) / 180)
  return Math.hypot(width, (Math.max(...lats) - Math.min(...lats)) * KM_PER_DEGREE_LAT)
}

// Points that frame the map for one outline: its main part (islands and exclaves do not zoom the map out), or for
// district-scale parts a box around the point nearest the city centre.
const viewportPoints = (geometry: BoundaryFeature['geometry'], centre: LngLat) => {
  const parts = polygonsOf(geometry)
  if (!parts.length) return []
  const main = parts.reduce((best, polygon) =>
    areaKm2({ type: 'Polygon', coordinates: polygon }) > areaKm2({ type: 'Polygon', coordinates: best }) ? polygon : best)
  const mainGeometry = { type: 'Polygon' as const, coordinates: main }
  const outer = outerRing(main) ?? []
  return areaKm2(mainGeometry) > LARGE_AREA_KM2 || extentKm(outer) > LARGE_EXTENT_KM
    ? focusBox(nearestPoint(mainGeometry, centre))
    : outer
}

// Sutherland–Hodgman clip of a ring to a lon/lat rectangle; returns a closed ring, or [] when nothing is inside.
export const clipRing = (ring: number[][], [west, south, east, north]: [number, number, number, number]): LngLat[] => {
  const edges: Array<[(point: LngLat) => boolean, (a: LngLat, b: LngLat) => LngLat]> = [
    [([x]) => x >= west, ([ax, ay], [bx, by]) => [west, ay + ((west - ax) / (bx - ax)) * (by - ay)]],
    [([x]) => x <= east, ([ax, ay], [bx, by]) => [east, ay + ((east - ax) / (bx - ax)) * (by - ay)]],
    [([, y]) => y >= south, ([ax, ay], [bx, by]) => [ax + ((south - ay) / (by - ay)) * (bx - ax), south]],
    [([, y]) => y <= north, ([ax, ay], [bx, by]) => [ax + ((north - ay) / (by - ay)) * (bx - ax), north]]
  ]
  const points = ring.map(xy)
  const first = points[0]
  const last = points[points.length - 1]
  let output = first && last && first[0] === last[0] && first[1] === last[1] ? points.slice(0, -1) : points
  for (const [inside, intersect] of edges) {
    const input = output
    output = []
    input.forEach((current, index) => {
      const previous = input[(index + input.length - 1) % input.length] ?? current
      if (inside(current)) {
        if (!inside(previous)) output.push(intersect(previous, current))
        output.push(current)
      } else if (inside(previous)) {
        output.push(intersect(previous, current))
      }
    })
  }
  const start = output[0]
  return start ? [...output, start] : []
}

const limitRing = (ring: number[][], maxPoints: number) => {
  if (ring.length <= maxPoints) return ring
  const points = ring.map(([longitude, latitude]) => ({ x: longitude, y: latitude }))
  let tolerance = 0.00001
  let reduced = simplify(points, tolerance, true)
  while (reduced.length > Math.max(4, maxPoints)) {
    tolerance *= 1.5
    reduced = simplify(points, tolerance, true)
  }
  return reduced.length >= 4 ? reduced.map((point) => [point.x, point.y]) : ring
}

const encodeSigned = (value: number) => {
  let current = value < 0 ? ~(value << 1) : value << 1
  let encoded = ''
  while (current >= 0x20) {
    encoded += String.fromCharCode((0x20 | (current & 0x1f)) + 63)
    current >>= 5
  }
  return encoded + String.fromCharCode(current + 63)
}

const encodePolyline = (points: number[][]) => {
  let lastLng = 0
  let lastLat = 0
  let encoded = ''

  for (const [lng, lat] of points) {
    const roundedLng = Math.round(lng * 1e5)
    const roundedLat = Math.round(lat * 1e5)
    encoded += encodeSigned(roundedLat - lastLat) + encodeSigned(roundedLng - lastLng)
    lastLng = roundedLng
    lastLat = roundedLat
  }

  return encoded
}

const colorHex = (value: unknown, fallback: string) => {
  const color = String(value ?? fallback).replace('#', '')
  return /^[0-9a-fA-F]{3}$/.test(color) || /^[0-9a-fA-F]{6}$/.test(color) ? color : fallback.replace('#', '')
}

const featureOverlays = (feature: BoundaryFeature, color: string, maxPointsPerRing: number, clip?: [number, number, number, number]) => {
  const { geometry } = feature
  if (geometry.type === 'Point') return []
  const hex = colorHex(color, DEFAULT_COLOR)

  return polygonsOf(geometry).flatMap((polygon) => {
    const outer = outerRing(polygon)
    const visible = outer && clip ? clipRing(outer, clip) : outer
    if (!visible || visible.length < 4) return []
    const encoded = encodeURIComponent(encodePolyline(limitRing(visible, maxPointsPerRing)))
    return [`path-2+${hex}-0.95+${hex}-0.18(${encoded})`]
  })
}

export const boundaryPathOverlays = (boundary: BoundaryCollection | null, maxPointsPerRing = 120) =>
  (boundary?.features ?? []).flatMap((feature) =>
    featureOverlays(feature, String(feature.properties?.stroke ?? DEFAULT_COLOR), maxPointsPerRing)
  )

export interface MapImageView {
  viewport: CityMapViewport
  width: number
  height: number
}

// Static-image path overlays for the bounded neighborhoods, simplified further if the URL would get too long.
// With a view, outlines are first clipped to (a margin around) the rendered image, so large districts keep their
// detail where they are visible instead of spending the point budget on off-map edges.
export const neighborhoodPathOverlays = (layers: NeighborhoodLayer[], view?: MapImageView) => {
  const bounded = layers.filter((layer) => layer.feature)
  const clip = view ? visibleBounds(view.viewport, view.width, view.height) : undefined
  let overlays: string[] = []
  for (const budget of RING_POINT_BUDGETS) {
    overlays = bounded.flatMap((layer) => featureOverlays(layer.feature!, layer.neighborhood.color, budget, clip))
    if (overlays.join(',').length <= MAX_OVERLAY_LENGTH) break
  }
  return overlays
}

export const getCityMapViewport = (city: Pick<CityProfile, 'coordinates'>, layers: NeighborhoodLayer[]): CityMapViewport => {
  const boundaryPoints = layers.flatMap((layer) =>
    layer.feature ? viewportPoints(layer.feature.geometry, city.coordinates as [number, number]) : []
  )
  const pinPoints = layers.flatMap((layer) => (layer.coordinates ? [layer.coordinates] : []))
  const points = [...boundaryPoints, ...pinPoints].filter(isCoordinate)

  if (!boundaryPoints.length && pinPoints.length <= 1) {
    return { mode: 'center', center: pinPoints[0] ?? city.coordinates, zoom: DEFAULT_ZOOM }
  }

  return { mode: 'bounds', bounds: paddedBounds(points) }
}

const projectY = (latitude: number) => (1 - Math.asinh(Math.tan((latitude * Math.PI) / 180)) / Math.PI) / 2
const latitudeOfY = (y: number) => (Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180) / Math.PI

// Web Mercator centre (lng, normalized y) and pixels per world-width for a static image of the viewport.
const imageFrame = (viewport: CityMapViewport, width: number, height: number) => {
  if (viewport.mode === 'center') {
    return { lng: viewport.center[0], y: projectY(viewport.center[1]), scale: 512 * 2 ** viewport.zoom }
  }
  const [west, south, east, north] = viewport.bounds
  const northY = projectY(north)
  const southY = projectY(south)
  return {
    lng: (west + east) / 2,
    y: (northY + southY) / 2,
    scale: Math.min(width / ((east - west) / 360), height / (southY - northY))
  }
}

// Lon/lat rectangle covered by the rendered image, plus a margin so clipped edges stay off-image.
export const visibleBounds = (viewport: CityMapViewport, width: number, height: number, margin = 0.25): [number, number, number, number] => {
  const frame = imageFrame(viewport, width, height)
  const halfLng = ((width / 2 / frame.scale) * 360) * (1 + margin)
  const halfY = (height / 2 / frame.scale) * (1 + margin)
  return [frame.lng - halfLng, latitudeOfY(frame.y + halfY), frame.lng + halfLng, latitudeOfY(frame.y - halfY)]
}

// Projects lon/lat into percentage offsets of a static image rendered for the given viewport (Web Mercator).
export const projectToImage = (coordinates: [number, number], viewport: CityMapViewport, width: number, height: number) => {
  const frame = imageFrame(viewport, width, height)
  return {
    x: 50 + (((coordinates[0] - frame.lng) / 360) * frame.scale / width) * 100,
    y: 50 + ((projectY(coordinates[1]) - frame.y) * frame.scale / height) * 100
  }
}

export const findCity = (cityId: string) => cityProfiles.find((item) => item.id === cityId) ?? null

export const getCityMapLayers = (cityId: string, boundary: BoundaryCollection | null) => {
  const city = findCity(cityId)
  if (!city) return null
  const layers = resolveNeighborhoodLayers(city, boundary)
  return { city, layers, viewport: getCityMapViewport(city, layers) }
}

export const getCityMap = (cityId: string, width: number, height: number, boundary: BoundaryCollection | null) => {
  const resolved = getCityMapLayers(cityId, boundary)
  if (!resolved) return null

  const { layers, viewport } = resolved
  const params = new URLSearchParams({
    boundary: cityId,
    width: String(width),
    height: String(height),
    v: '5'
  })
  const markers: CityMapMarker[] = layers.flatMap((layer) =>
    layer.coordinates
      ? [{
          label: layer.neighborhood.label,
          color: layer.neighborhood.color,
          coordinates: layer.coordinates,
          ...projectToImage(layer.coordinates, viewport, width, height)
        }]
      : []
  )

  return {
    city: cityId,
    image: `/api/map-image?${params}`,
    width,
    height,
    style: MAP_STYLE,
    markers,
    neighborhoods: layers.map((layer) => layer.neighborhood),
    attribution: boundaryAttribution(resolved.city, boundary)
  }
}
