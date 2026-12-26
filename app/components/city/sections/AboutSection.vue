<script setup lang="ts">
import { Coffee, MapPin, Plane, ShieldAlert, UtensilsCrossed, Wine } from 'lucide-vue-next'
import Badge from '~/components/ui/Badge.vue'
import { getCityIndicators, getCityIndicatorSummary } from '~/composables/useCityIndicators'
import { useCityMap } from '~/composables/useCityMap'
import type { CityViewModel } from '~~/data/city-view-model'

const props = defineProps<{ vm: CityViewModel }>()

const cityId = computed(() => props.vm.id)
const indicators = computed(() => getCityIndicators(props.vm.city))
const indicatorSummary = computed(() => getCityIndicatorSummary(props.vm.city))
const showIndicatorGrid = computed(() =>
  Boolean(
    indicatorSummary.value.restaurants ||
    indicatorSummary.value.bars ||
    indicators.value.cheapHousing ||
    indicators.value.fastInternet
  )
)

const { cityMap, selectedMapOverlayLabel, displayMapLabel } = useCityMap(cityId)
</script>

<template>
  <div>
    <p class="text-sm leading-7 text-slate-600">{{ vm.city.details.overview }}</p>

    <div v-if="showIndicatorGrid" class="mt-4 grid grid-cols-2 gap-2">
      <div v-if="indicatorSummary.restaurants" class="rounded-xl bg-rose-50 p-3">
        <p class="text-[10px] font-bold uppercase tracking-wide text-rose-600">Elite dining</p>
        <p class="mt-1 text-sm font-extrabold text-slate-900">{{ indicatorSummary.restaurants }} restaurants</p>
        <p class="mt-0.5 text-xs text-slate-500">World’s 50 Best listings</p>
      </div>
      <div v-if="indicatorSummary.bars" class="rounded-xl bg-violet-50 p-3">
        <p class="text-[10px] font-bold uppercase tracking-wide text-violet-600">After dark</p>
        <p class="mt-1 text-sm font-extrabold text-slate-900">{{ indicatorSummary.bars }} bars</p>
        <p class="mt-0.5 text-xs text-slate-500">Curated bar listings</p>
      </div>
      <div class="rounded-xl bg-emerald-50 p-3">
        <p class="text-[10px] font-bold uppercase tracking-wide text-emerald-600">Housing</p>
        <p class="mt-1 text-sm font-extrabold text-slate-900">{{ indicatorSummary.housing }}</p>
        <p class="mt-0.5 text-xs text-slate-500">Monthly housing tier</p>
      </div>
      <div class="rounded-xl bg-sky-50 p-3">
        <p class="text-[10px] font-bold uppercase tracking-wide text-sky-600">Internet</p>
        <p class="mt-1 text-sm font-extrabold text-slate-900">{{ indicatorSummary.internet }}</p>
        <p class="mt-0.5 text-xs text-slate-500">Download speed</p>
      </div>
    </div>

    <div v-if="vm.city.details.knownFor?.length" class="mt-3 flex flex-wrap gap-2">
      <Badge v-for="tag in vm.city.details.knownFor" :key="tag" variant="secondary">{{ tag }}</Badge>
    </div>

    <div
      v-if="vm.city.details.foodAndDrink"
      class="mt-4 overflow-hidden rounded-2xl border border-orange-100 bg-gradient-to-br from-orange-50 via-white to-amber-50"
    >
      <div class="border-b border-orange-100 px-4 py-3">
        <div class="flex items-center gap-2 text-orange-700">
          <UtensilsCrossed class="h-4 w-4" />
          <p class="text-sm font-extrabold">Food &amp; drink identity</p>
        </div>
      </div>
      <div class="space-y-4 p-4">
        <div>
          <p class="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-orange-500">Local dishes</p>
          <div class="flex flex-wrap gap-2">
            <Badge v-for="food in vm.city.details.foodAndDrink.foods" :key="food" class="bg-orange-100 text-orange-800">{{ food }}</Badge>
          </div>
        </div>
        <div class="grid gap-2 sm:grid-cols-2">
          <div class="rounded-xl bg-white/80 p-3 shadow-sm ring-1 ring-orange-100">
            <div class="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-amber-700">
              <Coffee class="h-3.5 w-3.5" /> Coffee
            </div>
            <p class="mt-1 text-xs leading-5 text-slate-600">{{ vm.city.details.foodAndDrink.coffee }}</p>
          </div>
          <div class="rounded-xl bg-white/80 p-3 shadow-sm ring-1 ring-orange-100">
            <div class="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wide text-rose-700">
              <Wine class="h-3.5 w-3.5" /> Wine
            </div>
            <p class="mt-1 text-xs leading-5 text-slate-600">{{ vm.city.details.foodAndDrink.wine }}</p>
          </div>
        </div>
        <div class="grid gap-3 sm:grid-cols-2">
          <div>
            <p class="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-violet-500">Local spirits</p>
            <div class="flex flex-wrap gap-2">
              <Badge v-for="spirit in vm.city.details.foodAndDrink.spirits" :key="spirit" class="bg-violet-100 text-violet-800">{{ spirit }}</Badge>
            </div>
          </div>
          <div v-if="vm.city.details.foodAndDrink.cocktails.length">
            <p class="mb-2 text-[10px] font-bold uppercase tracking-[0.16em] text-teal-500">Cocktails</p>
            <div class="flex flex-wrap gap-2">
              <Badge v-for="cocktail in vm.city.details.foodAndDrink.cocktails" :key="cocktail" class="bg-teal-100 text-teal-800">{{ cocktail }}</Badge>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="mt-4 space-y-3">
      <div class="rounded-xl bg-teal-50 p-3">
        <div class="flex items-start gap-3">
          <Plane class="mt-0.5 h-4 w-4 shrink-0 text-lagoon-500" />
          <div>
            <p class="text-sm font-bold text-lagoon-700">Arrival</p>
            <p class="mt-1 text-sm leading-6 text-slate-600">{{ vm.airport.description }}</p>
            <p v-if="vm.airport.rideshareNote" class="mt-1 text-xs leading-5 text-slate-500">{{ vm.airport.rideshareNote }}</p>
          </div>
        </div>
      </div>

      <div>
        <p class="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Best for</p>
        <div class="flex flex-wrap gap-2">
          <Badge v-for="tag in vm.city.details.bestFor" :key="tag" class="bg-emerald-100 text-emerald-800">{{ tag }}</Badge>
        </div>
      </div>

      <div class="rounded-xl bg-amber-50 p-3">
        <div class="mb-2 flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-amber-600">
          <ShieldAlert class="h-3 w-3" /> Watchouts
        </div>
        <ul class="space-y-1.5 text-sm leading-6 text-slate-700">
          <li v-for="item in vm.city.details.watchouts" :key="item" class="flex gap-2">
            <span class="mt-0.5 shrink-0 text-amber-400">⚠</span>{{ item }}
          </li>
        </ul>
      </div>

      <figure v-if="cityMap" class="relative overflow-hidden rounded-2xl bg-sand-50 ring-1 ring-slate-100" @click.self="selectedMapOverlayLabel = null">
        <img
          :src="cityMap.image"
          :alt="`Map highlighting the central stay area around ${vm.stays.neighborhoods.slice(0, 2).join(' and ')} in ${vm.city.name}`"
          class="aspect-[2/1] h-auto w-full object-cover"
          loading="lazy"
          @click="selectedMapOverlayLabel = null"
        />
        <template v-for="item in cityMap.markers" :key="item.label">
          <button
            type="button"
            class="absolute h-6 w-6 -translate-x-1/2 -translate-y-full"
            :style="{ left: `${item.x}%`, top: `${item.y}%` }"
            :aria-label="item.label"
            @click="selectedMapOverlayLabel = selectedMapOverlayLabel === item.label ? null : item.label"
          >
            <MapPin class="h-6 w-6 fill-white" :style="{ color: item.color }" />
          </button>
          <div
            v-if="selectedMapOverlayLabel === item.label"
            class="absolute z-10 -translate-x-1/2 -translate-y-[calc(100%+0.75rem)] whitespace-nowrap rounded-full bg-slate-900 px-3 py-1.5 text-xs font-bold text-white"
            :style="{ left: `${item.x}%`, top: `${item.y}%` }"
          >
            {{ displayMapLabel(item.label) }}
          </div>
        </template>
      </figure>
      <ul v-if="cityMap?.neighborhoods?.length" class="flex flex-wrap gap-x-4 gap-y-1.5 text-xs" aria-label="Map legend">
        <li v-for="item in cityMap.neighborhoods" :key="item.label" class="inline-flex items-center gap-1.5">
          <span
            v-if="item.display === 'boundary'"
            class="h-3 w-3 shrink-0 rounded-[3px] border-2"
            :style="{ borderColor: item.color, backgroundColor: `${item.color}2e` }"
          />
          <MapPin v-else class="h-3.5 w-3.5 shrink-0" :style="{ color: item.color }" />
          <span class="font-semibold text-slate-700">{{ item.name }}</span>
          <span v-if="item.category" class="text-slate-400">{{ item.category }}</span>
        </li>
      </ul>
      <p v-if="cityMap?.markers.length" class="text-xs leading-5 text-slate-500">
        Pins mark neighborhoods without a verified boundary outline.
      </p>
      <p v-if="cityMap?.attribution?.length" class="text-[11px] leading-4 text-slate-400">
        Neighborhood data: {{ cityMap.attribution.join(' · ') }}
      </p>
    </div>
  </div>
</template>
