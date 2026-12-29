import { expect, it } from 'vitest';
import { project, readText } from '../scripts/project';
import { securityHeadersFile } from '../vite.config';

// The address is a fact of package.json. Files that no build writes repeat it, so it is checked.
const { homepage } = project();

it('is one address everywhere', () => {
  expect(readText('hosting/wrangler.jsonc')).toContain(
    `"name": "${new URL(homepage).hostname.split('.')[0]}"`,
  );
  const server = readText('worker/wrangler.jsonc');
  expect(server).toContain(`"SITE_URL": "${homepage}/"`);
  expect(server).toContain(`"ALLOWED_ORIGINS": "${homepage},http://localhost:5173"`);
  for (const file of ['index.html', 'moved.js'])
    expect(readText(`hosting/moved/${file}`).match(/https:\/\/[^'"/]+\//g)).toEqual(
      expect.arrayContaining([`${homepage}/`]),
    );
});

it('sends the headers a page cannot set for itself', () => {
  const headers = securityHeadersFile();
  expect(headers).toMatch(/^\/\*\n/);
  expect(headers).toContain("frame-ancestors 'none'");
  expect(headers).toContain('X-Content-Type-Options: nosniff');
  // Cloudflare ignores a longer line, and with it the policy.
  for (const line of headers.split('\n')) expect(line.length).toBeLessThan(2000);
});
