<script setup lang="ts">
import { CircleCheck, CircleX } from 'lucide-vue-next'
import Button from '~/components/ui/Button.vue'
import ContextualAffiliateCta from '~/components/city/shared/ContextualAffiliateCta.vue'
import { mapsSearchUrl } from '~/composables/useCityIndicators'
import { useFlightQuote } from '~/composables/useFlightQuote'
import type { CityViewModel } from '~~/data/city-view-model'

const props = defineProps<{ vm: CityViewModel }>()

const destination = computed(() => props.vm.flightDestination)
const {
  originCode,
  originLabel,
  originInput,
  originOptions,
  isLocating,
  isLoadingFare,
  statusMessage,
  fare,
  affiliateHref,
  submitOriginInput,
  useMyLocation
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

const ctaTitle = computed(() =>
  originCode.value && destination.value
    ? `Search flights ${originCode.value} → ${destination.value.iata} on Aviasales`
    : 'Search flights on Aviasales'
)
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
      <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Flight cost estimate</p>

      <template v-if="destination">
        <p v-if="fare" class="mt-1 text-xl font-extrabold text-slate-900">
          from {{ fare.formattedPrice }}
          <span class="text-sm font-semibold text-slate-500">one-way</span>
        </p>
        <p v-else class="mt-1 text-xl font-extrabold text-slate-900">
          {{ isLoadingFare ? 'Checking prices…' : `Flights to ${destination.label}` }}
        </p>
        <p class="text-xs leading-5 text-slate-500">
          <template v-if="fare && originCode">
            {{ originLabel || originCode }} ({{ originCode }}) → {{ destination.label }} ({{ destination.iata }}),
            departing {{ fareDateLabel }}<template v-if="fare.transfers !== null">, {{ fare.transfers === 0 ? 'non-stop' : `${fare.transfers} stop${fare.transfers === 1 ? '' : 's'}` }}</template>.
            Estimate from a recent Aviasales search — live price may differ.
          </template>
          <template v-else>
            Tell us where you're flying from and we'll estimate the one-way cost to {{ destination.label }} ({{ destination.iata }}).
          </template>
        </p>

        <div class="mt-3 flex flex-wrap items-center gap-2">
          <input
            v-model="originInput"
            list="flight-origin-options"
            type="text"
            placeholder="Departure city or airport code (e.g. JFK)"
            aria-label="Departure city or airport code"
            class="h-10 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400"
            @keyup.enter="submitOriginInput"
            @change="submitOriginInput"
          >
          <datalist id="flight-origin-options">
            <option v-for="option in originOptions" :key="option.iata" :value="`${option.label} (${option.iata})`" />
          </datalist>
          <Button size="sm" class="h-10 px-3" :disabled="isLoadingFare" @click="submitOriginInput">
            Estimate
          </Button>
          <Button size="sm" class="h-10 px-3" :disabled="isLocating || isLoadingFare" @click="useMyLocation">
            {{ isLocating ? 'Locating…' : 'Use my location' }}
          </Button>
        </div>
      </template>
      <template v-else>
        <p class="mt-1 text-sm leading-6 text-slate-600">
          No scheduled commercial flights serve {{ vm.city.name }} directly — see the routing note above, then search flights to the gateway city.
        </p>
      </template>

      <p v-if="statusMessage" class="mt-3 text-xs leading-5 text-slate-500">{{ statusMessage }}</p>

      <ContextualAffiliateCta
        class="mt-3"
        tone="blue"
        sponsored
        :href="affiliateHref"
        :title="ctaTitle"
        subtitle="Compare airlines and book on Aviasales"
        :city-id="vm.id"
        placement="flights-aviasales"
      />
      <p class="mt-2 text-[11px] leading-4 text-slate-400">
        Affiliate link — we may earn a commission if you book. Prices shown are cached estimates from recent Aviasales searches, not live quotes.
      </p>
    </div>
  </div>
</template>
