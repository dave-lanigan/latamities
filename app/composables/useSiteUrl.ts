// Public site origin for absolute URLs (canonical, og:image); falls back to the request origin when unset.
export const useSiteUrl = () => {
  const configured = String(useRuntimeConfig().public.siteUrl || '')
  return configured && configured !== 'http://localhost:3000' ? configured : useRequestURL().origin
}
