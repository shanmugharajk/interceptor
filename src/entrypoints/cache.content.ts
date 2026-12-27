import { addApp } from '@/apps.ts'
import { clearCache, readCache, writeCache } from '@/cache.ts'
import { onMessage } from '@/messages.ts'

// Runs beside the page, where Chrome storage is available. Reads, writes and clears the cache for the page.
export default defineContentScript({
  matches: ['http://localhost/*'],
  runAt: 'document_start',
  main() {
    addApp()

    onMessage('readCache', readCache)
    onMessage('writeCache', writeCache)
    onMessage('clearCache', clearCache)
  },
})
