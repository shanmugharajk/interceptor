// One API of an app. The same method and full URL is the same API.
export type Api = {
  appAddress: string
  method: string
  url: string
}

export type ApiResponse = {
  status: number
  headers: Record<string, string>
  body?: string
}

// Browsers don't allow a body in a 204 response.
export function canHaveBody(status: number) {
  return status !== 204
}

// Takes only the API's own fields from something bigger, such as a request.
export function pickApi({ appAddress, method, url }: Api): Api {
  return { appAddress, method, url }
}

// The URL without the app's own address: /api/orders
export function shortUrl({ appAddress, url }: Api) {
  return url.replace(appAddress, '')
}

export function apiKey({ appAddress, method, url }: Api) {
  return `${appAddress}_${method}_${url}`
}
