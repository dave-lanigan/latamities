import { describe, expect, test } from 'bun:test'
import {
  AIRALO_WEBSITE_URL,
  buildBookingStayUrl,
  emptyAffiliateConfig,
  getAffiliateConfig,
  isAiraloReady,
  isStay22Ready,
  resolveAiraloHref
} from './affiliates'

describe('affiliate config', () => {
  test('defaults to disabled with empty placeholders', () => {
    expect(emptyAffiliateConfig).toEqual({ stay22Id: '', stay22ScriptUrl: '', airaloAffiliateUrl: '' })
    expect(isStay22Ready(emptyAffiliateConfig)).toBe(false)
    expect(isAiraloReady(emptyAffiliateConfig)).toBe(false)
    expect(resolveAiraloHref(emptyAffiliateConfig)).toBe(AIRALO_WEBSITE_URL)
  })

  test('reads and trims runtimeConfig.public values', () => {
    const config = getAffiliateConfig({
      stay22Id: ' AID-123 ',
      stay22ScriptUrl: ' https://example.com/stay22.js ',
      airaloAffiliateUrl: ' https://airalo.tp.st/xyz '
    })
    expect(config).toEqual({
      stay22Id: 'AID-123',
      stay22ScriptUrl: 'https://example.com/stay22.js',
      airaloAffiliateUrl: 'https://airalo.tp.st/xyz'
    })
    expect(isStay22Ready(config)).toBe(true)
    expect(isAiraloReady(config)).toBe(true)
    expect(resolveAiraloHref(config)).toBe('https://airalo.tp.st/xyz')
  })

  test('a Stay22 lmaID alone does not enable the loader', () => {
    const config = getAffiliateConfig({ stay22Id: 'AID-123', stay22ScriptUrl: '', airaloAffiliateUrl: '' })
    expect(isStay22Ready(config)).toBe(false)
  })

  test('a Stay22 script URL alone does not enable the loader', () => {
    // David's snippet sets window.Stay22.params = { lmaID } before loading
    // letmeallez.js — without the lmaID there is no attribution.
    const config = getAffiliateConfig({ stay22Id: '', stay22ScriptUrl: 'https://lma.stay22.com/letmeallez.js', airaloAffiliateUrl: '' })
    expect(isStay22Ready(config)).toBe(false)
  })

  test('Booking stay URL is a plain deep link Stay22 can convert', () => {
    expect(buildBookingStayUrl('Recife', 'Brazil')).toBe(
      'https://www.booking.com/searchresults.html?ss=Recife%2C+Brazil'
    )
    const dated = buildBookingStayUrl('São Paulo', 'Brazil', new Date('2026-12-24T12:00:00Z'))
    expect(dated).toContain('ss=S%C3%A3o+Paulo%2C+Brazil')
    expect(dated).toContain('checkin=2027-01-23')
    expect(dated).toContain('checkout=2027-02-22')
    expect(dated).not.toContain('aid=')
  })

  test('non-HTTPS values do not enable anything', () => {
    const config = getAffiliateConfig({ stay22ScriptUrl: 'javascript:alert(1)', airaloAffiliateUrl: 'airalo.com/x' })
    expect(isStay22Ready(config)).toBe(false)
    expect(isAiraloReady(config)).toBe(false)
    expect(resolveAiraloHref(config)).toBe(AIRALO_WEBSITE_URL)
  })
})
