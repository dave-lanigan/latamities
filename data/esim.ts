// Per-country eSIM affiliate cards (Airalo + Saily) for the city
// "Working Here" section.
//
// Affiliate links are built per country from David's Travelpayouts marker
// (829327, supplied 2026-12-24) using the documented tp.media template:
//   https://tp.media/r?campaign_id=<id>&marker=829327&p=<id>&trs=624489&u=<encoded destination>
// Program parameters were verified 2026-12-24 by expanding David's base
// short links, whose X-Url-Full headers were:
//   https://airalo.tpx.lt/q94CDxAr
//     -> https://tp.media/r?campaign_id=541&marker=829327&p=8310&trs=624489&u=https%3A%2F%2Fairalo.com
//   https://saily.tpx.lt/YIslPDLO
//     -> https://tp.media/r?campaign_id=629&marker=829327&p=8979&trs=624489&u=https%3A%2F%2Fsaily.com
// Built per-country links (Peru, both providers) were then checked and
// redirect to the country destination with the marker embedded in the
// downstream sub-id. The Airalo template is also documented at
// https://support.travelpayouts.com/hc/en-us/articles/17131439719826-Data-from-Airalo
//
// Carrier / network were checked live 2026-12-25 on official provider
// pages only (starting prices checked 2026-12-24):
//   Airalo: https://www.airalo.com/<country>-esim?currency=USD
//     ("Network" header / All-networks list above the packages, e.g.
//     "Movistar 4G". Colombia names no underlying carrier, only
//     "Airalo" 4G, so its carrier is left empty rather than invented.
//     Mexico has two sections: an AT&T-headed section listing AT&T 5G,
//     Movistar 5G, Telcel 4G, Altán Redes 4G, and a separate
//     Movistar-headed section at 4G.)
//   Saily: https://saily.com/esim-<country>/ (partner-network badges
//     with carrier + generation).
// Prices are starting prices as shown on that date and will drift; the
// destination pages show current pricing.

export const TRAVELPAYOUTS_MARKER = '829327'
const TRAVELPAYOUTS_TRS = '624489'

export interface EsimProviderInfo {
  /** Local carrier(s) as stated by the provider; '' if none named. */
  carrier: string
  /** Network generation(s), in the same order as carrier. */
  network: string
  /** Starting price in USD as shown on the official country page. */
  startingPriceUsd: number
  /** Official page the carrier/network/price were checked on. */
  sourceUrl: string
}

export interface CountryEsim {
  country: string
  slug: string
  airalo: EsimProviderInfo
  saily: EsimProviderInfo
}

const airalo = (slug: string, carrier: string, network: string, startingPriceUsd: number): EsimProviderInfo => ({
  carrier,
  network,
  startingPriceUsd,
  sourceUrl: `https://www.airalo.com/${slug}-esim?currency=USD`
})

const saily = (slug: string, carrier: string, network: string, startingPriceUsd: number): EsimProviderInfo => ({
  carrier,
  network,
  startingPriceUsd,
  sourceUrl: `https://saily.com/esim-${slug}/`
})

export const countryEsim: Record<string, CountryEsim> = {
  Argentina: {
    country: 'Argentina', slug: 'argentina',
    airalo: airalo('argentina', 'Movistar', '4G', 5.0),
    saily: saily('argentina', 'Claro, Movistar', '4G, 4G', 5.29)
  },
  Bolivia: {
    country: 'Bolivia', slug: 'bolivia',
    airalo: airalo('bolivia', 'Nuevatel, tigo, Entel', 'LTE, LTE, 3G', 7.5),
    saily: saily('bolivia', 'Tigo', '4G', 7.99)
  },
  Brazil: {
    country: 'Brazil', slug: 'brazil',
    airalo: airalo('brazil', 'Vivo', '5G', 4.0),
    saily: saily('brazil', 'TIM, Vivo', '5G, 5G', 3.99)
  },
  Chile: {
    country: 'Chile', slug: 'chile',
    airalo: airalo('chile', 'Movistar, WOM', '4G, 5G', 4.5),
    saily: saily('chile', 'Entel, Movistar', '5G, 4G', 4.99)
  },
  Colombia: {
    country: 'Colombia', slug: 'colombia',
    airalo: airalo('colombia', '', '4G', 4.5),
    saily: saily('colombia', 'Movistar, Tigo', '5G, 5G', 4.99)
  },
  'Costa Rica': {
    country: 'Costa Rica', slug: 'costa-rica',
    airalo: airalo('costa-rica', 'Liberty', '4G', 7.5),
    saily: saily('costa-rica', 'LIBERTY, Claro', '5G, 4G', 5.99)
  },
  Ecuador: {
    country: 'Ecuador', slug: 'ecuador',
    airalo: airalo('ecuador', 'Otecel', 'LTE', 5.0),
    saily: saily('ecuador', 'Movistar', '4G', 5.99)
  },
  'El Salvador': {
    country: 'El Salvador', slug: 'el-salvador',
    airalo: airalo('el-salvador', 'Movistar', '4G', 5.5),
    saily: saily('el-salvador', 'Digicel, Tigo', '4G, 4G', 5.99)
  },
  Guatemala: {
    country: 'Guatemala', slug: 'guatemala',
    airalo: airalo('guatemala', 'Tigo, Claro', '5G, 4G', 5.0),
    saily: saily('guatemala', 'Tigo', '5G', 5.99)
  },
  Honduras: {
    country: 'Honduras', slug: 'honduras',
    airalo: airalo('honduras', 'Celtel', '4G', 4.5),
    saily: saily('honduras', 'Tigo', '4G', 6.29)
  },
  Mexico: {
    country: 'Mexico', slug: 'mexico',
    airalo: airalo('mexico', 'AT&T, Movistar, Telcel, Altán Redes', '5G, 5G/4G, 4G, 4G', 4.0),
    saily: saily('mexico', 'AT&T, Movistar, Telcel, Altán Redes', '5G, 5G, 5G, 4G', 3.99)
  },
  Nicaragua: {
    country: 'Nicaragua', slug: 'nicaragua',
    airalo: airalo('nicaragua', 'Claro, Tigo', '4G, 4G', 6.0),
    saily: saily('nicaragua', 'Tigo', '4G', 5.99)
  },
  Panama: {
    country: 'Panama', slug: 'panama',
    airalo: airalo('panama', '+Movil - C&W PAN', '4G', 7.0),
    saily: saily('panama', 'Cable & Wireless, Tigo', '5G, 4G', 6.99)
  },
  Paraguay: {
    country: 'Paraguay', slug: 'paraguay',
    airalo: airalo('paraguay', 'Tigo, Claro', '4G, 4G', 5.5),
    saily: saily('paraguay', 'Claro, Tigo', '4G, 4G', 7.49)
  },
  Peru: {
    country: 'Peru', slug: 'peru',
    airalo: airalo('peru', 'Movistar', '4G', 4.5),
    saily: saily('peru', 'Entel, Integra Technologies Group', '5G, 5G', 3.99)
  },
  Uruguay: {
    country: 'Uruguay', slug: 'uruguay',
    airalo: airalo('uruguay', 'Movistar', '4G', 7.0),
    saily: saily('uruguay', 'Movistar', '4G', 5.99)
  },
  Venezuela: {
    country: 'Venezuela', slug: 'venezuela',
    airalo: airalo('venezuela', 'Telefonica Moviles Venezuela', 'LTE', 6.5),
    saily: saily('venezuela', 'Digitel, Movistar', '4G, 3G', 8.49)
  }
}

export const getCountryEsim = (country: string): CountryEsim | null =>
  countryEsim[country] ?? null

const buildTravelpayoutsHref = (
  campaignId: string,
  programId: string,
  destinationUrl: string,
  subId: string
): string => {
  const params = new URLSearchParams({
    campaign_id: campaignId,
    marker: TRAVELPAYOUTS_MARKER,
    p: programId,
    trs: TRAVELPAYOUTS_TRS,
    sub_id: subId,
    u: destinationUrl
  })
  return `https://tp.media/r?${params.toString()}`
}

/** Airalo destination: airalo.com/<country>-esim (USD pricing). */
export const airaloDestinationUrl = (esim: CountryEsim): string =>
  `https://www.airalo.com/${esim.slug}-esim?currency=USD`

/** Saily destination: saily.com/esim-<country>/ */
export const sailyDestinationUrl = (esim: CountryEsim): string =>
  `https://saily.com/esim-${esim.slug}/`

export const buildAiraloEsimHref = (esim: CountryEsim, cityId: string): string =>
  buildTravelpayoutsHref('541', '8310', airaloDestinationUrl(esim), `latamities-${cityId}-airalo-esim`)

export const buildSailyEsimHref = (esim: CountryEsim, cityId: string): string =>
  buildTravelpayoutsHref('629', '8979', sailyDestinationUrl(esim), `latamities-${cityId}-saily-esim`)
