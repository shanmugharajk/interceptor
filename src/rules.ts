import { type Api, apiKey, pickApi } from '@/api.ts'
import { storage } from '@/storage.ts'

export type MyResponse = {
  status: number
  delaySeconds: number
  body: string
}

// On: the user's own response answers the API, or the cache if they have none. Off: the server answers.
// Their own response is kept while the API is off.
export type Rule = Api & {
  isOn: boolean
  myResponse?: MyResponse
}

const KEY_PREFIX = 'rule_'

// Gets every saved rule, by its ruleKey.
export function getRules() {
  return storage.getAll<Rule>(KEY_PREFIX)
}

export async function getRule(api: Api) {
  return (await storage.get<Rule>(ruleKey(api))) ?? getDefaultRule(api)
}

export async function saveRule(rule: Rule) {
  await storage.set(ruleKey(rule), rule)
}

// GETs start on, the rest start off.
export function getDefaultRule(api: Api): Rule {
  return { ...pickApi(api), isOn: canCache(api) }
}

// Only GETs can be cached.
export function canCache({ method }: Api) {
  return method === 'GET'
}

export function ruleKey(api: Api) {
  return KEY_PREFIX + apiKey(api)
}
