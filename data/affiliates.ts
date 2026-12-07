// Central affiliate configuration for LatAmities.
//
// Everything here is config-gated and defaults to DISABLED: until David
// adds his own affiliate IDs/links via environment variables, no affiliate
// script is injected and every affiliate link falls back to the provider's
// plain website URL. Nothing in this file contains a real affiliate ID,
// tracking link, or referral link — do not add one here.
//
// Env vars (set in Vercel → Settings → Environment Variables, then redeploy):
//   NUXT_PUBLIC_STAY22_SCRIPT_URL  — full Let Me Allez script URL copied from
//     the Stay22 Hub (Script Builder). Stay22 generates this per account;
//     there is no public fixed script URL to hardcode, so the loader only
//     injects exactly what is configured here. Leave empty = Stay22 off.
//   NUXT_PUBLIC_STAY22_ID          — Stay22 account AID, as shown in the Hub.
//     Recorded for reference / future use; the loader does NOT build a
//     script URL from it, because no official URL pattern is published.
//   NUXT_PUBLIC_AIRALO_AFFILIATE_URL — full Airalo affiliate link from
//     Travelpayouts (12%) or Impact (10%). Leave empty = Airalo links point
//     at https://www.airalo.com/ with no tracking.
//
// This module is intentionally pure (no Nuxt imports) so it can be unit
// tested with `bun test data/affiliates.test.ts`.

export const AIRALO_WEBSITE_URL = 'https://www.airalo.com/'
export const STAY22_HUB_URL = 'https://stay22.com/'

export interface AffiliateConfig {
  /** Stay22 account AID from the Hub. Informational only — see above. */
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

/** True only when a full Stay22 script URL has been configured. */
export const isStay22Ready = (config: AffiliateConfig): boolean =>
  config.stay22ScriptUrl.startsWith('https://')

/** True only when an Airalo affiliate link has been configured. */
export const isAiraloReady = (config: AffiliateConfig): boolean =>
  config.airaloAffiliateUrl.startsWith('https://')

/** Airalo link to render: the affiliate link when configured, otherwise the plain website. */
export const resolveAiraloHref = (config: AffiliateConfig): string =>
  isAiraloReady(config) ? config.airaloAffiliateUrl : AIRALO_WEBSITE_URL
