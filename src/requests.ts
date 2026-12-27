import { type Api, apiKey } from '@/api.ts'
import { storage } from '@/storage.ts'

export type LoggedRequest = Api & {
  status: number
  calledAt: number
}

const KEY_PREFIX = 'request '

export async function getRequests() {
  return Object.values(await storage.getAll<LoggedRequest>(KEY_PREFIX))
}

// Keeps one entry per API: calling it again replaces the entry.
export async function logRequest(request: LoggedRequest) {
  await storage.set(KEY_PREFIX + apiKey(request), request)
}
