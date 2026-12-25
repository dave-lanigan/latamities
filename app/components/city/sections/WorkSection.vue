<script setup lang="ts">
import { Wifi } from 'lucide-vue-next'
import ContextualAffiliateCta from '~/components/city/shared/ContextualAffiliateCta.vue'
import { getAffiliateConfig, isAiraloReady, resolveAiraloHref } from '~~/data/affiliates'
import type { CityViewModel } from '~~/data/city-view-model'

defineProps<{ vm: CityViewModel }>()

const affiliates = computed(() => getAffiliateConfig(useRuntimeConfig().public))
const airaloHref = computed(() => resolveAiraloHref(affiliates.value))
const airaloIsAffiliateReady = computed(() => isAiraloReady(affiliates.value))
</script>

<template>
  <div class="space-y-3">
    <div class="grid grid-cols-3 gap-2">
      <div class="rounded-xl bg-sky-50 p-3 text-center">
        <Wifi class="mx-auto mb-1 h-3.5 w-3.5 text-sky-400" />
        <p class="text-base font-extrabold text-sky-700">{{ vm.city.snapshot.internet.downloadMbps }}</p>
        <p class="text-[10px] text-sky-500">Mbps ↓</p>
      </div>
      <div class="rounded-xl bg-emerald-50 p-3 text-center">
        <Wifi class="mx-auto mb-1 h-3.5 w-3.5 text-emerald-400" />
        <p class="text-base font-extrabold text-emerald-700">{{ vm.city.snapshot.internet.uploadMbps }}</p>
        <p class="text-[10px] text-emerald-500">Mbps ↑</p>
      </div>
      <div class="rounded-xl bg-violet-50 p-3 text-center">
        <Wifi class="mx-auto mb-1 h-3.5 w-3.5 text-violet-400" />
        <p class="text-base font-extrabold text-violet-700">{{ vm.city.snapshot.internet.latencyMs }}</p>
        <p class="text-[10px] text-violet-500">ms latency</p>
      </div>
    </div>

    <p class="text-sm leading-7 text-slate-600">{{ vm.city.details.workstyle }}</p>

    <a
      :href="airaloHref"
      target="_blank"
      :rel="airaloIsAffiliateReady ? 'noopener noreferrer sponsored' : 'noopener noreferrer'"
      class="inline-block text-xs font-bold text-lagoon-500 hover:underline"
    >Get an eSIM for {{ vm.city.name }} →</a>

    <ContextualAffiliateCta
      :href="`https://www.coworker.com/search?q=${encodeURIComponent(vm.city.name)}`"
      :title="`Find co-working in ${vm.city.name}`"
      subtitle="Day passes, desks & memberships"
      tone="blue"
      :city-id="vm.id"
      placement="work-coworking"
    />
  </div>
</template>
