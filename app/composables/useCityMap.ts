export interface CityMapOverlay {
  label: string
  color: string
  coordinates: [number, number]
  x: number
  y: number
}

export interface CityMapNeighborhood {
  label: string
  name: string
  category: string
  color: string
  display: 'boundary' | 'pin' | 'none'
}

export interface CityMapResponse {
  image: string
  width: number
  height: number
  markers: CityMapOverlay[]
  neighborhoods: CityMapNeighborhood[]
  attribution?: string[]
}

export const NEIGHBORHOOD_CATEGORY_COLORS: Record<string, string> = {
  Tourist: '#f59e0b',
  Residential: '#0f766e',
  Hip: '#f43f5e'
}

export const displayMapLabel = (label: string) => label.split(':').pop()?.trim() ?? label

export const neighborhoodColor = (label: string) => {
  const category = label.split(':')[0]
  return category ? NEIGHBORHOOD_CATEGORY_COLORS[category] : undefined
}

export function useCityMap(cityId: Ref<string | null> | ComputedRef<string | null>) {
  const cityMap = ref<CityMapResponse | null>(null)
  const selectedMapOverlayLabel = ref<string | null>(null)
  let requestId = 0

  const loadCityMap = async () => {
    const id = cityId.value
    if (!id) {
      cityMap.value = null
      return
    }

    const currentRequest = ++requestId
    try {
      const response = await $fetch<CityMapResponse>('/api/city-map', {
        query: { city: id, width: 720, height: 360 }
      })
      if (currentRequest === requestId) {
        cityMap.value = response
      }
    } catch {
      if (currentRequest === requestId) {
        cityMap.value = null
      }
    }
  }

  watch(cityId, () => {
    selectedMapOverlayLabel.value = null
    if (import.meta.client) void loadCityMap()
  })

  onMounted(() => {
    if (cityId.value) void loadCityMap()
  })

  return {
    cityMap,
    selectedMapOverlayLabel,
    displayMapLabel,
    neighborhoodColor
  }
}
