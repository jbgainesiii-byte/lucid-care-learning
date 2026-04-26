// Platform-wide config constants.

// TODO(johnny): confirm the actual Lucid email domain — the spec assumes
// @lucidmotors.com. Update here if it differs (e.g., @lucid.com).
export const ALLOWED_EMAIL_DOMAINS = ['lucidmotors.com'] as const

export function isAllowedEmail(email: string): boolean {
  const lower = email.trim().toLowerCase()
  const at = lower.lastIndexOf('@')
  if (at < 0) return false
  const domain = lower.slice(at + 1)
  return ALLOWED_EMAIL_DOMAINS.includes(domain as (typeof ALLOWED_EMAIL_DOMAINS)[number])
}
