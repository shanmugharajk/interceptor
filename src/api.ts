// One API of an app. The same method and full URL is the same API.
export type Api = {
  appAddress: string
  method: string
  url: string
}

// Only the user's own response has a delay.
export type ApiResponse = {
  status: number
  headers: Record<string, string>
  body?: string
  delaySeconds?: number
}

// Browsers don't allow a body in a 204 response.
export function canHaveBody(status: number) {
  return status !== 204
}

// The URL without the app's own address: /api/orders
export function shortUrl({ appAddress, url }: Api) {
  return url.replace(appAddress, '')
}

export function apiKey({ appAddress, method, url }: Api) {
  return `${appAddress}_${method}_${url}`
}
