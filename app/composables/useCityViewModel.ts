import { getAffiliateConfig } from '~~/data/affiliates'
import type { CityProfile } from '~~/data/city-profiles'
import { buildCityViewModel, type CityViewModel } from '~~/data/city-view-model'
import { housingTiers } from '~~/data/housing-snapshots'

export function useCityViewModel(city: Ref<CityProfile | null> | ComputedRef<CityProfile | null>) {
  const affiliates = computed(() => getAffiliateConfig(useRuntimeConfig().public))

  return computed<CityViewModel | null>(() => {
    if (!city.value) return null
    return buildCityViewModel(city.value, housingTiers, {
      airalo: affiliates.value.airaloAffiliateUrl,
      wise: affiliates.value.wiseAffiliateUrl
    })
  })
}
