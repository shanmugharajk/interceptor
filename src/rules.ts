import { type Api, apiKey } from '@/api.ts'
import { storage } from '@/storage.ts'

// The user's choice of who answers an API.
export type Rule = Api & {
  answer: 'Cache' | 'Server'
}

const KEY_PREFIX = 'rule '

// Gets every rule, by its ruleKey.
export function getRules() {
  return storage.getAll<Rule>(KEY_PREFIX)
}

export function getRule(api: Api) {
  return storage.get<Rule>(ruleKey(api))
}

export async function saveRule(rule: Rule) {
  await storage.set(ruleKey(rule), rule)
}

// Who answers an API: the user's choice, or the default. GETs default to the cache, the rest to the server.
export function getAnswer(rule: Rule | undefined, method: string) {
  return rule?.answer ?? (method === 'GET' ? 'Cache' : 'Server')
}

export function ruleKey(api: Api) {
  return KEY_PREFIX + apiKey(api)
}
