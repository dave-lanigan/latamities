<script setup lang="ts">
import { ArrowRight, Home, MapPin } from 'lucide-vue-next'
import ContextualAffiliateCta from '~/components/city/shared/ContextualAffiliateCta.vue'
import { formatHousingPrice, mapsSearchUrl } from '~/composables/useCityIndicators'
import { neighborhoodColor } from '~/composables/useCityMap'
import type { CityViewModel } from '~~/data/city-view-model'

defineProps<{ vm: CityViewModel }>()
</script>

<template>
  <div class="space-y-4">
    <p class="text-sm leading-7 text-slate-600">{{ vm.stays.blurb }}</p>

    <div class="flex flex-wrap gap-2">
      <span
        v-for="neighborhood in vm.stays.neighborhoods"
        :key="neighborhood"
        class="rounded-xl px-3 py-1.5 text-sm font-semibold"
        :class="neighborhoodColor(neighborhood) ? 'bg-white text-slate-900 ring-1' : 'bg-sand-50 text-slate-800'"
        :style="neighborhoodColor(neighborhood) ? { borderColor: neighborhoodColor(neighborhood), color: neighborhoodColor(neighborhood) } : {}"
      >
        <MapPin class="mr-1 inline h-3 w-3" :style="neighborhoodColor(neighborhood) ? { color: neighborhoodColor(neighborhood) } : {}" />{{ neighborhood }}
      </span>
    </div>

    <div class="rounded-xl bg-sand-50 px-4 py-3">
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <Home class="h-4 w-4 text-slate-400" />
          <div>
            <p class="flex items-center gap-1.5 text-sm font-bold text-slate-900">
              <template v-if="vm.housing">
                {{ formatHousingPrice(vm.housing.medianMonthlyUSD) }} <span class="text-xs font-normal text-slate-500">median / 30 nights</span>
              </template>
              <template v-else>
                <span class="text-slate-400">No Airbnb price snapshot</span>
              </template>
            </p>
            <p class="text-xs text-slate-400">
              <template v-if="vm.housing">{{ vm.housing.label }} · {{ vm.housing.sampleSize }} listings · {{ vm.housing.collectedAt }}</template>
              <template v-else>Studio or 1-bed, 30 nights</template>
            </p>
          </div>
        </div>
        <!-- Editorial/data-source link. Airbnb is NOT a Stay22 partner, so this earns nothing.
             Partner stay links (Booking.com/Vrbo) live at the bottom of this section. -->
        <a
          :href="`https://www.airbnb.com/s/${encodeURIComponent(vm.city.name + ', ' + vm.city.country)}/homes`"
          target="_blank"
          rel="noopener noreferrer"
          class="text-xs font-bold text-lagoon-500 hover:underline"
        >Search stays</a>
      </div>
    </div>

    <div>
      <p class="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">Buildings</p>
      <div v-if="vm.stays.buildings.length" class="flex flex-wrap gap-2">
        <a
          v-for="building in vm.stays.buildings"
          :key="building"
          :href="mapsSearchUrl(`${building} ${vm.city.name}`)"
          target="_blank"
          rel="noopener noreferrer"
          class="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-slate-700 ring-1 ring-slate-200 transition hover:bg-slate-50"
        >
          {{ building }}
        </a>
      </div>
      <p v-else class="text-sm italic text-slate-400">Building picks coming soon.</p>
    </div>

    <div v-if="vm.stays.airbnbStays.length" class="border-l-2 border-rose-300 pl-4">
      <div class="mb-3 flex items-baseline justify-between gap-3">
        <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-rose-500">Recommended Airbnb stays</p>
        <p class="text-[10px] font-semibold uppercase tracking-[0.14em] text-slate-300">Affiliate picks</p>
      </div>
      <ol class="space-y-3">
        <li v-for="stay in vm.stays.airbnbStays" :key="stay.url" class="group grid grid-cols-[1.75rem_1fr] gap-3">
          <span class="pt-1 text-rose-400">◆</span>
          <span class="min-w-0">
            <a
              :href="stay.url"
              target="_blank"
              rel="noopener noreferrer sponsored"
              class="inline-flex items-center gap-1 text-sm font-extrabold text-slate-900 decoration-rose-300 decoration-2 underline-offset-4 hover:text-rose-600 hover:underline"
            >
              {{ stay.label }} <ArrowRight class="h-3 w-3 text-rose-300 transition group-hover:translate-x-0.5 group-hover:text-rose-500" />
            </a>
            <span v-if="stay.note" class="mt-0.5 block text-xs leading-5 text-slate-500">{{ stay.note }}</span>
          </span>
        </li>
      </ol>
    </div>

    <!-- Plain Booking.com/Vrbo city search links; the live Stay22 script
         converts them into tracked affiliate links. -->
    <div>
      <p class="mb-2 text-[11px] font-bold uppercase tracking-[0.16em] text-slate-500">Find a stay</p>
      <div class="grid gap-2 sm:grid-cols-2">
        <ContextualAffiliateCta
          :href="`https://www.booking.com/searchresults.html?ss=${encodeURIComponent(vm.city.name + ', ' + vm.city.country)}`"
          :title="`Booking.com stays in ${vm.city.name}`"
          :subtitle="`Hotels & apartments in ${vm.city.name}, ${vm.city.country}`"
          tone="blue"
          sponsored
          :city-id="vm.id"
          placement="stays-booking"
        />
        <ContextualAffiliateCta
          :href="`https://www.vrbo.com/search?destination=${encodeURIComponent(vm.city.name + ', ' + vm.city.country)}`"
          :title="`Vrbo stays in ${vm.city.name}`"
          :subtitle="`Vacation rentals in ${vm.city.name}, ${vm.city.country}`"
          tone="slate"
          sponsored
          :city-id="vm.id"
          placement="stays-vrbo"
        />
      </div>
    </div>
  </div>
</template>
