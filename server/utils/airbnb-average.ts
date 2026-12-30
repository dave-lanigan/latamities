import type { CityProfile } from '../../data/city-profiles'
import {
  resolveNeighborhoodLayers,
  type BoundaryCollection,
  type BoundaryFeature,
  type NeighborhoodLayer
} from './city-map'

export const AIRBNB_HEADERS = {
  accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
  'accept-language': 'en-US,en;q=0.9',
  'cache-control': 'no-cache',
  pragma: 'no-cache',
  cookie: 'currency=USD',
  'user-agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/139.0.0.0 Safari/537.36'
}

export const STAY_NIGHTS = 30
export const DATE_OFFSETS = [-7, 0, 7]
// Matches the typical neighborhood polygon size (~3.6 km² median bbox across all 150 OSM/official polygons).
export const PIN_RADIUS_KM = 1.2
// Airbnb jitters map coordinates by ~100–300m for host privacy; a 250m edge buffer prevents tiny polygons from losing listings.
export const POLYGON_BUFFER_KM = 0.25

const KM_PER_DEGREE_LAT = 110.574
const KM_PER_DEGREE_LNG = 111.32
const EARTH_RADIUS_KM = 6371

export interface SearchBox {
  swLat: number
  swLng: number
  neLat: number
  neLng: number
}

export interface NormalizedListing {
  id: string
  priceUSD: number
  coordinates: [number, number]
}

export interface AirbnbSearchRecord {
  neighborhood: string
  checkin: string
  checkout: string
  url: string
}

export interface CityAirbnbAverageResult {
  city: string
  country: string
  avgMonthlyUSD: number
  medianMonthlyUSD: number
  formattedPrice: string
  sampleSize: number
  neighborhoodCounts: Record<string, number>
  searches: AirbnbSearchRecord[]
  provider: string
}

const addDays = (date: Date, days: number) => {
  const next = new Date(date)
  next.setDate(next.getDate() + days)
  return next
}

const isoDate = (date: Date) => date.toISOString().slice(0, 10)

const checkinDate = (now: Date, offsetDays = 0) => isoDate(addDays(now, 30 + offsetDays))
const checkoutDate = (checkin: string) => isoDate(addDays(new Date(checkin), STAY_NIGHTS))

const unescapeHtml = (value: string) =>
  value.replaceAll('&quot;', '"').replaceAll('&amp;', '&').replaceAll('&#x27;', "'")

export const haversineKm = (a: [number, number], b: [number, number]) => {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b[1] - a[1])
  const dLng = toRad(b[0] - a[0])
  const lat1 = toRad(a[1])
  const lat2 = toRad(b[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h))
}

export const pointInRing = (point: [number, number], ring: number[][]) => {
  const [x, y] = point
  let inside = false
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i]![0]!
    const yi = ring[i]![1]!
    const xj = ring[j]![0]!
    const yj = ring[j]![1]!
    const intersects = (yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi
    if (intersects) inside = !inside
  }
  return inside
}

const pointToSegmentKm = (point: [number, number], start: number[], end: number[]) => {
  const cosLat = Math.max(0.2, Math.cos((point[1] * Math.PI) / 180))
  const toKm = (lng: number, lat: number): [number, number] => [
    (lng - point[0]) * KM_PER_DEGREE_LNG * cosLat,
    (lat - point[1]) * KM_PER_DEGREE_LAT
  ]
  const [ax, ay] = toKm(start[0]!, start[1]!)
  const [bx, by] = toKm(end[0]!, end[1]!)
  const dx = bx - ax
  const dy = by - ay
  const lenSq = dx * dx + dy * dy
  const t = lenSq > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / lenSq)) : 0
  const px = ax + t * dx
  const py = ay + t * dy
  return Math.hypot(px, py)
}

const distanceToRingKm = (point: [number, number], ring: number[][]) => {
  let minDist = Infinity
  for (let i = 0; i < ring.length - 1; i++) {
    const dist = pointToSegmentKm(point, ring[i]!, ring[i + 1]!)
    if (dist < minDist) minDist = dist
  }
  return minDist
}

export const pointInPolygon = (point: [number, number], rings: number[][][], bufferKm = POLYGON_BUFFER_KM) => {
  if (!rings.length) return false
  const insideOuter = pointInRing(point, rings[0]!)
  if (!insideOuter) {
    return bufferKm > 0 && distanceToRingKm(point, rings[0]!) <= bufferKm
  }
  for (let i = 1; i < rings.length; i++) {
    if (pointInRing(point, rings[i]!)) return false
  }
  return true
}

export const pointInBoundaryFeature = (
  point: [number, number],
  feature: BoundaryFeature,
  pinRadiusKm = PIN_RADIUS_KM,
  polygonBufferKm = POLYGON_BUFFER_KM
) => {
  const { geometry } = feature
  if (geometry.type === 'Polygon') {
    return pointInPolygon(point, geometry.coordinates, polygonBufferKm)
  }
  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.some((polygon) => pointInPolygon(point, polygon, polygonBufferKm))
  }
  if (geometry.type === 'Point') {
    return haversineKm(point, [geometry.coordinates[0]!, geometry.coordinates[1]!]) <= pinRadiusKm
  }
  return false
}

export const pointInNeighborhoodLayers = (
  point: [number, number],
  layers: NeighborhoodLayer[],
  pinRadiusKm = PIN_RADIUS_KM
) => {
  for (const layer of layers) {
    if (layer.feature && pointInBoundaryFeature(point, layer.feature, pinRadiusKm)) {
      return layer.neighborhood.name
    }
    if (layer.coordinates && haversineKm(point, layer.coordinates) <= pinRadiusKm) {
      return layer.neighborhood.name
    }
  }
  return null
}

const featurePoints = (feature: BoundaryFeature): number[][] => {
  const { geometry } = feature
  if (geometry.type === 'Polygon') return geometry.coordinates[0] ?? []
  if (geometry.type === 'MultiPolygon') return geometry.coordinates.flatMap((polygon) => polygon[0] ?? [])
  return []
}

export const neighborhoodSearchBox = (
  layer: NeighborhoodLayer,
  pinRadiusKm = PIN_RADIUS_KM
): SearchBox | null => {
  if (layer.feature) {
    const points = featurePoints(layer.feature)
    if (!points.length) return null
    let swLng = Infinity
    let neLng = -Infinity
    let swLat = Infinity
    let neLat = -Infinity
    for (const [lng, lat] of points) {
      if (lng! < swLng) swLng = lng!
      if (lng! > neLng) neLng = lng!
      if (lat! < swLat) swLat = lat!
      if (lat! > neLat) neLat = lat!
    }
    // Slight padding so Airbnb returns listings right along neighborhood borders;
    // point-in-polygon filtering still removes anything outside the boundary.
    const padLat = Math.max(0.002, (neLat - swLat) * 0.05)
    const padLng = Math.max(0.002, (neLng - swLng) * 0.05)
    return {
      swLat: Number((swLat - padLat).toFixed(6)),
      swLng: Number((swLng - padLng).toFixed(6)),
      neLat: Number((neLat + padLat).toFixed(6)),
      neLng: Number((neLng + padLng).toFixed(6))
    }
  }

  if (layer.coordinates) {
    const [lng, lat] = layer.coordinates
    const dLat = pinRadiusKm / KM_PER_DEGREE_LAT
    const dLng = pinRadiusKm / (KM_PER_DEGREE_LNG * Math.max(0.2, Math.cos((lat * Math.PI) / 180)))
    return {
      swLat: Number((lat - dLat).toFixed(6)),
      swLng: Number((lng - dLng).toFixed(6)),
      neLat: Number((lat + dLat).toFixed(6)),
      neLng: Number((lng + dLng).toFixed(6))
    }
  }

  return null
}

export const extractAirbnbData = (html: string) => {
  const match = html.match(/<script id="__NEXT_DATA__" type="application\/json">([\s\S]*?)<\/script>/)
    ?? html.match(/<script id="data-deferred-state-\d+"[^>]*>([\s\S]*?)<\/script>/)

  if (!match) {
    throw new Error('Could not find Airbnb search data.')
  }

  try {
    return JSON.parse(match[1]!) as unknown
  } catch {
    return JSON.parse(unescapeHtml(match[1]!)) as unknown
  }
}

export const collectListings = (value: unknown, listings: Record<string, unknown>[] = []) => {
  if (!value || typeof value !== 'object') return listings

  if (Array.isArray(value)) {
    for (const item of value) collectListings(item, listings)
    return listings
  }

  const record = value as Record<string, unknown>

  if (
    record.__typename === 'StaySearchResult' ||
    record.listing ||
    record.structuredDisplayPrice ||
    record.avgRatingLocalized ||
    record.listingParamOverrides
  ) {
    listings.push(record)
  }

  for (const nested of Object.values(record)) collectListings(nested, listings)
  return listings
}

const extractMoney = (value: unknown) => {
  const match = String(value ?? '').match(/\$\s*([\d,]+)/)
  return match ? Number(match[1]!.replaceAll(',', '')) : null
}

const extractDisplayPrice = (structuredDisplayPrice: unknown) => {
  if (!structuredDisplayPrice || typeof structuredDisplayPrice !== 'object') return null
  const display = structuredDisplayPrice as Record<string, unknown>
  const primary = display.primaryLine as Record<string, unknown> | undefined
  if (primary && typeof primary === 'object') {
    const raw = extractMoney(primary.discountedPrice ?? primary.price ?? primary.accessibilityLabel)
    if (raw != null) {
      const qualifier = String(primary.qualifier ?? primary.accessibilityLabel ?? '').toLowerCase()
      return /\bnight\b/.test(qualifier) && !/\b\d+\s+nights?\b/.test(qualifier)
        ? raw * STAY_NIGHTS
        : raw
    }
  }
  for (const key of ['discountedPrice', 'originalPrice']) {
    const candidate = display[key]
    const raw = extractMoney(
      typeof candidate === 'string'
        ? candidate
        : (candidate as Record<string, unknown> | undefined)?.price ??
          (candidate as Record<string, unknown> | undefined)?.accessibilityLabel
    )
    if (raw != null) return raw
  }
  return null
}

const extractTotalPrice = (text: string) => {
  const patterns = [
    /\$([\d,]+)\s+total/i,
    /total[^$]{0,30}\$([\d,]+)/i,
    /\$([\d,]+)[^$]{0,30}for\s+\d+\s+nights/i,
    /\$([\d,]+)\s+monthly/i
  ]

  for (const pattern of patterns) {
    const price = extractMoney(text.match(pattern)?.[0])
    if (price != null) return price
  }

  return null
}

const extractNightlyPrice = (text: string) => {
  const patterns = [/\$([\d,]+)\s+night/i, /\$([\d,]+)\s+per\s+night/i]

  for (const pattern of patterns) {
    const price = extractMoney(text.match(pattern)?.[0])
    if (price != null) return price
  }

  return null
}

const firstNumber = (values: unknown[]) => {
  for (const value of values) {
    const number = typeof value === 'number' ? value : Number(String(value ?? '').match(/\d+/)?.[0])
    if (Number.isFinite(number)) return number
  }
  return null
}

export const extractListingCoordinate = (card: Record<string, unknown>): [number, number] | null => {
  const demand = card.demandStayListing as Record<string, unknown> | undefined
  const demandLoc = demand?.location as Record<string, unknown> | undefined
  const demandCoord = demandLoc?.coordinate as Record<string, unknown> | undefined
  const listing = card.listing as Record<string, unknown> | undefined
  const listingCoord = listing?.coordinate as Record<string, unknown> | undefined

  const coord = demandCoord ?? listingCoord
  const lat = Number(coord?.latitude ?? listing?.lat)
  const lng = Number(coord?.longitude ?? listing?.lng)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  return [lng, lat]
}

export const extractListingId = (card: Record<string, unknown>): string | null => {
  const demand = card.demandStayListing as Record<string, unknown> | undefined
  const listing = card.listing as Record<string, unknown> | undefined
  const raw = demand?.id ?? card.propertyId ?? listing?.id
  if (typeof raw === 'string' && raw.trim()) return raw.trim()
  if (typeof raw === 'number' && Number.isFinite(raw)) return String(raw)
  return null
}

export const normalizeListing = (card: Record<string, unknown>): NormalizedListing | null => {
  const coordinates = extractListingCoordinate(card)
  if (!coordinates) return null

  const text = JSON.stringify(card)
  const listing = card.listing as Record<string, unknown> | undefined

  if (/private room|shared room|hotel room/i.test(text)) return null

  const bedrooms = firstNumber([
    card.bedrooms,
    listing?.bedroomLabel,
    listing?.bedrooms,
    text.match(/(\d+)\s+bedrooms?/i)?.[1],
    /studio/i.test(text) ? 0 : null
  ])

  if (bedrooms != null && bedrooms > 1) return null

  const totalMonthlyUSD = extractDisplayPrice(card.structuredDisplayPrice) ?? extractTotalPrice(text)
  const nightlyUSD = extractNightlyPrice(text)
  const monthlyUSD = totalMonthlyUSD ?? (nightlyUSD ? nightlyUSD * STAY_NIGHTS : null)

  if (!Number.isFinite(monthlyUSD) || monthlyUSD == null || monthlyUSD <= 100 || monthlyUSD >= 10000) {
    return null
  }

  const id = extractListingId(card) ?? `${coordinates[0].toFixed(5)},${coordinates[1].toFixed(5)}:${Math.round(monthlyUSD)}`
  return { id, priceUSD: Math.round(monthlyUSD), coordinates }
}

const trimOutliers = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  if (sorted.length < 8) return sorted
  const remove = Math.floor(sorted.length * 0.1)
  return sorted.slice(remove, sorted.length - remove)
}

const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 ? sorted[middle]! : (sorted[middle - 1]! + sorted[middle]!) / 2
}

const roundToNearest = (value: number, nearest: number) => Math.round(value / nearest) * nearest

export const buildNeighborhoodSearchUrl = (
  neighborhoodName: string,
  cityName: string,
  country: string,
  checkin: string,
  checkout: string,
  box: SearchBox
) => {
  const locationQuery = `${neighborhoodName}, ${cityName}, ${country}`
  const url = new URL(`https://www.airbnb.com/s/${encodeURIComponent(locationQuery)}/homes`)
  url.searchParams.set('tab_id', 'home_tab')
  url.searchParams.set('query', locationQuery)
  url.searchParams.set('checkin', checkin)
  url.searchParams.set('checkout', checkout)
  url.searchParams.set('adults', '1')
  url.searchParams.append('room_types[]', 'Entire home/apt')
  url.searchParams.set('min_bedrooms', '0')
  url.searchParams.set('max_bedrooms', '1')
  url.searchParams.set('currency', 'USD')
  url.searchParams.set('search_by_map', 'true')
  url.searchParams.set('ne_lat', String(box.neLat))
  url.searchParams.set('ne_lng', String(box.neLng))
  url.searchParams.set('sw_lat', String(box.swLat))
  url.searchParams.set('sw_lng', String(box.swLng))
  url.searchParams.set('zoom', '13')
  return url.toString()
}

const fetchAirbnbDataWithRetry = async (
  url: string,
  fetchImpl: typeof fetch,
  retries = 2
): Promise<unknown> => {
  let lastError: unknown
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const response = await fetchImpl(url, {
        headers: AIRBNB_HEADERS,
        signal: AbortSignal.timeout(25000)
      })
      if (response.ok) {
        return extractAirbnbData(await response.text())
      }
      if ((response.status === 429 || response.status >= 500) && attempt < retries) {
        await new Promise((done) => setTimeout(done, 1500 * (attempt + 1)))
        continue
      }
      throw new Error(`Airbnb request failed with ${response.status}.`)
    } catch (error) {
      lastError = error
      if (attempt < retries) {
        await new Promise((done) => setTimeout(done, 1500 * (attempt + 1)))
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error(String(lastError))
}

export async function fetchCityAirbnbAverage({
  city,
  boundary,
  fetchImpl = fetch,
  now = new Date(),
  pinRadiusKm = PIN_RADIUS_KM
}: {
  city: Pick<CityProfile, 'id' | 'name' | 'country' | 'coordinates' | 'details'>
  boundary: BoundaryCollection | null
  fetchImpl?: typeof fetch
  now?: Date
  pinRadiusKm?: number
}): Promise<CityAirbnbAverageResult> {
  const layers = resolveNeighborhoodLayers(city, boundary)
  const searchableLayers = layers
    .map((layer) => ({ layer, box: neighborhoodSearchBox(layer, pinRadiusKm) }))
    .filter((entry): entry is { layer: NeighborhoodLayer; box: SearchBox } => entry.box != null)

  if (!searchableLayers.length) {
    throw new Error(`No neighborhood boundaries or pins found for ${city.name}.`)
  }

  const searches: AirbnbSearchRecord[] = searchableLayers.flatMap(({ layer, box }) =>
    DATE_OFFSETS.map((offset) => {
      const checkin = checkinDate(now, offset)
      const checkout = checkoutDate(checkin)
      return {
        neighborhood: layer.neighborhood.name,
        checkin,
        checkout,
        url: buildNeighborhoodSearchUrl(layer.neighborhood.name, city.name, city.country, checkin, checkout, box)
      }
    })
  )

  const listingPrices = new Map<string, { prices: number[]; neighborhood: string }>()

  // Fetch 3 searches at a time (one neighborhood's 3 date offsets in parallel) to stay polite to Airbnb.
  const batchSize = 3
  for (let i = 0; i < searches.length; i += batchSize) {
    const batch = searches.slice(i, i + batchSize)
    const pages = await Promise.all(batch.map((search) => fetchAirbnbDataWithRetry(search.url, fetchImpl)))

    for (const data of pages) {
      const cards = collectListings(data)
      for (const card of cards) {
        const listing = normalizeListing(card)
        if (!listing) continue
        const matchedNeighborhood = pointInNeighborhoodLayers(listing.coordinates, layers, pinRadiusKm)
        if (!matchedNeighborhood) continue

        const existing = listingPrices.get(listing.id)
        if (existing) {
          existing.prices.push(listing.priceUSD)
        } else {
          listingPrices.set(listing.id, { prices: [listing.priceUSD], neighborhood: matchedNeighborhood })
        }
      }
    }

    if (i + batchSize < searches.length) {
      await new Promise((done) => setTimeout(done, 400))
    }
  }

  const neighborhoodCounts: Record<string, number> = Object.fromEntries(
    layers.map((layer) => [layer.neighborhood.name, 0])
  )
  const uniqueListingPrices: number[] = []
  for (const { prices, neighborhood } of listingPrices.values()) {
    uniqueListingPrices.push(Math.round(median(prices)))
    neighborhoodCounts[neighborhood] = (neighborhoodCounts[neighborhood] ?? 0) + 1
  }

  const trimmed = trimOutliers(uniqueListingPrices)

  if (trimmed.length < 3) {
    throw new Error(`Only found ${uniqueListingPrices.length} usable Airbnb listings within listed neighborhoods.`)
  }

  const avgMonthlyUSD = roundToNearest(mean(trimmed), 10)
  const medianMonthlyUSD = roundToNearest(median(uniqueListingPrices), 10)

  return {
    city: city.name,
    country: city.country,
    avgMonthlyUSD,
    medianMonthlyUSD,
    formattedPrice: new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(avgMonthlyUSD),
    sampleSize: uniqueListingPrices.length,
    neighborhoodCounts,
    searches,
    provider: 'Airbnb search'
  }
}
