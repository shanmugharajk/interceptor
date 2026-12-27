import { type Api, apiKey } from '@/api.ts'
import { isAppOn } from '@/apps.ts'
import { getAnswer, getRule } from '@/rules.ts'
import { storage } from '@/storage.ts'

const EXPIRES_AFTER = 5 * 60 * 1000 // 5 minutes

export type CachedResponse = Api & {
  status: number
  headers: Record<string, string>
  body: string
  savedAt: number
}

const KEY_PREFIX = 'cache '

export const cache = {
  async read(api: Api) {
    if (!(await usesCache(api))) return

    const cached = await storage.get<CachedResponse>(cacheKey(api))
    if (cached && !isExpired(cached)) return cached
  },

  async write(response: CachedResponse) {
    if (await usesCache(response)) await storage.set(cacheKey(response), response)
  },

  async remove(api: Api) {
    await storage.remove(cacheKey(api))
  },

  // Removes everything cached for one app, the current app by default.
  async removeAll(appAddress = location.origin) {
    await storage.removeAll(`${KEY_PREFIX}${appAddress} `)
  },
}

async function usesCache(api: Api) {
  return (await isAppOn()) && getAnswer(await getRule(api), api.method) === 'Cache'
}

function cacheKey(api: Api) {
  return KEY_PREFIX + apiKey(api)
}

function isExpired(response: CachedResponse) {
  return Date.now() - response.savedAt > EXPIRES_AFTER
}
