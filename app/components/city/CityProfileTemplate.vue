<script setup lang="ts">
import { Share2, X } from 'lucide-vue-next'
import AppLogo from '~/components/brand/AppLogo.vue'
import Accordion from '~/components/ui/Accordion.vue'
import CityLocalTime from '~/components/city/shared/CityLocalTime.vue'
import { CITY_SECTIONS } from '~/components/city/section-registry'
import { getRelatedCities } from '~~/data/city-pages'
import type { CityViewModel } from '~~/data/city-view-model'

const props = defineProps<{
  vm: CityViewModel
}>()

const emit = defineEmits<{
  close: []
}>()

const visibleSections = computed(() =>
  CITY_SECTIONS.filter((section) => (section.isVisible ? section.isVisible(props.vm) : true))
)

const siteUrl = useSiteUrl()
const linkCopied = ref(false)
let copiedTimer: ReturnType<typeof setTimeout> | undefined

async function shareCity() {
  const url = `${siteUrl.replace(/\/$/, '')}/city/${props.vm.city.id}`
  const title = `${props.vm.city.name}, ${props.vm.city.country} — LatAmities`
  if (navigator.share) {
    try {
      await navigator.share({ title, url })
    } catch {
      // User dismissed the share sheet.
    }
    return
  }
  await navigator.clipboard.writeText(url)
  linkCopied.value = true
  clearTimeout(copiedTimer)
  copiedTimer = setTimeout(() => { linkCopied.value = false }, 2000)
}

const relatedCities = computed(() => getRelatedCities(props.vm.city))
const relatedHeading = computed(() =>
  relatedCities.value.every((city) => city.country === props.vm.city.country)
    ? `More cities in ${props.vm.city.country}`
    : 'Nearby cities'
)
</script>

<template>
  <div class="absolute right-0 top-0 z-30 h-full w-[75vw] overflow-y-auto bg-white shadow-[-8px_0_40px_rgba(15,23,42,0.18)] max-md:w-full">
    <div class="sticky top-0 z-10 bg-gradient-to-r from-lagoon-700 to-slate-800 px-6 py-5">
      <div class="flex items-center justify-between">
        <div>
          <AppLogo tone="dark" :mark-height="0" :text-height="13" />
          <h2 class="mt-2 text-2xl font-extrabold text-white">
            {{ vm.city.name }}, {{ vm.city.country }}
          </h2>
          <p class="mt-1 text-sm italic text-teal-200/80">{{ vm.city.details.tagline }}</p>
          <CityLocalTime :timezone="vm.city.timezone" />
        </div>
        <div class="flex shrink-0 items-center gap-2">
          <button
            type="button"
            class="flex h-10 items-center gap-1.5 rounded-full bg-white/10 px-3.5 text-sm font-semibold text-white transition hover:bg-white/20"
            aria-label="Share this city"
            @click="shareCity"
          >
            <Share2 class="h-4 w-4" />
            {{ linkCopied ? 'Link copied' : 'Share' }}
          </button>
          <button
            type="button"
            class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20"
            aria-label="Close panel"
            @click="emit('close')"
          >
            <X class="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>

    <div class="space-y-2 p-4">
      <template v-for="section in visibleSections" :key="section.id">
        <Accordion
          v-if="section.wrappedInAccordion !== false"
          :title="section.title"
          :default-open="section.defaultOpen ?? true"
        >
          <component
            :is="section.component"
            :vm="vm"
            v-bind="section.getProps ? section.getProps(vm) : {}"
          />
        </Accordion>
        <component
          :is="section.component"
          v-else
          :vm="vm"
          v-bind="section.getProps ? section.getProps(vm) : {}"
        />
      </template>

      <nav v-if="relatedCities.length" :aria-label="relatedHeading" class="px-2 pb-4 pt-4">
        <h3 class="text-sm font-bold text-slate-800">{{ relatedHeading }}</h3>
        <ul class="mt-2 flex flex-wrap gap-2">
          <li v-for="city in relatedCities" :key="city.id">
            <NuxtLink
              :to="`/city/${city.id}`"
              class="inline-flex rounded-full bg-slate-100 px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-200"
            >
              {{ city.name }}<span v-if="city.country !== vm.city.country">, {{ city.country }}</span>
            </NuxtLink>
          </li>
        </ul>
      </nav>
    </div>
  </div>
</template>
