import { readCache, writeCache } from '@/cache.ts'
import { onMessage } from '@/messages.ts'

// Runs beside the page, where Chrome storage is available. Reads and writes the cache for the page.
export default defineContentScript({
  matches: ['http://localhost/*'],
  runAt: 'document_start',
  main() {
    onMessage('readCache', readCache)
    onMessage('writeCache', writeCache)
  },
})
