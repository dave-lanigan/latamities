import cityProfiles, { type CityProfile } from './city-profiles'

export interface CityPageMeta {
  slug: string
  title: string
  description: string
  canonical: string
  ogImage: string
}

export function findCityBySlug(slug: string): CityProfile | undefined {
  return cityProfiles.find((city) => city.id === slug)
}

export function getCityPageMeta(city: CityProfile, siteUrl: string): CityPageMeta {
  const baseUrl = siteUrl.replace(/\/$/, '')
  const description = `Moving to ${city.name}, ${city.country}? Compare 30-night Airbnb prices, internet, neighborhoods, weather, airport access, and practical arrival notes.`

  return {
    slug: city.id,
    title: `${city.name} for Digital Nomads: Cost, Housing, Internet & Weather`,
    description,
    canonical: `${baseUrl}/city/${city.id}`,
    ogImage: `${baseUrl}/og-image.png`
  }
}

export const cityPageSlugs = cityProfiles.map((city) => city.id)
