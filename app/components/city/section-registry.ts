import type { Component } from 'vue'
import AboutSection from '~/components/city/sections/AboutSection.vue'
import AmenitiesSection from '~/components/city/sections/AmenitiesSection.vue'
import AttractionsSection from '~/components/city/sections/AttractionsSection.vue'
import ClimateSection from '~/components/city/sections/ClimateSection.vue'
import FlightsSection from '~/components/city/sections/FlightsSection.vue'
import MoneySection from '~/components/city/sections/MoneySection.vue'
import ResourcesSection from '~/components/city/sections/ResourcesSection.vue'
import ServicesSection from '~/components/city/sections/ServicesSection.vue'
import StaysSection from '~/components/city/sections/StaysSection.vue'
import WorkSection from '~/components/city/sections/WorkSection.vue'
import PlaceListSection from '~/components/city/shared/PlaceListSection.vue'
import type { CityViewModel } from '~~/data/city-view-model'

export interface CitySectionDefinition {
  id: string
  title: string
  component: Component
  wrappedInAccordion?: boolean
  defaultOpen?: boolean
  isVisible?: (vm: CityViewModel) => boolean
  getProps?: (vm: CityViewModel) => Record<string, unknown>
}

export const CITY_SECTIONS: CitySectionDefinition[] = [
  {
    id: 'about',
    title: 'About',
    component: AboutSection,
    defaultOpen: true
  },
  {
    id: 'stays',
    title: 'Neighborhoods & Stays',
    component: StaysSection,
    defaultOpen: true
  },
  {
    id: 'flights',
    title: 'Flights',
    component: FlightsSection,
    defaultOpen: true
  },
  {
    id: 'work',
    title: 'Working Here',
    component: WorkSection,
    defaultOpen: true
  },
  {
    id: 'amenities',
    title: 'Coworking & Gyms',
    component: AmenitiesSection,
    defaultOpen: true,
    isVisible: (vm) => Boolean(vm.amenities)
  },
  {
    id: 'services',
    title: 'Ride Sharing & Food Delivery',
    component: ServicesSection,
    defaultOpen: true,
    isVisible: (vm) => vm.rideSharingOptions.length > 0 || vm.foodDeliveryOptions.length > 0
  },
  {
    id: 'restaurants',
    title: 'Restaurants',
    component: PlaceListSection,
    defaultOpen: true,
    isVisible: (vm) => vm.restaurants.length > 0,
    getProps: (vm) => ({
      items: vm.restaurants,
      heading: 'Where to eat',
      subheading: 'Local restaurant recommendations',
      accent: 'amber',
      browseLabel: 'Browse all restaurants on the map',
      browseQuerySuffix: 'restaurants'
    })
  },
  {
    id: 'cafes',
    title: 'Cafes',
    component: PlaceListSection,
    defaultOpen: true,
    isVisible: (vm) => vm.cafes.length > 0,
    getProps: (vm) => ({
      items: vm.cafes,
      accent: 'amber',
      browseLabel: 'Open cafe map',
      browseQuerySuffix: 'cafes'
    })
  },
  {
    id: 'bars',
    title: 'Bars',
    component: PlaceListSection,
    defaultOpen: true,
    isVisible: (vm) => vm.bars.length > 0,
    getProps: (vm) => ({
      items: vm.bars,
      heading: 'After dark',
      subheading: 'Cocktail and bar recommendations',
      accent: 'fuchsia',
      browseLabel: 'Browse all bars on the map',
      browseQuerySuffix: 'cocktail bars'
    })
  },
  {
    id: 'attractions',
    title: 'Top Attractions',
    component: AttractionsSection,
    defaultOpen: true
  },
  {
    id: 'climate',
    title: 'Climate & Nature',
    component: ClimateSection,
    defaultOpen: true
  },
  {
    id: 'money',
    title: 'Money & Exchange',
    component: MoneySection,
    defaultOpen: true,
    isVisible: (vm) => Boolean(vm.exchangeSummary)
  },
  {
    id: 'resources',
    title: 'Resources',
    component: ResourcesSection,
    wrappedInAccordion: false,
    isVisible: (vm) => vm.primaryResourceCards.length > 0
  }
]
