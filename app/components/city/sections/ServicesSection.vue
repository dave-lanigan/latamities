<script setup lang="ts">
import type { CityViewModel } from '~~/data/city-view-model'
import { providerBrand, providerLogos } from '~~/data/provider-logos'

defineProps<{ vm: CityViewModel }>()

const chipStyle = (id: string) => {
  const brand = providerBrand[id] ?? { bg: '#0f172a', fg: '#ffffff' }
  return { backgroundColor: brand.bg, color: brand.fg }
}
</script>

<template>
  <div class="space-y-5">
    <section v-if="vm.rideSharingOptions.length">
      <p class="text-sm font-bold text-slate-900">Ride sharing</p>
      <ul class="mt-3 flex flex-wrap gap-2">
        <li
          v-for="item in vm.rideSharingOptions"
          :key="item.id"
          class="inline-flex cursor-default items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-bold"
          :style="chipStyle(item.id)"
        >
          <img v-if="providerLogos[item.id]" :src="providerLogos[item.id]" :alt="`${item.label} logo`" class="h-5 w-5 rounded bg-white object-contain">
          {{ item.label }}
        </li>
      </ul>
    </section>

    <section v-if="vm.foodDeliveryOptions.length" :class="vm.rideSharingOptions.length ? 'border-t border-slate-100 pt-5' : ''">
      <p class="text-sm font-bold text-slate-900">Food delivery</p>
      <ul class="mt-3 flex flex-wrap gap-2">
        <li
          v-for="item in vm.foodDeliveryOptions"
          :key="item.id"
          class="inline-flex cursor-default items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-sm font-bold"
          :style="chipStyle(item.id)"
        >
          <img v-if="providerLogos[item.id]" :src="providerLogos[item.id]" :alt="`${item.label} logo`" class="h-5 w-5 rounded bg-white object-contain">
          {{ item.label }}
        </li>
      </ul>
    </section>
  </div>
</template>
