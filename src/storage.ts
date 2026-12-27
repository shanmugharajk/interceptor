const chromeStorage = browser.storage.local

// The only way our code reads and writes Chrome storage.
export const storage = {
  async get<Item>(key: string) {
    const items = await chromeStorage.get<Record<string, Item | undefined>>(key)
    return items[key]
  },

  async set(key: string, item: unknown) {
    await chromeStorage.set({ [key]: item })
  },

  async remove(key: string) {
    await chromeStorage.remove(key)
  },

  // Gets every item whose key starts with the prefix, by key.
  async getAll<Item>(keyPrefix: string) {
    return chromeStorage.get<Record<string, Item>>(await getKeys(keyPrefix))
  },

  // Removes every item whose key starts with the prefix.
  async removeAll(keyPrefix: string) {
    await chromeStorage.remove(await getKeys(keyPrefix))
  },

  // Runs the listener whenever any item changes.
  onChange(listener: () => void) {
    chromeStorage.onChanged.addListener(listener)
  },
}

async function getKeys(keyPrefix: string) {
  const keys = await chromeStorage.getKeys()
  return keys.filter(key => key.startsWith(keyPrefix))
}
