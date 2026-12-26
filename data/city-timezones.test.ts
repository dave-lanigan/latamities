import { describe, expect, test } from 'bun:test'
import cityProfiles from './city-profiles'
import { citySections } from './sections'

const byId = new Map(citySections.core.map((city) => [city.id, city.timezone]))

describe('city time zones', () => {
  test('every city has a valid IANA timezone Intl can format in', () => {
    expect(citySections.core.length).toBe(73)
    for (const city of citySections.core) {
      expect(city.timezone).toBeTruthy()
      expect(() =>
        new Intl.DateTimeFormat('en-US', { timeZone: city.timezone }).format(new Date())
      ).not.toThrow()
    }
    // Profile layer carries it through for the city page header.
    for (const city of cityProfiles) {
      expect(city.timezone).toBe(byId.get(city.id))
    }
  })

  test('multi-zone countries are mapped per city, not per country', () => {
    // Brazil: Manaus is UTC-4, the rest of our Brazilian cities UTC-3 —
    // including Belém, which keeps Brasília-side time despite sitting west.
    expect(byId.get('manaus')).toBe('America/Manaus')
    expect(byId.get('belem')).toBe('America/Belem')
    expect(byId.get('sao-paulo')).toBe('America/Sao_Paulo')
    expect(byId.get('salvador')).toBe('America/Bahia')
    expect(byId.get('recife')).toBe('America/Recife')
    expect(byId.get('fortaleza')).toBe('America/Fortaleza')
    expect(byId.get('joao-pessoa')).toBe('America/Fortaleza')

    // Mexico: Mazatlán (Sinaloa) is UTC-7; Mérida/Monterrey keep their own
    // zones even though they currently share Mexico City's UTC-6 offset.
    expect(byId.get('mazatlan')).toBe('America/Mazatlan')
    expect(byId.get('merida')).toBe('America/Merida')
    expect(byId.get('monterrey')).toBe('America/Monterrey')
    expect(byId.get('mexico-city')).toBe('America/Mexico_City')
    expect(byId.get('puerto-vallarta')).toBe('America/Mexico_City')

    // Argentina: per-province zones.
    expect(byId.get('buenos-aires')).toBe('America/Argentina/Buenos_Aires')
    expect(byId.get('cordoba')).toBe('America/Argentina/Cordoba')
    expect(byId.get('mendoza')).toBe('America/Argentina/Mendoza')

    // Chile: all listed cities are mainland (America/Santiago, with DST) —
    // none are in Magallanes (America/Punta_Arenas) or Easter Island.
    for (const id of ['santiago', 'valparaiso', 'concepcion']) {
      expect(byId.get(id)).toBe('America/Santiago')
    }

    // Ecuador: all listed cities are mainland (America/Guayaquil, UTC-5) —
    // none are in the Galápagos (Pacific/Galapagos, UTC-6).
    for (const id of ['quito', 'cuenca', 'guayaquil', 'santo-domingo', 'manta']) {
      expect(byId.get(id)).toBe('America/Guayaquil')
    }
  })

  test('Intl formatting yields the right local hour across zones', () => {
    // 2026-12-25T12:00:00Z: Manaus 8am, São Paulo 9am, Mazatlán 5am,
    // Mexico City 6am, Santiago 9am (DST, UTC-3), Quito 7am, Lima 7am.
    const instant = new Date('2026-12-25T12:00:00Z')
    const hourIn = (id: string) =>
      new Intl.DateTimeFormat('en-US', {
        timeZone: byId.get(id),
        hour: 'numeric',
        hour12: false
      }).format(instant)
    expect(hourIn('manaus')).toBe('08')
    expect(hourIn('sao-paulo')).toBe('09')
    expect(hourIn('mazatlan')).toBe('05')
    expect(hourIn('mexico-city')).toBe('06')
    expect(hourIn('santiago')).toBe('09')
    expect(hourIn('quito')).toBe('07')
    expect(hourIn('lima')).toBe('07')
  })
})
