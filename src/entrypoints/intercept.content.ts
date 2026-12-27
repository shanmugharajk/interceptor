import { BatchInterceptor, type RequestController } from '@mswjs/interceptors'
import browserInterceptors from '@mswjs/interceptors/presets/browser'

import type { Api } from '@/api.ts'
import { sendMessage } from '@/messages.ts'
import type { SavedResponse } from '@/responses.ts'

// Runs inside the page before the app's code. Logs every call and answers it when we have a response.
// A write that goes to the server clears the cache.
export default defineContentScript({
  matches: ['http://localhost/*'],
  world: 'MAIN',
  runAt: 'document_start',
  main() {
    const interceptor = new BatchInterceptor({ name: 'interceptor', interceptors: browserInterceptors })
    interceptor.apply()

    interceptor.on('request', async ({ request, controller, initiator }) => {
      const response = await sendMessage<SavedResponse | undefined>('getSavedResponse', getApi(request))
      if (response) {
        const delay = (response.delaySeconds ?? 0) * 1000

        if (initiator instanceof XMLHttpRequest && initiator.timeout > 0 && initiator.timeout < delay) {
          await wait(initiator.timeout)
          if (request.signal.aborted) return

          return timeOut(initiator, controller)
        }

        await wait(delay)
        return controller.respondWith(new Response(response.body, response))
      }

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

function wait(milliseconds: number) {
  return new Promise(resolve => setTimeout(resolve, milliseconds))
}

// Ends an XHR the way a slow server would. The library can only send "error", so this one XHR sends "timeout" instead.
function timeOut(xhr: XMLHttpRequest, controller: RequestController) {
  const { dispatchEvent } = xhr

  // A plain "xhr.dispatchEvent =" would change every XHR on the page.
  Object.defineProperty(xhr, 'dispatchEvent', {
    configurable: true,
    value: (event: Event) => dispatchEvent.call(xhr, event.type === 'error' ? new ProgressEvent('timeout') : event),
  })

  controller.errorWith(new Error('Timeout'))
  Reflect.deleteProperty(xhr, 'dispatchEvent')
}

// With responseType "json", the library gives us the text "[object Object]", so we take the data from the XHR itself.
function isJsonXhr(initiator: unknown): initiator is XMLHttpRequest {
  return initiator instanceof XMLHttpRequest && initiator.responseType === 'json'
}
