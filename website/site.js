const page = document.documentElement
const demo = document.querySelector('#demo')
const choices = document.querySelectorAll('#demo [data-state]')
const responses = document.querySelectorAll('#demo pre')
const statusLabel = document.querySelector('#status')
const order = document.querySelector('#order')
const message = document.querySelector('#message')
const spinner = document.querySelector('#spinner')
const messageText = document.querySelector('#message-text')
const explanation = document.querySelector('#explanation')
let pendingResponse

const examples = {
  success: {
    status: '200 OK',
    explanation: 'The API returns one order. Try Empty to see what a first-time customer sees.',
  },
  empty: {
    status: '200 OK',
    message: 'No orders yet.',
    explanation: 'The request succeeded, but the list is empty. Your app can show a welcome message.',
  },
  slow: {
    status: 'Delay 3s',
    message: 'Loading orders…',
    explanation: 'Interceptor waits three seconds so you can check the loading screen.',
  },
  error: {
    status: '500 Error',
    message: 'Couldn’t load your orders.',
    explanation: 'Return a 500 to test the error message while the real server keeps running.',
  },
}

// Updates both the JSON response panel and the mock app preview for a demo state.
function showResponse(state) {
  clearTimeout(pendingResponse)
  const example = examples[state]
  const responseId = state === 'slow' ? 'success' : state

  demo.dataset.state = state
  for (const choice of choices) choice.setAttribute('aria-pressed', choice.dataset.state === state)
  for (const response of responses) response.hidden = response.id !== responseId

  statusLabel.textContent = example.status
  order.hidden = Boolean(example.message)
  message.hidden = !example.message
  spinner.hidden = state !== 'slow'
  messageText.textContent = example.message ?? ''
  explanation.textContent = example.explanation

  if (state === 'slow') pendingResponse = setTimeout(() => showResponse('success'), 3000)
}

document.querySelector('#theme').onclick = () => {
  const next = page.dataset.theme === 'dark' ? 'light' : 'dark'
  page.dataset.theme = next
  localStorage.setItem('theme', next)
}

for (const button of choices) button.onclick = () => showResponse(button.dataset.state)

showResponse('success')
