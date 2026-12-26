import { expect, test } from 'bun:test'
import cityProfiles from './city-profiles'
import { findCityBySlug, getCityPageMeta } from './city-pages'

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
