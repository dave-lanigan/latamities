import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import cityProfiles from '../data/city-profiles.ts'
import { MIN_SAMPLE_SIZE } from '../data/housing-tiers.ts'
import { fetchCityAirbnbAverage } from '../server/utils/airbnb-average.ts'
import { parseBoundaryCollection } from '../server/utils/city-map.ts'

const BOUNDARY_DIR = resolve(import.meta.dir, '../data/neighborhood-boundaries')

async function loadLocalBoundary(cityId) {
  try {
    return parseBoundaryCollection(await readFile(resolve(BOUNDARY_DIR, `${cityId}.geojson`), 'utf8'))
  } catch {
    return null
  }
}

export function createSnapshot(input) {
  const { source, collectedAt, checkin, checkout, currency, priceBasis, adults, roomType, maxBedrooms, cities } = input
  const date = (value) => {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN
    const time = Date.parse(value)
    return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : NaN
  }

  if (typeof source !== 'string' || !source.trim() || !Number.isFinite(date(collectedAt)) || date(collectedAt) > date(checkin)
    || date(checkout) - date(checkin) !== 30 * 86400000 || currency !== 'USD'
    || priceBasis !== 'total-including-fees-and-taxes' || adults !== 1 || roomType !== 'entire-home' || maxBedrooms !== 1
    || !Array.isArray(cities) || !cities.length) {
    throw new Error('Expected a dated USD export for a 30-night stay, one adult, and entire studios or one-bedroom homes with fees and taxes included.')
  }

  const knownCities = new Set(cityProfiles.map((city) => city.id))
  const seenCities = new Set()
  const results = cities.map(({ cityId, quotes }) => {
    if (!knownCities.has(cityId) || seenCities.has(cityId) || !Array.isArray(quotes)) {
      throw new Error(`Invalid or duplicate city: ${cityId}`)
    }
    seenCities.add(cityId)
    const byListing = new Map()
    for (const { listingId, totalCents } of quotes) {
      if (typeof listingId !== 'string' || !listingId.trim() || !Number.isSafeInteger(totalCents) || totalCents <= 0) {
        throw new Error(`Invalid quote for ${cityId}: expected a listing ID and positive integer USD cents.`)
      }
      if (byListing.has(listingId) && byListing.get(listingId) !== totalCents) {
        throw new Error(`Conflicting prices for listing ${listingId} in ${cityId}.`)
      }
      byListing.set(listingId, totalCents)
    }

    const totals = [...byListing.values()].sort((first, second) => first - second)
    const middle = Math.floor(totals.length / 2)
    const medianTotalCents = totals.length < MIN_SAMPLE_SIZE ? null : totals.length % 2
      ? totals[middle]
      : Math.round(totals[middle - 1] + (totals[middle] - totals[middle - 1]) / 2)
    return { cityId, medianTotalCents, sampleSize: totals.length }
  })

  return { version: 1, source: source.trim(), collectedAt, checkin, checkout, currency, priceBasis, adults, roomType, maxBedrooms, cities: results }
}

export async function collectSnapshot({ cityId, baseUrl = process.env.AIRBNB_API_BASE_URL } = {}) {
  const profiles = cityId ? cityProfiles.filter((city) => city.id === cityId || city.name.toLowerCase() === cityId.toLowerCase()) : cityProfiles
  if (!profiles.length) throw new Error(`Unknown city: ${cityId}`)

  const cities = []
  for (const city of profiles) {
    try {
      let body
      if (baseUrl) {
        const url = new URL('/api/airbnb-average', baseUrl)
        url.search = new URLSearchParams({ cityId: city.id }).toString()
        const response = await fetch(url, { signal: AbortSignal.timeout(90000) })
        body = await response.json()
        if (!response.ok) throw new Error(body?.statusMessage ?? `HTTP ${response.status}`)
      } else {
        const boundary = await loadLocalBoundary(city.id)
        body = await fetchCityAirbnbAverage({ city, boundary })
      }
      cities.push({
        cityId: city.id,
        medianTotalCents: Math.round(body.medianMonthlyUSD * 100),
        sampleSize: body.sampleSize,
        neighborhoodCounts: body.neighborhoodCounts,
        searches: body.searches
      })
      const breakdown = Object.entries(body.neighborhoodCounts ?? {})
        .map(([name, count]) => `${name}: ${count}`)
        .join(', ')
      console.log(`${city.name}: $${body.medianMonthlyUSD} median (${body.sampleSize} listings — ${breakdown})`)
    } catch (error) {
      cities.push({ cityId: city.id, medianTotalCents: null, sampleSize: 0, error: error.message })
      console.error(`${city.name}: ${error.message}`)
    }
    await new Promise((done) => setTimeout(done, 800))
  }

  return {
    version: 1,
    source: 'Airbnb search',
    scope: 'listed-neighborhoods',
    collectedAt: new Date().toISOString().slice(0, 10),
    currency: 'USD',
    priceBasis: 'search-displayed-30-night-total',
    adults: 1,
    roomType: 'entire-home',
    maxBedrooms: 1,
    cities
  }
}

if (import.meta.main) {
  const args = process.argv.slice(2)
  const shouldCollect = args.includes('--collect')
  const shouldWrite = args.includes('--write')
  const cityIndex = args.indexOf('--city')
  const cityId = cityIndex >= 0 ? args[cityIndex + 1] : undefined
  const reserved = new Set(['--collect', '--write', '--city', cityId].filter(Boolean))
  const inputPath = shouldCollect ? undefined : args.find((arg) => !reserved.has(arg))

  if ((!shouldCollect && !inputPath) || (shouldCollect && args.some((arg) => !reserved.has(arg))) || cityIndex >= 0 && !cityId) {
    throw new Error('Usage: bun run airbnb:averages --collect [--city <id>] [--write]\n       bun run airbnb:averages <quote-export.json> [--write]')
  }

  const snapshot = shouldCollect
    ? await collectSnapshot({ cityId })
    : createSnapshot(JSON.parse(await readFile(inputPath, 'utf8')))
  const json = `${JSON.stringify(snapshot, null, 2)}\n`
  if (shouldWrite) {
    const directory = resolve(import.meta.dir, '../data/airbnb-snapshots')
    const filename = `${snapshot.collectedAt}T${new Date().toISOString().replace(/[:.]/g, '-')}.json`
    await mkdir(directory, { recursive: true })
    await writeFile(resolve(directory, filename), json, { flag: 'wx' })
    console.log(`Saved data/airbnb-snapshots/${filename}`)
  } else {
    console.log(json.trimEnd())
  }
}