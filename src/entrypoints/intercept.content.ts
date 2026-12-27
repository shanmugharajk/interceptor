import { BatchInterceptor } from '@mswjs/interceptors'
import browserInterceptors from '@mswjs/interceptors/presets/browser'

import type { Api } from '@/api.ts'
import type { CachedResponse } from '@/cache.ts'
import { sendMessage } from '@/messages.ts'

// Runs inside the page before the app's code. Logs every call, answers repeat GETs from the cache, and clears it on a write.
export default defineContentScript({
  matches: ['http://localhost/*'],
  world: 'MAIN',
  runAt: 'document_start',
  main() {
    const interceptor = new BatchInterceptor({ name: 'interceptor', interceptors: browserInterceptors })
    interceptor.apply()

    interceptor.on('request', async ({ request, controller }) => {
      if (request.method !== 'GET') return sendMessage<void>('cache.removeAll')

      const cached = await sendMessage<CachedResponse | undefined>('cache.read', getApi(request))
      if (cached) controller.respondWith(new Response(cached.body, cached))
    })

    interceptor.on('response', async ({ request, response, responseType, initiator }) => {
      sendMessage('logRequest', { ...getApi(request), status: response.status })

      // "mock" means it already came from the cache.
      if (responseType === 'mock') return

      // Only successful JSON is cached, so an error is never repeated from the cache.
      if (!response.ok) return
      if (!response.headers.get('content-type')?.includes('json')) return

      await sendMessage('cache.write', {
        ...getApi(request),
        status: response.status,
        headers: Object.fromEntries(response.headers),
        body: isJsonXhr(initiator) ? JSON.stringify(initiator.response) : await response.text(),
        savedAt: Date.now(),
      })
    })
  },
})

function getApi({ method, url }: Request): Api {
  return { appAddress: location.origin, method, url }
}

// With responseType "json", the library gives us the text "[object Object]", so we take the data from the XHR itself.
function isJsonXhr(initiator: unknown): initiator is XMLHttpRequest {
  return initiator instanceof XMLHttpRequest && initiator.responseType === 'json'
}
