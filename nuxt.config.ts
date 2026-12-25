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
  mapbox: {
    accessToken: process.env.NUXT_MAPBOX_TOKEN || ''
  },
  runtimeConfig: {
    public: {
      siteUrl: process.env.NUXT_PUBLIC_SITE_URL || 'http://localhost:3000',
      // Affiliate monetization — all empty by default (disabled, partner
      // cards hidden). See data/affiliates.ts and docs/affiliates.md.
      stay22Id: process.env.NUXT_PUBLIC_STAY22_ID || '',
      stay22ScriptUrl: process.env.NUXT_PUBLIC_STAY22_SCRIPT_URL || '',
      airaloAffiliateUrl: process.env.NUXT_PUBLIC_AIRALO_AFFILIATE_URL || '',
      skyscannerAffiliateUrl: process.env.NUXT_PUBLIC_SKYSCANNER_AFFILIATE_URL || '',
      wiseAffiliateUrl: process.env.NUXT_PUBLIC_WISE_AFFILIATE_URL || ''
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
