import { addApp } from '@/apps.ts'
import { cache } from '@/cache.ts'
import { onMessage } from '@/messages.ts'
import { logRequest } from '@/requests.ts'

// Runs beside the page, where Chrome storage is available. Answers the page's messages.
export default defineContentScript({
  matches: ['http://localhost/*'],
  runAt: 'document_start',
  main() {
    addApp()

    onMessage('cache.read', cache.read)
    onMessage('cache.write', cache.write)
    onMessage('cache.removeAll', cache.removeAll)
    onMessage('logRequest', logRequest)
  },
})
