import { BatchInterceptor, type RequestController } from '@mswjs/interceptors'
import browserInterceptors from '@mswjs/interceptors/presets/browser'

import { type Api, type ApiResponse, canHaveBody } from '@/api.ts'
import { sendMessage } from '@/messages.ts'

// Runs inside the page before the app's code. Saves every call and answers it when we have a response.
// A write that goes to the server clears the responses we saved from it.
export default defineContentScript({
  matches: ['http://localhost/*'],
  world: 'MAIN',
  runAt: 'document_start',
  main() {
    const interceptor = new BatchInterceptor({ name: 'interceptor', interceptors: browserInterceptors })
    interceptor.apply()

    // When each call was made. We need it again when the answer comes.
    const callTimes = new WeakMap<Request, number>()

    interceptor.on('request', async ({ request, controller, initiator }) => {
      const response = await sendMessage<ApiResponse | undefined>('getResponse', getApi(request))

      const calledAt = Date.now()
      callTimes.set(request, calledAt)
      await sendMessage('saveCall', getApi(request), calledAt)

      if (response) {
        const delay = (response.delaySeconds ?? 0) * 1000

        if (initiator instanceof XMLHttpRequest && initiator.timeout > 0 && initiator.timeout < delay) {
          await wait(initiator.timeout)
          if (request.signal.aborted) return

          return timeOut(initiator, controller)
        }

        await wait(delay)
        const body = canHaveBody(response.status) ? response.body : undefined
        return controller.respondWith(new Response(body, response))
      }

      if (isWrite(request)) await sendMessage('clearResponses', location.origin)
    })

    interceptor.on('response', async ({ request, response, responseType, initiator }) => {
      // "mock" means we answered it ourselves.
      const isFromServer = responseType !== 'mock'

      // Clears again, because a GET that ran during the write may have put old data in the cache.
      if (isFromServer && isWrite(request)) await sendMessage('clearResponses', location.origin)

      // Only successful JSON is saved, so an error is never repeated.
      const isJson = response.headers.get('content-type')?.includes('json')
      const canSave = isFromServer && response.ok && isJson
      const serverResponse = canSave ? await readResponse(response, initiator) : undefined

      const calledAt = callTimes.get(request)
      await sendMessage('saveResponse', getApi(request), calledAt, response.status, serverResponse)
    })
  },
})

function getApi({ method, url }: Request): Api {
  return { appAddress: location.origin, method, url }
}

// A write can change data on the server. GET and HEAD only read it.
function isWrite({ method }: Request) {
  return method !== 'GET' && method !== 'HEAD'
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

async function readResponse(response: Response, initiator: unknown): Promise<ApiResponse> {
  // These describe the zipped body, but the browser has already unzipped it.
  const headers = new Headers(response.headers)
  headers.delete('content-encoding')
  headers.delete('content-length')

  return {
    status: response.status,
    headers: Object.fromEntries(headers),
    body: isJsonXhr(initiator) ? JSON.stringify(initiator.response) : await response.text(),
  }
}

// With responseType "json", the library gives us the text "[object Object]", so we take the data from the XHR itself.
function isJsonXhr(initiator: unknown): initiator is XMLHttpRequest {
  return initiator instanceof XMLHttpRequest && initiator.responseType === 'json'
}
