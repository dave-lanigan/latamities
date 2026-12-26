<script setup lang="ts">
import { Clock } from 'lucide-vue-next'

const props = defineProps<{
  /** IANA time zone for the city, e.g. "America/Manaus". */
  timezone: string
}>()

// Null until mounted so SSR markup never carries a stale/mismatched clock.
const now = ref<Date | null>(null)
let timer: ReturnType<typeof setInterval> | undefined

onMounted(() => {
  now.value = new Date()
  timer = setInterval(() => {
    now.value = new Date()
  }, 1000)
})

onBeforeUnmount(() => {
  if (timer) clearInterval(timer)
})

const localTime = computed(() =>
  now.value
    ? new Intl.DateTimeFormat('en-US', {
        timeZone: props.timezone,
        weekday: 'short',
        hour: 'numeric',
        minute: '2-digit',
        second: '2-digit',
        hour12: true,
        timeZoneName: 'shortOffset'
      }).format(now.value)
    : null
)
</script>

<template>
  <p class="mt-2 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-teal-100">
    <Clock class="h-4 w-4 shrink-0 text-teal-300" aria-hidden="true" />
    <span class="font-semibold text-white">
      <template v-if="localTime">{{ localTime }} local</template>
      <template v-else>Local time</template>
    </span>
    <span class="text-teal-200/80">{{ timezone }}</span>
  </p>
</template>
