// Flight-cost estimate card: Travelpayouts / Aviasales cached prices +
// affiliate purchase link. Pure module (no Nuxt imports) so it can be unit
// tested with `bun test data/flight-cost.test.ts` and shared by the client
// composable and the server route.
//
// Price source: Aviasales Data API `prices_for_dates` — cached prices from
// Aviasales user searches in the last 48 hours, NOT live quotes. Docs:
// https://support.travelpayouts.com/hc/en-us/articles/203956163-Aviasales-Data-API
// Affiliate link format:
// https://support.travelpayouts.com/hc/en-us/articles/5711895629714-Aviasales-affiliate-links
//
// The partner marker is public (it appears in every affiliate URL); the API
// token is not — it lives only in the server-only TRAVELPAYOUTS_API_TOKEN
// env var and is never referenced here.
import { citySections } from './sections'

export const TRAVELPAYOUTS_MARKER = '829327'

const AVIASALES_BASE = 'https://www.aviasales.com'

export const isIataCode = (value: string): boolean => /^[A-Z]{3}$/.test(value)

export const normalizeIata = (value: unknown): string =>
  String(value || '').trim().toUpperCase()

export interface FlightOriginOption {
  /** City name as shown in the origin picker, e.g. "Lima". */
  label: string
  /** IATA city/airport code from data/sections/airports.json. */
  iata: string
  latitude: number
  longitude: number
}

/**
 * Every LatAmities city that has an IATA code, with its map coordinates.
 * Used for the manual origin picker and for resolving browser geolocation
 * to a nearby departure airport. Cities without scheduled commercial
 * flights (Santo Domingo, Ecuador) have no code and are excluded.
 */
export const flightOriginOptions: FlightOriginOption[] = citySections.core
  .flatMap((city) => {
    const iata = citySections.airports[city.id]?.iata
    if (!iata || !isIataCode(iata)) return []
    const [longitude, latitude] = city.coordinates
    return [{ label: city.name, iata, latitude, longitude }]
  })
  .sort((a, b) => a.label.localeCompare(b.label))

const haversineKm = (
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number }
): number => {
  const toRad = (deg: number) => (deg * Math.PI) / 180
  const dLat = toRad(b.latitude - a.latitude)
  const dLng = toRad(b.longitude - a.longitude)
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLng / 2) ** 2
  return 6371 * 2 * Math.asin(Math.sqrt(h))
}

/**
 * Nearest LatAmities city airport to a geolocation fix, or null when the
 * visitor is not genuinely near one of our cities (e.g. in the US/Europe).
 * Returning null is deliberate: guessing a far-away origin would produce a
 * misleading price, so the card falls back to manual origin entry instead.
 */
export const nearestFlightOrigin = (
  latitude: number,
  longitude: number,
  maxDistanceKm = 200,
  options: FlightOriginOption[] = flightOriginOptions
): (FlightOriginOption & { distanceKm: number }) | null => {
  let best: (FlightOriginOption & { distanceKm: number }) | null = null
  for (const option of options) {
    const distanceKm = haversineKm({ latitude, longitude }, option)
    if (distanceKm <= maxDistanceKm && (!best || distanceKm < best.distanceKm)) {
      best = { ...option, distanceKm }
    }
  }
  return best
}

/**
 * Resolve free-text origin input to an IATA code: a LatAmities city name
 * ("Lima", "lima (LIM)"), or any bare 3-letter IATA code ("JFK") so
 * visitors outside Latin America can still get an estimate.
 */
export const resolveOriginInput = (
  input: string,
  options: FlightOriginOption[] = flightOriginOptions
): { iata: string; label: string } | null => {
  const trimmed = input.trim()
  if (!trimmed) return null

  const byName = options.find(
    (option) => option.label.toLowerCase() === trimmed.toLowerCase()
  )
  if (byName) return { iata: byName.iata, label: byName.label }

  const parenthesized = trimmed.match(/\(([A-Za-z]{3})\)\s*$/)
  const code = normalizeIata(parenthesized ? parenthesized[1] : trimmed)
  if (!isIataCode(code)) return null

  const byCode = options.find((option) => option.iata === code)
  return { iata: code, label: byCode?.label ?? code }
}

export interface CachedFare {
  priceUsd: number
  /** ISO departure datetime of the cached fare. */
  departureAt: string
  transfers: number | null
  airline: string | null
  /** Relative Aviasales ticket link from the API (`/search/...`), if any. */
  ticketLink: string | null
}

interface PricesForDatesEntry {
  price?: unknown
  departure_at?: unknown
  transfers?: unknown
  airline?: unknown
  link?: unknown
}

/**
 * Pick the cheapest cached fare departing on `targetDate` (YYYY-MM-DD, UTC)
 * out of one or more `prices_for_dates` payloads. Defaults to two weeks
 * out. Returns null when no fare departs that date — the card then shows
 * no price rather than a fare for some other date.
 */
export const parseCheapestCachedFare = (
  payloads: unknown[],
  now: Date = new Date(),
  targetDate: string = defaultFlightDate(now)
): CachedFare | null => {
  let best: CachedFare | null = null

  for (const payload of payloads) {
    const data = (payload as { data?: unknown })?.data
    if (!Array.isArray(data)) continue

    for (const entry of data as PricesForDatesEntry[]) {
      const price = typeof entry.price === 'number' ? entry.price : Number(entry.price)
      const departureAt = typeof entry.departure_at === 'string' ? entry.departure_at : ''
      const departureTime = Date.parse(departureAt)
      if (!Number.isFinite(price) || price <= 0) continue
      if (!Number.isFinite(departureTime) || departureTime < now.getTime()) continue
      if (new Date(departureTime).toISOString().slice(0, 10) !== targetDate) continue
      if (best && price >= best.priceUsd) continue

      best = {
        priceUsd: price,
        departureAt,
        transfers: typeof entry.transfers === 'number' ? entry.transfers : null,
        airline: typeof entry.airline === 'string' && entry.airline ? entry.airline : null,
        ticketLink:
          typeof entry.link === 'string' && entry.link.startsWith('/search/')
            ? entry.link
            : null
      }
    }
  }

  return best
}

export const FLIGHT_DATE_OFFSET_DAYS = 14

/** Default flight date: 14 days from today (UTC), as YYYY-MM-DD. */
export const defaultFlightDate = (now: Date = new Date()): string => {
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() + FLIGHT_DATE_OFFSET_DAYS))
  return date.toISOString().slice(0, 10)
}

export const formatFlightPrice = (priceUsd: number): string =>
  new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0
  }).format(priceUsd)

const withMarker = (url: string): string => {
  const separator = url.includes('?') ? '&' : '?'
  return `${url}${separator}marker=${TRAVELPAYOUTS_MARKER}&sub_id=latamities-flight-card`
}

/**
 * Aviasales affiliate link for the card, best available form:
 * 1. Exact cached ticket (`link` from the API) when we have a fare.
 * 2. Search-results page for origin -> destination on the fare's date.
 * 3. Pre-filled search form for origin -> destination (visitor picks dates).
 * 4. No origin known yet (geolocation denied / not near a LatAmities
 *    city): dated destination segment `params=DDMM<DEST>1`, so the
 *    button still deep-links toward this city ~2 weeks out instead of
 *    dumping the visitor on the generic Aviasales homepage. The
 *    documented params grammar is [origin][DDMM][destination]; with
 *    the origin omitted Aviasales pre-fills destination + date and
 *    lets the visitor add their departure city.
 * 5. Plain Aviasales homepage with marker only when neither origin
 *    nor a dated destination is known.
 * One adult, economy, per the documented params format.
 */
export const buildAviasalesHref = (input: {
  origin?: string | null
  destination?: string | null
  departureAt?: string | null
  ticketLink?: string | null
}): string => {
  const origin = normalizeIata(input.origin)
  const destination = normalizeIata(input.destination)

  if (input.ticketLink && input.ticketLink.startsWith('/search/')) {
    return withMarker(`${AVIASALES_BASE}${input.ticketLink}`)
  }

  if (isIataCode(origin) && isIataCode(destination)) {
    const departure = input.departureAt ? new Date(input.departureAt) : null
    if (departure && Number.isFinite(departure.getTime())) {
      const dd = String(departure.getUTCDate()).padStart(2, '0')
      const mm = String(departure.getUTCMonth() + 1).padStart(2, '0')
      return withMarker(`${AVIASALES_BASE}/search/${origin}${dd}${mm}${destination}1`)
    }
    return withMarker(`${AVIASALES_BASE}/?params=${origin}${destination}1`)
  }

  if (isIataCode(destination)) {
    const departure = input.departureAt ? new Date(input.departureAt) : null
    if (departure && Number.isFinite(departure.getTime())) {
      const dd = String(departure.getUTCDate()).padStart(2, '0')
      const mm = String(departure.getUTCMonth() + 1).padStart(2, '0')
      return withMarker(`${AVIASALES_BASE}/?params=${dd}${mm}${destination}1`)
    }
  }

  return withMarker(`${AVIASALES_BASE}/`)
}
