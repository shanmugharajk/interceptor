import { addApp } from '@/apps.ts'
import { cache } from '@/cache.ts'
import { onMessage } from '@/messages.ts'
import { logRequest } from '@/requests.ts'
import { cacheResponse, getSavedResponse } from '@/responses.ts'

// Runs beside the page, where Chrome storage is available. Answers the page's messages.
export default defineContentScript({
  matches: ['http://localhost/*'],
  runAt: 'document_start',
  main() {
    addApp()

    onMessage('getSavedResponse', getSavedResponse)
    onMessage('cacheResponse', cacheResponse)
    onMessage('clearCache', cache.removeAll)
    onMessage('logRequest', logRequest)
  },
})
