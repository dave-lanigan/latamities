import { resolve } from 'path'
import { fileURLToPath } from 'node:url'

export default defineNuxtConfig({
  modules: [
    'nuxt-mapbox',
    '@nuxtjs/tailwindcss',
    (_options, nuxt) => {
      nuxt.hook('modules:done', () => {
        const postcssOptions = nuxt.options.postcss ?? (nuxt.options.build as any).postcss?.postcssOptions ?? (nuxt.options.build as any).postcss
        const plugins = postcssOptions?.plugins
        if (plugins?.tailwindcss && typeof plugins.tailwindcss === 'string' && plugins.tailwindcss.includes('.nuxt')) {
          plugins.tailwindcss = resolve(nuxt.options.rootDir ?? process.cwd(), 'tailwind.config.ts')
        }
      })
    }
  ],
  app: {
    head: {
      link: [
        { rel: 'icon', href: '/favicon.ico', sizes: '32x32' },
        { rel: 'icon', type: 'image/svg+xml', href: '/icon.svg' },
        { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' }
      ],
      script: [
        // Vercel Web Analytics. Script tag instead of @vercel/analytics:
        // the package's optional vue-router peer is ^4 and npm (Vercel's
        // installer) refuses to install it alongside vue-router 5.
        { src: '/_vercel/insights/script.js', defer: true }
      ]
    }
  },
  mapbox: {
    accessToken: process.env.NUXT_MAPBOX_TOKEN || ''
  },
  nitro: {
    // Bundles neighborhood boundary GeoJSON into the server build; serverless functions cannot read data/ at runtime.
    serverAssets: [{
      baseName: 'neighborhood-boundaries',
      dir: fileURLToPath(new URL('./data/neighborhood-boundaries', import.meta.url)),
      pattern: '*.geojson'
    }]
  },
  runtimeConfig: {
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      // Affiliate monetization — all empty by default (disabled). See data/affiliates.ts
      // and docs/affiliates.md. Do not hardcode real affiliate IDs or links here.
      stay22Id: process.env.NUXT_PUBLIC_STAY22_ID || '',
      stay22ScriptUrl: process.env.NUXT_PUBLIC_STAY22_SCRIPT_URL || '',
      airaloAffiliateUrl: process.env.NUXT_PUBLIC_AIRALO_AFFILIATE_URL || '',
      wiseAffiliateUrl: process.env.NUXT_PUBLIC_WISE_AFFILIATE_URL || '',
      travelpayoutsDriveScriptUrl: process.env.NUXT_PUBLIC_TRAVELPAYOUTS_DRIVE_SCRIPT_URL || ''
    },
    mapboxToken: process.env.NUXT_MAPBOX_TOKEN || '',
    // Travelpayouts / Aviasales Data API token for the flight-cost card.
    // Server-only: set TRAVELPAYOUTS_API_TOKEN in Vercel (Production +
    // Preview); never rename to NUXT_PUBLIC_*. Unset = card shows no price
    // estimate, affiliate link still works. Token is in the Travelpayouts
    // dashboard under Profile -> API token.
    travelpayoutsApiToken: process.env.TRAVELPAYOUTS_API_TOKEN || ''
  },
  css: ['~/assets/css/main.css'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true }
})
