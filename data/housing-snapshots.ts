import { getHousingTiers, type AirbnbSnapshot } from './housing-tiers'

const snapshots = import.meta.glob<AirbnbSnapshot>('./airbnb-snapshots/*.json', {
  eager: true,
  import: 'default'
})

export const housingTiers = getHousingTiers(snapshots)
