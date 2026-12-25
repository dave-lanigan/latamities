<script setup lang="ts">
import { CircleCheck, CircleX } from 'lucide-vue-next'
import Button from '~/components/ui/Button.vue'
import { mapsSearchUrl } from '~/composables/useCityIndicators'
import { useFlightQuote } from '~/composables/useFlightQuote'
import type { CityViewModel } from '~~/data/city-view-model'

const props = defineProps<{ vm: CityViewModel }>()

const destination = computed(() => props.vm.flightDestination)
const {
  flightOriginCode,
  isResolvingFlightOrigin,
  isLoadingFlightPrice,
  flightPriceError,
  flightPriceQuote,
  resolveFlightOriginFromLocation
} = useFlightQuote(destination)
</script>

<template>
  <div class="space-y-4">
    <div>
      <p class="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Airport transport</p>
      <p class="text-sm leading-7 text-slate-600">{{ vm.airport.description }}</p>

      <div
        class="mt-3 flex items-start gap-3 rounded-xl p-3"
        :class="vm.airport.rideshareFromAirport ? 'bg-emerald-50' : 'bg-red-50'"
      >
        <component
          :is="vm.airport.rideshareFromAirport ? CircleCheck : CircleX"
          class="mt-0.5 h-4 w-4 shrink-0"
          :class="vm.airport.rideshareFromAirport ? 'text-emerald-500' : 'text-red-500'"
        />
        <div>
          <p class="text-sm font-semibold" :class="vm.airport.rideshareFromAirport ? 'text-emerald-800' : 'text-red-800'">
            {{ vm.airport.rideshareFromAirport ? 'Rideshare works from the airport' : 'Use taxi or official transfer first' }}
          </p>
          <p v-if="vm.airport.rideshareNote" class="mt-0.5 text-xs leading-5 text-slate-500">{{ vm.airport.rideshareNote }}</p>
        </div>
      </div>

      <div class="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-sm font-semibold text-lagoon-500">
        <a :href="mapsSearchUrl(`${vm.city.name} airport taxi`)" target="_blank" rel="noopener noreferrer" class="hover:underline">Airport taxis</a>
        <a :href="mapsSearchUrl(`${vm.city.name} airport bus`)" target="_blank" rel="noopener noreferrer" class="hover:underline">Airport transport</a>
        <a v-if="vm.flightResource" :href="vm.flightResource.href" target="_blank" rel="noopener noreferrer" class="hover:underline">Skyscanner search</a>
      </div>
    </div>

    <div class="rounded-xl bg-sky-50 p-4">
      <div class="flex items-start justify-between gap-3">
        <div>
          <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Flight price</p>
          <p class="mt-1 text-xl font-extrabold text-slate-900">{{ flightPriceQuote?.formattedPrice || 'Waiting on location' }}</p>
          <p class="text-xs text-slate-500">
            <template v-if="flightOriginCode && vm.flightDestination">
              {{ flightOriginCode }} to {{ vm.flightDestination.label }}
            </template>
            <template v-else>
              Choose your location to find a departure airport.
            </template>
          </p>
        </div>
        <Button size="sm" class="h-10 px-3" :disabled="isResolvingFlightOrigin || isLoadingFlightPrice" @click="resolveFlightOriginFromLocation">
          {{ isResolvingFlightOrigin ? 'Locating…' : flightOriginCode ? 'Refresh' : 'Use my location' }}
        </Button>
      </div>
      <p v-if="flightPriceError" class="mt-3 text-[11px] font-semibold text-red-600">{{ flightPriceError }}</p>
    </div>
  </div>
</template>
