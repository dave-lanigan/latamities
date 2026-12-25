<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight } from 'lucide-vue-next'
import type { CityViewModel } from '~~/data/city-view-model'

const props = defineProps<{ vm: CityViewModel }>()

const subsections = computed(() => {
  const a = props.vm.activities
  if (!a) return []
  return [
    { id: 'running', title: 'Running', ...a.running },
    { id: 'surfing', title: 'Surfing', ...a.surfing },
    { id: 'golfing', title: 'Golfing', ...a.golfing },
    { id: 'trekking', title: 'Trekking', ...a.trekking }
  ].filter((s) => s.blurb)
})
</script>

<template>
  <div class="space-y-4">
    <div v-for="section in subsections" :key="section.id">
      <h4 class="text-sm font-bold text-slate-900">{{ section.title }}</h4>
      <p class="mt-0.5 text-sm text-slate-700">{{ section.blurb }}</p>
      <div v-if="section.links?.length" class="mt-1.5 flex flex-wrap gap-1.5">
        <a
          v-for="link in section.links"
          :key="link.url"
          :href="link.url"
          target="_blank"
          rel="noopener noreferrer"
          class="rounded-full border border-slate-300 px-2.5 py-1 text-xs font-semibold text-slate-800 hover:border-slate-900"
        >{{ link.label }}</a>
      </div>
      <a
        v-if="section.sourceUrl"
        :href="section.sourceUrl"
        target="_blank"
        rel="noopener noreferrer"
        class="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-lagoon-500 hover:underline"
      >Source <ArrowRight class="h-3 w-3" /></a>
    </div>
    <p v-if="!subsections.length" class="text-sm italic text-slate-400">Activity details coming soon.</p>
  </div>
</template>
