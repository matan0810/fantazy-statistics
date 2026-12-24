import { describe, expect, it } from 'vitest';
import { allowedScriptUrl } from './scriptUrl';

describe('the one script address the page may load by hand', () => {
  it('lets the service worker through', () => {
    expect(allowedScriptUrl('/site/sw.js', '/site/')).toBe('/site/sw.js');
  });

  it.each([
    'https://evil.example/sw.js',
    '/site/other.js',
    '/site/sw.js?x=1',
    'data:text/javascript,alert(1)',
  ])('refuses %s', (url) => {
    expect(() => allowedScriptUrl(url, '/site/')).toThrow(TypeError);
  });
});
