import { type Api, apiKey, type ApiResponse } from '@/api.ts'
import { db } from '@/db.ts'
import { formatJson } from '@/json.ts'

const APP_PREFIX = 'app_'
const REQUEST_PREFIX = 'request_'
const CACHE_MINUTES_KEY = 'cacheMinutes'

// New GET requests start with the same switch as the app.
// clearedAt is when the app's cache was last cleared, for example by a POST.
export type App = {
  address: string
  isOn: boolean
  clearedAt: number
}

// One row in the list: an API and its last call.
// The status is 0 when there is no answer yet.
// The response is the server's, or the user's own when edited.
// calledAt is when the app last called it.
// refreshedAt is when we last got the cached response from the server.
export type AppRequest = Api & {
  status: number
  calledAt: number
  isOn: boolean
  isEdited: boolean
  refreshedAt: number
  response?: ApiResponse
}

// The part of a response the user can edit.
export type MyResponse = {
  status: number
  delaySeconds: number
  body: string
}

// Public: everything Interceptor saves. The rest of the code uses only this, never the db.
export const store = {
  // Runs the listener whenever anything saved changes.
  onChange(listener: () => void) {
    db.onChange(listener)
  },

  // Gets every app, by its key.
  getApps() {
    return db.getAll<App>(APP_PREFIX)
  },

  // Adds an app the first time it is opened. A new app is switched off until the user turns it on.
  async addApp(address: string) {
    if (!(await getApp(address))) await saveApp({ address, isOn: false, clearedAt: 0 })
  },

  // Turns the app and all its requests on or off. The user can still switch each request after that.
  // Clears its responses too, so an app turned back on starts fresh.
  async toggleApp(app: App) {
    const toggledApp = { ...app, isOn: !app.isOn, clearedAt: Date.now() }
    const items: Record<string, App | AppRequest> = { [APP_PREFIX + app.address]: toggledApp }

    for (const request of await store.getRequests()) {
      if (request.appAddress !== app.address) continue
      items[REQUEST_PREFIX + apiKey(request)] = { ...request, isOn: toggledApp.isOn && store.canTurnOn(request) }
    }

    await db.set(items)
  },

  // Makes the app's next calls go to the server. The user's own responses stay.
  async clearResponses(appAddress: string) {
    const app = await getApp(appAddress)
    if (app) await saveApp({ ...app, clearedAt: Date.now() })
  },

  // Gets how long the server's responses are used, the same for all APIs. 3 minutes until the user picks.
  async getCacheMinutes() {
    return (await db.get<number>(CACHE_MINUTES_KEY)) ?? 3
  },

  // Applies to responses already saved too.
  async setCacheMinutes(cacheMinutes: number) {
    await db.set({ [CACHE_MINUTES_KEY]: cacheMinutes })
  },

  async getRequests() {
    return Object.values(await db.getAll<AppRequest>(REQUEST_PREFIX))
  },

  // Gets the response for a call. Nothing means the call goes to the server.
  async getResponse(api: Api) {
    const app = await getApp(api.appAddress)
    const request = await getRequest(api)
    if (!app || !request.isOn) return

    const cacheMinutes = await store.getCacheMinutes()
    if (request.isEdited || !isCacheExpired(request, app, cacheMinutes)) return request.response
  },

  // Runs when the app calls an API. Adds it to the list the first time.
  async saveCall(api: Api, calledAt: number) {
    const request = await getRequest(api)
    await saveRequest({ ...request, status: 0, calledAt })
  },

  // Runs when the call is answered. Refreshes the cache if the response can be used again.
  async saveResponse(api: Api, calledAt: number, status: number, response?: ApiResponse) {
    const request = await getRequest(api)
    const canCache = response && request.isOn && !request.isEdited

    const answeredRequest = { ...request, status }

    // Uses the time of the call, not of the answer.
    // If a POST clears the cache in between, this response may be old and is not used.
    if (canCache) {
      answeredRequest.response = response
      answeredRequest.refreshedAt = calledAt
    }

    await saveRequest(answeredRequest)
  },

  // Makes the cache expire too, so a request turned back on starts fresh.
  async toggleRequest(api: Api) {
    const request = await getRequest(api)
    await saveRequest({ ...request, isOn: !request.isOn, refreshedAt: 0 })
  },

  // A GET request can always be switched on. Any other method needs a response written by the user first.
  canTurnOn(request: AppRequest) {
    return isGet(request) || request.isEdited
  },

  // Gets the user's response to edit. Starts as a copy of the server's, or {} when there is none.
  async getMyResponse(api: Api) {
    const { response } = await getRequest(api)

    return {
      status: response?.status ?? 200,
      delaySeconds: response?.delaySeconds ?? 0,
      body: formatJson(response?.body ?? '') ?? '{}',
    }
  },

  // Turns the request on too, so the response is used right away.
  async saveMyResponse(api: Api, myResponse: MyResponse) {
    const request = await getRequest(api)
    const headers = request.response?.headers ?? { 'content-type': 'application/json' }
    const response = { ...myResponse, headers }

    await saveRequest({ ...request, isOn: true, isEdited: true, response })
  },

  // True when the user edited the response, or changed the switch of a GET.
  // A GET starts with the same switch as its app, so a different one means the user changed it.
  // Clear cache keeps these requests.
  isChangedByUser(request: AppRequest, app: App) {
    const isSwitchChanged = isGet(request) && request.isOn !== app.isOn

    return request.isEdited || isSwitchChanged
  },

  // Forgets everything about the requests. The next call to each goes to the server and adds it again.
  async deleteRequests(apis: Api[]) {
    await db.delete(apis.map(api => REQUEST_PREFIX + apiKey(api)))
  },
}

// Private: helpers used only in this file.

function getApp(address: string) {
  return db.get<App>(APP_PREFIX + address)
}

async function saveApp(app: App) {
  await db.set({ [APP_PREFIX + app.address]: app })
}

async function getRequest(api: Api) {
  return (await db.get<AppRequest>(REQUEST_PREFIX + apiKey(api))) ?? (await newRequest(api))
}

async function saveRequest(request: AppRequest) {
  await db.set({ [REQUEST_PREFIX + apiKey(request)]: request })
}

// A new GET request is on when its app is on. Any other method is off until the user writes a response for it.
async function newRequest(api: Api): Promise<AppRequest> {
  const app = await getApp(api.appAddress)
  const isOn = isGet(api) && app?.isOn === true

  return { ...api, status: 0, calledAt: 0, isOn, isEdited: false, refreshedAt: 0 }
}

function isGet({ method }: Api) {
  return method === 'GET'
}

// An expired cache is not used. The next call goes to the server and refreshes it.
function isCacheExpired({ refreshedAt }: AppRequest, { clearedAt }: App, cacheMinutes: number) {
  const isCleared = refreshedAt < clearedAt
  const isTooOld = Date.now() - refreshedAt >= cacheMinutes * 60 * 1000

  return isCleared || isTooOld
}
