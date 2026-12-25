// Central affiliate configuration for LatAmities.
//
// Everything here is config-gated and defaults to DISABLED: until David
// adds his own affiliate links via environment variables, no partner card
// renders at all. Users never see placeholders. Nothing in this file
// contains a real affiliate ID, tracking link, or referral link.
//
// Env vars (set in Vercel -> Settings -> Environment Variables, then redeploy):
//   NUXT_PUBLIC_SKYSCANNER_AFFILIATE_URL - full Skyscanner affiliate link
//     from Travelpayouts. Empty = no Skyscanner partner card.
//   NUXT_PUBLIC_WISE_AFFILIATE_URL - full Wise affiliate link from the
//     Wise affiliate program. Empty = no Wise partner card.
//   NUXT_PUBLIC_AIRALO_AFFILIATE_URL - full Airalo affiliate link from
//     Travelpayouts (12%) or Impact (10%). Empty = no Airalo partner card.
//   NUXT_PUBLIC_STAY22_SCRIPT_URL / NUXT_PUBLIC_STAY22_ID - Stay22, wired
//     up in PR #8 (feature/monetization-affiliates); recorded here so both
//     branches share one config shape and merge cleanly.
//
// This module is intentionally pure (no Nuxt imports) so it can be unit
// tested with `bun test data/affiliates.test.ts`.

export const AIRALO_WEBSITE_URL = 'https://www.airalo.com/'
export const STAY22_HUB_URL = 'https://stay22.com/'

export interface AffiliateConfig {
  stay22Id: string
  stay22ScriptUrl: string
  airaloAffiliateUrl: string
  skyscannerAffiliateUrl: string
  wiseAffiliateUrl: string
}

export const emptyAffiliateConfig: AffiliateConfig = {
  stay22Id: '',
  stay22ScriptUrl: '',
  airaloAffiliateUrl: '',
  skyscannerAffiliateUrl: '',
  wiseAffiliateUrl: ''
}

export const getAffiliateConfig = (publicConfig: Record<string, unknown>): AffiliateConfig => ({
  stay22Id: String(publicConfig.stay22Id ?? '').trim(),
  stay22ScriptUrl: String(publicConfig.stay22ScriptUrl ?? '').trim(),
  airaloAffiliateUrl: String(publicConfig.airaloAffiliateUrl ?? '').trim(),
  skyscannerAffiliateUrl: String(publicConfig.skyscannerAffiliateUrl ?? '').trim(),
  wiseAffiliateUrl: String(publicConfig.wiseAffiliateUrl ?? '').trim()
})

const isHttpsUrl = (value: string): boolean => value.startsWith('https://')

export const isStay22Ready = (config: AffiliateConfig): boolean => isHttpsUrl(config.stay22ScriptUrl)
export const isAiraloReady = (config: AffiliateConfig): boolean => isHttpsUrl(config.airaloAffiliateUrl)

export const resolveAiraloHref = (config: AffiliateConfig): string =>
  isAiraloReady(config) ? config.airaloAffiliateUrl : AIRALO_WEBSITE_URL

export interface PartnerLink {
  id: 'skyscanner' | 'wise' | 'airalo'
  label: string
  title: string
  description: string
  href: string
}

/**
 * Partner links that are actually configured. Empty config = empty list =
 * the Partner links section does not render at all. Ride-sharing and food
 * delivery apps are never partner links; they are plain app lists.
 */
export const resolvePartnerLinks = (config: AffiliateConfig): PartnerLink[] => {
  const links: PartnerLink[] = []
  if (isHttpsUrl(config.skyscannerAffiliateUrl)) {
    links.push({
      id: 'skyscanner',
      label: 'Skyscanner',
      title: 'Flights',
      description: 'Compare flights into this city on Skyscanner.',
      href: config.skyscannerAffiliateUrl
    })
  }
  if (isHttpsUrl(config.wiseAffiliateUrl)) {
    links.push({
      id: 'wise',
      label: 'Wise',
      title: 'Money & cash',
      description: 'Low-fee transfers and spending abroad with Wise.',
      href: config.wiseAffiliateUrl
    })
  }
  if (isAiraloReady(config)) {
    links.push({
      id: 'airalo',
      label: 'Airalo',
      title: 'Stay connected',
      description: 'Get an eSIM before you land with Airalo.',
      href: config.airaloAffiliateUrl
    })
  }
  return links
}
