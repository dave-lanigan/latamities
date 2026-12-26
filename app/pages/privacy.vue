<script setup lang="ts">
useHead({ title: 'Privacy Policy — LatAmities' })
</script>

<template>
  <main class="mx-auto max-w-2xl px-5 py-10 pb-20 text-slate-800">
    <NuxtLink to="/" class="text-sm text-teal-700 underline">← LatAmities</NuxtLink>
    <h1 class="mt-4 text-3xl font-bold">Privacy Policy</h1>
    <p class="mt-2 text-sm text-slate-500">Last updated December 25, 2026.</p>

    <p class="mt-6">
      LatAmities has no user accounts and does not ask for your name, email, or
      payment details. This page explains the limited data involved in running
      the site.
    </p>

    <h2 class="mt-8 text-xl font-semibold">Analytics</h2>
    <p class="mt-3">
      We use Vercel Web Analytics to see aggregate traffic, such as page views
      and which city pages are popular. It is designed to measure visits
      without identifying individual visitors. Our hosting provider, Vercel,
      also processes standard server logs (such as IP address and browser type)
      to deliver and secure the site.
    </p>

    <h2 class="mt-8 text-xl font-semibold">Your location</h2>
    <p class="mt-3">
      City pages include a flight-cost estimate. To work out your nearest
      departure airport, the site asks your browser for your location. Your
      coordinates are used in your browser to pick that airport; the flight
      price request itself contains only airport codes. We do not store your
      location. If you decline the browser prompt, the estimate simply does
      not load.
    </p>

    <h2 class="mt-8 text-xl font-semibold">Affiliate partners and third-party scripts</h2>
    <p class="mt-3">
      Some links are affiliate links, and the site loads scripts from Stay22
      and Travelpayouts that turn certain outbound links into affiliate links
      and measure clicks. Partners include Booking.com and Vrbo (via Stay22),
      Aviasales flights, Airalo and Saily eSIMs (via Travelpayouts), and Wise.
    </p>
    <p class="mt-4">
      When you click an affiliate link, that partner may set cookies or similar
      identifiers to attribute a booking or purchase, under its own privacy
      policy. We receive aggregate click and commission reports, not your
      payment details.
    </p>

    <h2 class="mt-8 text-xl font-semibold">Cookies</h2>
    <p class="mt-3">
      LatAmities does not set advertising cookies of its own. Third parties
      named above may set cookies when their scripts load or when you follow
      their links. You can block or delete cookies in your browser settings;
      the city guide will still work.
    </p>

    <h2 class="mt-8 text-xl font-semibold">What we do not do</h2>
    <p class="mt-3">
      We do not sell personal data, run user accounts, send marketing email, or
      collect payment information.
    </p>

    <h2 class="mt-8 text-xl font-semibold">Changes</h2>
    <p class="mt-3">
      If the site's data practices change, this page will be updated and the
      date at the top will change.
    </p>
  </main>
</template>
