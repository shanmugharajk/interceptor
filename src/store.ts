import { type Api, apiKey, type ApiResponse } from '@/api.ts'
import { db } from '@/db.ts'
import { formatJson } from '@/json.ts'

const APP_PREFIX = 'app_'
const REQUEST_PREFIX = 'request_'
const CACHE_MINUTES_KEY = 'cacheMinutes'

// Responses the server sent before clearedAt are not used any more.
export type App = {
  address: string
  isOn: boolean
  clearedAt: number
}

// One row in the list: an API and its last call.
// The status is 0 when there is no answer yet.
// The response is the server's, or the user's own when edited.
export type AppRequest = Api & {
  status: number
  calledAt: number
  isOn: boolean
  isEdited: boolean
  savedAt: number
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

  // Clears its responses too, so an app turned back on starts fresh.
  async toggleApp(app: App) {
    await saveApp({ ...app, isOn: !app.isOn, clearedAt: Date.now() })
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
    await db.set(CACHE_MINUTES_KEY, cacheMinutes)
  },

  async getRequests() {
    return Object.values(await db.getAll<AppRequest>(REQUEST_PREFIX))
  },

  // Gets the response for a call. Nothing means the call goes to the server.
  async getResponse(api: Api) {
    const app = await getApp(api.appAddress)
    const request = await getRequest(api)
    if (!app?.isOn || !request.isOn) return

    const cacheMinutes = await store.getCacheMinutes()
    if (request.isEdited || isFresh(request, app, cacheMinutes)) return request.response
  },

  // Saves the last call of an API.
  // The server's response is saved too, if we can use it for the next call.
  async saveResponse(api: Api, status: number, response?: ApiResponse) {
    const app = await getApp(api.appAddress)
    const request = await getRequest(api)
    const now = Date.now()

    // Uses the time the call started. If the cache was cleared after that, the response may be old.
    const keepResponse = response && app?.isOn && request.isOn && !request.isEdited
    const saved = keepResponse ? { response, savedAt: request.calledAt } : {}

    await saveRequest({ ...request, status, calledAt: now, ...saved })
  },

  // The server's response counts as expired after this, so a request turned back on starts fresh.
  async toggleRequest(api: Api) {
    const request = await getRequest(api)
    await saveRequest({ ...request, isOn: !request.isOn, savedAt: 0 })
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
    const response = { ...myResponse, headers: { 'content-type': 'application/json' } }

    await saveRequest({ ...request, isOn: true, isEdited: true, response })
  },

  // True when the user edited the response or turned the request off. Clear cache keeps these requests.
  isChangedByUser(request: AppRequest) {
    const isTurnedOffByUser = store.canTurnOn(request) && !request.isOn

    return request.isEdited || isTurnedOffByUser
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
  await db.set(APP_PREFIX + app.address, app)
}

async function getRequest(api: Api) {
  return (await db.get<AppRequest>(REQUEST_PREFIX + apiKey(api))) ?? newRequest(api)
}

async function saveRequest(request: AppRequest) {
  await db.set(REQUEST_PREFIX + apiKey(request), request)
}

// A new GET request is switched on. Any other method is switched off until the user writes a response for it.
function newRequest(api: Api): AppRequest {
  return { ...api, status: 0, calledAt: 0, isOn: isGet(api), isEdited: false, savedAt: 0 }
}

function isGet({ method }: Api) {
  return method === 'GET'
}

function isFresh({ savedAt }: AppRequest, { clearedAt }: App, cacheMinutes: number) {
  return savedAt > clearedAt && Date.now() - savedAt < cacheMinutes * 60 * 1000
}
