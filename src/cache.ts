import { type Api, apiKey, type ApiResponse } from '@/api.ts'
import { storage } from '@/storage.ts'

const EXPIRES_AFTER = 5 * 60 * 1000 // 5 minutes

export type CachedResponse = Api & ApiResponse & { savedAt: number }

const KEY_PREFIX = 'cache_'

export const cache = {
  async read(api: Api) {
    const cached = await cache.readLast(api)
    if (cached && !isExpired(cached)) return cached
  },

  // Reads the last cached response, even if it has expired.
  async readLast(api: Api) {
    return storage.get<CachedResponse>(cacheKey(api))
  },

  async write(response: CachedResponse) {
    await storage.set(cacheKey(response), response)
  },

  async remove(api: Api) {
    await storage.remove(cacheKey(api))
  },

  // Removes everything cached for one app, the current app by default.
  async removeAll(appAddress = location.origin) {
    await storage.removeAll(`${KEY_PREFIX}${appAddress}_`)
  },
}

function cacheKey(api: Api) {
  return KEY_PREFIX + apiKey(api)
}

function isExpired(response: CachedResponse) {
  return Date.now() - response.savedAt > EXPIRES_AFTER
}
