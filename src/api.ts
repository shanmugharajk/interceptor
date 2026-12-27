// One API of an app. The same method and full URL is the same API.
export type Api = {
  appAddress: string
  method: string
  url: string
}

export function apiKey({ appAddress, method, url }: Api) {
  return `${appAddress} ${method} ${url}`
}
