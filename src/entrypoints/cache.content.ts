import { addApp } from '@/apps.ts'
import { clearCache, readCache, writeCache } from '@/cache.ts'
import { onMessage } from '@/messages.ts'
import { logRequest } from '@/requests.ts'

// Runs beside the page, where Chrome storage is available. Answers the page's messages.
export default defineContentScript({
  matches: ['http://localhost/*'],
  runAt: 'document_start',
  main() {
    addApp()

    onMessage('readCache', readCache)
    onMessage('writeCache', writeCache)
    onMessage('clearCache', clearCache)
    onMessage('logRequest', logRequest)
  },
})
