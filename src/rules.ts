import { type Api, apiKey } from '@/api.ts'
import { storage } from '@/storage.ts'

export type Answer = 'Cache' | 'Server' | 'My response'

export type MyResponse = {
  status: number
  delaySeconds: number
  body: string
}

// The user's choice of who answers an API. Their own response is kept even while they use another answer.
export type Rule = Api & {
  answer: Answer
  myResponse?: MyResponse
}

const KEY_PREFIX = 'rule_'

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
