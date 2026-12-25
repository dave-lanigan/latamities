import cityProfiles, { type CityProfile } from '~~/data/city-profiles'
import { housingTiers } from '~~/data/housing-snapshots'

export const CITY_INDICATOR_THRESHOLDS = {
  fastInternetMbps: 150,
  eliteDiningCount: 5
} as const

export const formatHousingPrice = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0
}).format

export const mapsSearchUrl = (query: string) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`

export const isWorlds50Best = (place: { link?: string }) =>
  place.link?.includes('theworlds50best.com') ?? false

export const world50RestaurantCount = (city: CityProfile) =>
  (city.details.restaurants ?? []).filter((restaurant) => isWorlds50Best(restaurant)).length

const averageDownloadMbps =
  cityProfiles.reduce((total, city) => total + city.snapshot.internet.downloadMbps, 0) / cityProfiles.length

const relativePercent = (value: number, average: number) =>
  Math.round(Math.abs((value - average) / average) * 100)

export interface CityIndicators {
  cheapHousing: boolean
  fastInternet: boolean
  eliteDining: boolean
}

export interface CityIndicatorSummary {
  restaurants: number
  bars: number
  housing: string
  internet: string
}

export function getCityIndicators(city: CityProfile): CityIndicators {
  const housingTier = housingTiers.get(city.id)
  return {
    cheapHousing: housingTier?.tier === 'cheap',
    fastInternet: city.snapshot.internet.downloadMbps >= CITY_INDICATOR_THRESHOLDS.fastInternetMbps,
    eliteDining: world50RestaurantCount(city) >= CITY_INDICATOR_THRESHOLDS.eliteDiningCount
  }
}

export function getCityIndicatorSummary(city: CityProfile): CityIndicatorSummary {
  const housingTier = housingTiers.get(city.id)
  const internetPercent = relativePercent(city.snapshot.internet.downloadMbps, averageDownloadMbps)

  return {
    restaurants: world50RestaurantCount(city),
    bars: city.details.bars?.length ?? 0,
    housing: housingTier
      ? `${housingTier.label} · ${formatHousingPrice(housingTier.medianMonthlyUSD)}/30 nights`
      : 'No Airbnb snapshot',
    internet: `${internetPercent}% ${city.snapshot.internet.downloadMbps >= averageDownloadMbps ? 'above' : 'below'} average`
  }
}
