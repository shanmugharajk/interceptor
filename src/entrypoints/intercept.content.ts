import { BatchInterceptor } from '@mswjs/interceptors'
import browserInterceptors from '@mswjs/interceptors/presets/browser'

import type { Api, ApiResponse } from '@/api.ts'
import { sendMessage } from '@/messages.ts'

// Runs inside the page before the app's code. Logs every call and answers it when we have a response.
// A write that goes to the server clears the cache.
export default defineContentScript({
  matches: ['http://localhost/*'],
  world: 'MAIN',
  runAt: 'document_start',
  main() {
    const interceptor = new BatchInterceptor({ name: 'interceptor', interceptors: browserInterceptors })
    interceptor.apply()

    interceptor.on('request', async ({ request, controller }) => {
      const response = await sendMessage<ApiResponse | undefined>('getSavedResponse', getApi(request))
      if (response) return controller.respondWith(new Response(response.body, response))

      if (request.method !== 'GET') await sendMessage('clearCache')
    })

    interceptor.on('response', async ({ request, response, responseType, initiator }) => {
      sendMessage('logRequest', { ...getApi(request), status: response.status, calledAt: Date.now() })

      // "mock" means we answered it ourselves.
      if (responseType === 'mock') return

      // Only successful JSON is cached, so an error is never repeated from the cache.
      if (!response.ok) return
      if (!response.headers.get('content-type')?.includes('json')) return

      await sendMessage('cacheResponse', {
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
