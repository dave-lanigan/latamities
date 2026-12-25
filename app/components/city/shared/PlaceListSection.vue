<script setup lang="ts">
import { ArrowRight } from 'lucide-vue-next'
import Badge from '~/components/ui/Badge.vue'
import { isWorlds50Best, mapsSearchUrl } from '~/composables/useCityIndicators'
import type { CityViewModel } from '~~/data/city-view-model'
import type { PlaceHighlight } from '~~/data/sections/types'

const props = withDefaults(defineProps<{
  vm: CityViewModel
  items: PlaceHighlight[]
  heading?: string
  subheading?: string
  accent?: 'amber' | 'fuchsia'
  browseLabel: string
  browseQuerySuffix: string
}>(), {
  accent: 'amber'
})

const styles = computed(() => {
  if (props.accent === 'fuchsia') {
    return {
      countBadge: 'bg-fuchsia-50 text-fuchsia-700',
      cardHover: 'hover:border-fuchsia-300 hover:bg-fuchsia-50/40',
      titleHover: 'group-hover:text-fuchsia-800',
      awardBadge: 'bg-fuchsia-50 text-[10px] text-fuchsia-700',
      arrowHover: 'group-hover:text-fuchsia-500'
    }
  }

  return {
    countBadge: 'bg-amber-50 text-amber-700',
    cardHover: 'hover:border-amber-300 hover:bg-amber-50/40',
    titleHover: 'group-hover:text-amber-800',
    awardBadge: 'bg-amber-50 text-[10px] text-amber-700',
    arrowHover: 'group-hover:text-amber-500'
  }
})
</script>

<template>
  <div class="space-y-4">
    <div v-if="heading" class="flex items-end justify-between gap-4">
      <div>
        <p class="text-sm font-bold text-slate-900">{{ heading }}</p>
        <p v-if="subheading" class="mt-0.5 text-xs text-slate-500">{{ subheading }}</p>
      </div>
      <span v-if="items.length" class="shrink-0 rounded-full px-2.5 py-1 text-xs font-bold" :class="styles.countBadge">
        {{ items.length }} picks
      </span>
    </div>

    <ul class="grid gap-2 sm:grid-cols-2" role="list">
      <li v-for="place in items" :key="place.name">
        <a
          :href="place.link ?? mapsSearchUrl(`${place.name} ${vm.city.name}`)"
          target="_blank"
          rel="noopener noreferrer"
          class="group flex h-full gap-3 rounded-xl border border-slate-200 bg-white p-3 transition"
          :class="styles.cardHover"
        >
          <span class="min-w-0 flex-1">
            <span class="flex items-start justify-between gap-2">
              <span class="text-sm font-bold leading-5 text-slate-900" :class="styles.titleHover">{{ place.name }}</span>
              <span class="flex shrink-0 items-center gap-2">
                <Badge v-if="isWorlds50Best(place)" variant="secondary" :class="styles.awardBadge">World’s 50 Best</Badge>
                <ArrowRight class="mt-0.5 h-3.5 w-3.5 text-slate-300 transition group-hover:translate-x-0.5" :class="styles.arrowHover" />
              </span>
            </span>
            <span v-if="place.note" class="mt-1 block text-xs leading-5 text-slate-500">{{ place.note }}</span>
          </span>
        </a>
      </li>
    </ul>

    <a
      :href="mapsSearchUrl(`${vm.city.name} ${browseQuerySuffix}`)"
      target="_blank"
      rel="noopener noreferrer"
      class="group inline-flex items-center gap-1.5 text-xs font-semibold text-lagoon-500 hover:underline"
    >
      {{ browseLabel }} <ArrowRight class="h-3 w-3 transition group-hover:translate-x-0.5" />
    </a>
  </div>
</template>
