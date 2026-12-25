<script setup lang="ts">
import { ArrowRight, Wifi } from 'lucide-vue-next'
import ContextualAffiliateCta from '~/components/city/shared/ContextualAffiliateCta.vue'
import type { CityViewModel } from '~~/data/city-view-model'
import {
  buildAiraloEsimHref,
  buildSailyEsimHref,
  getCountryEsim,
  type EsimProviderInfo
} from '~~/data/esim'

const props = defineProps<{ vm: CityViewModel }>()

const esim = computed(() => getCountryEsim(props.vm.city.country))

const esimProviders = computed(() => {
  if (!esim.value) return []
  const rows: Array<{ id: string, label: string, href: string, info: EsimProviderInfo }> = [
    {
      id: 'airalo',
      label: 'Airalo',
      href: buildAiraloEsimHref(esim.value, props.vm.id),
      info: esim.value.airalo
    },
    {
      id: 'saily',
      label: 'Saily',
      href: buildSailyEsimHref(esim.value, props.vm.id),
      info: esim.value.saily
    }
  ]
  return rows
})

const formatPrice = (info: EsimProviderInfo) => `from $${info.startingPriceUsd.toFixed(2)}`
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

    <div v-if="esim" class="rounded-2xl border border-slate-100 p-3">
      <p class="mb-1 text-xs font-bold uppercase tracking-[0.18em] text-slate-400">
        eSIM data for {{ esim.country }}
      </p>
      <p class="mb-2 text-xs leading-5 text-slate-500">
        Get data before landing — no physical SIM to swap. Carrier and
        starting price as listed by each provider; check the provider page
        for current plans.
      </p>
      <div class="space-y-2">
        <a
          v-for="provider in esimProviders"
          :key="provider.id"
          :href="provider.href"
          target="_blank"
          rel="noopener noreferrer sponsored"
          :data-affiliate-city="vm.id"
          :data-affiliate-placement="`work-esim-${provider.id}`"
          class="group flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 transition hover:bg-slate-100"
        >
          <div>
            <p class="text-sm font-bold text-slate-900">
              {{ provider.label }}
              <span class="font-semibold text-slate-500">· {{ formatPrice(provider.info) }}</span>
            </p>
            <p class="text-xs text-slate-500">
              <template v-if="provider.info.carrier">Carrier: {{ provider.info.carrier }} · </template>Network: {{ provider.info.network }}
            </p>
          </div>
          <ArrowRight class="h-4 w-4 shrink-0 text-slate-400 transition group-hover:translate-x-0.5" />
        </a>
      </div>
      <p class="mt-2 text-[10px] leading-4 text-slate-400">
        Affiliate links — we may earn a commission at no extra cost to you.
      </p>
    </div>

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
