// Cheapest cached one-way fare origin -> destination from the
// Travelpayouts / Aviasales Data API (`prices_for_dates`): prices found by
// Aviasales users in the last 48 hours, not a live quote. Docs:
// https://support.travelpayouts.com/hc/en-us/articles/203956163-Aviasales-Data-API
//
// The API token comes from the server-only TRAVELPAYOUTS_API_TOKEN env var
// (runtimeConfig.travelpayoutsApiToken — never NUXT_PUBLIC_). When it is
// unset, or the route has no cached fare, this returns
// `{ available: false, reason }` with HTTP 200 so the flight card degrades
// cleanly (no price shown, affiliate link still works) instead of erroring.
import {
  formatFlightPrice,
  isIataCode,
  normalizeIata,
  parseCheapestCachedFare
} from '~~/data/flight-cost'

const PRICES_FOR_DATES_ENDPOINT =
  'https://api.travelpayouts.com/aviasales/v3/prices_for_dates'

/** Current month plus the next two, as YYYY-MM (UTC). */
const upcomingMonths = (now = new Date()): string[] =>
  [0, 1, 2].map((offset) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1))
    return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}`
  })

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const origin = normalizeIata(query.origin)
  const destination = normalizeIata(query.destination)

  if (!isIataCode(origin) || !isIataCode(destination)) {
    throw createError({
      statusCode: 400,
      statusMessage: 'Origin and destination must be three-letter IATA codes.'
    })
  }

  const config = useRuntimeConfig(event)
  const token = String(config.travelpayoutsApiToken || '').trim()

  if (!token) {
    return { available: false, reason: 'not_configured', origin, destination, fare: null }
  }

  if (origin === destination) {
    return { available: false, reason: 'same_origin_destination', origin, destination, fare: null }
  }

  const payloads = await Promise.all(
    upcomingMonths().map(async (month) => {
      const url = new URL(PRICES_FOR_DATES_ENDPOINT)
      url.searchParams.set('origin', origin)
      url.searchParams.set('destination', destination)
      url.searchParams.set('departure_at', month)
      url.searchParams.set('one_way', 'true')
      url.searchParams.set('sorting', 'price')
      url.searchParams.set('currency', 'usd')
      url.searchParams.set('market', 'us')
      url.searchParams.set('limit', '30')

      try {
        const response = await fetch(url, {
          headers: {
            'X-Access-Token': token,
            'Accept-Encoding': 'gzip, deflate'
          },
          signal: AbortSignal.timeout(8000)
        })
        if (!response.ok) return null
        return await response.json()
      } catch {
        return null
      }
    })
  )

  const fare = parseCheapestCachedFare(payloads.filter(Boolean))

  // Cached fares change slowly; let CDNs/browsers reuse this for an hour.
  setHeader(event, 'cache-control', 'public, max-age=3600')

  if (!fare) {
    return {
      available: false,
      reason: payloads.every((payload) => payload === null)
        ? 'upstream_error'
        : 'no_cached_fare',
      origin,
      destination,
      fare: null
    }
  }

  return {
    available: true,
    reason: null,
    origin,
    destination,
    fare: {
      ...fare,
      formattedPrice: formatFlightPrice(fare.priceUsd)
    }
  }
})
