<script setup lang="ts">
import { Car, UtensilsCrossed } from 'lucide-vue-next'
import type { CityViewModel } from '~~/data/city-view-model'

defineProps<{ vm: CityViewModel }>()
</script>

<template>
  <div class="space-y-5">
    <section v-if="vm.rideSharingOptions.length">
      <p class="text-sm font-bold text-slate-900">Ride sharing</p>
      <ul class="mt-3 flex flex-wrap gap-2">
        <li
          v-for="item in vm.rideSharingOptions"
          :key="item.id"
          class="inline-flex cursor-default items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2 text-sm font-bold text-white"
        >
          <Car class="h-4 w-4" /> {{ item.label }}
        </li>
      </ul>
    </section>

    <section v-if="vm.foodDeliveryOptions.length" :class="vm.rideSharingOptions.length ? 'border-t border-slate-100 pt-5' : ''">
      <p class="text-sm font-bold text-slate-900">Food delivery</p>
      <ul class="mt-3 flex flex-wrap gap-2">
        <li
          v-for="item in vm.foodDeliveryOptions"
          :key="item.id"
          class="inline-flex cursor-default items-center gap-1.5 rounded-lg border-2 border-slate-900 bg-white px-3 py-2 text-sm font-bold text-slate-900"
        >
          <UtensilsCrossed class="h-4 w-4" /> {{ item.label }}
        </li>
      </ul>
    </section>
  </div>
</template>
