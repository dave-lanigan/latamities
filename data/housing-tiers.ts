export type HousingTier = 'cheap' | 'moderate' | 'pricey' | 'unknown'

export const MIN_SAMPLE_SIZE = 3

export interface AirbnbSnapshot {
  version: number
  scope?: string
  collectedAt: string
  checkin?: string
  checkout?: string
  cities: {
    cityId: string
    medianTotalCents: number | null
    sampleSize: number
    neighborhoodCounts?: Record<string, number>
    searches?: { neighborhood?: string; checkin: string; checkout: string; url: string }[]
  }[]
}

export interface HousingTierResult {
  tier: HousingTier
  medianMonthlyUSD: number
  sampleSize: number
  label: string
  collectedAt: string
}

const TIER_LABELS: Record<HousingTier, string> = {
  cheap: 'Cheap',
  moderate: 'Moderate',
  pricey: 'Pricey',
  unknown: 'Not ranked'
}

const comparableCities = (snapshot: AirbnbSnapshot) => snapshot.cities.filter(
  (city): city is typeof city & { medianTotalCents: number } =>
    city.sampleSize >= MIN_SAMPLE_SIZE && city.medianTotalCents != null
)

export function getHousingTiers(snapshots: Record<string, AirbnbSnapshot>) {
  const byNewest = Object.entries(snapshots).sort(([firstPath, first], [secondPath, second]) =>
    second.collectedAt.localeCompare(first.collectedAt) || secondPath.localeCompare(firstPath)
  )
  const usable = byNewest.filter(([, snapshot]) => snapshot.version === 1 && comparableCities(snapshot).length)
  const snapshot = (usable.find(([, item]) => comparableCities(item).length >= 3) ?? usable[0])?.[1]
  if (!snapshot) return new Map<string, HousingTierResult>()
  const cities = comparableCities(snapshot)
  return new Map<string, HousingTierResult>(cities.map((city) => {
    const below = cities.filter((candidate) => candidate.medianTotalCents < city.medianTotalCents).length
    const tied = cities.filter((candidate) => candidate.medianTotalCents === city.medianTotalCents).length
    const percentile = (below + tied / 2) / cities.length
    const tier = cities.length < 3 ? 'unknown' : percentile < 1 / 3 ? 'cheap' : percentile > 2 / 3 ? 'pricey' : 'moderate'
    return [city.cityId, {
      tier,
      medianMonthlyUSD: city.medianTotalCents / 100,
      sampleSize: city.sampleSize,
      label: TIER_LABELS[tier],
      collectedAt: snapshot.collectedAt
    }]
  }))
}
