/// <reference types="vite/client" />

/** The version in package.json, injected at build time. */
declare const __APP_VERSION__: string;

/** When the site was built, in milliseconds: a deploy builds it and publishes it at once. */
declare const __BUILT_AT__: number;

/** The server's origin: `api` in package.json, or API_URL for a build against another one. */
declare const __API_ORIGIN__: string;
declare const __SITE_NAME__: string;
