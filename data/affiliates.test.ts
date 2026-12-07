import { describe, expect, test } from 'bun:test'
import {
  AIRALO_WEBSITE_URL,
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

  test('a Stay22 AID alone does not enable the loader', () => {
    // No official script-URL pattern is published, so the loader must not
    // guess a URL from the AID — only a full configured script URL counts.
    const config = getAffiliateConfig({ stay22Id: 'AID-123', stay22ScriptUrl: '', airaloAffiliateUrl: '' })
    expect(isStay22Ready(config)).toBe(false)
  })

  test('non-HTTPS values do not enable anything', () => {
    const config = getAffiliateConfig({ stay22ScriptUrl: 'javascript:alert(1)', airaloAffiliateUrl: 'airalo.com/x' })
    expect(isStay22Ready(config)).toBe(false)
    expect(isAiraloReady(config)).toBe(false)
    expect(resolveAiraloHref(config)).toBe(AIRALO_WEBSITE_URL)
  })
})
