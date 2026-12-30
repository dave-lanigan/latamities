import { formatHousingPrice } from '~/composables/useCityIndicators'
import type { CityProfile, MonthlyDatum } from '~~/data/city-profiles'
import { housingTiers } from '~~/data/housing-snapshots'
import { getAirbnbPriceSliderConfig, matchesAirbnbPriceFilter } from '~~/data/housing-tiers'

export type UnitSystem = 'imperial' | 'metric'

export const DAYS_IN_MONTH = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31] as const

export const cToF = (value: number) => (value * 9) / 5 + 32
export const fToC = (value: number) => ((value - 32) * 5) / 9

export const tempColor = (c: number) => {
  if (c <= 10) return '#93c5fd'
  if (c <= 16) return '#67e8f9'
  if (c <= 20) return '#6ee7b7'
  if (c <= 24) return '#fde68a'
  if (c <= 28) return '#fbbf24'
  if (c <= 32) return '#f97316'
  return '#ef4444'
}

export const countWeatherDaysInBounds = (city: CityProfile, minF: number, maxF: number) =>
  city.snapshot.temperatureByMonth.reduce((total, datum, index) => {
    const f = (datum.value * 9) / 5 + 32
    return f >= minF && f <= maxF ? total + (DAYS_IN_MONTH[index] ?? 0) : total
  }, 0)

export interface CityClimateSummary {
  avgTempC: number
  avgTempF: number
  driestMonth: MonthlyDatum
  wettestMonth: MonthlyDatum
  warmestMonth: MonthlyDatum
  perfectWeatherDays: number
  temperatureByMonth: MonthlyDatum[]
  rainfallByMonth: MonthlyDatum[]
}

export function useUnits() {
  const airbnbPriceSliderConfig = getAirbnbPriceSliderConfig(housingTiers)
  const unitSystem = useState<UnitSystem>('latamities:unit-system', () => 'imperial')
  const minNiceWeatherDays = useState<number>('latamities:min-nice-days', () => 0)
  const preferredTempMinF = useState<number>('latamities:temp-min-f', () => 50)
  const preferredTempMaxF = useState<number>('latamities:temp-max-f', () => 95)
  const minPopulationM = useState<number>('latamities:min-population-m', () => 0)
  const maxAirbnbPriceUSD = useState<number>('latamities:max-airbnb-price-usd', () => airbnbPriceSliderConfig.max)

  const maxAirbnbPriceLabel = computed(() =>
    maxAirbnbPriceUSD.value >= airbnbPriceSliderConfig.max
      ? 'Any'
      : formatHousingPrice(maxAirbnbPriceUSD.value)
  )

  const cityMatchesAirbnbPrice = (city: CityProfile) =>
    matchesAirbnbPriceFilter(housingTiers.get(city.id), maxAirbnbPriceUSD.value, airbnbPriceSliderConfig.max)

  const displayTemperature = (valueC: number) =>
    unitSystem.value === 'imperial' ? Math.round(cToF(valueC)) : Math.round(valueC)

  const unitTemperatureLabel = computed(() => (unitSystem.value === 'imperial' ? '°F' : '°C'))

  const displayRainfall = (mm: number) =>
    unitSystem.value === 'imperial' ? (mm / 25.4).toFixed(1) : Math.round(mm)

  const unitRainfallLabel = computed(() => (unitSystem.value === 'imperial' ? 'in' : 'mm'))

  const temperatureSliderConfig = computed(() =>
    unitSystem.value === 'imperial'
      ? { min: 50, max: 95, step: 1 }
      : { min: 10, max: 35, step: 1 }
  )

  const preferredTempMinDisplay = computed({
    get: () => (unitSystem.value === 'imperial' ? preferredTempMinF.value : Math.round(fToC(preferredTempMinF.value))),
    set: (value: number) => {
      preferredTempMinF.value = unitSystem.value === 'imperial' ? value : cToF(value)
    }
  })

  const preferredTempMaxDisplay = computed({
    get: () => (unitSystem.value === 'imperial' ? preferredTempMaxF.value : Math.round(fToC(preferredTempMaxF.value))),
    set: (value: number) => {
      preferredTempMaxF.value = unitSystem.value === 'imperial' ? value : cToF(value)
    }
  })

  const weatherBounds = computed(() => ({
    min: Math.min(preferredTempMinF.value, preferredTempMaxF.value),
    max: Math.max(preferredTempMinF.value, preferredTempMaxF.value)
  }))

  const perfectWeatherRangeLabel = computed(() => {
    if (unitSystem.value === 'imperial') {
      return `${Math.round(weatherBounds.value.min)}–${Math.round(weatherBounds.value.max)}°F`
    }
    return `${Math.round(fToC(weatherBounds.value.min))}–${Math.round(fToC(weatherBounds.value.max))}°C`
  })

  const cityPerfectWeatherDays = (city: CityProfile) =>
    countWeatherDaysInBounds(city, weatherBounds.value.min, weatherBounds.value.max)

  const getClimateSummary = (city: CityProfile): CityClimateSummary => {
    const { rainfallByMonth, temperatureByMonth } = city.snapshot
    const avgTempC = temperatureByMonth.reduce((t, d) => t + d.value, 0) / temperatureByMonth.length
    const avgTempF = Math.round(cToF(avgTempC))
    const driestMonth = rainfallByMonth.reduce((a, b) => (b.value < a.value ? b : a))
    const wettestMonth = rainfallByMonth.reduce((a, b) => (b.value > a.value ? b : a))
    const warmestMonth = temperatureByMonth.reduce((a, b) => (b.value > a.value ? b : a))
    const perfectWeatherDays = countWeatherDaysInBounds(city, weatherBounds.value.min, weatherBounds.value.max)
    return {
      avgTempC,
      avgTempF,
      driestMonth,
      wettestMonth,
      warmestMonth,
      perfectWeatherDays,
      temperatureByMonth,
      rainfallByMonth
    }
  }

  return {
    unitSystem,
    minNiceWeatherDays,
    preferredTempMinF,
    preferredTempMaxF,
    minPopulationM,
    maxAirbnbPriceUSD,
    airbnbPriceSliderConfig,
    maxAirbnbPriceLabel,
    cityMatchesAirbnbPrice,
    displayTemperature,
    unitTemperatureLabel,
    displayRainfall,
    unitRainfallLabel,
    temperatureSliderConfig,
    preferredTempMinDisplay,
    preferredTempMaxDisplay,
    weatherBounds,
    perfectWeatherRangeLabel,
    cityPerfectWeatherDays,
    getClimateSummary,
    tempColor
  }
}
