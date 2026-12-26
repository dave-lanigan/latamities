<script setup lang="ts">
import { ArrowRight, CircleCheck, CircleX, RefreshCw } from 'lucide-vue-next'
import { mapsSearchUrl } from '~/composables/useCityIndicators'
import { useFlightQuote } from '~/composables/useFlightQuote'
import type { CityViewModel } from '~~/data/city-view-model'

const props = defineProps<{ vm: CityViewModel }>()

const destination = computed(() => props.vm.flightDestination)
const {
  originCode,
  originLabel,
  isLocating,
  isLoadingFare,
  isAlreadyThere,
  statusMessage,
  fare,
  affiliateHref,
  refresh
} = useFlightQuote(destination)

const fareDateLabel = computed(() => {
  if (!fare.value) return ''
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC'
  }).format(new Date(fare.value.departureAt))
})

const ctaTitle = computed(() => {
  if (!destination.value || isAlreadyThere.value) return 'Search flights'
  return originCode.value
    ? `Search flights ${originLabel.value || originCode.value} to ${destination.value.label}`
    : `Search flights to ${destination.value.label}`
})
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
      </div>
    </div>

    <div class="rounded-xl bg-sky-50 p-4">
      <div class="flex items-center justify-between">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Flight cost estimate</p>
        <button
          type="button"
          aria-label="Refresh flight estimate"
          class="rounded-full p-1 text-slate-400 hover:text-slate-600 disabled:opacity-50"
          :disabled="isLocating || isLoadingFare"
          @click="refresh"
        >
          <RefreshCw class="h-3.5 w-3.5" :class="{ 'animate-spin': isLocating || isLoadingFare }" />
        </button>
      </div>

      <template v-if="destination">
        <template v-if="isAlreadyThere">
          <p class="mt-1 text-xl font-extrabold text-slate-900">You're already in {{ destination.label }}</p>
        </template>
        <template v-else>
          <p v-if="fare" class="mt-1 text-xl font-extrabold text-slate-900">
            from {{ fare.formattedPrice }}
            <span class="text-sm font-semibold text-slate-500">one-way</span>
          </p>
          <p v-else class="mt-1 text-xl font-extrabold text-slate-900">
            {{ isLocating || isLoadingFare ? 'Checking prices…' : `Flights to ${destination.label}` }}
          </p>
          <p v-if="fare && originCode" class="text-xs leading-5 text-slate-500">
            {{ originLabel || originCode }} ({{ originCode }}) → {{ destination.label }} ({{ destination.iata }}),
            departing {{ fareDateLabel }}<template v-if="fare.transfers !== null">, {{ fare.transfers === 0 ? 'non-stop' : `${fare.transfers} stop${fare.transfers === 1 ? '' : 's'}` }}</template>.
            Estimate from a recent search — live price may differ.
          </p>
        </template>
      </template>
      <template v-else>
        <p class="mt-1 text-sm leading-6 text-slate-600">
          No scheduled commercial flights serve {{ vm.city.name }} directly — see the routing note above, then search flights to the gateway city.
        </p>
      </template>

      <p v-if="statusMessage && !isAlreadyThere" class="mt-3 text-xs leading-5 text-slate-500">{{ statusMessage }}</p>

      <template v-if="!isAlreadyThere">
        <a
          :href="affiliateHref"
          target="_blank"
          rel="noopener noreferrer sponsored"
          :data-affiliate-city="vm.id"
          data-affiliate-placement="flights-search"
          class="group mt-3 flex items-center justify-between rounded-xl bg-blue-600 px-4 py-3 shadow-sm transition hover:bg-blue-700"
        >
          <div>
            <p class="text-sm font-bold text-white">{{ ctaTitle }}</p>
            <p class="text-xs text-blue-100">Compare airlines and book</p>
          </div>
          <ArrowRight class="h-4 w-4 shrink-0 text-white transition group-hover:translate-x-0.5" />
        </a>
        <p class="mt-2 text-[11px] leading-4 text-slate-400">Affiliate link</p>
      </template>
    </div>
  </div>
</template>
