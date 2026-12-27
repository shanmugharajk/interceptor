export type App = {
  address: string
  isOn: boolean
}

// Each app has its own key, so apps opened at the same moment can't overwrite each other.
const KEY_PREFIX = 'app '

export async function getApps() {
  const keys = await browser.storage.local.getKeys()
  const apps = await browser.storage.local.get<Record<string, App>>(keys.filter(key => key.startsWith(KEY_PREFIX)))
  return Object.values(apps)
}

export async function saveApp(app: App) {
  await storage.setItem(`local:${KEY_PREFIX}${app.address}`, app)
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
  return storage.getItem<App>(`local:${KEY_PREFIX}${location.origin}`)
}
