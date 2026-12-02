export const xsrfToken = (): string | null => {
  if (typeof document === 'undefined') return null;

  const cookie = document.cookie
    .split('; ')
    .find((item: string): boolean => item.startsWith('XSRF-TOKEN='));

  if (cookie) {
    try {
      return decodeURIComponent(cookie.slice('XSRF-TOKEN='.length));
    } catch {
      return null;
    }
  }

  return document.querySelector<HTMLMetaElement>('meta[name="csrf-token"]')?.content || null;
};

export const jsonRequestHeaders = (): Record<string, string> => {
  const token = xsrfToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };

  if (token) {
    const hasXsrfCookie = typeof document !== 'undefined'
      && document.cookie.split('; ').some((item) => item.startsWith('XSRF-TOKEN='));
    headers[hasXsrfCookie ? 'X-XSRF-TOKEN' : 'X-CSRF-TOKEN'] = token;
  }

  return headers;
};
