import { citySections } from './sections'
import type { FoodAndDrinkProfile, MonthlyDatum, PlaceHighlight } from './sections/types'

export type { FoodAndDrinkProfile, MonthlyDatum, PlaceHighlight }

export interface CityProfile {
  id: string
  name: string
  country: string
  /** IANA time zone for this city, e.g. "America/Manaus". */
  timezone: string
  coordinates: [number, number]
  snapshot: {
    populationMetro: string
    altitudeM: number
    landscape: string
    purchasingPowerRank: number
    internet: {
      downloadMbps: number
      uploadMbps: number
      latencyMs: number
    }
    temperatureByMonth: MonthlyDatum[]
    rainfallByMonth: MonthlyDatum[]
  }
  details: {
    tagline: string
    overview: string
    bestFor: string[]
    watchouts: string[]
    neighborhoods: string[]
    mobility: string
    climateNote: string
    workstyle: string
    pace: string
    airport: {
      description: string
      rideshareFromAirport: boolean
      rideshareNote?: string
    }
    timeToNature: string
    knownFor?: string[]
    foodAndDrink?: FoodAndDrinkProfile
    airbnb?: { avgMonthlyUSD: number | null; sampleSize?: number; updatedAt?: string }
    restaurants?: PlaceHighlight[]
    cafes?: PlaceHighlight[]
    bars?: PlaceHighlight[]
    attractions?: PlaceHighlight[]
  }
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] as const

const toMonthlySeries = (values: number[]): MonthlyDatum[] =>
  MONTHS.map((month, index) => ({ month, value: values[index] ?? 0 }))

const requireSection = <T>(record: Record<string, T>, cityId: string, sectionName: string): T => {
  const value = record[cityId]
  if (!value) {
    throw new Error(`Missing "${sectionName}" section data for city "${cityId}"`)
  }
  return value
}

const orderedProfiles: CityProfile[] = citySections.core.map((core) => {
  const id = core.id
  const about = requireSection(citySections.about, id, 'about')
  const internet = requireSection(citySections.internet, id, 'internet')
  const climate = requireSection(citySections.climate, id, 'climate')
  const stays = requireSection(citySections.stays, id, 'stays')
  const airport = requireSection(citySections.airports, id, 'airports')
  const work = requireSection(citySections.work, id, 'work')
  const foodAndDrink = citySections.foodAndDrink[id]
  const places = citySections.places[id]

  const details: CityProfile['details'] = {
    tagline: about.tagline,
    overview: about.overview,
    bestFor: about.bestFor,
    watchouts: about.watchouts,
    neighborhoods: stays.neighborhoods,
    mobility: stays.mobility,
    climateNote: climate.climateNote,
    workstyle: work.workstyle,
    pace: about.pace,
    airport: {
      description: airport.description,
      rideshareFromAirport: airport.rideshareFromAirport,
      ...(airport.rideshareNote ? { rideshareNote: airport.rideshareNote } : {})
    },
    timeToNature: climate.timeToNature,
    ...(about.knownFor?.length ? { knownFor: about.knownFor } : {}),
    ...(foodAndDrink ? { foodAndDrink } : {}),
    ...(places?.restaurants?.length ? { restaurants: places.restaurants } : {}),
    ...(places?.cafes?.length ? { cafes: places.cafes } : {}),
    ...(places?.bars?.length ? { bars: places.bars } : {}),
    ...(places?.attractions?.length ? { attractions: places.attractions } : {})
  }

  return {
    id,
    name: core.name,
    country: core.country,
    timezone: core.timezone,
    coordinates: core.coordinates,
    snapshot: {
      populationMetro: core.populationMetro,
      altitudeM: core.altitudeM,
      landscape: core.landscape,
      purchasingPowerRank: core.purchasingPowerRank,
      internet,
      temperatureByMonth: toMonthlySeries(climate.temperatureByMonth),
      rainfallByMonth: toMonthlySeries(climate.rainfallByMonth)
    },
    details
  }
})

export default orderedProfiles
