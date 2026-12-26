import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { defineConfig } from 'vitest/config';
import { headTags } from './scripts/brandFacts.ts';
import { serverOrigin } from './shared/origin.ts';

const { version, api, homepage } = JSON.parse(
  readFileSync(new URL('./package.json', import.meta.url), 'utf8'),
);
const API_ORIGIN = serverOrigin(process.env.API_URL ?? api);
if (!API_ORIGIN) throw new Error('The server address must be https, or local');

/**
 * What the built page may load and run, in the page itself, so that it holds wherever the page
 * is served from, and again in the headers below. Everything comes from the site itself:
 * its script, its stylesheet, its fonts and images; no inline script, no plugin, no form.
 * The one other host is the site's own server: the league, screenshots added since, and the
 * owner's own calls.
 * React sets styles through the CSSOM, which `style-src 'self'` allows. Trusted Types make
 * any write of HTML into the page from script fail. Only in the build: the dev server
 * injects inline scripts of its own.
 */
export const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  `img-src 'self' data: ${API_ORIGIN}`,
  "font-src 'self'",
  `connect-src 'self' ${API_ORIGIN}`,
  "worker-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
  "require-trusted-types-for 'script'",
  // the one policy the site creates, for its service worker (src/security/scriptUrl.ts)
  'trusted-types pantheon',
].join('; ');

/**
 * What Cloudflare sends with every file (hosting/): the same policy with what a page cannot say
 * of itself, that no other page may frame it. Files named by their content never change.
 */
export const securityHeadersFile = () => `/*
  Content-Security-Policy: ${CONTENT_SECURITY_POLICY}; frame-ancestors 'none'
  X-Frame-Options: DENY
  X-Content-Type-Options: nosniff
  Referrer-Policy: no-referrer
  Strict-Transport-Security: max-age=31536000
  Cross-Origin-Opener-Policy: same-origin
  Cross-Origin-Resource-Policy: same-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()
/assets/*
  Cache-Control: public, max-age=31536000, immutable
`;

function securityHeaders(): Plugin {
  return {
    name: 'security-headers',
    apply: 'build',
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: '_headers', source: securityHeadersFile() });
    },
    transformIndexHtml: () => [
      {
        tag: 'meta',
        attrs: { 'http-equiv': 'Content-Security-Policy', content: CONTENT_SECURITY_POLICY },
        injectTo: 'head-prepend',
      },
      {
        tag: 'meta',
        attrs: { name: 'referrer', content: 'no-referrer' },
        injectTo: 'head-prepend',
      },
    ],
  };
}

/** The title, description and link card, from the brand's facts. */
function brandHead(): Plugin {
  return { name: 'brand-head', transformIndexHtml: headTags };
}

export default defineConfig({
  plugins: [react(), securityHeaders(), brandHead()],
  define: {
    __APP_VERSION__: JSON.stringify(version),
    __BUILT_AT__: String(Date.now()),
    __API_ORIGIN__: JSON.stringify(API_ORIGIN),
    __SITE_NAME__: JSON.stringify(new URL(homepage).hostname),
  },
  test: {
    environment: 'node',
  },
});
