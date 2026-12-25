import { describe, expect, test } from 'bun:test'
import { citySections } from './sections'

const SUBSECTIONS = ['running', 'surfing', 'golfing', 'trekking'] as const

describe('activities section data', () => {
  test('every city has all four subsections with sourced blurbs', () => {
    for (const city of citySections.core) {
      const entry = citySections.activities[city.id]
      expect(entry, city.id).toBeDefined()
      for (const key of SUBSECTIONS) {
        const sub = entry[key]
        expect(sub, `${city.id}.${key}`).toBeDefined()
        if (sub.blurb) {
          expect(sub.sourceUrl, `${city.id}.${key} source`).toMatch(/^https:\/\//)
        }
        for (const link of sub.links ?? []) {
          expect(link.url).toMatch(/^https:\/\//)
          expect(link.label.length).toBeGreaterThan(0)
        }
      }
    }
    const hidden = { running: 4, surfing: 55, golfing: 10, trekking: 6 }
    for (const key of SUBSECTIONS) {
      expect(Object.values(citySections.activities).filter((e) => e[key].available === false).length, key).toBe(hidden[key])
    }
    expect(citySections.activities['manaus'].surfing.available).toBe(false)
    for (const key of Object.keys(citySections.activities)) {
      expect(citySections.core.some((c) => c.id === key)).toBe(true)
    }
  })
})
