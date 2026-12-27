const EXPIRES_AFTER = 5 * 60 * 1000 // 5 minutes

export type CachedResponse = {
  url: string
  status: number
  headers: Record<string, string>
  body: string
  savedAt: number
}

export async function readCache(url: string) {
  const cached = await storage.getItem<CachedResponse>(cacheKey(url))
  if (cached && !isExpired(cached)) return cached
}

export async function writeCache(response: CachedResponse) {
  await storage.setItem(cacheKey(response.url), response)
}

// Each app has its own cache, so the key has the app's address too. "local:" tells WXT to use chrome.storage.local.
function cacheKey(url: string) {
  return `local:${location.origin} ${url}` as const
}

function isExpired(response: CachedResponse) {
  return Date.now() - response.savedAt > EXPIRES_AFTER
}
