import { afterEach, describe, expect, it } from 'vitest';
import { jsonRequestHeaders } from '../../src/helpers/requestHeaders';

describe('request headers', () => {
  afterEach(() => {
    document.head.innerHTML = '';
  });

  it('falls back to the Laravel CSRF meta tag', () => {
    const meta = document.createElement('meta');
    meta.name = 'csrf-token';
    meta.content = 'meta-token';
    document.head.appendChild(meta);

    expect(jsonRequestHeaders()['X-CSRF-TOKEN']).toBe('meta-token');
  });
});
