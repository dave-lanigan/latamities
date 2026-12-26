<script setup lang="ts">
import { WORDMARK } from '~/components/brand/wordmark'

// Width / height of the plaza-pin mark (public/logo-mark*.svg viewBox).
const MARK_ASPECT_RATIO = 76 / 107

const props = withDefaults(defineProps<{
  tone?: 'light' | 'dark'
  /** Lettering height in px (top of the "l" to the baseline). */
  textHeight?: number
  /** Pin mark height in px; 0 shows the lettering alone. */
  markHeight?: number
}>(), {
  tone: 'light',
  textHeight: 17,
  markHeight: 27
})

const colors = computed(() => (props.tone === 'dark'
  ? { latam: '#2dd4bf', ities: '#ffffff' }
  : { latam: '#0f766e', ities: '#0f172a' }))
const markSrc = computed(() => (props.tone === 'dark' ? '/logo-mark-dark.svg' : '/logo-mark.svg'))
const textWidth = computed(() => Math.round(props.textHeight * WORDMARK.aspectRatio))
const markWidth = computed(() => Math.round(props.markHeight * MARK_ASPECT_RATIO))
</script>

<template>
  <span class="inline-flex shrink-0 items-center" :style="{ gap: `${Math.round(textHeight * 0.36)}px` }">
    <img
      v-if="markHeight"
      :src="markSrc"
      alt=""
      :width="markWidth"
      :height="markHeight"
      class="block"
    />
    <svg
      role="img"
      aria-label="LatAmities"
      :width="textWidth"
      :height="textHeight"
      :viewBox="WORDMARK.viewBox"
      class="block"
    >
      <path :fill="colors.latam" :d="WORDMARK.latam" />
      <path :fill="colors.ities" :d="WORDMARK.ities" />
    </svg>
  </span>
</template>
