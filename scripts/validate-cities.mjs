import { existsSync, readFileSync } from 'node:fs'
import { citySections } from '../data/sections/index.ts'
import countryProfiles from '../data/country-profiles.ts'
import { cityServiceCoverage } from '../data/city-services.ts'

const errors = []
const warnings = []

const coreIds = new Set()
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

for (const city of citySections.core) {
  if (!SLUG_RE.test(city.id)) {
    errors.push(`core.json: invalid slug "${city.id}"`)
  }
  if (coreIds.has(city.id)) {
    errors.push(`core.json: duplicate slug "${city.id}"`)
  }
  coreIds.add(city.id)

  const [lng, lat] = city.coordinates ?? []
  if (typeof lng !== 'number' || typeof lat !== 'number' || lng < -180 || lng > 180 || lat < -90 || lat > 90) {
    errors.push(`core.json: invalid coordinates for "${city.id}"`)
  }
  try {
    if (!city.timezone) throw new Error('missing')
    // Throws RangeError for a non-IANA zone; also confirms Intl can format in it.
    new Intl.DateTimeFormat('en-US', { timeZone: city.timezone }).format(new Date())
  } catch {
    errors.push(`core.json: invalid/missing IANA timezone "${city.timezone}" for "${city.id}"`)
  }
  if (!countryProfiles[city.country]) {
    errors.push(`core.json: country "${city.country}" for "${city.id}" missing in data/country-profiles.ts`)
  }
}

const requiredSections = [
  ['about.json', citySections.about],
  ['internet.json', citySections.internet],
  ['climate.json', citySections.climate],
  ['stays.json', citySections.stays],
  ['airports.json', citySections.airports],
  ['work.json', citySections.work]
]

for (const [file, section] of requiredSections) {
  for (const id of coreIds) {
    if (!section[id]) {
      errors.push(`${file}: missing required entry for "${id}"`)
    }
  }
}

const allSectionMaps = [
  ...requiredSections,
  ['food-and-drink.json', citySections.foodAndDrink],
  ['places.json', citySections.places],
  ['outdoors.json', citySections.outdoors],
  ['activities.json', citySections.activities]
]

for (const [file, section] of allSectionMaps) {
  for (const key of Object.keys(section)) {
    if (!coreIds.has(key)) {
      errors.push(`${file}: orphan city slug "${key}" not present in core.json`)
    }
  }
}

for (const id of coreIds) {
  const climate = citySections.climate[id]
  if (climate) {
    if (!Array.isArray(climate.temperatureByMonth) || climate.temperatureByMonth.length !== 12) {
      errors.push(`climate.json: "${id}" temperatureByMonth must have 12 numbers`)
    }
    if (!Array.isArray(climate.rainfallByMonth) || climate.rainfallByMonth.length !== 12) {
      errors.push(`climate.json: "${id}" rainfallByMonth must have 12 numbers`)
    }
  }

  const internet = citySections.internet[id]
  if (internet && (internet.downloadMbps <= 0 || internet.uploadMbps <= 0 || internet.latencyMs <= 0)) {
    errors.push(`internet.json: "${id}" speeds and latency must be positive numbers`)
  }

  const airport = citySections.airports[id]
  if (airport?.iata && !/^[A-Z]{3}$/.test(airport.iata)) {
    errors.push(`airports.json: "${id}" invalid IATA code "${airport.iata}"`)
  }

  const hasService = cityServiceCoverage.some((record) => record.cityIds.includes(id))
  if (!hasService) {
    warnings.push(`city-services.ts: "${id}" has no ride-sharing or delivery coverage entry`)
  }
}

// Every listed neighborhood needs exactly one map feature: a boundary polygon or a pin (Point).
const normalizeName = (value) => `${value ?? ''}`.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
let boundaryCount = 0
let pinCount = 0
for (const id of coreIds) {
  const path = new URL(`../data/neighborhood-boundaries/${id}.geojson`, import.meta.url)
  if (!existsSync(path)) {
    errors.push(`neighborhood-boundaries: missing ${id}.geojson (run bun scripts/update-neighborhood-boundaries.mjs --city ${id} --write)`)
    continue
  }
  const features = JSON.parse(readFileSync(path, 'utf8')).features ?? []
  const listed = (citySections.stays[id]?.neighborhoods ?? []).map((label) => label.split(':').slice(1).join(':').trim() || label)
  for (const name of listed) {
    const matches = features.filter((feature) => normalizeName(feature.properties?.name) === normalizeName(name))
    if (matches.length !== 1) {
      errors.push(`neighborhood-boundaries/${id}.geojson: "${name}" needs exactly one boundary or pin (found ${matches.length})`)
    } else if (matches[0].geometry?.type === 'Point') {
      pinCount++
    } else {
      boundaryCount++
    }
  }
  for (const feature of features) {
    if (!listed.some((name) => normalizeName(name) === normalizeName(feature.properties?.name))) {
      errors.push(`neighborhood-boundaries/${id}.geojson: stale feature "${feature.properties?.name}" is not listed in stays.json`)
    }
  }
}

console.log(`Validated ${coreIds.size} cities across 10 section files.`)
console.log(`  foodAndDrink: ${Object.keys(citySections.foodAndDrink).length}/${coreIds.size}`)
console.log(`  airport IATA: ${Object.values(citySections.airports).filter((a) => a.iata).length}/${coreIds.size}`)
console.log(`  places:       ${Object.keys(citySections.places).length}/${coreIds.size}`)
console.log(`  outdoors:     ${Object.keys(citySections.outdoors).length}/${coreIds.size}`)
console.log(`  activities:   ${Object.keys(citySections.activities).length}/${coreIds.size}`)
console.log(`  neighborhood maps: ${boundaryCount} boundaries, ${pinCount} pins`)

if (warnings.length) {
  console.warn(`\nWarnings (${warnings.length}):`)
  for (const warning of warnings) console.warn(`  - ${warning}`)
}

if (errors.length) {
  console.error(`\nValidation failed with ${errors.length} error(s):`)
  for (const err of errors) console.error(`  - ${err}`)
  process.exit(1)
}

console.log('\nAll city sections valid.')
