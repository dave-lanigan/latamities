<script setup lang="ts">
import CityExplorer from '~/components/CityExplorer.vue'
import { useSiteUrl } from '~/composables/useSiteUrl'
import { findCityBySlug, getCityPageMeta } from '~~/data/city-pages'

const route = useRoute()
const slug = String(route.params.slug)
const city = findCityBySlug(slug)
if (!city) throw createError({ statusCode: 404, statusMessage: 'City not found' })

const meta = getCityPageMeta(city, useSiteUrl())

useSeoMeta({
  title: meta.title,
  description: meta.description,
  ogTitle: meta.title,
  ogDescription: meta.description,
  ogType: 'website',
  ogUrl: meta.canonical,
  ogImage: meta.ogImage,
  ogImageWidth: 1200,
  ogImageHeight: 630,
  ogImageAlt: 'LatAmities: map-first city guides for remote workers in Latin America',
  twitterCard: 'summary_large_image',
  twitterTitle: meta.title,
  twitterDescription: meta.description,
  twitterImage: meta.ogImage
})

useHead({
  link: [
    { rel: 'canonical', href: meta.canonical }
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
