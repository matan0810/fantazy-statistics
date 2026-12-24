/// <reference types="vite/client" />

/** The version in package.json, injected at build time. */
declare const __APP_VERSION__: string;

/** The server's origin: `api` in package.json, or API_URL for a build against another one. */
declare const __API_ORIGIN__: string;
declare const __SITE_NAME__: string;
