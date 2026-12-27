import { type Api, type ApiResponse, canHaveBody } from '@/api.ts'
import { isAppOn } from '@/apps.ts'
import { cache, type CachedResponse } from '@/cache.ts'
import { type Answer, getAnswer, getRule, type MyResponse, type Rule } from '@/rules.ts'

// Gets the cached response or the user's own. Nothing means the call goes to the server.
export async function getSavedResponse(api: Api): Promise<ApiResponse | undefined> {
  const rule = await getRule(api)
  const answer = await whoAnswers(rule, api.method)

  if (answer === 'Cache') return cache.read(api)
  if (answer === 'My response' && rule?.myResponse) return respondAfterDelay(rule.myResponse)
}

// Caches a server response, unless the user chose not to use the cache.
export async function cacheResponse(response: CachedResponse) {
  const rule = await getRule(response)
  if ((await whoAnswers(rule, response.method)) === 'Cache') await cache.write(response)
}

async function whoAnswers(rule: Rule | undefined, method: string): Promise<Answer> {
  return (await isAppOn()) ? getAnswer(rule, method) : 'Server'
}

async function respondAfterDelay({ status, delaySeconds, body }: MyResponse) {
  await new Promise(resolve => setTimeout(resolve, delaySeconds * 1000))

  return { status, headers: { 'content-type': 'application/json' }, body: canHaveBody(status) ? body : undefined }
}
