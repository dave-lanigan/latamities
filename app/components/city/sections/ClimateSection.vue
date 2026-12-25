<script setup lang="ts">
import { Trees } from 'lucide-vue-next'
import ClimateRadialChart from '~/components/city/shared/ClimateRadialChart.vue'
import { mapsSearchUrl } from '~/composables/useCityIndicators'
import { useUnits } from '~/composables/useUnits'
import type { CityViewModel } from '~~/data/city-view-model'

const props = defineProps<{ vm: CityViewModel }>()

const climateView = ref<'temperature' | 'rainfall'>('temperature')
const {
  displayTemperature,
  unitTemperatureLabel,
  displayRainfall,
  unitRainfallLabel,
  perfectWeatherRangeLabel,
  getClimateSummary
} = useUnits()

const climate = computed(() => getClimateSummary(props.vm.city))
</script>

<template>
  <div class="space-y-4">
    <div class="grid grid-cols-2 gap-2">
      <button
        type="button"
        class="rounded-xl px-3 py-3 text-left transition"
        :class="climateView === 'temperature' ? 'bg-lagoon-500 text-white' : 'bg-sand-50 text-slate-700'"
        @click="climateView = 'temperature'"
      >
        <p class="text-[10px] font-bold uppercase tracking-wide" :class="climateView === 'temperature' ? 'text-white/70' : 'text-slate-400'">Temperature</p>
        <p class="mt-1 text-sm font-bold">
          Warmest: {{ climate.warmestMonth.month }} {{ displayTemperature(climate.warmestMonth.value) }}{{ unitTemperatureLabel }}
        </p>
      </button>
      <button
        type="button"
        class="rounded-xl px-3 py-3 text-left transition"
        :class="climateView === 'rainfall' ? 'bg-lagoon-500 text-white' : 'bg-sand-50 text-slate-700'"
        @click="climateView = 'rainfall'"
      >
        <p class="text-[10px] font-bold uppercase tracking-wide" :class="climateView === 'rainfall' ? 'text-white/70' : 'text-slate-400'">Rainfall</p>
        <p class="mt-1 text-sm font-bold">
          Driest: {{ climate.driestMonth.month }} {{ displayRainfall(climate.driestMonth.value) }}{{ unitRainfallLabel }}
        </p>
      </button>
    </div>

    <div class="rounded-[28px] bg-sand-50 p-4">
      <ClimateRadialChart
        :view="climateView"
        :temperature-by-month="climate.temperatureByMonth"
        :rainfall-by-month="climate.rainfallByMonth"
      />

      <div class="mt-4 grid grid-cols-2 gap-2 text-sm">
        <div class="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-100">
          <p class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Perfect days</p>
          <p class="mt-1 font-bold text-slate-900">{{ climate.perfectWeatherDays }}</p>
          <p class="text-[10px] text-slate-400">{{ perfectWeatherRangeLabel }} days / year</p>
        </div>
        <div class="rounded-xl bg-white px-3 py-2 ring-1 ring-slate-100">
          <p class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Driest month</p>
          <p class="mt-1 font-bold text-slate-900">{{ climate.driestMonth.month }} {{ displayRainfall(climate.driestMonth.value) }}{{ unitRainfallLabel }}</p>
          <p class="text-[10px] text-slate-400">
            Wettest {{ climate.wettestMonth.month }} {{ displayRainfall(climate.wettestMonth.value) }}{{ unitRainfallLabel }}
          </p>
        </div>
      </div>
    </div>

    <p class="text-sm leading-6 text-slate-600">{{ vm.city.details.climateNote }}</p>

    <div class="flex items-start gap-2 rounded-xl bg-primary/10 p-3">
      <Trees class="mt-0.5 h-4 w-4 shrink-0 text-primary" />
      <p class="text-sm leading-6 text-slate-700">{{ vm.city.details.timeToNature }}</p>
    </div>

    <div v-if="vm.outdoors" class="rounded-xl bg-slate-50 p-4">
      <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Outdoor activities</p>
      <p class="mt-1 text-sm leading-6 text-slate-600">{{ vm.outdoors.summary }}</p>
      <ul class="mt-3 space-y-2">
        <li v-for="activity in vm.outdoors.activities" :key="activity.name" class="text-sm text-slate-700">
          <a
            :href="mapsSearchUrl(`${activity.name} ${vm.city.name}`)"
            target="_blank"
            rel="noopener noreferrer"
            class="font-semibold text-slate-900 hover:text-lagoon-500"
          >
            {{ activity.name }}
          </a>
          <span v-if="activity.note" class="ml-1 text-slate-400">— {{ activity.note }}</span>
        </li>
      </ul>
    </div>
  </div>
</template>
