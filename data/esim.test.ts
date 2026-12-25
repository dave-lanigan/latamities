import { describe, expect, test } from 'bun:test'
import cities from './city-profiles'
import {
  airaloDestinationUrl,
  buildAiraloEsimHref,
  buildSailyEsimHref,
  countryEsim,
  getCountryEsim,
  sailyDestinationUrl,
  TRAVELPAYOUTS_MARKER
} from './esim'

describe('country eSIM data', () => {
  test('covers every country that has cities, with both providers', () => {
    const countries = [...new Set(cities.map((city) => city.country))].sort()
    expect(Object.keys(countryEsim).sort()).toEqual(countries)
    expect(countries).toHaveLength(17)

    for (const esim of Object.values(countryEsim)) {
      for (const provider of [esim.airalo, esim.saily]) {
        expect(provider.network.length).toBeGreaterThan(0)
        expect(provider.network).not.toContain('Not stated')
        expect(provider.carrier).not.toContain('Not stated')
        expect(provider.startingPriceUsd).toBeGreaterThan(0)
        expect(new URL(provider.sourceUrl).protocol).toBe('https:')
      }
    }
  })

  test('destination URL patterns are per-country', () => {
    const peru = getCountryEsim('Peru')!
    expect(airaloDestinationUrl(peru)).toBe('https://www.airalo.com/peru-esim?currency=USD')
    expect(sailyDestinationUrl(peru)).toBe('https://saily.com/esim-peru/')
    const costaRica = getCountryEsim('Costa Rica')!
    expect(airaloDestinationUrl(costaRica)).toContain('/costa-rica-esim')
    expect(sailyDestinationUrl(costaRica)).toBe('https://saily.com/esim-costa-rica/')
    expect(getCountryEsim('Atlantis')).toBeNull()
  })

  test('built affiliate links carry the Travelpayouts marker and destination', () => {
    for (const esim of Object.values(countryEsim)) {
      const airalo = new URL(buildAiraloEsimHref(esim, 'lima'))
      expect(airalo.origin + airalo.pathname).toBe('https://tp.media/r')
      expect(airalo.searchParams.get('marker')).toBe(TRAVELPAYOUTS_MARKER)
      expect(airalo.searchParams.get('campaign_id')).toBe('541')
      expect(airalo.searchParams.get('p')).toBe('8310')
      expect(airalo.searchParams.get('trs')).toBe('624489')
      expect(airalo.searchParams.get('u')).toBe(airaloDestinationUrl(esim))
      expect(airalo.searchParams.get('sub_id')).toBe('latamities-lima-airalo-esim')

      const saily = new URL(buildSailyEsimHref(esim, 'lima'))
      expect(saily.origin + saily.pathname).toBe('https://tp.media/r')
      expect(saily.searchParams.get('marker')).toBe(TRAVELPAYOUTS_MARKER)
      expect(saily.searchParams.get('campaign_id')).toBe('629')
      expect(saily.searchParams.get('p')).toBe('8979')
      expect(saily.searchParams.get('trs')).toBe('624489')
      expect(saily.searchParams.get('u')).toBe(sailyDestinationUrl(esim))
      expect(saily.searchParams.get('sub_id')).toBe('latamities-lima-saily-esim')
    }
  })
})
