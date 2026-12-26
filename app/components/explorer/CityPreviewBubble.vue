<script setup lang="ts">
import { ArrowRight, X } from 'lucide-vue-next'
import Badge from '~/components/ui/Badge.vue'
import Card from '~/components/ui/Card.vue'
import CardContent from '~/components/ui/CardContent.vue'
import CardDescription from '~/components/ui/CardDescription.vue'
import CardHeader from '~/components/ui/CardHeader.vue'
import CardTitle from '~/components/ui/CardTitle.vue'
import { formatHousingPrice, getCityIndicators } from '~/composables/useCityIndicators'
import { tempColor, useUnits } from '~/composables/useUnits'
import type { CityProfile } from '~~/data/city-profiles'
import { housingTiers } from '~~/data/housing-snapshots'

const props = defineProps<{
  city: CityProfile
  isMobile: boolean
  pixelPos: { x: number; y: number } | null
  stackedNeighbours: CityProfile[]
}>()

const emit = defineEmits<{
  dismiss: []
}>()

const cardEl = ref<HTMLElement | null>(null)
const hoveredTemp = ref<{ month: string; f: number } | null>(null)
const hoveredRain = ref<{ month: string; mm: number } | null>(null)
const currentMonthIndex = new Date().getMonth()

const {
  unitSystem,
  displayTemperature,
  unitTemperatureLabel,
  perfectWeatherRangeLabel,
  getClimateSummary
} = useUnits()

const indicators = computed(() => getCityIndicators(props.city))
const climate = computed(() => getClimateSummary(props.city))
const airbnbPrice = computed(() => housingTiers.get(props.city.id))
const maxRain = computed(() => Math.max(...climate.value.rainfallByMonth.map((r) => r.value), 1))

defineExpose({
  getHeight: () => cardEl.value?.getBoundingClientRect().height ?? 0
})
</script>

<template>
  <div
    :class="isMobile
      ? 'fixed inset-0 z-50 flex items-center justify-center p-4 pt-20'
      : 'pointer-events-none absolute z-50 px-3'"
    :style="!isMobile && pixelPos ? {
      left: `${pixelPos.x}px`,
      top: `${pixelPos.y}px`,
      transform: 'translate(-50%, calc(-100% - 1.5rem))'
    } : {}"
  >
    <div v-if="isMobile" class="absolute inset-0" @click="emit('dismiss')" />

    <!-- Mobile height is capped by the overlay, not vh: on phones vh ignores the visible browser toolbar, pushing the card's bottom off-screen. -->
    <div ref="cardEl" :class="isMobile ? 'relative z-10 flex max-h-full w-full max-w-sm flex-col' : ''">
      <Card :class="`shadow-[0_20px_50px_rgba(15,23,42,0.28)] ${isMobile ? 'pointer-events-auto min-h-0 overflow-y-auto overscroll-contain w-full bg-slate-200 backdrop-blur-none' : 'pointer-events-auto w-[min(22rem,calc(100vw-2rem))]'}`">
        <CardHeader class="gap-2 pb-3">
          <div class="flex items-start justify-between gap-3">
            <div>
              <CardTitle class="text-xl">{{ city.name }}</CardTitle>
              <Badge variant="secondary" class="mt-1.5">{{ city.country }}</Badge>
            </div>
            <button
              type="button"
              class="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:text-slate-900"
              aria-label="Dismiss"
              @click="emit('dismiss')"
            >
              <X class="h-3.5 w-3.5" />
            </button>
          </div>
          <CardDescription class="text-sm leading-5">{{ city.details.tagline }}</CardDescription>
          <div v-if="indicators.cheapHousing || indicators.fastInternet || indicators.eliteDining" class="flex flex-wrap gap-1.5">
            <Badge v-if="indicators.cheapHousing" variant="secondary" class="bg-emerald-50 text-emerald-700">Cheap housing</Badge>
            <Badge v-if="indicators.fastInternet" variant="secondary" class="bg-sky-50 text-sky-700">Fast internet</Badge>
            <Badge v-if="indicators.eliteDining" variant="secondary" class="bg-rose-50 text-rose-700">Elite dining</Badge>
          </div>
          <p v-if="stackedNeighbours.length" class="text-[11px] leading-4 text-slate-500">
            Also at this spot: {{ stackedNeighbours.map(c => c.name).join(', ') }}. Click the marker again to cycle through.
          </p>
        </CardHeader>

        <CardContent class="space-y-3 pb-4">
          <div class="grid grid-cols-2 gap-1.5">
            <div class="rounded-xl bg-sand-50 p-2.5 text-center">
              <p class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Population</p>
              <p class="mt-1 text-base font-extrabold text-slate-900">{{ city.snapshot.populationMetro }}</p>
              <p class="text-[10px] text-slate-400">metro</p>
            </div>
            <div class="rounded-xl bg-sand-50 p-2.5 text-center">
              <p class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Download</p>
              <p class="mt-1 text-base font-extrabold text-slate-900">{{ city.snapshot.internet.downloadMbps }}</p>
              <p class="text-[10px] text-slate-400">Mbps</p>
            </div>
            <div class="rounded-xl bg-sand-50 p-2.5 text-center">
              <p class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Avg temp</p>
              <p class="mt-1 text-base font-extrabold text-slate-900">
                {{ unitSystem === 'imperial' ? climate.avgTempF : Math.round(climate.avgTempC) }}{{ unitTemperatureLabel }}
              </p>
              <p class="text-[10px] text-slate-400">&nbsp;</p>
            </div>
            <div class="rounded-xl bg-sand-50 p-2.5 text-center">
              <p class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Altitude</p>
              <p class="mt-1 text-base font-extrabold text-slate-900">
                {{ unitSystem === 'imperial' ? Math.round(city.snapshot.altitudeM * 3.28084) : Math.round(city.snapshot.altitudeM) }}
              </p>
              <p class="text-[10px] text-slate-400">{{ unitSystem === 'imperial' ? 'ft' : 'm' }}</p>
            </div>
            <div class="col-span-2 rounded-xl bg-sand-50 p-2.5 text-center">
              <p class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Perfect weather days</p>
              <p class="mt-1 text-base font-extrabold text-slate-900">{{ climate.perfectWeatherDays }}</p>
              <p class="text-[10px] text-slate-400">{{ perfectWeatherRangeLabel }} per year</p>
            </div>
            <div class="col-span-2 rounded-xl bg-emerald-50 p-2.5">
              <div class="flex items-center justify-between">
                <div>
                  <p class="text-[10px] font-bold uppercase tracking-wide text-emerald-600">Airbnb median</p>
                  <p class="mt-1 text-base font-extrabold text-slate-900">{{ airbnbPrice ? formatHousingPrice(airbnbPrice.medianMonthlyUSD) : 'No snapshot' }}</p>
                  <p class="text-[10px] text-slate-400">Studio or 1-bed, 30 nights</p>
                </div>
                <div class="text-right">
                  <p class="text-[10px] font-bold uppercase tracking-wide text-lagoon-600">This month</p>
                  <p class="mt-1 text-base font-extrabold text-slate-900">
                    {{ climate.temperatureByMonth[currentMonthIndex] ? displayTemperature(climate.temperatureByMonth[currentMonthIndex].value) : '–' }}{{ unitTemperatureLabel }}
                  </p>
                  <p class="text-[10px] text-slate-400">{{ climate.rainfallByMonth[currentMonthIndex]?.value ?? '–' }}mm rain</p>
                </div>
              </div>
            </div>
          </div>

          <!-- Temperature bar -->
          <div>
            <p class="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">Avg temperature</p>
            <div class="flex gap-px">
              <div
                v-for="(d, i) in climate.temperatureByMonth"
                :key="d.month"
                class="group relative flex-1 cursor-default rounded-sm"
                style="height: 28px"
                :style="{ backgroundColor: tempColor(d.value), outline: i === currentMonthIndex ? '2px solid #0f766e' : 'none', outlineOffset: '1px' }"
                @mouseenter="hoveredTemp = { month: d.month, f: Math.round((d.value * 9) / 5 + 32) }"
                @mouseleave="hoveredTemp = null"
              >
                <div
                  v-if="hoveredTemp?.month === d.month"
                  class="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1 -translate-x-1/2 whitespace-nowrap rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow"
                >{{ d.month }} {{ displayTemperature(d.value) }}{{ unitTemperatureLabel }}</div>
              </div>
            </div>
            <div class="mt-0.5 flex justify-between px-px">
              <span class="text-[9px] text-slate-400">J</span>
              <span class="text-[9px] text-slate-400">J</span>
              <span class="text-[9px] text-slate-400">D</span>
            </div>
          </div>

          <!-- Rainfall bar -->
          <div>
            <p class="mb-1 text-[10px] font-bold uppercase tracking-wide text-slate-400">Avg rainfall</p>
            <div class="flex items-end gap-px" style="height: 32px">
              <div
                v-for="(d, i) in climate.rainfallByMonth"
                :key="d.month"
                class="group relative flex-1 cursor-default rounded-sm"
                :class="i === currentMonthIndex ? 'bg-lagoon-500' : 'bg-blue-400'"
                :style="{ height: `${Math.round((d.value / maxRain) * 100)}%`, minHeight: '2px', outline: i === currentMonthIndex ? '2px solid #0f766e' : 'none', outlineOffset: '1px' }"
                @mouseenter="hoveredRain = { month: d.month, mm: d.value }"
                @mouseleave="hoveredRain = null"
              >
                <div
                  v-if="hoveredRain?.month === d.month"
                  class="pointer-events-none absolute bottom-full left-1/2 z-50 mb-1 -translate-x-1/2 whitespace-nowrap rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-semibold text-white shadow"
                >{{ d.month }} {{ d.value }}mm</div>
              </div>
            </div>
            <div class="mt-0.5 flex justify-between px-px">
              <span class="text-[9px] text-slate-400">J</span>
              <span class="text-[9px] text-slate-400">J</span>
              <span class="text-[9px] text-slate-400">D</span>
            </div>
          </div>

          <NuxtLink
            :to="`/city/${city.id}`"
            class="inline-flex h-9 w-full items-center justify-center gap-2 rounded-full bg-primary px-3.5 text-xs font-bold text-primary-foreground shadow-sm transition-colors hover:bg-lagoon-600"
          >
            Full profile
            <ArrowRight class="h-3.5 w-3.5" />
          </NuxtLink>
        </CardContent>
      </Card>
      <div v-if="!isMobile" class="mx-auto h-3 w-3 rotate-45 border-b border-r border-white/50 bg-white shadow-[3px_3px_8px_rgba(15,23,42,0.08)]" />
    </div>
  </div>
</template>
