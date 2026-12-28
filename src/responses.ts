import { type Api, type ApiResponse, canHaveBody } from '@/api.ts'
import { isAppOn } from '@/apps.ts'
import { cache, type CachedResponse } from '@/cache.ts'
import { getRule, type MyResponse } from '@/rules.ts'

export type SavedResponse = ApiResponse & { delaySeconds?: number }

// Gets the cached response or the user's own. Nothing means the call goes to the server.
export async function getSavedResponse(api: Api): Promise<SavedResponse | undefined> {
  const rule = await getActiveRule(api)
  if (!rule) return

  return rule.myResponse ? toResponse(rule.myResponse) : cache.read(api)
}

// Caches a server response, unless the API is off or has the user's own response.
export async function cacheResponse(response: CachedResponse) {
  const rule = await getActiveRule(response)
  if (rule && !rule.myResponse) await cache.write(response)
}

// Gets the API's rule, or nothing when the API or its app is off.
async function getActiveRule(api: Api) {
  const rule = await getRule(api)
  if (rule.isOn && (await isAppOn())) return rule
}

function toResponse({ status, delaySeconds, body }: MyResponse): SavedResponse {
  return {
    status,
    delaySeconds,
    headers: { 'content-type': 'application/json' },
    body: canHaveBody(status) ? body : undefined,
  }
}
