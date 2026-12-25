import { describe, expect, test } from 'bun:test'
import {
  AIRALO_WEBSITE_URL,
  emptyAffiliateConfig,
  getAffiliateConfig,
  isAiraloReady,
  isStay22Ready,
  isTravelpayoutsDriveReady,
  isWiseReady,
  resolveAiraloHref
} from './affiliates'

describe('affiliate config', () => {
  test('defaults to disabled with empty placeholders', () => {
    expect(emptyAffiliateConfig).toEqual({ stay22Id: '', stay22ScriptUrl: '', airaloAffiliateUrl: '', wiseAffiliateUrl: '', travelpayoutsDriveScriptUrl: '' })
    expect(isStay22Ready(emptyAffiliateConfig)).toBe(false)
    expect(isAiraloReady(emptyAffiliateConfig)).toBe(false)
    expect(isTravelpayoutsDriveReady(emptyAffiliateConfig)).toBe(false)
    expect(isWiseReady(emptyAffiliateConfig)).toBe(false)
    expect(resolveAiraloHref(emptyAffiliateConfig)).toBe(AIRALO_WEBSITE_URL)
  })

  test('reads and trims runtimeConfig.public values', () => {
    const config = getAffiliateConfig({
      stay22Id: ' AID-123 ',
      stay22ScriptUrl: ' https://example.com/stay22.js ',
      airaloAffiliateUrl: ' https://airalo.tp.st/xyz ',
      wiseAffiliateUrl: ' https://wise.com/invite/example ',
      travelpayoutsDriveScriptUrl: ' https://emrldco.com/example.js?t=1 '
    })
    expect(config).toEqual({
      stay22Id: 'AID-123',
      stay22ScriptUrl: 'https://example.com/stay22.js',
      airaloAffiliateUrl: 'https://airalo.tp.st/xyz',
      wiseAffiliateUrl: 'https://wise.com/invite/example',
      travelpayoutsDriveScriptUrl: 'https://emrldco.com/example.js?t=1'
    })
    expect(isStay22Ready(config)).toBe(true)
    expect(isAiraloReady(config)).toBe(true)
    expect(isTravelpayoutsDriveReady(config)).toBe(true)
    expect(isWiseReady(config)).toBe(true)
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

  test('non-HTTPS values do not enable anything', () => {
    const config = getAffiliateConfig({ stay22ScriptUrl: 'javascript:alert(1)', airaloAffiliateUrl: 'airalo.com/x', wiseAffiliateUrl: 'wise.com/invite/x', travelpayoutsDriveScriptUrl: 'javascript:alert(1)' })
    expect(isStay22Ready(config)).toBe(false)
    expect(isAiraloReady(config)).toBe(false)
    expect(isTravelpayoutsDriveReady(config)).toBe(false)
    expect(isWiseReady(config)).toBe(false)
    expect(resolveAiraloHref(config)).toBe(AIRALO_WEBSITE_URL)
  })
})
