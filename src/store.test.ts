import { beforeEach, expect, test, vi } from 'vitest'

import type { Api } from '@/api.ts'
import { store } from '@/store.ts'

const appAddress = 'http://localhost:3000'
const getOrders = { appAddress, method: 'GET', url: `${appAddress}/orders` }
const getUsers = { appAddress, method: 'GET', url: `${appAddress}/users` }
const postOrders = { appAddress, method: 'POST', url: `${appAddress}/orders` }
const myResponse = { status: 500, delaySeconds: 0, body: 'my response' }

// Every test starts at 10:00 with an empty storage and the app switched on. The cache time is 3 minutes.
beforeEach(async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  setClock('10:00')

  // The fake Chrome storage has no getKeys, so we add it.
  const storage = browser.storage.local
  Object.assign(storage, { getKeys: async () => Object.keys(await storage.get()) })
  await storage.clear()

  await store.addApp(appAddress)
  await toggleApp()
})

test('a GET that was running during a POST is not used again', async () => {
  const calledAt = await startCall('10:01', getOrders)
  await clearCache('10:02')
  await answerCall('10:03', getOrders, calledAt, 'old list')

  expect(await getSavedBody(getOrders)).toBeUndefined()
})

test('an old answer that comes back last is not used', async () => {
  const slowCalledAt = await startCall('10:01', getOrders)
  await clearCache('10:02')
  const fastCalledAt = await startCall('10:02:10', getOrders)
  await answerCall('10:02:20', getOrders, fastCalledAt, 'new list')
  await answerCall('10:02:30', getOrders, slowCalledAt, 'old list')

  expect(await getSavedBody(getOrders)).toBeUndefined()
})

test('calls answered from the cache do not make it last longer', async () => {
  const calledAt = await startCall('10:01', getOrders)
  await answerCall('10:01', getOrders, calledAt, 'list')

  const cachedCalledAt = await startCall('10:03', getOrders)
  expect(await getSavedBody(getOrders)).toBe('list')
  await store.saveResponse(getOrders, cachedCalledAt, 200)

  setClock('10:04')
  expect(await getSavedBody(getOrders)).toBeUndefined()
})

test('an edit saved while a call is running is kept', async () => {
  const calledAt = await startCall('10:01', getOrders)
  await store.saveMyResponse(getOrders, myResponse)
  await answerCall('10:02', getOrders, calledAt, 'list')

  expect(await getSavedBody(getOrders)).toBe('my response')
})

test('an edit keeps the headers of the server', async () => {
  const calledAt = await startCall('10:01', getOrders)
  await answerCall('10:01', getOrders, calledAt, 'list')
  await store.saveMyResponse(getOrders, myResponse)

  const response = await store.getResponse(getOrders)
  expect(response?.headers).toEqual({ 'content-type': 'application/json', 'x-total-count': '120' })
})

test('an app switched off and on starts fresh, but keeps the edits', async () => {
  const calledAt = await startCall('10:01', getOrders)
  await answerCall('10:01', getOrders, calledAt, 'list')
  await store.saveMyResponse(postOrders, myResponse)

  setClock('10:02')
  await toggleApp()
  expect(await getSavedBody(postOrders)).toBeUndefined()

  await toggleApp()
  expect(await getSavedBody(getOrders)).toBeUndefined()
  expect(await getSavedBody(postOrders)).toBe('my response')
})

test('with the app off, only the request the user turned on is cached', async () => {
  await startCall('10:01', getOrders)
  await startCall('10:01', getUsers)
  await toggleApp()
  await store.toggleRequest(getUsers)

  const newRequest = { ...getOrders, url: `${appAddress}/new` }
  for (const api of [getOrders, getUsers, newRequest]) {
    const calledAt = await startCall('10:02', api)
    await answerCall('10:02', api, calledAt, 'answer')
  }

  expect(await getSavedBody(getUsers)).toBe('answer')
  expect(await getSavedBody(getOrders)).toBeUndefined()
  expect(await getSavedBody(newRequest)).toBeUndefined()
  expect(await getChangedRequests()).toEqual(['GET /users'])
})

test('turning the app on turns on every request that has something to answer', async () => {
  await startCall('10:01', getOrders)
  await startCall('10:01', postOrders)
  await store.toggleRequest(getOrders)
  await toggleApp()
  await toggleApp()

  const requests = await store.getRequests()
  const onMethods = requests.filter(request => request.isOn).map(request => request.method)
  expect(onMethods).toEqual(['GET'])
})

test('only edited requests and switched off GETs count as changed by the user', async () => {
  await startCall('10:01', getOrders)
  await startCall('10:01', postOrders)
  await startCall('10:01', getUsers)
  expect(await getChangedRequests()).toEqual([])

  await store.toggleRequest(getUsers)
  await store.saveMyResponse(postOrders, myResponse)
  expect(await getChangedRequests()).toEqual(['POST /orders', 'GET /users'])
})

function setClock(time: string) {
  vi.setSystemTime(`2026-01-01T${time}`)
}

async function getApp() {
  const [app] = Object.values(await store.getApps())
  if (!app) throw new Error('The app is missing')

  return app
}

async function toggleApp() {
  await store.toggleApp(await getApp())
}

// Does what a POST does when it reaches the server.
async function clearCache(time: string) {
  setClock(time)
  await store.clearResponses(appAddress)
}

// Returns the time of the call. The answer needs it later.
async function startCall(time: string, api: Api) {
  setClock(time)
  const calledAt = Date.now()
  await store.saveCall(api, calledAt)

  return calledAt
}

async function answerCall(time: string, api: Api, calledAt: number, body: string) {
  setClock(time)
  const headers = { 'content-type': 'application/json', 'x-total-count': '120' }
  await store.saveResponse(api, calledAt, 200, { status: 200, headers, body })
}

// Nothing means the next call goes to the server.
async function getSavedBody(api: Api) {
  const response = await store.getResponse(api)
  return response?.body
}

async function getChangedRequests() {
  const app = await getApp()
  const requests = await store.getRequests()
  const changedRequests = requests.filter(request => store.isChangedByUser(request, app))

  return changedRequests.map(({ method, url }) => `${method} ${url.replace(appAddress, '')}`)
}
