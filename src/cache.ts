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

// Clears only this app's cache; other apps keep theirs.
export async function clearCache() {
  const keys = await browser.storage.local.getKeys()
  await browser.storage.local.remove(keys.filter(key => key.startsWith(appPrefix())))
}

// "local:" tells WXT to use chrome.storage.local.
function cacheKey(url: string) {
  return `local:${appPrefix()}${url}` as const
}

// Each app has its own cache, so its keys start with the app's address.
function appPrefix() {
  return `${location.origin} `
}

function isExpired(response: CachedResponse) {
  return Date.now() - response.savedAt > EXPIRES_AFTER
}
