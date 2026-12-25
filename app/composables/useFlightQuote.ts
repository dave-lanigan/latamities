import {
  buildAviasalesHref,
  nearestFlightOrigin,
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
 * Flight-cost estimate for the Flights card. Location only, fully automatic:
 * on mount we request browser geolocation, resolve it to the nearest
 * LatAmities city airport within 200 km, and fetch the cached-fare estimate
 * immediately. No manual entry, no buttons except a small refresh that
 * re-runs location + estimate. If the visitor is already in the destination
 * city, no estimate and no search link are shown.
 */
export function useFlightQuote(
  destination: Ref<CityFlightDestination | null> | ComputedRef<CityFlightDestination | null>
) {
  const originCode = useState<string>('latamities:flight-origin-code', () => '')
  const originLabel = useState<string>('latamities:flight-origin-label', () => '')

  const isLocating = ref(false)
  const isLoadingFare = ref(false)
  const statusMessage = ref('')
  const fare = ref<FlightFare | null>(null)

  const isAlreadyThere = computed(
    () =>
      !!originCode.value &&
      !!destination.value &&
      originCode.value === destination.value.iata
  )

  const affiliateHref = computed(() =>
    buildAviasalesHref({
      origin: isAlreadyThere.value ? null : originCode.value || null,
      destination: destination.value?.iata ?? null,
      departureAt: fare.value?.departureAt ?? null,
      ticketLink: fare.value?.ticketLink ?? null
    })
  )

  const lookupFare = async () => {
    fare.value = null
    const dest = destination.value
    if (!dest || !originCode.value || isAlreadyThere.value) return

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

  const refresh = async () => {
    if (!import.meta.client || !navigator.geolocation) {
      statusMessage.value = 'Location is not available in this browser.'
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
        originCode.value = ''
        originLabel.value = ''
        fare.value = null
        statusMessage.value = "You're not near one of our cities, so no flight estimate."
        return
      }
      originCode.value = nearest.iata
      originLabel.value = nearest.label
      await lookupFare()
    } catch {
      statusMessage.value = 'Location permission was denied, so no flight estimate.'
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
    void refresh()
  })

  return {
    originCode,
    originLabel,
    isLocating,
    isLoadingFare,
    isAlreadyThere,
    statusMessage,
    fare,
    affiliateHref,
    refresh
  }
}
