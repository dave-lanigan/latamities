<script setup lang="ts">
import type { CityViewModel } from '~~/data/city-view-model'

defineProps<{ vm: CityViewModel }>()
</script>

<template>
  <div v-if="vm.exchangeSummary" class="space-y-3">
    <div class="rounded-xl bg-sand-50 p-3">
      <p class="text-[11px] font-bold uppercase tracking-[0.16em] text-slate-400">{{ vm.exchangeSummary.label }}</p>
      <p class="mt-1 text-sm font-bold text-slate-900">{{ vm.exchangeSummary.status }}</p>
      <p class="mt-1.5 text-sm leading-6 text-slate-600">{{ vm.exchangeSummary.note }}</p>
    </div>
    <div class="rounded-xl bg-primary/10 p-3 text-sm leading-6 text-slate-700">
      <span class="font-semibold">{{ vm.exchangeSummary.currencyName }}</span>
      <span class="text-slate-500"> · {{ vm.exchangeSummary.updatePlan }}</span>
    </div>
  </div>
</template>
