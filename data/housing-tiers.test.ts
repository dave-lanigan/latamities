import { expect, test } from 'bun:test'
import { createSnapshot } from '../scripts/update-airbnb-averages.mjs'
import { getAirbnbPriceSliderConfig, getHousingTiers, matchesAirbnbPriceFilter } from './housing-tiers'

const exportMetadata = {
  source: 'Test fixture',
  collectedAt: '2026-01-01',
  checkin: '2026-02-01',
  checkout: '2026-03-03',
  currency: 'USD',
  priceBasis: 'total-including-fees-and-taxes',
  adults: 1,
  roomType: 'entire-home',
  maxBedrooms: 1
}

const cityQuotes = (cityId: string, ...prices: number[]) => ({
  cityId,
  quotes: prices.map((totalCents, index) => ({ listingId: String(index), totalCents }))
})

test('keeps distinct listings at the same price and counts duplicate IDs once', () => {
  const city = cityQuotes('lima', 10000, 10000, 30000)
  city.quotes.push(city.quotes[1])
  const snapshot = createSnapshot({ ...exportMetadata, cities: [city] })
  expect(snapshot.cities).toEqual([{ cityId: 'lima', medianTotalCents: 10000, sampleSize: 3 }])
})

test('rejects incompatible dates, currencies, fee bases and conflicting quotes', () => {
  const city = cityQuotes('lima', 10000, 20000, 30000)
  const input = { ...exportMetadata, cities: [city] }
  expect(() => createSnapshot({ ...input, checkout: '2026-03-04' })).toThrow()
  expect(() => createSnapshot({ ...input, currency: 'CAD' })).toThrow()
  expect(() => createSnapshot({ ...input, priceBasis: 'nightly' })).toThrow()
  city.quotes.push({ ...city.quotes[0], totalCents: 20000 })
  expect(() => createSnapshot(input)).toThrow('Conflicting prices')
})

test('ranks the latest comparable run without mixing runs or ranking sparse samples', () => {
  const cities = [cityQuotes('lima', 10000, 20000, 30000), cityQuotes('bogota', 20000, 30000, 40000), cityQuotes('quito', 30000, 40000, 50000), cityQuotes('cusco', 60000)]
  const comparable = createSnapshot({ ...exportMetadata, cities })
  const pilot = createSnapshot({ ...exportMetadata, collectedAt: '2026-01-02', cities: [cityQuotes('lima', 50000, 60000, 70000)] })
  const tiers = getHousingTiers({ comparable, pilot })
  expect([...tiers.values()].map(({ tier }) => tier)).toEqual(['cheap', 'moderate', 'pricey'])
  expect(tiers.get('lima')?.medianMonthlyUSD).toBe(200)
  expect(tiers.has('cusco')).toBe(false)
  expect(getHousingTiers({ pilot }).get('lima')?.tier).toBe('unknown')
  expect(getHousingTiers({}).size).toBe(0)
})

test('assigns equal medians to the same tier', () => {
  const cities = ['lima', 'bogota', 'quito'].map((id) => cityQuotes(id, 10000, 20000, 30000))
  const tiers = getHousingTiers({ run: createSnapshot({ ...exportMetadata, cities }) })
  expect([...tiers.values()].map(({ tier }) => tier)).toEqual(['moderate', 'moderate', 'moderate'])
})

test('derives Airbnb price slider bounds with an Any notch above the highest city', () => {
  const cities = [
    cityQuotes('cochabamba', 52000, 52000, 52000),
    cityQuotes('lima', 137000, 137000, 137000),
    cityQuotes('salvador', 225000, 225000, 225000)
  ]
  const tiers = getHousingTiers({ run: createSnapshot({ ...exportMetadata, cities }) })
  expect(getAirbnbPriceSliderConfig(tiers)).toEqual({ min: 500, max: 2300, step: 50 })
  expect(getAirbnbPriceSliderConfig(new Map())).toEqual({ min: 500, max: 2500, step: 50 })
})

test('filters cities by max Airbnb price while keeping missing snapshots when unfiltered', () => {
  const cities = [
    cityQuotes('cochabamba', 52000, 52000, 52000),
    cityQuotes('lima', 137000, 137000, 137000),
    cityQuotes('salvador', 225000, 225000, 225000)
  ]
  const tiers = getHousingTiers({ run: createSnapshot({ ...exportMetadata, cities }) })
  const { max } = getAirbnbPriceSliderConfig(tiers)

  // At slider max ("Any"), every city passes including those without an Airbnb snapshot.
  expect(matchesAirbnbPriceFilter(tiers.get('salvador'), max, max)).toBe(true)
  expect(matchesAirbnbPriceFilter(undefined, max, max)).toBe(true)

  // Below slider max, only cities with snapshots at or below the cap pass.
  expect(matchesAirbnbPriceFilter(tiers.get('cochabamba'), 1370, max)).toBe(true)
  expect(matchesAirbnbPriceFilter(tiers.get('lima'), 1370, max)).toBe(true)
  expect(matchesAirbnbPriceFilter(tiers.get('salvador'), 1370, max)).toBe(false)
  expect(matchesAirbnbPriceFilter(undefined, 2250, max)).toBe(false)
})