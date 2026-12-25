<script setup lang="ts">
import { ArrowRight, Star } from 'lucide-vue-next'
import type { CityViewModel } from '~~/data/city-view-model'

defineProps<{ vm: CityViewModel }>()
</script>

<template>
  <div class="space-y-3">
    <template v-if="vm.attractions.length">
      <ul class="space-y-1.5">
        <li v-for="attraction in vm.attractions" :key="attraction.name" class="text-sm text-slate-700">
          <Star class="mr-1 inline h-3 w-3 text-amber-400" />
          <span class="font-semibold">{{ attraction.name }}</span>
          <span v-if="attraction.note" class="ml-1 text-slate-400">— {{ attraction.note }}</span>
        </li>
      </ul>
    </template>
    <p v-else class="text-sm italic text-slate-400">Curated picks coming soon.</p>

    <a
      :href="`https://www.tripadvisor.com/Search?q=${encodeURIComponent(vm.city.name + ' attractions')}`"
      target="_blank"
      rel="noopener noreferrer"
      class="group flex items-center gap-1.5 text-xs font-semibold text-lagoon-500 hover:underline"
    >
      See more on TripAdvisor <ArrowRight class="h-3 w-3 transition group-hover:translate-x-0.5" />
    </a>
  </div>
</template>
