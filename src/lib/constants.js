export const DEMO_ADMIN_EMAIL = "admin@hrms.com"
export const DEMO_EMPLOYEE_EMAIL = "employee@hrms.com"
export const DEMO_EMAILS = [DEMO_ADMIN_EMAIL, DEMO_EMPLOYEE_EMAIL]

export const LEAVE_TYPES = ["Paid", "Sick", "Unpaid"]
export const LEAVE_STATUSES = ["Pending", "Approved", "Rejected"]
export const PAYROLL_STATUSES = ["Pending", "Paid"]

export function isDemoEmail(email) {
  if (!email) return false
  return DEMO_EMAILS.includes(String(email).toLowerCase())
}

export function getUtcMidnight(dateInput = new Date()) {
  const d = dateInput instanceof Date ? dateInput : new Date(dateInput)
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()))
}

export function getUtcEndOfDay(dateInput = new Date()) {
  const start = getUtcMidnight(dateInput)
  return new Date(start.getTime() + 24 * 60 * 60 * 1000)
}

export function formatCurrency(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return "$0.00"
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(num)
}

export function formatDateUtc(value) {
  if (!value) return "—"
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  })
}

export function formatTime(value) {
  if (!value) return "—"
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return "—"
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  })
}

export function getInitials(name = "") {
  const parts = String(name).trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return "U"
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}
