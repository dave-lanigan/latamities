import { describe, expect, test } from 'bun:test'
import cityProfiles from './city-profiles'
import { buildCityViewModel } from './city-view-model'
import { citySections } from './sections'

describe('city sections & view model', () => {
  test('all section files use valid slugs matching core.json with no orphans', () => {
    const coreIds = new Set(citySections.core.map((city) => city.id))
    expect(coreIds.size).toBe(citySections.core.length)

    const requiredSections = [
      citySections.about,
      citySections.internet,
      citySections.climate,
      citySections.stays,
      citySections.airports,
      citySections.work
    ]

    for (const section of requiredSections) {
      for (const id of coreIds) {
        expect(section[id]).toBeDefined()
      }
      for (const key of Object.keys(section)) {
        expect(coreIds.has(key)).toBe(true)
      }
    }

    for (const optional of [citySections.foodAndDrink, citySections.places, citySections.outdoors]) {
      for (const key of Object.keys(optional)) {
        expect(coreIds.has(key)).toBe(true)
      }
    }
  })

  test('builds a complete CityViewModel for every city without throwing', () => {
    for (const city of cityProfiles) {
      const vm = buildCityViewModel(city.id)
      expect(vm).not.toBeNull()
      expect(vm!.id).toBe(city.id)
      expect(vm!.stays.blurb.length).toBeGreaterThan(0)
      expect(vm!.stays.neighborhoods.length).toBeGreaterThan(0)
      expect(vm!.airport.description.length).toBeGreaterThan(0)
    }
    expect(buildCityViewModel('does-not-exist')).toBeNull()
  })

  test('merges section overrides, amenities, outdoors, finance, and flight IATA codes', () => {
    const ba = buildCityViewModel('buenos-aires')!
    expect(ba.flightDestination).toEqual({ iata: 'BUE', label: 'Buenos Aires' })
    expect(ba.amenities?.coworking.examples.length).toBeGreaterThan(0)
    expect(ba.outdoors?.activities.length).toBeGreaterThan(0)
    expect(ba.exchangeSummary?.label).toBe('Blue dollar')
    expect(ba.stays.buildings.length).toBeGreaterThan(0)

    const quito = buildCityViewModel('quito')!
    expect(quito.stays.airbnbStays.length).toBeGreaterThan(0)
    expect(quito.exchangeSummary).toBeNull()

    const fallbackCity = buildCityViewModel('oruro')!
    expect(fallbackCity.stays.blurb).toContain('easiest starting points')
    expect(fallbackCity.amenities).toBeNull()
  })

  test('primary resource cards exclude connectivity and unconfigured Wise', () => {
    const vm = buildCityViewModel('lima')!
    const ids = vm.primaryResourceCards.map((card) => card.id)
    // eSIM links render in "Working Here", not Resources.
    expect(ids).not.toContain('connectivity')
    // No Wise affiliate link configured = no money placeholder card.
    expect(ids).not.toContain('money-cash')
  })

  test('Wise card renders only when an affiliate link is configured', () => {
    const vm = buildCityViewModel('lima', undefined, {
      wise: 'https://wise.com/invite/example'
    })!
    const money = vm.primaryResourceCards.find((card) => card.id === 'money-cash')
    expect(money).toMatchObject({
      label: 'Wise',
      href: 'https://wise.com/invite/example',
      isAffiliateReady: true
    })
  })
})
