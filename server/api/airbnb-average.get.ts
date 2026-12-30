import cityProfiles from '../../data/city-profiles'
import { fetchCityAirbnbAverage } from '../utils/airbnb-average'
import { loadNeighborhoodBoundary } from '../utils/neighborhood-boundaries'

export default defineEventHandler(async (event) => {
  const query = getQuery(event)
  const cityId = String(query.cityId || '').trim()
  const city = String(query.city || '').trim()
  const country = String(query.country || '').trim()

  const profile = cityId
    ? cityProfiles.find((candidate) => candidate.id === cityId)
    : cityProfiles.find(
        (candidate) =>
          candidate.name.toLowerCase() === city.toLowerCase() &&
          (!country || candidate.country.toLowerCase() === country.toLowerCase())
      )

  if (!profile) {
    throw createError({
      statusCode: 400,
      statusMessage: 'A known cityId (or city and country) is required.'
    })
  }

  const boundary = await loadNeighborhoodBoundary(profile.id)

  try {
    const result = await fetchCityAirbnbAverage({ city: profile, boundary })
    setHeader(event, 'cache-control', 'no-store')
    return result
  } catch (error) {
    throw createError({
      statusCode: 502,
      statusMessage: error instanceof Error ? error.message : 'Airbnb search failed.'
    })
  }
})
