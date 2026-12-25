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
//   NUXT_PUBLIC_TRAVELPAYOUTS_DRIVE_SCRIPT_URL — Travelpayouts Drive
//     manual-install script URL (emrldco.com/...). Leave empty = Drive off.
//   NUXT_PUBLIC_AIRALO_AFFILIATE_URL — legacy generic Airalo affiliate
//     link. Per-country Airalo/Saily eSIM links in the "Working Here"
//     section are built from the Travelpayouts marker in data/esim.ts and
//     do not use this var; it only feeds the resource-directory override.
//   NUXT_PUBLIC_WISE_AFFILIATE_URL — full Wise affiliate/invite link.
//     Leave empty = no Wise card is rendered (no placeholder).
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
  /** Full Wise affiliate/invite link; empty = Wise card hidden. */
  wiseAffiliateUrl: string
  /** Travelpayouts Drive manual-install script URL. */
  travelpayoutsDriveScriptUrl: string
}

export const emptyAffiliateConfig: AffiliateConfig = {
  stay22Id: '',
  stay22ScriptUrl: '',
  airaloAffiliateUrl: '',
  wiseAffiliateUrl: '',
  travelpayoutsDriveScriptUrl: ''
}

/** Read affiliate config from Nuxt `runtimeConfig.public` (or any plain object with the same keys). */
export const getAffiliateConfig = (publicConfig: Record<string, unknown>): AffiliateConfig => ({
  stay22Id: String(publicConfig.stay22Id ?? '').trim(),
  stay22ScriptUrl: String(publicConfig.stay22ScriptUrl ?? '').trim(),
  airaloAffiliateUrl: String(publicConfig.airaloAffiliateUrl ?? '').trim(),
  wiseAffiliateUrl: String(publicConfig.wiseAffiliateUrl ?? '').trim(),
  travelpayoutsDriveScriptUrl: String(publicConfig.travelpayoutsDriveScriptUrl ?? '').trim()
})

/** True only when BOTH the script URL and lmaID are configured (snippet needs both). */
export const isStay22Ready = (config: AffiliateConfig): boolean =>
  config.stay22ScriptUrl.startsWith('https://') && config.stay22Id.length > 0

/** True only when an Airalo affiliate link has been configured. */
export const isAiraloReady = (config: AffiliateConfig): boolean =>
  config.airaloAffiliateUrl.startsWith('https://')

/** Airalo link to render: the affiliate link when configured, otherwise the plain website. */
export const resolveAiraloHref = (config: AffiliateConfig): string =>
  isAiraloReady(config) ? config.airaloAffiliateUrl : AIRALO_WEBSITE_URL

/** True only when a Wise affiliate link has been configured. */
export const isWiseReady = (config: AffiliateConfig): boolean =>
  config.wiseAffiliateUrl.startsWith('https://')

/** True only when a Travelpayouts Drive script URL has been configured. */
export const isTravelpayoutsDriveReady = (config: AffiliateConfig): boolean =>
  config.travelpayoutsDriveScriptUrl.startsWith('https://')
