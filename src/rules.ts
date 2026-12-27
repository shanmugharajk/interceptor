import { type Api, apiKey } from '@/api.ts'
import { storage } from '@/storage.ts'

export type Answer = 'Cache' | 'Server' | 'My response'

// The user's choice of who answers an API. The body is their own response, kept even while they use another answer.
export type Rule = Api & {
  answer: Answer
  body?: string
}

export type MyResponse = Api & { body: string }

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
export function getAnswer(rule: Rule | undefined, method: string): Answer {
  return rule?.answer ?? (method === 'GET' ? 'Cache' : 'Server')
}

// Only GETs can be cached.
export function getChoices(method: string): Answer[] {
  return method === 'GET' ? ['Cache', 'Server', 'My response'] : ['Server', 'My response']
}

export function ruleKey(api: Api) {
  return KEY_PREFIX + apiKey(api)
}
