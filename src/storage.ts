// Gets every saved item whose key starts with the prefix.
export async function getAll<Item>(keyPrefix: string) {
  const keys = await browser.storage.local.getKeys()
  const items = await browser.storage.local.get<Record<string, Item>>(keys.filter(key => key.startsWith(keyPrefix)))
  return Object.values(items)
}
