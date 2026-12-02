export interface UrlSafetyOptions {
  allowHash?: boolean;
  allowRelative?: boolean;
}

const ALLOWED_PROTOCOLS = new Set(['http:', 'https:', 'mailto:', 'tel:']);
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;

function normalizeHref(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw.replace(CONTROL_CHARS_RE, '').trim();
}

/**
 * Checks whether a user- or CMS-supplied href is safe to render in an anchor tag.
 * Rejects javascript:, data:, vbscript:, obfuscated control-char schemes, and protocol-relative URLs.
 */
export function isSafeHref(raw: unknown, options: UrlSafetyOptions = {}): boolean {
  const { allowHash = true, allowRelative = true } = options;
  const cleaned = normalizeHref(raw);
  if (!cleaned) return false;

  if (cleaned.startsWith('//') || cleaned.startsWith('/\\')) {
    return false;
  }

  if (cleaned.startsWith('#')) {
    return allowHash;
  }

  if (cleaned.startsWith('/')) {
    return allowRelative;
  }

  try {
    const parsed = new URL(cleaned);
    return ALLOWED_PROTOCOLS.has(parsed.protocol);
  } catch {
    return false;
  }
}

/**
 * Returns a cleaned, safe href or the provided fallback (defaults to '#') if unsafe.
 */
export function sanitizeHref(
  raw: unknown,
  options: UrlSafetyOptions & { fallback?: string } = {},
): string {
  const { fallback = '#', ...safetyOptions } = options;
  return isSafeHref(raw, safetyOptions) ? normalizeHref(raw) : fallback;
}
