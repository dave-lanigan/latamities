import { describe, expect, test } from 'bun:test'
import { emptyAffiliateConfig, getAffiliateConfig, resolvePartnerLinks } from './affiliates'

describe('partner links', () => {
  test('no affiliate URLs configured = no partner links render', () => {
    expect(resolvePartnerLinks(emptyAffiliateConfig)).toEqual([])
  })

  test('only configured programs render, with their exact URLs', () => {
    const config = getAffiliateConfig({
      skyscannerAffiliateUrl: ' https://skyscanner.tp.st/abc ',
      wiseAffiliateUrl: '',
      airaloAffiliateUrl: 'https://airalo.tp.st/xyz'
    })
    expect(resolvePartnerLinks(config).map((link) => [link.id, link.href])).toEqual([
      ['skyscanner', 'https://skyscanner.tp.st/abc'],
      ['airalo', 'https://airalo.tp.st/xyz']
    ])
  })

  test('non-HTTPS values never render', () => {
    const config = getAffiliateConfig({ wiseAffiliateUrl: 'wise.com/invite/x' })
    expect(resolvePartnerLinks(config)).toEqual([])
  })
})
