// Returns the JSON neatly indented, or nothing when it isn't valid.
export function formatJson(text: string) {
  try {
    return JSON.stringify(JSON.parse(text), null, 2)
  } catch {
    return undefined
  }
}
