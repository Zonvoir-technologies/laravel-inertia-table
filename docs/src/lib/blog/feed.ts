export function xml(text: string): string {
  return text.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  })[character] ?? character);
}

export function xmlResponse(body: string, contentType: string, dynamic: boolean): Response {
  return new Response('<?xml version="1.0" encoding="UTF-8"?>' + body, {
    headers: {
      'Content-Type': contentType + '; charset=utf-8',
      ...(dynamic ? { 'Cache-Control': 'public, max-age=60, s-maxage=300, stale-while-revalidate=600' } : {}),
    },
  });
}
