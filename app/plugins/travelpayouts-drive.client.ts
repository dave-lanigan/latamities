// Travelpayouts Drive loader (client-only).
//
// Reproduces David's manual-install Drive snippet behavior, config-gated:
// async-load <NUXT_PUBLIC_TRAVELPAYOUTS_DRIVE_SCRIPT_URL> with
// data-cmp-ab="2" set on the injected script, appended to document.head.
// David's account script is https://emrldco.com/NjI0NDg5.js?t=624489 —
// set via env var, never hardcoded here. Empty env var = no-op.
// See docs/affiliates.md.

import { getAffiliateConfig, isTravelpayoutsDriveReady } from '~~/data/affiliates'

export default defineNuxtPlugin(() => {
  const config = getAffiliateConfig(useRuntimeConfig().public)

  if (!isTravelpayoutsDriveReady(config)) return

  // Guard against double-injection (e.g. HMR / repeat navigation).
  if (document.querySelector(`script[src="${config.travelpayoutsDriveScriptUrl}"]`)) return

  const script = document.createElement('script')
  script.async = true
  script.setAttribute('data-cmp-ab', '2')
  script.src = config.travelpayoutsDriveScriptUrl
  document.head.appendChild(script)
})
