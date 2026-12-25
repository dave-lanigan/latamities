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
// Carrier / network / starting price were checked 2026-12-24 on official
// provider pages only:
//   Airalo: https://www.airalo.com/<country>-esim?currency=USD
//     (carrier + "from $X USD" in the page title/body; network generation
//     is not stated on those pages, so it is recorded as "Not stated"
//     rather than inferred. Colombia's page names no carrier either.)
//   Saily: https://saily.com/esim-<country>/ (starting price; 4G/5G is
//     stated only on the Costa Rica and Mexico pages) and the official
//     carrier list (updated December 2026)
//     https://support.saily.com/hc/en-us/articles/32694859270044-What-network-providers-does-Saily-use-in-each-country
//     (Costa Rica and Mexico are absent from that list: carrier
//     "Not stated".)
// Prices are starting prices as shown on that date and will drift; the
// destination pages show current pricing.

export const TRAVELPAYOUTS_MARKER = '829327'
const TRAVELPAYOUTS_TRS = '624489'

export interface EsimProviderInfo {
  /** Local carrier(s) as stated by the provider, or 'Not stated'. */
  carrier: string
  /** Network generation as stated by the provider, or 'Not stated'. */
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

const SAILY_CARRIER_SOURCE =
  'https://support.saily.com/hc/en-us/articles/32694859270044-What-network-providers-does-Saily-use-in-each-country'

const airalo = (slug: string, carrier: string, startingPriceUsd: number): EsimProviderInfo => ({
  carrier,
  network: 'Not stated',
  startingPriceUsd,
  sourceUrl: `https://www.airalo.com/${slug}-esim?currency=USD`
})

const saily = (
  slug: string,
  carrier: string,
  startingPriceUsd: number,
  network = 'Not stated'
): EsimProviderInfo => ({
  carrier,
  network,
  startingPriceUsd,
  // Carrier comes from Saily's official carrier list; price/network from
  // the country page. Both are cited in the header comment above.
  sourceUrl: carrier === 'Not stated' ? `https://saily.com/esim-${slug}/` : SAILY_CARRIER_SOURCE
})

export const countryEsim: Record<string, CountryEsim> = {
  Argentina: {
    country: 'Argentina', slug: 'argentina',
    airalo: airalo('argentina', 'Movistar', 5.0),
    saily: saily('argentina', 'Claro, Movistar', 5.29)
  },
  Bolivia: {
    country: 'Bolivia', slug: 'bolivia',
    airalo: airalo('bolivia', 'Nuevatel', 7.5),
    saily: saily('bolivia', 'Tigo', 7.99)
  },
  Brazil: {
    country: 'Brazil', slug: 'brazil',
    airalo: airalo('brazil', 'Vivo', 4.0),
    saily: saily('brazil', 'TIM, Vivo', 3.99)
  },
  Chile: {
    country: 'Chile', slug: 'chile',
    airalo: airalo('chile', 'Movistar', 4.5),
    saily: saily('chile', 'Entel, Movistar', 4.99)
  },
  Colombia: {
    country: 'Colombia', slug: 'colombia',
    airalo: airalo('colombia', 'Not stated', 4.5),
    saily: saily('colombia', 'Movistar, Tigo', 4.99)
  },
  'Costa Rica': {
    country: 'Costa Rica', slug: 'costa-rica',
    airalo: airalo('costa-rica', 'Liberty', 7.5),
    saily: saily('costa-rica', 'Not stated', 5.99, '4G/5G')
  },
  Ecuador: {
    country: 'Ecuador', slug: 'ecuador',
    airalo: airalo('ecuador', 'Otecel', 5.0),
    saily: saily('ecuador', 'Movistar', 5.99)
  },
  'El Salvador': {
    country: 'El Salvador', slug: 'el-salvador',
    airalo: airalo('el-salvador', 'Movistar', 5.5),
    saily: saily('el-salvador', 'Digicel, Tigo', 5.99)
  },
  Guatemala: {
    country: 'Guatemala', slug: 'guatemala',
    airalo: airalo('guatemala', 'Tigo', 5.0),
    saily: saily('guatemala', 'Tigo', 5.99)
  },
  Honduras: {
    country: 'Honduras', slug: 'honduras',
    airalo: airalo('honduras', 'Celtel', 4.5),
    saily: saily('honduras', 'Tigo', 6.29)
  },
  Mexico: {
    country: 'Mexico', slug: 'mexico',
    airalo: airalo('mexico', 'AT&T, Movistar', 4.0),
    saily: saily('mexico', 'Not stated', 3.99, '4G/5G')
  },
  Nicaragua: {
    country: 'Nicaragua', slug: 'nicaragua',
    airalo: airalo('nicaragua', 'Claro', 6.0),
    saily: saily('nicaragua', 'Tigo', 5.99)
  },
  Panama: {
    country: 'Panama', slug: 'panama',
    airalo: airalo('panama', '+Movil - C&W PAN', 7.0),
    saily: saily('panama', 'Cable & Wireless, Tigo', 6.99)
  },
  Paraguay: {
    country: 'Paraguay', slug: 'paraguay',
    airalo: airalo('paraguay', 'Tigo', 5.5),
    saily: saily('paraguay', 'Claro, Tigo', 7.49)
  },
  Peru: {
    country: 'Peru', slug: 'peru',
    airalo: airalo('peru', 'Movistar', 4.5),
    saily: saily('peru', 'Entel, Integra Technologies Group', 3.99)
  },
  Uruguay: {
    country: 'Uruguay', slug: 'uruguay',
    airalo: airalo('uruguay', 'Movistar', 7.0),
    saily: saily('uruguay', 'Movistar', 5.99)
  },
  Venezuela: {
    country: 'Venezuela', slug: 'venezuela',
    airalo: airalo('venezuela', 'Telefonica Moviles Venezuela', 6.5),
    saily: saily('venezuela', 'Digitel, Movistar', 8.49)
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
