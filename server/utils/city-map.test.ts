import { describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import cityProfiles from '../../data/city-profiles'
import {
  boundaryAttribution,
  boundaryPathOverlays,
  clipRing,
  getCityMapViewport,
  neighborhoodPathOverlays,
  NEIGHBORHOOD_CATEGORY_COLORS,
  parseBoundaryCollection,
  projectToImage,
  resolveNeighborhoodLayers,
  type BoundaryCollection,
  type CityMapViewport
} from './city-map'
import { assembleOverpassGeometry, isBoundaryCandidate, searchNames } from '../../scripts/update-neighborhood-boundaries.mjs'

const square = (x: number, y: number, size = 0.01) => [[x, y], [x + size, y], [x + size, y + size], [x, y + size], [x, y]]

test('boundary reduction preserves street corners instead of skipping vertices', () => {
  const corners = [[0, 0], [0.024, 0], [0.024, 0.01], [0, 0.01], [0, 0]]
  const detailed = [
    ...Array.from({ length: 241 }, (_, index) => [index / 10000, 0]),
    ...corners.slice(2)
  ]
  const boundary = (ring: number[][]) => ({
    features: [{ geometry: { type: 'Polygon' as const, coordinates: [ring] } }]
  })

  expect(boundaryPathOverlays(boundary(detailed))).toEqual(boundaryPathOverlays(boundary(corners)))
})

test('neighborhood validation rejects businesses, tiny plots, whole municipalities and other names', () => {
  const city = { name: 'Example', country: 'Colombia', coordinates: [-74, 4] }
  const blocks = { type: 'Polygon', coordinates: [square(-74.01, 4, 0.01)] }
  const admin = { name: 'Central', boundary: 'administrative', admin_level: '10' }

  expect(isBoundaryCandidate(city, 'Central', { tags: admin, geometry: blocks }).ok).toBe(true)
  expect(isBoundaryCandidate(city, 'Central', { tags: { name: 'Central', leisure: 'pitch' }, geometry: blocks }).ok).toBe(false)
  expect(isBoundaryCandidate(city, 'Central', { tags: { ...admin, name: 'Central Flats' }, geometry: blocks }).ok).toBe(false)
  expect(isBoundaryCandidate(city, 'Central', { tags: admin, geometry: { type: 'Polygon', coordinates: [square(-74, 4, 0.0005)] } }).ok).toBe(false)
  expect(isBoundaryCandidate(city, 'Central', { tags: admin, geometry: { type: 'Polygon', coordinates: [square(-74.1, 3.9, 0.2)] } }).ok).toBe(false)
  expect(isBoundaryCandidate(city, 'El Poblado', { tags: { ...admin, name: 'Comuna 14 - El Poblado' }, geometry: blocks }).ok).toBe(true)
})

test('neighborhood names match any value of a semicolon-separated OSM name list', () => {
  const city = { name: 'Example', country: 'Panama', coordinates: [-74, 4] }
  const blocks = { type: 'Polygon', coordinates: [square(-74.01, 4, 0.01)] }
  const tags = { name: 'San Felipe', alt_name: 'Casco Viejo;Casco Antiguo', boundary: 'administrative', admin_level: '8' }

  expect(isBoundaryCandidate(city, 'Casco Viejo', { tags, geometry: blocks }).ok).toBe(true)
  expect(isBoundaryCandidate(city, 'Casco', { tags, geometry: blocks }).ok).toBe(false)
})

test('OSM discovery also searches names without a generic prefix', () => {
  expect(searchNames(['Barrio Escalante', 'Colonia Palmira', 'Barrio Sur', 'Centro'])).toEqual(['Barrio Escalante', 'Escalante', 'Colonia Palmira', 'Palmira', 'Barrio Sur', 'Centro'])
})

test('Overpass relation members are joined into closed rings regardless of way direction', () => {
  const relation = {
    type: 'relation',
    members: [
      { type: 'way', role: 'outer', geometry: [{ lon: 0, lat: 0 }, { lon: 1, lat: 0 }, { lon: 1, lat: 1 }] },
      { type: 'way', role: 'outer', geometry: [{ lon: 0, lat: 0 }, { lon: 0, lat: 1 }, { lon: 1, lat: 1 }] }
    ]
  }

  expect(assembleOverpassGeometry(relation)).toEqual({
    type: 'Polygon',
    coordinates: [[[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]]]
  })
})

test('small gaps between relation member ways are bridged, large ones are not', () => {
  const ways = (gapDegrees: number) => ({
    type: 'relation',
    members: [
      { type: 'way', role: 'outer', geometry: [{ lon: 0, lat: 0 }, { lon: 0.01, lat: 0 }, { lon: 0.01, lat: 0.01 }] },
      { type: 'way', role: 'outer', geometry: [{ lon: 0.01 - gapDegrees, lat: 0.01 }, { lon: 0, lat: 0.01 }, { lon: 0, lat: gapDegrees }] }
    ]
  })

  expect(assembleOverpassGeometry(ways(0.0005))?.coordinates).toEqual([
    [[0, 0], [0.01, 0], [0.01, 0.01], [0.0095, 0.01], [0, 0.01], [0, 0.0005], [0, 0]]
  ])
  expect(assembleOverpassGeometry(ways(0.005))).toBeNull()
})

test('bundled boundary assets parse from bytes, strings or JSON', () => {
  const collection = { type: 'FeatureCollection', features: [] }
  const text = JSON.stringify(collection)

  expect(parseBoundaryCollection(new TextEncoder().encode(text))).toEqual(collection)
  expect(parseBoundaryCollection(text)).toEqual(collection)
  expect(parseBoundaryCollection(collection)).toEqual(collection)
  expect(parseBoundaryCollection('not json')).toBeNull()
})

test('layers use the current category color, prefer boundaries and ignore stale features', () => {
  const city = {
    id: 'example',
    coordinates: [-74, 4] as [number, number],
    details: { neighborhoods: ['Tourist: Laureles', 'Hip: Centro', 'Residential: Unknown'] }
  } as any
  const boundary: BoundaryCollection = {
    features: [
      { properties: { name: 'Laureles', stroke: '#0f766e' }, geometry: { type: 'Polygon', coordinates: [square(-74.02, 4)] } },
      { properties: { name: 'Centro' }, geometry: { type: 'Point', coordinates: [-74.01, 4.01] } },
      { properties: { name: 'Envigado' }, geometry: { type: 'Polygon', coordinates: [square(-74.2, 4.2)] } }
    ]
  }

  const layers = resolveNeighborhoodLayers(city, boundary)
  expect(layers.map((layer) => [layer.neighborhood.name, layer.neighborhood.display, layer.neighborhood.color])).toEqual([
    ['Laureles', 'boundary', NEIGHBORHOOD_CATEGORY_COLORS.Tourist],
    ['Centro', 'pin', NEIGHBORHOOD_CATEGORY_COLORS.Hip],
    ['Unknown', 'none', NEIGHBORHOOD_CATEGORY_COLORS.Residential]
  ])
  expect(neighborhoodPathOverlays(layers)).toHaveLength(1)
  expect(neighborhoodPathOverlays(layers)[0]).toContain(`+${NEIGHBORHOOD_CATEGORY_COLORS.Tourist!.slice(1)}-0.95`)
})

test('map attribution credits each data source used by the listed neighborhoods once', () => {
  const city = {
    id: 'example',
    coordinates: [-74, 4] as [number, number],
    details: { neighborhoods: ['Tourist: Centro', 'Residential: Norte', 'Hip: Sur', 'Hip: Oeste'] }
  } as any
  const polygon = { type: 'Polygon' as const, coordinates: [square(-74.02, 4)] }
  const official = { boundary: 'official', attribution: 'Fuente: INEGI, Example 2026' }
  const boundary: BoundaryCollection = {
    features: [
      { properties: { name: 'Centro', ...official }, geometry: polygon },
      { properties: { name: 'Norte', ...official }, geometry: polygon },
      { properties: { name: 'Sur', boundary: 'osm', source: 'https://www.openstreetmap.org/relation/1' }, geometry: polygon },
      { properties: { name: 'Oeste', boundary: 'unavailable' }, geometry: { type: 'Point', coordinates: [-74.01, 4.01] } },
      { properties: { name: 'Stale', boundary: 'official', attribution: 'Unused source' }, geometry: polygon }
    ]
  }

  expect(boundaryAttribution(city, boundary)).toEqual(['Fuente: INEGI, Example 2026', '© OpenStreetMap contributors'])
  boundary.features[3]!.properties!.source = 'https://www.openstreetmap.org/node/2'
  expect(boundaryAttribution(city, { features: boundary.features.slice(3, 4) })).toEqual(['© OpenStreetMap contributors'])
})

test('whole-district outlines frame the map by their part nearest the city centre', () => {
  const city = {
    id: 'example',
    coordinates: [-74, 4] as [number, number],
    details: { neighborhoods: ['Tourist: Centro', 'Residential: Distrito'] }
  } as any
  const boundary: BoundaryCollection = {
    features: [
      { properties: { name: 'Centro' }, geometry: { type: 'Polygon', coordinates: [square(-74.005, 3.995)] } },
      // About 3,000 km², starting 1 km north of the city centre.
      { properties: { name: 'Distrito' }, geometry: { type: 'Polygon', coordinates: [square(-74.25, 4.01, 0.5)] } }
    ]
  }
  const layers = resolveNeighborhoodLayers(city, boundary)
  const viewport = getCityMapViewport(city, layers)
  if (viewport.mode !== 'bounds') throw new Error('expected a bounds viewport')
  const [west, south, east, north] = viewport.bounds

  expect(east - west).toBeLessThan(0.08)
  expect(north - south).toBeLessThan(0.08)
  expect(north).toBeGreaterThan(4.01)

  const clipped = neighborhoodPathOverlays(layers, { viewport, width: 720, height: 360 })
  expect(clipped).toHaveLength(2)
  expect(clipped[1]).not.toEqual(neighborhoodPathOverlays(layers)[1])
})

test('islands and long thin districts do not zoom the map out', () => {
  const city = {
    id: 'example',
    coordinates: [-74, 4] as [number, number],
    details: { neighborhoods: ['Tourist: Playa', 'Hip: Cerro'] }
  } as any
  const boundary: BoundaryCollection = {
    features: [
      // Mainland part plus an island 15 km offshore.
      { properties: { name: 'Playa' }, geometry: { type: 'MultiPolygon', coordinates: [[square(-74.01, 3.99)], [square(-74.15, 3.99, 0.002)]] } },
      // About 1 km wide and 20 km long, starting at the city centre.
      { properties: { name: 'Cerro' }, geometry: { type: 'Polygon', coordinates: [square(-74, 4, 0.009).map(([x = 0, y = 0]) => [x, y === 4 ? y : 4.18])] } }
    ]
  }
  const viewport = getCityMapViewport(city, resolveNeighborhoodLayers(city, boundary))
  if (viewport.mode !== 'bounds') throw new Error('expected a bounds viewport')
  const [west, south, east, north] = viewport.bounds

  expect(west).toBeGreaterThan(-74.06)
  expect(north - south).toBeLessThan(0.08)
  expect(east - west).toBeLessThan(0.08)
})

test('ring clipping keeps the visible part closed and drops rings outside the image', () => {
  const clipped = clipRing(square(-1, -1, 2), [0, 0, 5, 5])

  expect(clipped[0]).toEqual(clipped[clipped.length - 1])
  expect(new Set(clipped.slice(0, -1).map((point) => point.join()))).toEqual(new Set(['0,0', '1,0', '1,1', '0,1']))
  expect(clipRing(square(10, 10, 1), [0, 0, 5, 5])).toEqual([])
})

test('pins respect the static map aspect ratio instead of stretching longitude', () => {
  const viewport: CityMapViewport = { mode: 'bounds', bounds: [-74.1, 4.6, -74.0, 4.7] }
  for (const point of [[-74.08, 4.62], [-74.03, 4.68]] as [number, number][]) {
    const normal = projectToImage(point, viewport, 720, 360)
    const wide = projectToImage(point, viewport, 1440, 360)
    expect(wide.x - 50).toBeCloseTo((normal.x - 50) / 2, 5)
    expect(wide.y).toBeCloseTo(normal.y, 5)
  }
})

describe('neighborhood map data', () => {
  const loadCity = (cityId: string) =>
    parseBoundaryCollection(readFileSync(new URL(`../../data/neighborhood-boundaries/${cityId}.geojson`, import.meta.url), 'utf8'))

  test.each(cityProfiles.map((city) => [city.id, city] as const))('%s draws every listed neighborhood as a boundary or a pin', (_id, city) => {
    const boundary = loadCity(city.id)
    const layers = resolveNeighborhoodLayers(city, boundary)

    expect(layers.filter((layer) => layer.neighborhood.display === 'none').map((layer) => layer.neighborhood.label)).toEqual([])
    expect(boundary?.features.length).toBe(city.details.neighborhoods.length)
    expect(neighborhoodPathOverlays(layers).join(',').length).toBeLessThanOrEqual(7000)
  })
})
