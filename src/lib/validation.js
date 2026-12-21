export function isValidEmail(value) {
  if (typeof value !== "string") return false
  const trimmed = value.trim()
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)
}

export function isNonEmptyString(value, maxLength = 200) {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= maxLength
  )
}

export function optionalString(value, maxLength = 300) {
  if (value === undefined || value === null || value === "") return null
  if (typeof value !== "string") return undefined
  const trimmed = value.trim()
  if (trimmed.length > maxLength) return undefined
  return trimmed || null
}

export function parseValidDate(value) {
  if (typeof value !== "string" && !(value instanceof Date)) return null
  const d = value instanceof Date ? value : new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d
}

export function parseFiniteNumber(value) {
  if (value === "" || value === null || value === undefined) return null
  const num = Number(value)
  return Number.isFinite(num) ? num : null
}

export async function readJsonBody(req) {
  try {
    return await req.json()
  } catch {
    return null
  }
}
