const parsedUrl = (value: string): URL | null => {
  const candidate = value.trim();
  if (candidate === '') return null;

  try {
    const base = typeof window === 'undefined' ? 'http://localhost' : window.location.origin;
    return new URL(candidate, base);
  } catch {
    return null;
  }
};

export const safeNavigationUrl = (value: string | null | undefined): string | null => {
  if (typeof value !== 'string') return null;
  const url = parsedUrl(value);
  if (!url || !['http:', 'https:'].includes(url.protocol)) return null;
  return value.trim();
};

export const safeImageUrl = (value: string | null | undefined): string | null => {
  if (typeof value !== 'string') return null;
  const candidate = value.trim();
  if (/^data:image\/(?:png|jpe?g|gif|webp|avif);base64,/i.test(candidate)) return candidate;

  const url = parsedUrl(candidate);
  if (!url || !['http:', 'https:', 'blob:'].includes(url.protocol)) return null;
  return candidate;
};

export const sameOriginUrl = (value: string | null | undefined): string | null => {
  const safe = safeNavigationUrl(value);
  if (!safe) return null;

  const url = parsedUrl(safe);
  if (!url || typeof window === 'undefined' || url.origin !== window.location.origin) return null;
  return safe;
};

export const openExternalUrl = (value: string, target: string): Window | null => {
  const safe = safeNavigationUrl(value);
  return safe ? window.open(safe, target, 'noopener,noreferrer') : null;
};
