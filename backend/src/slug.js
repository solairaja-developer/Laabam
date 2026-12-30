/**
 * Turns a company name into a URL-friendly slug, e.g. "JK Mill" -> "jk-mill".
 * Falls back to "company" when the name has no Latin letters or digits.
 */
export function slugify(name) {
  const base = String(name || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '')
  return base || 'company'
}
