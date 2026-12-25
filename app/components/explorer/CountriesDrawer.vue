<script setup lang="ts">
import { ChevronDown, ChevronLeft, ChevronUp, Globe2 } from 'lucide-vue-next'
import cityProfiles from '~~/data/city-profiles'
import countryData, { type CountryProfile } from '~~/data/country-profiles'

const isCountriesOpen = ref(false)
const selectedCountry = ref<CountryProfile | null>(null)

const availableCountries = computed(() => {
  const cityCounts = new Map<string, number>()
  for (const city of cityProfiles) {
    cityCounts.set(city.country, (cityCounts.get(city.country) ?? 0) + 1)
  }
  return [...cityCounts.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, cityCount]) => {
      const profile = countryData[name]
      return profile ? { ...profile, cityCount } : null
    })
    .filter((country): country is CountryProfile & { cityCount: number } => country !== null)
})

const toggleCountries = () => {
  isCountriesOpen.value = !isCountriesOpen.value
  if (!isCountriesOpen.value) selectedCountry.value = null
}

const fmtGdp = (b: number) => (b >= 1000 ? `$${(b / 1000).toFixed(1)}T` : `$${b}B`)
const fmtPc = (n: number) => `$${n >= 1000 ? (n / 1000).toFixed(1) + 'k' : n}`
</script>

<template>
  <div class="absolute bottom-6 left-1/2 z-40 flex -translate-x-1/2 flex-col items-center">
    <Transition
      enter-active-class="transition duration-200 ease-out"
      enter-from-class="translate-y-2 opacity-0"
      enter-to-class="translate-y-0 opacity-100"
      leave-active-class="transition duration-150 ease-in"
      leave-from-class="translate-y-0 opacity-100"
      leave-to-class="translate-y-2 opacity-0"
    >
      <div
        v-if="isCountriesOpen"
        class="mb-2 w-72 overflow-hidden rounded-2xl bg-white shadow-[0_20px_50px_rgba(15,23,42,0.28)]"
      >
        <div v-if="!selectedCountry">
          <div class="border-b border-slate-100 px-4 py-3">
            <p class="text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Countries on map</p>
          </div>
          <div class="max-h-72 overflow-y-auto">
            <button
              v-for="country in availableCountries"
              :key="country.id"
              type="button"
              class="flex w-full items-center gap-3 px-4 py-2.5 text-left transition hover:bg-slate-50"
              @click="selectedCountry = country"
            >
              <span class="text-xl leading-none">{{ country.flag }}</span>
              <span class="text-sm font-semibold text-slate-800">{{ country.name }}</span>
              <span class="ml-auto text-xs font-semibold text-slate-400">
                {{ country.cityCount }} {{ country.cityCount === 1 ? 'city' : 'cities' }}
              </span>
            </button>
          </div>
        </div>

        <div v-else>
          <div class="flex items-center gap-3 border-b border-slate-100 px-3 py-3">
            <button
              type="button"
              class="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 transition hover:bg-slate-100 hover:text-slate-900"
              aria-label="Back to countries"
              @click="selectedCountry = null"
            >
              <ChevronLeft class="h-4 w-4" />
            </button>
            <span class="text-2xl leading-none">{{ selectedCountry.flag }}</span>
            <div>
              <p class="text-sm font-extrabold text-slate-900">{{ selectedCountry.name }}</p>
              <p class="text-[11px] text-slate-500">{{ selectedCountry.capital }}</p>
            </div>
          </div>
          <div class="space-y-4 p-4">
            <div class="grid grid-cols-2 gap-3">
              <div class="rounded-xl bg-sand-50 p-3 text-center">
                <p class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Population</p>
                <p class="mt-1 text-base font-extrabold text-slate-900">{{ selectedCountry.populationM }}M</p>
              </div>
              <div class="rounded-xl bg-sand-50 p-3 text-center">
                <p class="text-[10px] font-bold uppercase tracking-wide text-slate-400">Median Age</p>
                <p class="mt-1 text-base font-extrabold text-slate-900">
                  {{ selectedCountry.medianAge }} <span class="text-xs font-normal text-slate-500">yrs</span>
                </p>
              </div>
            </div>
            <div>
              <p class="mb-2 text-[10px] font-bold uppercase tracking-[0.18em] text-slate-400">Economy</p>
              <div class="space-y-1.5">
                <div class="flex justify-between text-sm">
                  <span class="text-slate-500">GDP</span>
                  <span class="font-semibold text-slate-900">{{ fmtGdp(selectedCountry.gdpB) }}</span>
                </div>
                <div class="flex justify-between text-sm">
                  <span class="text-slate-500">GDP (PPP)</span>
                  <span class="font-semibold text-slate-900">{{ fmtGdp(selectedCountry.gdpPppB) }}</span>
                </div>
                <div class="h-px bg-slate-100" />
                <div class="flex justify-between text-sm">
                  <span class="text-slate-500">GDP per Capita</span>
                  <span class="font-semibold text-slate-900">{{ fmtPc(selectedCountry.gdpPerCapita) }}</span>
                </div>
                <div class="flex justify-between text-sm">
                  <span class="text-slate-500">GDP per Capita (PPP)</span>
                  <span class="font-semibold text-slate-900">{{ fmtPc(selectedCountry.gdpPerCapitaPpp) }}</span>
                </div>
                <div class="flex justify-between text-sm">
                  <span class="text-slate-500">PPP to Nominal Ratio</span>
                  <span class="font-semibold text-slate-900">{{ (selectedCountry.gdpPerCapitaPpp / selectedCountry.gdpPerCapita).toFixed(1) }}×</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <button
      type="button"
      class="flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 shadow-[0_4px_20px_rgba(15,23,42,0.18)] transition hover:text-slate-900 hover:shadow-[0_4px_24px_rgba(15,23,42,0.26)]"
      @click="toggleCountries"
    >
      <Globe2 class="h-4 w-4" />
      Countries
      <ChevronUp v-if="isCountriesOpen" class="h-3.5 w-3.5 text-slate-400" />
      <ChevronDown v-else class="h-3.5 w-3.5 text-slate-400" />
    </button>
  </div>
</template>
