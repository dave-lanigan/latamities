import { resolve } from 'path'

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
    skyscannerApiKey: process.env.NUXT_SKYSCANNER_API_KEY || '',
    skyscannerMarket: process.env.NUXT_SKYSCANNER_MARKET || 'US',
    skyscannerLocale: process.env.NUXT_SKYSCANNER_LOCALE || 'en-US',
    skyscannerCurrency: process.env.NUXT_SKYSCANNER_CURRENCY || 'USD'
  },
  css: ['~/assets/css/main.css'],
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true }
})
