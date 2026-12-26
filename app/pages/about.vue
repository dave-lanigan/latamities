<script setup lang="ts">
useHead({ title: 'About — LatAmities' })
</script>

<template>
  <main class="mx-auto max-w-2xl px-5 py-10 pb-20 text-slate-800">
    <NuxtLink to="/" class="text-sm text-teal-700 underline">← LatAmities</NuxtLink>
    <h1 class="mt-4 text-3xl font-bold">About LatAmities</h1>

    <p class="mt-6">
      LatAmities is a map-first guide to cities in Latin America for remote
      workers and long-stay travelers. Each city profile covers neighborhoods
      and stays, cost of living, working there, flights, local apps, and
      activities like running, surfing, golfing, and trekking.
    </p>
    <p class="mt-4">
      The goal is practical: help you compare cities and decide where to go
      next, without digging through dozens of tabs.
    </p>

    <h2 class="mt-8 text-xl font-semibold">About the data</h2>
    <p class="mt-3">
      City data is compiled from public and official sources where available,
      and prices are estimates that change over time. Flight prices shown are
      cached estimates, not live quotes. Always check the final price and
      details with the provider before booking.
    </p>

    <p class="mt-8 text-sm text-slate-500">
      See also our <NuxtLink to="/terms" class="underline">Terms of Service</NuxtLink>
      and <NuxtLink to="/privacy" class="underline">Privacy Policy</NuxtLink>.
    </p>
  </main>
</template>
