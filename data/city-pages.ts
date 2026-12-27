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

const distanceSquared = (a: CityProfile, b: CityProfile): number => {
  const lngScale = Math.cos((a.coordinates[1] * Math.PI) / 180)
  const dx = (a.coordinates[0] - b.coordinates[0]) * lngScale
  const dy = a.coordinates[1] - b.coordinates[1]
  return dx * dx + dy * dy
}

/**
 * Cities to link to from a city page: nearest same-country cities first,
 * filled with the nearest cities overall when the country has too few
 * (e.g. Panama has one city), so every page links onward.
 */
export function getRelatedCities(city: CityProfile, limit = 6): CityProfile[] {
  const others = cityProfiles
    .filter((candidate) => candidate.id !== city.id)
    .sort((a, b) => distanceSquared(city, a) - distanceSquared(city, b) || a.id.localeCompare(b.id))
  const sameCountry = others.filter((candidate) => candidate.country === city.country)
  const related = sameCountry.slice(0, limit)
  if (related.length < 3) {
    for (const candidate of others) {
      if (related.length >= limit) break
      if (!related.includes(candidate)) related.push(candidate)
    }
  }
  return related
}
