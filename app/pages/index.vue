<script setup lang="ts">
import CityExplorer from '~/components/CityExplorer.vue'
import cityProfiles from '~~/data/city-profiles'
</script>

<template>
  <CityExplorer />
  <nav aria-label="Cities" class="sr-only">
    <ul>
      <li v-for="city in cityProfiles" :key="city.id">
        <NuxtLink :to="`/city/${city.id}`">{{ city.name }}, {{ city.country }}</NuxtLink>
      </li>
    </ul>
  </nav>
</template>
