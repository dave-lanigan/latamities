import { countryFinanceProfiles, type CountryFinanceProfile } from './country-finance'
import type { HousingTierResult } from './housing-tiers'
import { resolveResourceGroups, type ResolvedResourceLink, type ResourceGroup } from './resource-directory'
import cityProfiles, { type CityProfile } from './city-profiles'
import { citySections } from './sections'
import type {
  AirbnbStayLink,
  CityAmenityProfile,
  CityActivitiesSection,
  CityOutdoorGuide,
  PlaceHighlight
} from './sections/types'

export interface CityFlightDestination {
  iata: string
  label: string
}

export interface CityStayView {
  blurb: string
  neighborhoods: string[]
  mobility: string
  buildings: string[]
  airbnbStays: AirbnbStayLink[]
}

export interface CityExchangeSummary {
  currencyName: string
  label: string
  status: string
  note: string
  updatePlan: string
}

export interface PrimaryResourceCard {
  id: ResourceGroup['id']
  title: string
  href: string
  label: string
  isAffiliateReady: boolean
}

export interface CityViewModel {
  id: string
  city: CityProfile
  housing: HousingTierResult | null
  stays: CityStayView
  airport: CityProfile['details']['airport']
  flightDestination: CityFlightDestination | null
  amenities: CityAmenityProfile | null
  outdoors: CityOutdoorGuide | null
  activities: CityActivitiesSection | null
  finance: CountryFinanceProfile | null
  exchangeSummary: CityExchangeSummary | null
  restaurants: PlaceHighlight[]
  cafes: PlaceHighlight[]
  bars: PlaceHighlight[]
  attractions: PlaceHighlight[]
  resourceGroups: ResourceGroup[]
  flightResource: ResolvedResourceLink | null
  rideSharingOptions: ResolvedResourceLink[]
  foodDeliveryOptions: ResolvedResourceLink[]
  primaryResourceCards: PrimaryResourceCard[]
}

const profilesById = new Map<string, CityProfile>(cityProfiles.map((city) => [city.id, city]))

export function buildCityViewModel(
  cityOrSlug: CityProfile | string,
  housingTiers?: ReadonlyMap<string, HousingTierResult>,
  affiliateOverrides?: Partial<Record<string, string>>
): CityViewModel | null {
  const city = typeof cityOrSlug === 'string' ? profilesById.get(cityOrSlug) : cityOrSlug
  if (!city) return null

  const id = city.id
  const staySection = citySections.stays[id]
  const airportSection = citySections.airports[id]
  const workSection = citySections.work[id]
  const outdoors = citySections.outdoors[id] ?? null
  const activities = citySections.activities[id] ?? null
  const finance = countryFinanceProfiles[city.country] ?? null
  const resourceGroups = resolveResourceGroups(city, affiliateOverrides)

  const defaultBlurb = `${city.details.neighborhoods.slice(0, 2).join(' and ')} are the easiest starting points for most stays because they keep daily errands and transport friction relatively low. ${city.details.mobility}`

  const stays: CityStayView = {
    blurb: staySection?.blurb ?? defaultBlurb,
    neighborhoods: city.details.neighborhoods,
    mobility: city.details.mobility,
    buildings: staySection?.buildings ?? [],
    airbnbStays: staySection?.airbnbStays ?? []
  }

  const flightDestination: CityFlightDestination | null = airportSection?.iata
    ? { iata: airportSection.iata, label: airportSection.flightLabel ?? city.name }
    : null

  const amenities: CityAmenityProfile | null = workSection?.coworking && workSection?.gyms
    ? { coworking: workSection.coworking, gyms: workSection.gyms }
    : null

  const exchangeSummary: CityExchangeSummary | null = finance?.unofficialRate
    ? {
      currencyName: finance.currencyName,
      label: finance.unofficialRate.label,
      status: finance.unofficialRate.status,
      note: finance.unofficialRate.note,
      updatePlan: finance.unofficialRate.updatePlan
    }
    : null

  const rideSharingOptions = resourceGroups.find((group) => group.id === 'getting-around')?.items ?? []
  const foodDeliveryOptions = resourceGroups.find((group) => group.id === 'delivery')?.items ?? []
  const flightResource = resourceGroups.find((group) => group.id === 'flights')?.items[0] ?? null
  const primaryResourceCards: PrimaryResourceCard[] = resourceGroups.flatMap((group) => {
    const primaryItem = group.items[0]
    if (!primaryItem) return []
    // eSIM/data links live in the "Working Here" section (WorkSection),
    // not in the Resources list at the bottom of the page.
    if (group.id === 'connectivity') return []
    // Partner cards render only when a real affiliate link is configured
    // (e.g. Wise via NUXT_PUBLIC_WISE_AFFILIATE_URL) — never a placeholder
    // card pointing at the plain website.
    if (!primaryItem.isAffiliateReady) return []
    return [{
      id: group.id,
      title: group.title,
      href: primaryItem.href,
      label: primaryItem.label,
      isAffiliateReady: primaryItem.isAffiliateReady
    }]
  })

  return {
    id,
    city,
    housing: housingTiers?.get(id) ?? null,
    stays,
    airport: city.details.airport,
    flightDestination,
    amenities,
    outdoors,
    activities,
    finance,
    exchangeSummary,
    restaurants: city.details.restaurants ?? [],
    cafes: city.details.cafes ?? [],
    bars: city.details.bars ?? [],
    attractions: city.details.attractions ?? [],
    resourceGroups,
    flightResource,
    rideSharingOptions,
    foodDeliveryOptions,
    primaryResourceCards
  }
}
