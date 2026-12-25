<script setup lang="ts">
import type { CityViewModel } from '~~/data/city-view-model'

defineProps<{ vm: CityViewModel }>()
</script>

<template>
  <div class="space-y-5">
    <section v-if="vm.rideSharingOptions.length">
      <p class="text-sm font-bold text-slate-900">Ride sharing</p>
      <p class="mt-1 text-sm leading-6 text-slate-600">
        App-based rides are the simplest option for most trips, including getting between neighborhoods and handling airport transfers where pickup rules allow.
      </p>
      <div class="mt-3 flex flex-wrap gap-2">
        <a
          v-for="item in vm.rideSharingOptions"
          :key="item.id"
          :href="item.href"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-lagoon-50 hover:text-lagoon-600"
        >
          {{ item.label }} <span class="text-slate-300">↗</span>
        </a>
      </div>
    </section>

    <section v-if="vm.foodDeliveryOptions.length" :class="vm.rideSharingOptions.length ? 'border-t border-slate-100 pt-5' : ''">
      <p class="text-sm font-bold text-slate-900">Food delivery</p>
      <p class="mt-1 text-sm leading-6 text-slate-600">
        Delivery is useful for meals, groceries, pharmacy runs, and late arrivals. Coverage is generally strongest in central and residential neighborhoods.
      </p>
      <div class="mt-3 flex flex-wrap gap-2">
        <a
          v-for="item in vm.foodDeliveryOptions"
          :key="item.id"
          :href="item.href"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-lagoon-50 hover:text-lagoon-600"
        >
          {{ item.label }} <span class="text-slate-300">↗</span>
        </a>
      </div>
    </section>
  </div>
</template>
