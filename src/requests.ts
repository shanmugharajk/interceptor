import { isAppOn } from '@/apps.ts'
import { getAll } from '@/storage.ts'

export type LoggedRequest = {
  app: string
  method: string
  url: string
  status: number
}

const KEY_PREFIX = 'request '

export function getRequests() {
  return getAll<LoggedRequest>(KEY_PREFIX)
}

// Keeps one entry per API: calling the same method and URL again replaces it.
export async function logRequest(request: LoggedRequest) {
  const { app, method, url } = request
  if (await isAppOn()) await storage.setItem(`local:${KEY_PREFIX}${app} ${method} ${url}`, request)
}
