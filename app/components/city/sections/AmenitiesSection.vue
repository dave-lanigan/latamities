<script setup lang="ts">
import type { CityViewModel } from '~~/data/city-view-model'

defineProps<{ vm: CityViewModel }>()
</script>

<template>
  <div v-if="vm.amenities" class="space-y-4">
    <div class="rounded-xl bg-sand-50 p-3">
      <div class="flex items-center justify-between gap-3">
        <p class="text-sm font-bold text-slate-900">Coworking</p>
        <p class="text-xs text-slate-500">
          <span v-if="vm.amenities.coworking.dayPassUSD">~${{ vm.amenities.coworking.dayPassUSD }}/day</span>
          <span v-if="vm.amenities.coworking.monthlyUSD"> · ~${{ vm.amenities.coworking.monthlyUSD }}/mo</span>
        </p>
      </div>
      <p class="mt-1.5 text-sm leading-6 text-slate-600">{{ vm.amenities.coworking.summary }}</p>
      <ul class="mt-2 space-y-1.5 text-sm text-slate-700">
        <li v-for="spot in vm.amenities.coworking.examples" :key="spot.name">
          <span class="font-semibold">{{ spot.name }}</span>
          <span v-if="spot.note" class="ml-1 text-slate-400">— {{ spot.note }}</span>
        </li>
      </ul>
    </div>

    <div class="rounded-xl bg-sand-50 p-3">
      <div class="flex items-center justify-between gap-3">
        <p class="text-sm font-bold text-slate-900">Gyms</p>
        <p v-if="vm.amenities.gyms.monthlyUSD" class="text-xs text-slate-500">~${{ vm.amenities.gyms.monthlyUSD }}/mo</p>
      </div>
      <p class="mt-1.5 text-sm leading-6 text-slate-600">{{ vm.amenities.gyms.summary }}</p>
      <ul class="mt-2 space-y-1.5 text-sm text-slate-700">
        <li v-for="spot in vm.amenities.gyms.examples" :key="spot.name">
          <span class="font-semibold">{{ spot.name }}</span>
          <span v-if="spot.note" class="ml-1 text-slate-400">— {{ spot.note }}</span>
        </li>
      </ul>
    </div>
  </div>
</template>
