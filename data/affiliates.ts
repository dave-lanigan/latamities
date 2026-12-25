// Central affiliate configuration for LatAmities.
//
// Everything here is config-gated and defaults to DISABLED: until David
// adds his own affiliate IDs/links via environment variables, no affiliate
// script is injected and every affiliate link falls back to the provider's
// plain website URL. Nothing in this file contains a real affiliate ID,
// tracking link, or referral link — do not add one here.
//
// Env vars (set in Vercel → Settings → Environment Variables, then redeploy):
//   NUXT_PUBLIC_STAY22_SCRIPT_URL  — Let Me Allez script URL from David's
//     generated Stay22 snippet (https://lma.stay22.com/letmeallez.js).
//   NUXT_PUBLIC_STAY22_ID          — lmaID from the same snippet. REQUIRED:
//     the loader sets window.Stay22.params = { lmaID } before injecting the
//     script, exactly like the snippet. Script URL alone earns nothing —
//     both vars must be set or Stay22 stays off.
//   NUXT_PUBLIC_AIRALO_AFFILIATE_URL — full Airalo affiliate link from
//     Travelpayouts (12%) or Impact (10%). Leave empty = Airalo links point
//     at https://www.airalo.com/ with no tracking.
//
// This module is intentionally pure (no Nuxt imports) so it can be unit
// tested with `bun test data/affiliates.test.ts`.

export const AIRALO_WEBSITE_URL = 'https://www.airalo.com/'
export const STAY22_HUB_URL = 'https://stay22.com/'

export interface AffiliateConfig {
  /** Stay22 lmaID from the generated snippet; set as window.Stay22.params.lmaID. */
  stay22Id: string
  /** Full Let Me Allez script URL copied from the Stay22 Hub Script Builder. */
  stay22ScriptUrl: string
  /** Full Airalo affiliate link from Travelpayouts or Impact. */
  airaloAffiliateUrl: string
}

export const emptyAffiliateConfig: AffiliateConfig = {
  stay22Id: '',
  stay22ScriptUrl: '',
  airaloAffiliateUrl: ''
}

/** Read affiliate config from Nuxt `runtimeConfig.public` (or any plain object with the same keys). */
export const getAffiliateConfig = (publicConfig: Record<string, unknown>): AffiliateConfig => ({
  stay22Id: String(publicConfig.stay22Id ?? '').trim(),
  stay22ScriptUrl: String(publicConfig.stay22ScriptUrl ?? '').trim(),
  airaloAffiliateUrl: String(publicConfig.airaloAffiliateUrl ?? '').trim()
})

/** True only when BOTH the script URL and lmaID are configured (snippet needs both). */
export const isStay22Ready = (config: AffiliateConfig): boolean =>
  config.stay22ScriptUrl.startsWith('https://') && config.stay22Id.length > 0

/** True only when an Airalo affiliate link has been configured. */
export const isAiraloReady = (config: AffiliateConfig): boolean =>
  config.airaloAffiliateUrl.startsWith('https://')

/**
 * Plain Booking.com city search deep link — deliberately NO affiliate code.
 * Stay22's Let Me Allez script (Booking is a Stay22 partner; Airbnb is not)
 * converts this link into a tracked affiliate link in the browser.
 * With `now`, adds a monthly-stay window: checkin +30d, checkout +60d.
 * Without `now` (server render), ss-only, so SSR/hydration never mismatch
 * on dates; the client upgrades the href after mount.
 */
export const buildBookingStayUrl = (city: string, country: string, now?: Date): string => {
  const params = new URLSearchParams({ ss: `${city}, ${country}` })
  if (now) {
    const iso = (d: Date) => d.toISOString().slice(0, 10)
    const checkin = new Date(now.getTime() + 30 * 86_400_000)
    const checkout = new Date(now.getTime() + 60 * 86_400_000)
    params.set('checkin', iso(checkin))
    params.set('checkout', iso(checkout))
  }
  return `https://www.booking.com/searchresults.html?${params.toString()}`
}

/** Airalo link to render: the affiliate link when configured, otherwise the plain website. */
export const resolveAiraloHref = (config: AffiliateConfig): string =>
  isAiraloReady(config) ? config.airaloAffiliateUrl : AIRALO_WEBSITE_URL
