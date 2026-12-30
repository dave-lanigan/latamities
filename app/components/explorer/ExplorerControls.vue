<script setup lang="ts">
import { Filter, Home, Info, Sun, Users } from 'lucide-vue-next'
import AppLogo from '~/components/brand/AppLogo.vue'
import { CITY_INDICATOR_THRESHOLDS } from '~/composables/useCityIndicators'
import { useUnits } from '~/composables/useUnits'

defineProps<{
  filteredCount: number
  totalCount: number
}>()

const isInfoOpen = ref(false)
const isFiltersOpen = ref(false)

const {
  unitSystem,
  minNiceWeatherDays,
  minPopulationM,
  maxAirbnbPriceUSD,
  airbnbPriceSliderConfig,
  maxAirbnbPriceLabel,
  unitTemperatureLabel,
  temperatureSliderConfig,
  preferredTempMinDisplay,
  preferredTempMaxDisplay,
  perfectWeatherRangeLabel
} = useUnits()
</script>

<template>
  <div class="absolute right-4 top-4 z-40 flex items-start gap-2">
    <!-- Info button -->
    <div class="relative">
      <button
        type="button"
        class="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-[0_4px_20px_rgba(15,23,42,0.18)] transition hover:bg-slate-50"
        aria-label="About & info"
        @click="isInfoOpen = !isInfoOpen; isFiltersOpen = false"
      >
        <Info class="h-4 w-4 text-slate-600" />
      </button>
      <Transition
        enter-active-class="transition duration-150 ease-out"
        enter-from-class="-translate-y-1 opacity-0"
        enter-to-class="translate-y-0 opacity-100"
        leave-active-class="transition duration-100 ease-in"
        leave-from-class="translate-y-0 opacity-100"
        leave-to-class="-translate-y-1 opacity-0"
      >
        <div v-if="isInfoOpen" class="absolute right-0 mt-2 w-64 space-y-3 overflow-hidden rounded-2xl bg-white px-5 pb-4 shadow-[0_4px_20px_rgba(15,23,42,0.18)]">
          <div class="-mx-5 bg-slate-900 bg-[radial-gradient(circle_at_0%_0%,rgba(20,184,166,0.28),transparent_65%)] px-5 py-4">
            <AppLogo tone="dark" :mark-height="24" :text-height="15" />
          </div>
          <p class="text-xs leading-5 text-slate-500">
            A map-first guide to Latin American cities for remote workers and digital nomads. Data covers climate, cost of living, internet, and travel logistics.
          </p>
          <div class="h-px bg-slate-100" />
          <div class="space-y-2">
            <p class="text-[10px] font-bold uppercase tracking-wide text-slate-400">City indicators</p>
            <p class="text-xs leading-5 text-slate-500"><span class="font-semibold text-slate-700">Cheap housing:</span> lowest third by median 30-night Airbnb price in the same snapshot.</p>
            <p class="text-xs leading-5 text-slate-500"><span class="font-semibold text-slate-700">Fast internet:</span> download speed of at least {{ CITY_INDICATOR_THRESHOLDS.fastInternetMbps }} Mbps.</p>
            <p class="text-xs leading-5 text-slate-500"><span class="font-semibold text-slate-700">Elite dining:</span> at least {{ CITY_INDICATOR_THRESHOLDS.eliteDiningCount }} World’s 50 Best restaurant listings.</p>
          </div>
          <div class="h-px bg-slate-100" />
          <div class="space-y-1.5 text-xs">
            <a href="/about" class="block font-semibold text-lagoon-500 hover:underline">About</a>
            <a href="/terms" class="block font-semibold text-lagoon-500 hover:underline">Terms of use</a>
            <a href="/privacy" class="block font-semibold text-lagoon-500 hover:underline">Privacy policy</a>
          </div>
          <div class="h-px bg-slate-100" />
          <p class="text-[10px] text-slate-400">&copy; {{ new Date().getFullYear() }} LatAmities. All rights reserved.</p>
        </div>
      </Transition>
    </div>

    <!-- Filter button -->
    <div class="relative">
      <button
        type="button"
        class="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-[0_4px_20px_rgba(15,23,42,0.18)] transition hover:bg-slate-50"
        :aria-label="isFiltersOpen ? 'Close filters' : 'Open filters'"
        @click="isFiltersOpen = !isFiltersOpen; isInfoOpen = false"
      >
        <Filter class="h-4 w-4 text-slate-600" />
      </button>
      <Transition
        enter-active-class="transition duration-150 ease-out"
        enter-from-class="-translate-y-1 opacity-0"
        enter-to-class="translate-y-0 opacity-100"
        leave-active-class="transition duration-100 ease-in"
        leave-from-class="translate-y-0 opacity-100"
        leave-to-class="-translate-y-1 opacity-0"
      >
        <div
          v-if="isFiltersOpen"
          class="absolute right-0 mt-2 w-60 rounded-2xl bg-white px-4 py-3 shadow-[0_4px_20px_rgba(15,23,42,0.18)]"
        >
          <div class="mb-3 flex items-center justify-between">
            <span class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Units</span>
            <div class="flex rounded-lg bg-slate-100 p-0.5 text-xs font-bold">
              <button
                type="button"
                class="rounded-md px-2.5 py-1 transition"
                :class="unitSystem === 'imperial' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'"
                @click="unitSystem = 'imperial'"
              >Imperial</button>
              <button
                type="button"
                class="rounded-md px-2.5 py-1 transition"
                :class="unitSystem === 'metric' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-400 hover:text-slate-600'"
                @click="unitSystem = 'metric'"
              >Metric</button>
            </div>
          </div>

          <div class="flex items-center gap-3">
            <Sun class="h-4 w-4 shrink-0 text-amber-400" />
            <div class="flex flex-1 items-center gap-2">
              <input
                id="nice-weather-filter"
                v-model.number="minNiceWeatherDays"
                type="range"
                min="0"
                max="365"
                step="5"
                class="flex-1 accent-primary"
              />
              <span class="w-8 text-right text-sm font-extrabold text-slate-900">{{ minNiceWeatherDays }}</span>
            </div>
          </div>

          <div class="mt-3 space-y-1">
            <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-slate-400">
              <span>Perfect weather range</span>
              <span>{{ perfectWeatherRangeLabel }}</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="w-8 text-[10px] font-bold uppercase tracking-wide text-slate-400">Low</span>
              <input
                id="temp-min-filter"
                v-model.number="preferredTempMinDisplay"
                type="range"
                :min="temperatureSliderConfig.min"
                :max="temperatureSliderConfig.max"
                :step="temperatureSliderConfig.step"
                class="flex-1 accent-primary"
              />
              <span class="w-12 text-right text-sm font-extrabold text-slate-900">{{ preferredTempMinDisplay }}{{ unitTemperatureLabel }}</span>
            </div>
            <div class="flex items-center gap-2">
              <span class="w-8 text-[10px] font-bold uppercase tracking-wide text-slate-400">High</span>
              <input
                id="temp-max-filter"
                v-model.number="preferredTempMaxDisplay"
                type="range"
                :min="temperatureSliderConfig.min"
                :max="temperatureSliderConfig.max"
                :step="temperatureSliderConfig.step"
                class="flex-1 accent-primary"
              />
              <span class="w-12 text-right text-sm font-extrabold text-slate-900">{{ preferredTempMaxDisplay }}{{ unitTemperatureLabel }}</span>
            </div>
          </div>

          <div class="mt-3 flex items-center gap-3">
            <Users class="h-4 w-4 shrink-0 text-lagoon-500" />
            <div class="flex flex-1 items-center gap-2">
              <input
                id="population-filter"
                v-model.number="minPopulationM"
                type="range"
                min="0"
                max="5"
                step="0.5"
                class="flex-1 accent-primary"
              />
              <span class="w-8 text-right text-sm font-extrabold text-slate-900">{{ minPopulationM }}M</span>
            </div>
          </div>

          <div class="mt-3 space-y-1">
            <div class="flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-slate-400">
              <span>Max Airbnb (30 nights)</span>
            </div>
            <div class="flex items-center gap-3">
              <Home class="h-4 w-4 shrink-0 text-emerald-500" />
              <div class="flex flex-1 items-center gap-2">
                <input
                  id="airbnb-price-filter"
                  v-model.number="maxAirbnbPriceUSD"
                  type="range"
                  :min="airbnbPriceSliderConfig.min"
                  :max="airbnbPriceSliderConfig.max"
                  :step="airbnbPriceSliderConfig.step"
                  aria-label="Maximum 30-night Airbnb price in USD"
                  class="flex-1 accent-primary"
                />
                <span class="w-14 text-right text-sm font-extrabold text-slate-900">{{ maxAirbnbPriceLabel }}</span>
              </div>
            </div>
          </div>

          <p class="mt-2 text-[10px] text-slate-400">{{ filteredCount }} / {{ totalCount }} cities</p>
        </div>
      </Transition>
    </div>
  </div>
</template>
