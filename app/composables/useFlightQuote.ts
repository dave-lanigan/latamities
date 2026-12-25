import {
  buildAviasalesHref,
  flightOriginOptions,
  nearestFlightOrigin,
  resolveOriginInput,
  type CachedFare
} from '~~/data/flight-cost'
import type { CityFlightDestination } from '~~/data/city-view-model'

export interface FlightFare extends CachedFare {
  formattedPrice: string
}

interface FlightPriceResponse {
  available: boolean
  reason: string | null
  fare: FlightFare | null
}

/**
 * Flight-cost estimate for the Flights card.
 *
 * Origin resolution, in order of honesty:
 * 1. Manual entry — a LatAmities city name or any 3-letter IATA code
 *    (e.g. JFK), so visitors anywhere can get an estimate.
 * 2. "Use my location" — browser geolocation (only on button press, never
 *    auto-prompted on page load), resolved to the nearest LatAmities city
 *    airport within 200 km. Further away than that we do not guess an
 *    origin; the visitor is asked to type one instead.
 *
 * Prices are cached Aviasales fares via /api/flight-price. When no cached
 * fare exists (or the server token is not configured yet) `fare` stays
 * null, no price is shown, and the Aviasales affiliate link still works.
 */
export function useFlightQuote(
  destination: Ref<CityFlightDestination | null> | ComputedRef<CityFlightDestination | null>
) {
  const originCode = useState<string>('latamities:flight-origin-code', () => '')
  const originLabel = useState<string>('latamities:flight-origin-label', () => '')

  const originInput = ref('')
  const isLocating = ref(false)
  const isLoadingFare = ref(false)
  const statusMessage = ref('')
  const fare = ref<FlightFare | null>(null)

  const affiliateHref = computed(() =>
    buildAviasalesHref({
      origin: originCode.value || null,
      destination: destination.value?.iata ?? null,
      departureAt: fare.value?.departureAt ?? null,
      ticketLink: fare.value?.ticketLink ?? null
    })
  )

  const lookupFare = async () => {
    fare.value = null
    const dest = destination.value
    if (!dest || !originCode.value) return

    if (originCode.value === dest.iata) {
      statusMessage.value = `You're already in ${dest.label} — pick a different departure city to see a flight estimate.`
      return
    }

    isLoadingFare.value = true
    statusMessage.value = ''
    try {
      const response = await $fetch<FlightPriceResponse>('/api/flight-price', {
        query: { origin: originCode.value, destination: dest.iata }
      })
      if (response.available && response.fare) {
        fare.value = response.fare
      } else if (response.reason === 'not_configured') {
        statusMessage.value =
          'Live price estimates are not switched on yet — search this route on Aviasales below.'
      } else {
        statusMessage.value =
          'No recent cached fare for this route — search live prices on Aviasales below.'
      }
    } catch {
      statusMessage.value =
        'Price estimate unavailable right now — search live prices on Aviasales below.'
    } finally {
      isLoadingFare.value = false
    }
  }

  const setOrigin = (iata: string, label: string) => {
    originCode.value = iata
    originLabel.value = label
    originInput.value = label === iata ? iata : `${label} (${iata})`
    void lookupFare()
  }

  const submitOriginInput = () => {
    const resolved = resolveOriginInput(originInput.value)
    if (!resolved) {
      statusMessage.value =
        'Enter a departure city from the list, or any 3-letter airport code (e.g. JFK).'
      return
    }
    setOrigin(resolved.iata, resolved.label)
  }

  const useMyLocation = async () => {
    if (!import.meta.client || !navigator.geolocation) {
      statusMessage.value =
        'Geolocation is not available in this browser — type your departure city instead.'
      return
    }

    isLocating.value = true
    statusMessage.value = ''
    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 1000 * 60 * 30
        })
      })

      const nearest = nearestFlightOrigin(
        position.coords.latitude,
        position.coords.longitude
      )
      if (!nearest) {
        statusMessage.value =
          "You're not near one of our cities, so we won't guess your airport — type your departure city or airport code instead."
        return
      }
      setOrigin(nearest.iata, nearest.label)
    } catch {
      statusMessage.value =
        'Location permission was denied — type your departure city or airport code instead.'
    } finally {
      isLocating.value = false
    }
  }

  watch(
    () => destination.value?.iata,
    () => {
      fare.value = null
      statusMessage.value = ''
      if (originCode.value) void lookupFare()
    }
  )

  onMounted(() => {
    if (originCode.value) {
      originInput.value =
        originLabel.value && originLabel.value !== originCode.value
          ? `${originLabel.value} (${originCode.value})`
          : originCode.value
      void lookupFare()
    }
  })

  return {
    originCode,
    originLabel,
    originInput,
    originOptions: flightOriginOptions,
    isLocating,
    isLoadingFare,
    statusMessage,
    fare,
    affiliateHref,
    submitOriginInput,
    useMyLocation
  }
}
