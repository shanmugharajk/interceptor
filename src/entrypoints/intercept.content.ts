import type { CachedResponse } from '@/cache.ts'
import { sendMessage } from '@/messages.ts'

// Runs inside the page before the app's code. Repeat GET calls come from the cache; a successful write clears it.
export default defineContentScript({
  matches: ['http://localhost/*'],
  world: 'MAIN',
  runAt: 'document_start',
  main() {
    const realFetch = window.fetch

    window.fetch = async (input, init) => {
      if (getMethod(input, init) !== 'GET') {
        const response = await realFetch(input, init)
        if (response.ok) await sendMessage('clearCache')

        return response
      }

      const url = getUrl(input)
      const cached = await sendMessage<CachedResponse | undefined>('readCache', url)
      if (cached) return new Response(cached.body, cached)

      const response = await realFetch(input, init)
      if (!response.ok || !isJson(response)) return response

      await sendMessage('writeCache', {
        url,
        status: response.status,
        headers: Object.fromEntries(response.headers),
        body: await response.clone().text(),
        savedAt: Date.now(),
      })

      return response
    }
  },
})

function getMethod(input: RequestInfo | URL, init?: RequestInit) {
  const method = init?.method ?? (input instanceof Request ? input.method : 'GET')
  return method.toUpperCase()
}

function getUrl(input: RequestInfo | URL) {
  return input instanceof Request ? input.url : new URL(input, document.baseURI).href
}

function isJson(response: Response) {
  return response.headers.get('content-type')?.includes('json')
}
