<script setup lang="ts">
import CityExplorer from '~/components/CityExplorer.vue'
import { findCityBySlug, getCityPageMeta } from '~~/data/city-pages'

const route = useRoute()
const slug = String(route.params.slug)
const city = findCityBySlug(slug)
if (!city) throw createError({ statusCode: 404, statusMessage: 'City not found' })

const config = useRuntimeConfig()
const requestUrl = useRequestURL()
const configuredSiteUrl = String(config.public.siteUrl || '')
const siteUrl = configuredSiteUrl && configuredSiteUrl !== 'http://localhost:3000'
  ? configuredSiteUrl
  : requestUrl.origin
const meta = getCityPageMeta(city, siteUrl)

useSeoMeta({
  title: meta.title,
  description: meta.description,
  ogTitle: meta.title,
  ogDescription: meta.description,
  ogType: 'website',
  ogUrl: meta.canonical,
  twitterCard: 'summary',
  twitterTitle: meta.title,
  twitterDescription: meta.description
})

useHead({
  link: [
    { rel: 'canonical', href: meta.canonical },
    { rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' }
  ],
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'TouristDestination',
      name: `${city.name}, ${city.country}`,
      description: meta.description,
      url: meta.canonical,
      geo: {
        '@type': 'GeoCoordinates',
        latitude: city.coordinates[1],
        longitude: city.coordinates[0]
      },
      touristType: ['Digital nomads', 'Remote workers', 'Long-stay travelers']
    })
  }]
})
</script>

<template>
  <CityExplorer :initial-city-slug="slug" />
</template>
