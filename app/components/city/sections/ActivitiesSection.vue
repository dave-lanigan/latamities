<script setup lang="ts">
import { computed } from 'vue'
import { ArrowRight } from 'lucide-vue-next'
import type { CityViewModel } from '~~/data/city-view-model'

const props = defineProps<{ vm: CityViewModel }>()

const subsections = computed(() => {
  const a = props.vm.activities
  if (!a) return []
  return [
    { id: 'running', title: '🏃 Running', ...a.running },
    { id: 'surfing', title: '🏄 Surfing', ...a.surfing },
    { id: 'golfing', title: '⛳ Golfing', ...a.golfing },
    { id: 'trekking', title: '🥾 Trekking', ...a.trekking }
  ].filter((s) => s.blurb && s.available !== false).map((s) => ({ ...s, segments: blurbSegments(s.blurb as string, s.sourceUrl) }))
})

// Link the first proper-name phrase in the blurb to its source, inline.
function blurbSegments(blurb: string, sourceUrl?: string) {
  if (!sourceUrl) return [{ text: blurb }]
  const cap = "[A-ZÁÉÍÓÚÜÑÀ-Þ][\\wÀ-ÿ'’-]*"
  const multi = new RegExp(`${cap}(?:\\s+(?:de|del|la|las|los|e|y|do|da|dos|das|of|the)\\s+${cap}|\\s+${cap})+`)
  const m = blurb.match(multi) ?? blurb.match(new RegExp(cap))
  if (!m || m.index === undefined) return [{ text: blurb }]
  let start = m.index
  let text = m[0]
  if (text.startsWith('The ')) { start += 4; text = text.slice(4) }
  return [
    { text: blurb.slice(0, start) },
    { text, href: sourceUrl },
    { text: blurb.slice(start + text.length) }
  ].filter((seg) => seg.text)
}
</script>

<template>
  <div class="space-y-4">
    <div v-for="section in subsections" :key="section.id">
      <h4 class="text-sm font-bold text-slate-900">{{ section.title }}</h4>
      <p class="mt-0.5 text-sm text-slate-700"><template v-for="(seg, i) in section.segments" :key="i"><a v-if="seg.href" :href="seg.href" target="_blank" rel="noopener noreferrer" class="font-semibold text-lagoon-600 underline decoration-lagoon-300 underline-offset-2 hover:decoration-lagoon-600">{{ seg.text }}</a><template v-else>{{ seg.text }}</template></template></p>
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
    </div>
    <!-- Plain GetYourGuide city search link; the live Stay22 script
         converts it into a tracked affiliate link (GetYourGuide is a
         Stay22 partner, same as the Booking.com/Vrbo stay links). -->
    <div>
      <a
        :href="`https://www.getyourguide.com/s/?q=${encodeURIComponent(props.vm.city.name + ', ' + props.vm.city.country)}`"
        target="_blank"
        rel="noopener noreferrer sponsored"
        :data-affiliate-city="props.vm.id"
        data-affiliate-placement="activities-getyourguide"
        class="inline-flex items-center gap-1 rounded-full bg-[#FF5533] px-3 py-1.5 text-sm font-bold text-white transition hover:bg-[#E63E1F]"
      >
        Tours &amp; activities on GetYourGuide <ArrowRight class="h-3.5 w-3.5" />
      </a>
    </div>
  </div>
</template>
