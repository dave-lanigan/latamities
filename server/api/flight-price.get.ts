// Cheapest cached one-way fare origin -> destination departing two weeks
// from today (defaultFlightDate), from the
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
  defaultFlightDate,
  formatFlightPrice,
  isIataCode,
  normalizeIata,
  parseCheapestCachedFare
} from '~~/data/flight-cost'

const PRICES_FOR_DATES_ENDPOINT =
  'https://api.travelpayouts.com/aviasales/v3/prices_for_dates'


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
    return { available: false, reason: 'not_configured', origin, destination, departureDate: defaultFlightDate(), fare: null }
  }

  if (origin === destination) {
    return { available: false, reason: 'same_origin_destination', origin, destination, departureDate: defaultFlightDate(), fare: null }
  }

  const departureDate = defaultFlightDate()
  const payloads = await Promise.all(
    [departureDate].map(async (date) => {
      const url = new URL(PRICES_FOR_DATES_ENDPOINT)
      url.searchParams.set('origin', origin)
      url.searchParams.set('destination', destination)
      url.searchParams.set('departure_at', date)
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

  const fare = parseCheapestCachedFare(payloads.filter(Boolean), new Date(), departureDate)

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
      departureDate,
      fare: null
    }
  }

  return {
    available: true,
    reason: null,
    origin,
    destination,
    departureDate,
    fare: {
      ...fare,
      formattedPrice: formatFlightPrice(fare.priceUsd)
    }
  }
})
