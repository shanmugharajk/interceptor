import { storage } from '@/storage.ts'

export type App = {
  address: string
  isOn: boolean
}

// Each app has its own key, so apps opened at the same moment can't overwrite each other.
const KEY_PREFIX = 'app_'

// Gets every app, by its key.
export function getApps() {
  return storage.getAll<App>(KEY_PREFIX)
}

export async function saveApp(app: App) {
  await storage.set(appKey(app.address), app)
}

// Adds the current app the first time it is opened. New apps start off.
export async function addApp() {
  if (!(await getCurrentApp())) await saveApp({ address: location.origin, isOn: false })
}

export async function isAppOn() {
  const app = await getCurrentApp()
  return app?.isOn
}

function getCurrentApp() {
  return storage.get<App>(appKey(location.origin))
}

function appKey(address: string) {
  return `${KEY_PREFIX}${address}`
}
