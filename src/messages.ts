type MessageName = 'saveCall' | 'getResponse' | 'saveResponse' | 'clearResponses'

const TO_EXTENSION = 'interceptor:to-extension'
const TO_PAGE = 'interceptor:to-page'

// Used in the page: sends a message and waits for the answer.
export function sendMessage<Answer>(name: MessageName, ...inputs: unknown[]) {
  const id = crypto.randomUUID()

  return new Promise<Answer>(resolve => {
    window.addEventListener('message', function onAnswer({ data }) {
      if (data?.label !== TO_PAGE || data.id !== id) return

      window.removeEventListener('message', onAnswer)
      resolve(data.answer)
    })

    window.postMessage({ label: TO_EXTENSION, id, name, inputs })
  })
}

// Used in the extension: runs the handler for each message with this name and sends back its answer.
export function onMessage<Inputs extends unknown[]>(
  name: MessageName,
  handler: (...inputs: Inputs) => Promise<unknown>,
) {
  window.addEventListener('message', async ({ data }) => {
    if (data?.label !== TO_EXTENSION || data.name !== name) return

    // Always answer, or the app's call would wait forever. The handler fails when the extension was reloaded while this page was open.
    const answer = await handler(...data.inputs).catch(() => undefined)
    window.postMessage({ label: TO_PAGE, id: data.id, answer })
  })
}
