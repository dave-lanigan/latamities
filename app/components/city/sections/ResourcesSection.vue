<script setup lang="ts">
import ContextualAffiliateCta from '~/components/city/shared/ContextualAffiliateCta.vue'
import type { CityViewModel } from '~~/data/city-view-model'

defineProps<{ vm: CityViewModel }>()
</script>

<template>
  <div class="rounded-2xl border border-slate-100 p-4">
    <p class="mb-3 text-xs font-bold uppercase tracking-[0.18em] text-slate-400">Resources</p>
    <div class="space-y-2">
      <ContextualAffiliateCta
        v-for="group in vm.primaryResourceCards"
        :key="group.id"
        :href="group.href"
        :title="group.title"
        :subtitle="group.label"
        :tone="group.id === 'money-cash' ? 'wise' : 'slate'"
        :sponsored="group.isAffiliateReady"
        :city-id="vm.id"
        :placement="`resources-${group.id}`"
      />
    </div>
    <p class="mt-2 text-[10px] leading-4 text-slate-400">Affiliate links</p>
  </div>
</template>
