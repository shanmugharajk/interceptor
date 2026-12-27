const TIME_API = 'http://localhost:4000/api/time'

// Runs inside the page before the app's code. Repeat calls to the time API get the first response; all other calls go out unchanged.
export default defineContentScript({
  matches: ['http://localhost/*'],
  world: 'MAIN',
  runAt: 'document_start',
  main() {
    const realFetch = window.fetch
    let savedResponse: Response | undefined

    window.fetch = async (input, init) => {
      const url = input instanceof Request ? input.url : new URL(input, document.baseURI).href

      if (url !== TIME_API) return realFetch(input, init)

      savedResponse ??= await realFetch(input, init)

      // A response can be read only once, so each call gets its own copy.
      return savedResponse.clone()
    }
  },
})
