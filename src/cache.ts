export type CachedResponse = {
  url: string
  status: number
  headers: Record<string, string>
  body: string
}

export async function readCache(url: string) {
  const cached = await browser.storage.local.get<Record<string, CachedResponse>>(url)
  return cached[url]
}

export async function writeCache(response: CachedResponse) {
  await browser.storage.local.set({ [response.url]: response })
}
