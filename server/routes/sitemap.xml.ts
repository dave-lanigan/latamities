import { cityPageSlugs } from '../../data/city-pages'

export default defineEventHandler((event) => {
  const config = useRuntimeConfig(event)
  const requestUrl = getRequestURL(event)
  const configuredUrl = String(config.public.siteUrl || '')
  const siteUrl = (configuredUrl.startsWith('http') && configuredUrl !== 'http://localhost:3000'
    ? configuredUrl
    : requestUrl.origin).replace(/\/$/, '')
  const pages = ['', '/about', ...cityPageSlugs.map((slug) => `/city/${slug}`)]
  const body = pages.map((path) => `  <url><loc>${siteUrl}${path}</loc></url>`).join('\n')

  setHeader(event, 'content-type', 'application/xml; charset=utf-8')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`
})
