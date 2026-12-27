import type { Api, ApiResponse } from '@/api.ts'
import { isAppOn } from '@/apps.ts'
import { cache, type CachedResponse } from '@/cache.ts'
import { type Answer, getAnswer, getRule } from '@/rules.ts'

// Gets the cached response or the user's own. Nothing means the call goes to the server.
export async function getSavedResponse(api: Api): Promise<ApiResponse | undefined> {
  const answer = await whoAnswers(api)

  if (answer === 'Cache') return cache.read(api)
  if (answer === 'My response') {
    const rule = await getRule(api)
    return { status: 200, headers: { 'content-type': 'application/json' }, body: rule?.body }
  }
}

// Caches a server response, unless the user chose not to use the cache.
export async function cacheResponse(response: CachedResponse) {
  if ((await whoAnswers(response)) === 'Cache') await cache.write(response)
}

async function whoAnswers(api: Api): Promise<Answer> {
  return (await isAppOn()) ? getAnswer(await getRule(api), api.method) : 'Server'
}
