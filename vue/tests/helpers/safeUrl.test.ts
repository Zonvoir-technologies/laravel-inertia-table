import { afterEach, describe, expect, it, vi } from 'vitest';
import { openExternalUrl, safeImageUrl, safeNavigationUrl, sameOriginUrl } from '../../src/helpers/safeUrl';

describe('safeUrl helpers', () => {
  afterEach(() => vi.restoreAllMocks());

  it('rejects executable navigation and image schemes', () => {
    expect(safeNavigationUrl('javascript:alert(1)')).toBeNull();
    expect(safeNavigationUrl('vbscript:msgbox(1)')).toBeNull();
    expect(safeNavigationUrl('data:text/html,<script>alert(1)</script>')).toBeNull();
    expect(safeNavigationUrl('/tasks/1')).toBe('/tasks/1');
    expect(safeImageUrl('data:image/svg+xml,<svg/>')).toBeNull();
    expect(safeImageUrl('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA');
  });

  it('allows only same-origin mutation endpoints', () => {
    expect(sameOriginUrl('/zonvoir-table/update')).toBe('/zonvoir-table/update');
    expect(sameOriginUrl('https://attacker.test/update')).toBeNull();
  });

  it('opens safe links without an opener', () => {
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    openExternalUrl('https://example.test', '_blank');
    expect(open).toHaveBeenCalledWith('https://example.test', '_blank', 'noopener,noreferrer');
  });
});
