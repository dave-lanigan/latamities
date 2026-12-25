// Stay22 Let Me Allez loader (client-only).
//
// Reproduces David's generated Stay22 snippet exactly, config-gated:
//   window.Stay22 = window.Stay22 || {}
//   window.Stay22.params = { lmaID: '<NUXT_PUBLIC_STAY22_ID>' }
//   then async-load <NUXT_PUBLIC_STAY22_SCRIPT_URL>
//     (https://lma.stay22.com/letmeallez.js for David's account).
//
// The params MUST be set before the script loads — the script reads
// window.Stay22.params.lmaID to attribute bookings. Injecting the script
// URL alone earns nothing. Both env vars must be set or this is a no-op.
//
// Once loaded, Stay22 converts the site's existing accommodation links
// into tracked affiliate links via its partners (Booking, Vrbo, Expedia,
// etc. — Stay22 has no Airbnb association). See docs/affiliates.md.

import { getAffiliateConfig, isStay22Ready } from '~~/data/affiliates'

declare global {
  interface Window {
    Stay22?: { params?: { lmaID: string } }
  }
}

export default defineNuxtPlugin(() => {
  const config = getAffiliateConfig(useRuntimeConfig().public)

  if (!isStay22Ready(config)) return

  // Guard against double-injection (e.g. HMR / repeat navigation).
  if (document.querySelector(`script[src="${config.stay22ScriptUrl}"]`)) return

  window.Stay22 = window.Stay22 || {}
  window.Stay22.params = { lmaID: config.stay22Id }

  const script = document.createElement('script')
  script.src = config.stay22ScriptUrl
  script.async = true
  script.dataset.stay22 = 'let-me-allez'
  document.head.appendChild(script)
})
