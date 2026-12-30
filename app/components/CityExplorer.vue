<script setup lang="ts">
import AppLogo from '~/components/brand/AppLogo.vue'
import CityProfileTemplate from '~/components/city/CityProfileTemplate.vue'
import CityPreviewBubble from '~/components/explorer/CityPreviewBubble.vue'
import CountriesDrawer from '~/components/explorer/CountriesDrawer.vue'
import ExplorerControls from '~/components/explorer/ExplorerControls.vue'
import { useCityViewModel } from '~/composables/useCityViewModel'
import { useSiteUrl } from '~/composables/useSiteUrl'
import { useUnits } from '~/composables/useUnits'
import { placeCityLabels, type LabelPlacement } from '~/lib/city-label-layout'
import cityProfiles, { type CityProfile } from '~~/data/city-profiles'

const props = defineProps<{ initialCitySlug?: string }>()

const MAP_ID = 'main'
const STACKED_MARKER_RADIUS_PX = 32
const mapOptions = {
  style: 'mapbox://styles/mapbox/light-v11',
  center: [-75, -12] as [number, number],
  zoom: 3
}

const initialCity = props.initialCitySlug
  ? cityProfiles.find((city) => city.id === props.initialCitySlug) ?? null
  : null

const selectedCity = ref<CityProfile | null>(initialCity)
const selectedCityVm = useCityViewModel(selectedCity)
const isPanelOpen = ref(Boolean(initialCity))
const bubblePixelPos = ref<{ x: number; y: number } | null>(null)
const stackedNeighbours = ref<CityProfile[]>([])
const bubbleRef = ref<{ getHeight: () => number } | null>(null)
const isMobile = ref(false)

const { minNiceWeatherDays, minPopulationM, cityPerfectWeatherDays, cityMatchesAirbnbPrice } = useUnits()

const checkMobile = () => {
  isMobile.value = window.innerWidth < 640
}

onMounted(() => {
  checkMobile()
  window.addEventListener('resize', checkMobile)
})
onUnmounted(() => window.removeEventListener('resize', checkMobile))

let _map: any = null

const stackedMarkerGroup = (city: CityProfile): CityProfile[] => {
  if (!_map) return [city]
  const origin = _map.project(city.coordinates as [number, number])
  return cityProfiles
    .filter((candidate) => {
      const point = _map.project(candidate.coordinates as [number, number])
      return Math.hypot(point.x - origin.x, point.y - origin.y) <= STACKED_MARKER_RADIUS_PX
    })
    .sort((a, b) => a.id.localeCompare(b.id))
}

const updateBubblePos = () => {
  if (!_map || !selectedCity.value) {
    bubblePixelPos.value = null
    stackedNeighbours.value = []
    return
  }
  const selected = selectedCity.value
  const pt = _map.project(selected.coordinates as [number, number])
  bubblePixelPos.value = { x: pt.x, y: pt.y }
  stackedNeighbours.value = stackedMarkerGroup(selected).filter((c) => c.id !== selected.id)
}

const centerBubble = async () => {
  if (!_map || !selectedCity.value || isMobile.value) return

  await nextTick()
  updateBubblePos()
  await nextTick()

  const height = bubbleRef.value?.getHeight() ?? 0
  if (!height) return

  _map.easeTo({
    center: selectedCity.value.coordinates as [number, number],
    offset: [0, height / 2 + 24],
    duration: 500
  })
}

useMapbox(MAP_ID, (map) => {
  _map = map
  map.fitBounds([[-118, -56], [-32, 33]], { padding: 40, duration: 0 })
  map.on('move', updateBubblePos)
  map.on('zoom', updateBubblePos)
})

watch(selectedCity, () => nextTick(updateBubblePos))

const selectCity = (city: CityProfile) => {
  if (selectedCity.value?.id === city.id) {
    selectedCity.value = null
    isPanelOpen.value = false
    return
  }
  selectedCity.value = city
  isPanelOpen.value = false
  void centerBubble()
}

const restoreMap = () => {
  _map?.resize()
  _map?.fitBounds([[-118, -56], [-32, 33]], { padding: 40, duration: 500 })
}

const resetHome = async () => {
  selectedCity.value = null
  isPanelOpen.value = false
  bubblePixelPos.value = null
  if (useRoute().path !== '/') {
    await navigateTo('/')
    await nextTick()
  }
  restoreMap()
}

const handleMarkerClick = (city: CityProfile) => {
  const group = stackedMarkerGroup(city)
  if (group.length <= 1) {
    selectCity(city)
    return
  }
  const currentIndex = group.findIndex((c) => c.id === selectedCity.value?.id)
  if (currentIndex >= 0) {
    const next = group[(currentIndex + 1) % group.length]
    if (next) selectCity(next)
    return
  }
  selectCity(city)
}

const dismissBubble = () => {
  void resetHome()
}
const closePanel = () => {
  void resetHome()
}

const cityPopulationM = (city: CityProfile) => {
  const raw = city.snapshot.populationMetro.trim()
  if (raw.endsWith('K')) {
    const parsed = parseFloat(raw.slice(0, -1))
    return Number.isNaN(parsed) ? 0 : parsed / 1000
  }
  const parsed = parseFloat(raw.replace('M', ''))
  return Number.isNaN(parsed) ? 0 : parsed
}

const filteredCities = computed(() =>
  cityProfiles.filter((city) =>
    cityPerfectWeatherDays(city) >= minNiceWeatherDays.value &&
    cityPopulationM(city) >= minPopulationM.value &&
    cityMatchesAirbnbPrice(city)
  )
)
const filteredCityIds = computed(() => new Set(filteredCities.value.map((city) => city.id)))

watch(filteredCities, (cities) => {
  if (selectedCity.value && !cities.find((c) => c.id === selectedCity.value!.id)) {
    selectedCity.value = null
    isPanelOpen.value = false
  }
})

// Zoomed out, city labels pile up: lay labels out around their dots in priority order (selected city,
// then population) and hide the ones that don't fit; CSS reveals a hidden label on hover/focus.
const labelPlacements = ref<ReadonlyMap<string, LabelPlacement>>(new Map())
const labelWidths = new Map<string, number>()
const markerButtons = new Map<string, HTMLElement>()
let labelFrame = 0

const markerButton = (id: string) => {
  let button = markerButtons.get(id)
  if (!button?.isConnected) {
    button = document.querySelector<HTMLElement>(`.city-marker[data-city-id="${id}"]`) ?? undefined
    if (button) markerButtons.set(id, button)
  }
  return button
}

const labelWidth = (city: CityProfile) => {
  const cached = labelWidths.get(city.id)
  if (cached) return cached
  const measured = markerButton(city.id)?.querySelector<HTMLElement>('.city-marker-label')?.offsetWidth ?? 0
  if (measured) labelWidths.set(city.id, measured)
  return measured || city.name.length * 6.5
}

const layoutLabels = () => {
  labelFrame = 0
  if (!_map) return
  const bounds = _map.getBounds()
  const selectedId = selectedCity.value?.id
  const ranked = filteredCities.value
    .filter((city) => bounds?.contains(city.coordinates) ?? true)
    .sort((a, b) =>
      Number(b.id === selectedId) - Number(a.id === selectedId) ||
      cityPopulationM(b) - cityPopulationM(a) ||
      a.id.localeCompare(b.id))
  const placements = placeCityLabels(ranked.map((city) => {
    const point = _map.project(city.coordinates as [number, number])
    return { id: city.id, x: point.x, y: point.y, width: labelWidth(city) }
  }), selectedId)

  // Stack more important markers on top so a label covering a lesser city's dot is drawn over it.
  ranked.forEach((city, rank) => {
    const marker = markerButton(city.id)?.parentElement
    const zIndex = String(ranked.length - rank)
    if (marker && marker.style.zIndex !== zIndex) marker.style.zIndex = zIndex
  })

  const current = labelPlacements.value
  if (placements.size !== current.size || [...placements].some(([id, placement]) => current.get(id) !== placement)) {
    labelPlacements.value = placements
  }
}

const scheduleLabelLayout = () => {
  if (!labelFrame) labelFrame = requestAnimationFrame(layoutLabels)
}

useMapbox(MAP_ID, (map) => {
  map.on('move', scheduleLabelLayout)
  map.once('idle', scheduleLabelLayout)
  scheduleLabelLayout()
  // Widths measured before the web font loads are too narrow.
  void document.fonts?.ready.then(() => {
    labelWidths.clear()
    scheduleLabelLayout()
  })
})
watch([filteredCities, selectedCity], scheduleLabelLayout)
onUnmounted(() => {
  _map?.off('move', scheduleLabelLayout)
  cancelAnimationFrame(labelFrame)
})

if (!props.initialCitySlug) {
  const title = 'Latamities — Latin America city profiles for remote workers'
  const description = 'Map-first city profiles for remote workers in Latin America.'
  const ogImage = `${useSiteUrl().replace(/\/$/, '')}/og-image.png`
  useSeoMeta({
    title,
    description,
    ogTitle: title,
    ogDescription: description,
    ogType: 'website',
    ogUrl: 'https://www.latamities.com/',
    ogImage,
    ogImageWidth: 1200,
    ogImageHeight: 630,
    ogImageAlt: 'LatAmities: map-first city guides for remote workers in Latin America',
    twitterCard: 'summary_large_image',
    twitterImage: ogImage
  })
  useHead({
    link: [
      { rel: 'canonical', href: 'https://www.latamities.com/' }
    ]
  })
}
</script>

<template>
  <div class="fixed inset-0">
    <h1 v-if="!initialCitySlug" class="sr-only">Latamities — Latin America city profiles for remote workers</h1>
    <!-- Title – top left -->
    <div v-show="!isMobile || !selectedCity" class="absolute left-4 top-4 z-40 select-none">
      <button
        type="button"
        aria-label="LatAmities home"
        class="flex cursor-pointer items-center rounded-2xl bg-white/80 px-4 py-2 shadow-[0_4px_20px_rgba(15,23,42,0.15)] backdrop-blur"
        @click="resetHome"
      >
        <AppLogo :mark-height="27" :text-height="17" />
      </button>
    </div>

    <!-- Top-right info & filter controls -->
    <ExplorerControls
      v-if="!isPanelOpen && (!isMobile || !selectedCity)"
      :filtered-count="filteredCities.length"
      :total-count="cityProfiles.length"
    />

    <!-- Map -->
    <MapboxMap :map-id="MAP_ID" :options="mapOptions" style="width: 100%; height: 100%;">
      <MapboxDefaultMarker
        v-for="city in cityProfiles"
        :key="city.id"
        :marker-id="`marker-${city.id}`"
        :lnglat="city.coordinates"
      >
        <template #marker>
          <button
            v-show="filteredCityIds.has(city.id)"
            type="button"
            class="city-marker"
            :data-city-id="city.id"
            :data-active="selectedCity?.id === city.id ? 'true' : 'false'"
            :data-label-placement="labelPlacements.get(city.id) ?? 'right'"
            :aria-label="`Show ${city.name}`"
            @click="handleMarkerClick(city)"
          >
            <span class="city-marker-dot" />
            <span class="city-marker-label">{{ city.name }}</span>
          </button>
        </template>
      </MapboxDefaultMarker>
    </MapboxMap>

    <!-- Floating preview bubble -->
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="scale-95 opacity-0"
      enter-to-class="scale-100 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="scale-100 opacity-100"
      leave-to-class="scale-95 opacity-0"
    >
      <CityPreviewBubble
        v-if="selectedCity && !isPanelOpen && (isMobile || bubblePixelPos)"
        ref="bubbleRef"
        :city="selectedCity"
        :is-mobile="isMobile"
        :pixel-pos="bubblePixelPos"
        :stacked-neighbours="stackedNeighbours"
        @dismiss="dismissBubble"
      />
    </Transition>

    <!-- City profile template slide-over -->
    <Transition
      enter-active-class="transition-transform duration-300 ease-out"
      enter-from-class="translate-x-full"
      enter-to-class="translate-x-0"
      leave-active-class="transition-transform duration-200 ease-in"
      leave-from-class="translate-x-0"
      leave-to-class="translate-x-full"
    >
      <CityProfileTemplate
        v-if="isPanelOpen && selectedCityVm"
        :vm="selectedCityVm"
        @close="closePanel"
      />
    </Transition>

    <!-- Bottom floating countries widget -->
    <CountriesDrawer v-show="!isMobile || (!selectedCity && !isPanelOpen)" />
  </div>
</template>
