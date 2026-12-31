const choices = document.querySelectorAll('[data-state]')
const responses = document.querySelectorAll('.response pre')
const statusLabel = document.querySelector('#status')
const order = document.querySelector('#order')
const message = document.querySelector('#message')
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

function showResponse(state) {
  clearTimeout(pendingResponse)
  const example = examples[state]
  const responseId = state === 'slow' ? 'success' : state

  for (const choice of choices) choice.setAttribute('aria-pressed', choice.dataset.state === state)
  for (const response of responses) response.hidden = response.id !== responseId

  statusLabel.textContent = example.status
  order.hidden = Boolean(example.message)
  message.hidden = !example.message
  message.textContent = example.message
  message.classList.toggle('loading', state === 'slow')
  explanation.textContent = example.explanation

  if (state === 'slow') pendingResponse = setTimeout(() => showResponse('success'), 3000)
}

for (const button of choices) button.onclick = () => showResponse(button.dataset.state)

showResponse('success')
