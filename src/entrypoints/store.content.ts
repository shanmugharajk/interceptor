import { onMessage } from '@/messages.ts'
import { store } from '@/store.ts'

// Runs beside the page, where Chrome storage is available. Answers the page's messages.
export default defineContentScript({
  matches: ['http://localhost/*'],
  runAt: 'document_start',
  main() {
    store.addApp(location.origin)

    onMessage('saveCall', store.saveCall)
    onMessage('getResponse', store.getResponse)
    onMessage('saveResponse', store.saveResponse)
    onMessage('clearResponses', store.clearResponses)
  },
})
