<script setup lang="ts">
import { ArrowRight } from 'lucide-vue-next'

const props = withDefaults(defineProps<{
  href: string
  title: string
  subtitle?: string
  tone?: 'slate' | 'blue' | 'wise'
  sponsored?: boolean
  cityId?: string
  placement?: string
}>(), {
  tone: 'slate',
  sponsored: false
})

const toneClasses = computed(() => {
  switch (props.tone) {
    case 'wise':
      return 'bg-[#9FE870]/20 hover:bg-[#9FE870]/35'
    case 'blue':
      return 'bg-blue-50 hover:bg-blue-100'
    default:
      return 'bg-slate-50 hover:bg-slate-100'
  }
})

const relAttr = computed(() => (props.sponsored ? 'noopener noreferrer sponsored' : 'noopener noreferrer'))
</script>

<template>
  <a
    :href="href"
    target="_blank"
    :rel="relAttr"
    :data-affiliate-city="cityId"
    :data-affiliate-placement="placement"
    class="group flex items-center justify-between rounded-xl px-4 py-3 transition"
    :class="toneClasses"
  >
    <div>
      <p class="text-sm font-bold text-slate-900">{{ title }}</p>
      <p v-if="subtitle" class="text-xs text-slate-500">{{ subtitle }}</p>
    </div>
    <ArrowRight class="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
  </a>
</template>
