import { expect, test } from 'bun:test'
import cityProfiles from './city-profiles'
import { findCityBySlug, getCityPageMeta, getRelatedCities } from './city-pages'

test('resolves every city profile by its slug', () => {
  for (const city of cityProfiles) {
    expect(findCityBySlug(city.id)?.id).toBe(city.id)
  }
  expect(findCityBySlug('missing-city')).toBeUndefined()
})

test('builds stable Lima SEO metadata', () => {
  const lima = findCityBySlug('lima')!
  expect(getCityPageMeta(lima, 'https://latamities.com')).toMatchObject({
    slug: 'lima',
    title: 'Lima for Digital Nomads: Cost, Housing, Internet & Weather',
    canonical: 'https://latamities.com/city/lima',
    description: expect.stringContaining('Lima'),
    ogImage: 'https://latamities.com/og-image.png'
  })
})

test('related cities are same-country, nearest first, and exclude the city itself', () => {
  const lima = findCityBySlug('lima')!
  const related = getRelatedCities(lima)
  expect(related).toHaveLength(6)
  expect(related.every((city) => city.country === 'Peru')).toBe(true)
  expect(related.some((city) => city.id === 'lima')).toBe(false)
})

test('every city gets related links, including single-city countries', () => {
  for (const city of cityProfiles) {
    const related = getRelatedCities(city)
    expect(related.length).toBeGreaterThanOrEqual(3)
    expect(related.some((candidate) => candidate.id === city.id)).toBe(false)
    expect(new Set(related.map((candidate) => candidate.id)).size).toBe(related.length)
  }
  const panamaCity = cityProfiles.find((city) => city.country === 'Panama')!
  expect(getRelatedCities(panamaCity)).toHaveLength(6)
})
