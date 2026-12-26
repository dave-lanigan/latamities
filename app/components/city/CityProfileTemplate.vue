<script setup lang="ts">
import { X } from 'lucide-vue-next'
import AppLogo from '~/components/brand/AppLogo.vue'
import Accordion from '~/components/ui/Accordion.vue'
import CityLocalTime from '~/components/city/shared/CityLocalTime.vue'
import { CITY_SECTIONS } from '~/components/city/section-registry'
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
    </div>
  </div>
</template>
