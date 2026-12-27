import { isAppOn } from '@/apps.ts'
import { storage } from '@/storage.ts'

const EXPIRES_AFTER = 5 * 60 * 1000 // 5 minutes

export type CachedResponse = {
  url: string
  status: number
  headers: Record<string, string>
  body: string
  savedAt: number
}

export async function readCache(url: string) {
  if (!(await isAppOn())) return

  const cached = await storage.get<CachedResponse>(cacheKey(url))
  if (cached && !isExpired(cached)) return cached
}

export async function writeCache(response: CachedResponse) {
  if (await isAppOn()) await storage.set(cacheKey(response.url), response)
}

// Clears one app's cache, the current app by default. Other apps keep theirs.
export async function clearCache(address = location.origin) {
  await storage.removeAll(`${address} `)
}

// Each app has its own cache, so its keys start with the app's address.
function cacheKey(url: string) {
  return `${location.origin} ${url}`
}

function isExpired(response: CachedResponse) {
  return Date.now() - response.savedAt > EXPIRES_AFTER
}
