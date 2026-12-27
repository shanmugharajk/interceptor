import { storage } from '@/storage.ts'

export type LoggedRequest = {
  app: string
  method: string
  url: string
  status: number
}

const KEY_PREFIX = 'request '

export async function getRequests() {
  return Object.values(await storage.getAll<LoggedRequest>(KEY_PREFIX))
}

// Keeps one entry per API: calling the same method and URL again replaces it.
export async function logRequest(request: LoggedRequest) {
  const { app, method, url } = request
  await storage.set(`${KEY_PREFIX}${app} ${method} ${url}`, request)
}
