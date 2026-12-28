const chromeStorage = browser.storage.local

// The only way our code reads and writes Chrome storage.
export const db = {
  async get<Item>(key: string) {
    const items = await chromeStorage.get<Record<string, Item | undefined>>(key)
    return items[key]
  },

  async set(key: string, item: unknown) {
    await chromeStorage.set({ [key]: item })
  },

  async delete(keys: string[]) {
    await chromeStorage.remove(keys)
  },

  // Gets every item whose key starts with the prefix, by key.
  async getAll<Item>(keyPrefix: string) {
    const keys = await chromeStorage.getKeys()
    return chromeStorage.get<Record<string, Item>>(keys.filter(key => key.startsWith(keyPrefix)))
  },

  // Runs the listener whenever any item changes.
  onChange(listener: () => void) {
    chromeStorage.onChanged.addListener(listener)
  },
}
