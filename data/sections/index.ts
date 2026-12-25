import coreData from './core.json'
import aboutData from './about.json'
import foodAndDrinkData from './food-and-drink.json'
import internetData from './internet.json'
import climateData from './climate.json'
import staysData from './stays.json'
import airportsData from './airports.json'
import workData from './work.json'
import placesData from './places.json'
import outdoorsData from './outdoors.json'
import activitiesData from './activities.json'
import type {
  CityAboutSection,
  CityActivitiesSection,
  CityAirportSection,
  CityClimateSection,
  CityCoreSection,
  CityInternetSection,
  CityOutdoorGuide,
  CityPlacesSection,
  CityStaysSection,
  CityWorkSection,
  FoodAndDrinkProfile
} from './types'

export const citySections = {
  core: coreData as CityCoreSection[],
  about: aboutData as Record<string, CityAboutSection>,
  foodAndDrink: foodAndDrinkData as Record<string, FoodAndDrinkProfile>,
  internet: internetData as Record<string, CityInternetSection>,
  climate: climateData as Record<string, CityClimateSection>,
  stays: staysData as Record<string, CityStaysSection>,
  airports: airportsData as Record<string, CityAirportSection>,
  work: workData as Record<string, CityWorkSection>,
  places: placesData as Record<string, CityPlacesSection>,
  outdoors: outdoorsData as Record<string, CityOutdoorGuide>,
  activities: activitiesData as Record<string, CityActivitiesSection>
}
