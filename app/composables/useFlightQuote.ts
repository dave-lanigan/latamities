import type { CityFlightDestination } from '~~/data/city-view-model'

export interface FlightPriceQuote {
  formattedPrice: string | null
  origin: string
  destination: string
}

export function useFlightQuote(destination: Ref<CityFlightDestination | null> | ComputedRef<CityFlightDestination | null>) {
  const flightOriginCode = useState<string>('latamities:flight-origin-code', () => '')
  const flightOriginLabel = useState<string>('latamities:flight-origin-label', () => '')
  const isResolvingFlightOrigin = useState<boolean>('latamities:flight-resolving-origin', () => false)
  const hasAttemptedAutoResolve = useState<boolean>('latamities:flight-auto-resolved', () => false)

  const isLoadingFlightPrice = ref(false)
  const flightPriceError = ref('')
  const flightPriceQuote = ref<FlightPriceQuote | null>(null)

  const lookupFlightPrice = async () => {
    const origin = flightOriginCode.value.trim().toUpperCase()
    const dest = destination.value

    flightPriceError.value = ''
    flightPriceQuote.value = null

    if (!dest) {
      flightPriceError.value = 'No destination airport code is mapped for this city yet.'
      return
    }

    if (!/^[A-Z]{3}$/.test(origin)) {
      flightPriceError.value = 'Current location has not resolved to a nearby airport yet.'
      return
    }

    isLoadingFlightPrice.value = true
    try {
      const response = await $fetch<FlightPriceQuote>('/api/flight-price', {
        query: { origin, destination: dest.iata }
      })

      if (!response.formattedPrice) {
        flightPriceError.value = 'Skyscanner did not return a price for this route yet.'
        return
      }

      flightPriceQuote.value = response
    } catch (error) {
      flightPriceError.value = error instanceof Error ? error.message : 'Unable to fetch a flight price right now.'
    } finally {
      isLoadingFlightPrice.value = false
    }
  }

  const resolveFlightOriginFromLocation = async () => {
    if (!import.meta.client || !navigator.geolocation) {
      flightPriceError.value = 'Geolocation is not available in this browser.'
      return
    }

    isResolvingFlightOrigin.value = true
    flightPriceError.value = ''

    try {
      const position = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, {
          enableHighAccuracy: false,
          timeout: 10000,
          maximumAge: 1000 * 60 * 30
        })
      })

      const response = await $fetch<{ iata: string; name: string }>('/api/flight-origin', {
        query: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude
        }
      })

      flightOriginCode.value = response.iata
      flightOriginLabel.value = response.name
    } catch (error) {
      flightOriginCode.value = ''
      flightOriginLabel.value = ''
      flightPriceError.value = error instanceof Error
        ? error.message
        : 'Location permission was denied or the nearest airport could not be resolved.'
    } finally {
      isResolvingFlightOrigin.value = false
    }
  }

  watch(
    () => destination.value?.iata,
    () => {
      flightPriceError.value = ''
      flightPriceQuote.value = null
      if (flightOriginCode.value && destination.value) {
        void lookupFlightPrice()
      }
    }
  )

  watch(flightOriginCode, (origin) => {
    if (origin && destination.value) {
      void lookupFlightPrice()
    }
  })

  onMounted(() => {
    if (!hasAttemptedAutoResolve.value) {
      hasAttemptedAutoResolve.value = true
      void resolveFlightOriginFromLocation()
    } else if (flightOriginCode.value && destination.value) {
      void lookupFlightPrice()
    }
  })

  return {
    flightOriginCode,
    flightOriginLabel,
    isResolvingFlightOrigin,
    isLoadingFlightPrice,
    flightPriceError,
    flightPriceQuote,
    resolveFlightOriginFromLocation,
    lookupFlightPrice
  }
}
