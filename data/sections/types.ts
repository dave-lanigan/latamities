export interface MonthlyDatum {
  month: string
  value: number
}

export interface PlaceHighlight {
  name: string
  note?: string
  link?: string
}

export interface FoodAndDrinkProfile {
  foods: string[]
  coffee: string
  wine: string
  spirits: string[]
  cocktails: string[]
}

export interface CityCoreSection {
  id: string
  name: string
  country: string
  /** IANA time zone for this city, e.g. "America/Manaus" (per-city, not per-country). */
  timezone: string
  coordinates: [number, number]
  populationMetro: string
  altitudeM: number
  landscape: string
  purchasingPowerRank: number
}

export interface CityAboutSection {
  tagline: string
  overview: string
  bestFor: string[]
  watchouts: string[]
  pace: string
  knownFor?: string[]
}

export interface CityInternetSection {
  downloadMbps: number
  uploadMbps: number
  latencyMs: number
}

export interface CityClimateSection {
  temperatureByMonth: number[]
  rainfallByMonth: number[]
  climateNote: string
  timeToNature: string
}

export interface AirbnbStayLink {
  label: string
  url: string
  note?: string
}

export interface CityStaysSection {
  neighborhoods: string[]
  mobility: string
  blurb?: string
  buildings?: string[]
  airbnbStays?: AirbnbStayLink[]
}

export interface CityAirportSection {
  description: string
  rideshareFromAirport: boolean
  rideshareNote?: string
  iata?: string
  flightLabel?: string
}

export interface AmenityListing {
  name: string
  note?: string
}

export interface CityAmenityProfile {
  coworking: {
    summary: string
    dayPassUSD?: number
    monthlyUSD?: number
    examples: AmenityListing[]
  }
  gyms: {
    summary: string
    monthlyUSD?: number
    examples: AmenityListing[]
  }
}

export interface CityWorkSection {
  workstyle: string
  coworking?: CityAmenityProfile['coworking']
  gyms?: CityAmenityProfile['gyms']
}

export interface CityPlacesSection {
  restaurants?: PlaceHighlight[]
  cafes?: PlaceHighlight[]
  bars?: PlaceHighlight[]
  attractions?: PlaceHighlight[]
}

export interface OutdoorItem {
  name: string
  note?: string
}

export interface CityOutdoorGuide {
  summary: string
  activities: OutdoorItem[]
}

export interface ActivityLink {
  label: string
  url: string
}

export interface ActivitySubsection {
  available?: boolean
  blurb: string | null
  sourceUrl?: string
  links?: ActivityLink[]
}

export interface CityActivitiesSection {
  running: ActivitySubsection
  surfing: ActivitySubsection
  golfing: ActivitySubsection
  trekking: ActivitySubsection
}
