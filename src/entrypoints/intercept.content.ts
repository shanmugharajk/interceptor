import type { CachedResponse } from '@/cache.ts'
import { sendMessage } from '@/messages.ts'

const TIME_API = 'http://localhost:4000/api/time'

// Runs inside the page before the app's code. Repeat calls to the time API come from the cache; all other calls go out unchanged.
export default defineContentScript({
  matches: ['http://localhost/*'],
  world: 'MAIN',
  runAt: 'document_start',
  main() {
    const realFetch = window.fetch

    window.fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : new URL(input, document.baseURI).href

      if (url !== TIME_API) return realFetch(input, init)

      const cached = await sendMessage<CachedResponse | undefined>('readCache', url)
      if (cached) return new Response(cached.body, cached)

      const response = await realFetch(input, init)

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
