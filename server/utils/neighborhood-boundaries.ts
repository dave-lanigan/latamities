import { parseBoundaryCollection } from './city-map'

// Boundary GeoJSON is bundled as Nitro server assets (see nuxt.config.ts) so it is available in serverless deployments.
export const loadNeighborhoodBoundary = async (cityId: string) => {
  if (!/^[a-z0-9-]+$/.test(cityId)) return null
  try {
    return parseBoundaryCollection(await useStorage('assets:neighborhood-boundaries').getItem(`${cityId}.geojson`))
  } catch {
    return null
  }
}
