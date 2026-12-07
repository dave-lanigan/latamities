// Stay22 Let Me Allez loader (client-only).
//
// Injects the Stay22 script ONLY when a full script URL is configured via
// NUXT_PUBLIC_STAY22_SCRIPT_URL (copied from the Stay22 Hub > Script Builder).
// Stay22 generates this script per account — stay22.com publishes no fixed
// script URL, so this loader deliberately never guesses or builds one from
// the AID (NUXT_PUBLIC_STAY22_ID). With no script URL configured this plugin
// is a no-op and the site behaves exactly as before.
//
// Once loaded, Stay22 converts the site's existing accommodation links
// (e.g. the Airbnb search links in CityExplorer) into tracked affiliate
// links in the background. See docs/affiliates.md.

import { getAffiliateConfig, isStay22Ready } from '~~/data/affiliates'

export default defineNuxtPlugin(() => {
  const config = getAffiliateConfig(useRuntimeConfig().public)

  if (!isStay22Ready(config)) return

  // Guard against double-injection (e.g. HMR / repeat navigation).
  if (document.querySelector(`script[src="${config.stay22ScriptUrl}"]`)) return

  const script = document.createElement('script')
  script.src = config.stay22ScriptUrl
  script.async = true
  script.dataset.stay22 = 'let-me-allez'
  document.head.appendChild(script)
})
