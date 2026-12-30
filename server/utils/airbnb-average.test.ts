import { expect, test } from 'bun:test'
import {
  fetchCityAirbnbAverage,
  normalizeListing,
  pointInBoundaryFeature,
  pointInNeighborhoodLayers
} from './airbnb-average'
import type { BoundaryCollection, BoundaryFeature, NeighborhoodLayer } from './city-map'

const squarePolygon: BoundaryFeature = {
  properties: { name: 'Miraflores' },
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [-77.05, -12.14],
        [-77.01, -12.14],
        [-77.01, -12.10],
        [-77.05, -12.10],
        [-77.05, -12.14]
      ]
    ]
  }
}

const polygonWithHole: BoundaryFeature = {
  properties: { name: 'Centro' },
  geometry: {
    type: 'Polygon',
    coordinates: [
      [
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 10],
        [0, 0]
      ],
      [
        [3, 3],
        [7, 3],
        [7, 7],
        [3, 7],
        [3, 3]
      ]
    ]
  }
}

const pinFeature: BoundaryFeature = {
  properties: { name: 'Chapinero Alto' },
  geometry: {
    type: 'Point',
    coordinates: [-74.0632, 4.6323]
  }
}

test('pointInBoundaryFeature enforces exact polygons, privacy-jitter buffer, holes, and pin radius', () => {
  expect(pointInBoundaryFeature([-77.03, -12.12], squarePolygon)).toBe(true)
  // ~110m outside polygon edge -> allowed by 250m privacy-jitter buffer
  expect(pointInBoundaryFeature([-77.051, -12.12], squarePolygon)).toBe(true)
  // ~1.1 km outside polygon edge -> rejected
  expect(pointInBoundaryFeature([-77.06, -12.12], squarePolygon)).toBe(false)

  expect(pointInBoundaryFeature([1, 1], polygonWithHole)).toBe(true)
  expect(pointInBoundaryFeature([5, 5], polygonWithHole)).toBe(false)

  // ~0.5 km away from pin -> inside 1.2 km radius
  expect(pointInBoundaryFeature([-74.0632, 4.6368], pinFeature)).toBe(true)
  // ~3 km away from pin -> outside 1.2 km radius
  expect(pointInBoundaryFeature([-74.0632, 4.66], pinFeature)).toBe(false)
})

test('normalizeListing extracts USD monthly price, coordinates, and rejects private rooms or >1 bedroom', () => {
  const valid = normalizeListing({
    __typename: 'StaySearchResult',
    title: 'Loft in Miraflores',
    demandStayListing: {
      id: 'listing-1',
      location: { coordinate: { latitude: -12.12, longitude: -77.03 } }
    },
    structuredDisplayPrice: {
      primaryLine: {
        __typename: 'DiscountedDisplayPriceLine',
        discountedPrice: '$850',
        originalPrice: '$1,200',
        qualifier: 'monthly'
      }
    }
  })
  expect(valid).toEqual({ id: 'listing-1', priceUSD: 850, coordinates: [-77.03, -12.12] })

  const privateRoom = normalizeListing({
    __typename: 'StaySearchResult',
    title: 'Private room in Miraflores',
    demandStayListing: {
      id: 'listing-2',
      location: { coordinate: { latitude: -12.12, longitude: -77.03 } }
    },
    structuredDisplayPrice: {
      primaryLine: { price: '$500', qualifier: 'monthly' }
    }
  })
  expect(privateRoom).toBeNull()

  const twoBed = normalizeListing({
    __typename: 'StaySearchResult',
    title: '2 bedrooms in Miraflores',
    demandStayListing: {
      id: 'listing-3',
      location: { coordinate: { latitude: -12.12, longitude: -77.03 } }
    },
    structuredDisplayPrice: {
      primaryLine: { price: '$1,400', qualifier: 'monthly' }
    }
  })
  expect(twoBed).toBeNull()

  const noCoords = normalizeListing({
    __typename: 'StaySearchResult',
    title: 'Loft in Miraflores',
    structuredDisplayPrice: {
      primaryLine: { price: '$850', qualifier: 'monthly' }
    }
  })
  expect(noCoords).toBeNull()
})

test('fetchCityAirbnbAverage keeps only listings inside listed neighborhoods and deduplicates by listing ID', async () => {
  const cards = [
    // Inside Miraflores polygon
    {
      __typename: 'StaySearchResult',
      demandStayListing: { id: 'a', location: { coordinate: { latitude: -12.12, longitude: -77.03 } } },
      structuredDisplayPrice: { primaryLine: { price: '$900', qualifier: 'monthly' } }
    },
    {
      __typename: 'StaySearchResult',
      demandStayListing: { id: 'b', location: { coordinate: { latitude: -12.11, longitude: -77.02 } } },
      structuredDisplayPrice: { primaryLine: { price: '$1,000', qualifier: 'monthly' } }
    },
    {
      __typename: 'StaySearchResult',
      demandStayListing: { id: 'c', location: { coordinate: { latitude: -12.13, longitude: -77.04 } } },
      structuredDisplayPrice: { primaryLine: { price: '$1,100', qualifier: 'monthly' } }
    },
    // Outside Miraflores polygon (Surquillo) — must be excluded even though it is cheap
    {
      __typename: 'StaySearchResult',
      demandStayListing: { id: 'outside', location: { coordinate: { latitude: -12.08, longitude: -77.00 } } },
      structuredDisplayPrice: { primaryLine: { price: '$300', qualifier: 'monthly' } }
    }
  ]

  const html = `<html><script id="data-deferred-state-0" type="application/json">${JSON.stringify({ cards })}</script></html>`
  const fakeFetch = (async () => new Response(html, { status: 200 })) as unknown as typeof fetch

  const boundary: BoundaryCollection = { features: [squarePolygon] }
  const result = await fetchCityAirbnbAverage({
    city: {
      id: 'lima',
      name: 'Lima',
      country: 'Peru',
      coordinates: [-77.0428, -12.0464],
      details: { neighborhoods: ['Tourist: Miraflores'] } as never
    },
    boundary,
    fetchImpl: fakeFetch,
    now: new Date('2026-12-30T00:00:00Z')
  })

  expect(result.sampleSize).toBe(3)
  expect(result.medianMonthlyUSD).toBe(1000)
  expect(result.neighborhoodCounts).toEqual({ Miraflores: 3 })
  expect(result.searches).toHaveLength(3)
  expect(result.searches.every((search) => search.neighborhood === 'Miraflores')).toBe(true)
})

test('pointInNeighborhoodLayers matches first containing layer', () => {
  const layers: NeighborhoodLayer[] = [
    {
      neighborhood: { label: 'Tourist: Miraflores', name: 'Miraflores', category: 'Tourist', color: '#f59e0b', display: 'boundary' },
      feature: squarePolygon
    }
  ]
  expect(pointInNeighborhoodLayers([-77.03, -12.12], layers)).toBe('Miraflores')
  expect(pointInNeighborhoodLayers([-77.10, -12.12], layers)).toBeNull()
})
