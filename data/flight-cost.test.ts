import { describe, expect, test } from 'bun:test'
import {
  buildAviasalesHref,
  defaultFlightDate,
  flightOriginOptions,
  nearestFlightOrigin,
  parseCheapestCachedFare,
  resolveOriginInput,
  TRAVELPAYOUTS_MARKER
} from './flight-cost'

describe('flight origin options', () => {
  test('covers every city with an IATA code, excludes Santo Domingo (no commercial flights)', () => {
    expect(flightOriginOptions.length).toBe(72)
    expect(flightOriginOptions.find((o) => o.label === 'Lima')?.iata).toBe('LIM')
    expect(flightOriginOptions.some((o) => o.label === 'Santo Domingo')).toBe(false)
    for (const option of flightOriginOptions) {
      expect(option.iata).toMatch(/^[A-Z]{3}$/)
    }
  })
})

describe('nearestFlightOrigin', () => {
  test('resolves a fix near Lima to LIM', () => {
    // Miraflores, Lima
    expect(nearestFlightOrigin(-12.12, -77.03)?.iata).toBe('LIM')
  })

  test('returns null far from every LatAmities city instead of guessing', () => {
    // New York City
    expect(nearestFlightOrigin(40.71, -74.0)).toBeNull()
  })
})

describe('resolveOriginInput', () => {
  test('resolves city names, "City (CODE)", and bare IATA codes', () => {
    expect(resolveOriginInput('lima')).toEqual({ iata: 'LIM', label: 'Lima' })
    expect(resolveOriginInput('Bogotá (BOG)')).toEqual({ iata: 'BOG', label: 'Bogotá' })
    expect(resolveOriginInput('jfk')).toEqual({ iata: 'JFK', label: 'JFK' })
  })

  test('rejects empty and non-code input', () => {
    expect(resolveOriginInput('')).toBeNull()
    expect(resolveOriginInput('somewhere nice')).toBeNull()
    expect(resolveOriginInput('Limaa')).toBeNull()
  })
})

describe('defaultFlightDate', () => {
  test('is 14 days out', () => {
    expect(defaultFlightDate(new Date('2026-12-25T12:00:00Z'))).toBe('2027-01-08')
    expect(defaultFlightDate(new Date('2026-01-30T23:59:00Z'))).toBe('2026-02-13')
  })
})

describe('parseCheapestCachedFare', () => {
  const now = new Date('2026-12-25T00:00:00Z') // default date: 2027-01-08

  test('picks the cheapest fare departing two weeks out, ignores other dates', () => {
    const fare = parseCheapestCachedFare(
      [
        { success: true, data: [{ price: 320, departure_at: '2027-01-08T08:00:00Z', transfers: 1, airline: 'LA', link: '/search/JFK0801LIM1?t=x' }] },
        { success: true, data: [{ price: 265, departure_at: '2027-02-03T08:00:00Z', transfers: 0, airline: 'AV' }] },
        { success: true, data: [{ price: 290, departure_at: '2027-01-08T20:00:00Z', transfers: 0, airline: 'AV' }] }
      ],
      now
    )
    expect(fare?.priceUsd).toBe(290)
    expect(fare?.departureAt).toBe('2027-01-08T20:00:00Z')
    expect(fare?.ticketLink).toBeNull()
  })

  test('returns null when no fare departs on the default date', () => {
    expect(parseCheapestCachedFare(
      [{ success: true, data: [{ price: 199, departure_at: '2027-01-09T08:00:00Z' }] }],
      now
    )).toBeNull()
  })

  test('ignores departed fares, bad prices, and malformed payloads', () => {
    expect(
      parseCheapestCachedFare(
        [
          { success: true, data: [{ price: 99, departure_at: '2026-12-01T08:00:00Z' }] },
          { success: false, data: {} },
          null,
          { success: true, data: [{ price: 0, departure_at: '2027-01-08T08:00:00Z' }] }
        ],
        now
      )
    ).toBeNull()
  })
})

describe('buildAviasalesHref', () => {
  test('always carries the partner marker', () => {
    for (const href of [
      buildAviasalesHref({ origin: 'JFK', destination: 'LIM', departureAt: '2027-02-03T08:00:00Z' }),
      buildAviasalesHref({ origin: 'JFK', destination: 'LIM' }),
      buildAviasalesHref({ destination: 'LIM' }),
      buildAviasalesHref({ ticketLink: '/search/JFK0302LIM1?t=abc' })
    ]) {
      expect(href).toContain(`marker=${TRAVELPAYOUTS_MARKER}`)
      expect(href.startsWith('https://www.aviasales.com/')).toBe(true)
    }
  })

  test('builds documented search and pre-filled forms', () => {
    expect(buildAviasalesHref({ origin: 'JFK', destination: 'LIM', departureAt: '2027-02-03T08:00:00Z' }))
      .toContain('/search/JFK0302LIM1')
    expect(buildAviasalesHref({ origin: 'JFK', destination: 'LIM' }))
      .toContain('/?params=JFKLIM1')
  })

  test('deep-links to the destination with a date when no origin is known', () => {
    expect(buildAviasalesHref({ destination: 'LIM', departureAt: '2027-01-08' }))
      .toBe(`https://www.aviasales.com/?params=0801LIM1&marker=${TRAVELPAYOUTS_MARKER}&sub_id=latamities-flight-card`)
    // No date either: plain tracked homepage, never a bare destination
    // code (that would parse as a departure city).
    expect(buildAviasalesHref({ destination: 'LIM' }))
      .toBe(`https://www.aviasales.com/?marker=${TRAVELPAYOUTS_MARKER}&sub_id=latamities-flight-card`)
  })

  test('rejects non-Aviasales ticket links', () => {
    expect(buildAviasalesHref({ origin: 'JFK', destination: 'LIM', ticketLink: 'https://evil.example/x' }))
      .toContain('/?params=JFKLIM1')
  })
})
