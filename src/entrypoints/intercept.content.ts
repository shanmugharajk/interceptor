import { BatchInterceptor } from '@mswjs/interceptors'
import browserInterceptors from '@mswjs/interceptors/presets/browser'

import type { CachedResponse } from '@/cache.ts'
import { sendMessage } from '@/messages.ts'

// Runs inside the page before the app's code. Repeat GET calls come from the cache; a write clears it.
export default defineContentScript({
  matches: ['http://localhost/*'],
  world: 'MAIN',
  runAt: 'document_start',
  main() {
    const interceptor = new BatchInterceptor({ name: 'interceptor', interceptors: browserInterceptors })
    interceptor.apply()

    interceptor.on('request', async ({ request, controller }) => {
      if (request.method !== 'GET') return sendMessage<void>('clearCache')

      const cached = await sendMessage<CachedResponse | undefined>('readCache', request.url)
      if (cached) controller.respondWith(new Response(cached.body, cached))
    })

    interceptor.on('response', async ({ request, response, responseType, initiator }) => {
      sendMessage('logRequest', {
        app: location.origin,
        method: request.method,
        url: request.url,
        status: response.status,
      })

      if (request.method !== 'GET' || responseType === 'mock' || !response.ok) return
      if (!response.headers.get('content-type')?.includes('json')) return

      await sendMessage('writeCache', {
        url: request.url,
        status: response.status,
        headers: Object.fromEntries(response.headers),
        body: isJsonXhr(initiator) ? JSON.stringify(initiator.response) : await response.text(),
        savedAt: Date.now(),
      })
    })
  },
})

// With responseType "json", the library gives us the text "[object Object]", so we take the data from the XHR itself.
function isJsonXhr(initiator: unknown): initiator is XMLHttpRequest {
  return initiator instanceof XMLHttpRequest && initiator.responseType === 'json'
}
