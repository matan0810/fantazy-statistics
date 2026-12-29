// Hostile addresses and saved choices, and what the page refuses to do.

import assert from 'node:assert/strict';
import { PATIENCE_MS } from '../lib.mjs';

export async function run({ url, browser, step }) {
  // A context of its own: these steps provoke the errors the others treat as failures.
  const hostile = await browser.newContext({ locale: 'he-IL' });
  hostile.setDefaultTimeout(PATIENCE_MS);
  await hostile.addInitScript(() => localStorage.setItem('fantazy-statistics:tour', 'true'));
  const evil = await hostile.newPage();
  const dialogs = [];
  evil.on('dialog', (d) => {
    dialogs.push(d.message());
    return d.dismiss();
  });
  const crashes = [];
  evil.on('pageerror', (error) => crashes.push(error.message));

  // Saved choices as an older release, or a hand, could have left them.
  await evil.addInitScript(() => {
    localStorage.setItem('fantazy-statistics:language', '"<img src=x onerror=alert(1)>"');
    localStorage.setItem('fantazy-statistics:look', '{"__proto__":{"polluted":true}}');
    localStorage.setItem('fantazy-statistics:opened', '{"length":1e9}');
    localStorage.setItem('fantazy-statistics:quiz-best', '"<b>9</b>"');
    localStorage.setItem('fantazy-statistics:records-filter', '"not a list"');
    localStorage.setItem(
      'fantazy-statistics:league',
      '{"revision":99,"players":[{"id":1,"name":{"he":"<img src=x onerror=alert(1)>"}}]}',
    );
  });
  await evil.goto(url);
  await evil.getByRole('heading', { level: 1, name: 'היכל התהילה' }).waitFor();
  assert.equal(await evil.evaluate(() => ({}).polluted), undefined, 'no prototype pollution');
  step('security: tampered saved choices fall back to the defaults');

  await evil.goto(`${url}#/season/<img src=x onerror=alert(1)>`);
  await evil.getByRole('heading', { level: 1, name: 'היכל התהילה' }).waitFor();
  assert.match(evil.url(), /#\/$/, 'an address with markup is shown as home');
  await evil.goto(`${url}#/player/javascript:alert(1)`);
  await evil.getByRole('heading', { level: 1, name: 'היכל התהילה' }).waitFor();
  step('security: addresses with markup or scripts open home');

  const html = await evil.evaluate(() => {
    try {
      document.body.insertAdjacentHTML('beforeend', '<b>x</b>');
      return 'allowed';
    } catch {
      return 'blocked';
    }
  });
  assert.equal(html, 'blocked', 'Trusted Types stop writing HTML from script');
  const script = await evil.evaluate(() => {
    const s = document.createElement('script');
    try {
      s.src = 'data:text/javascript,alert(1)';
      return 'allowed';
    } catch {
      return 'blocked';
    }
  });
  assert.equal(script, 'blocked', 'Trusted Types stop script addresses');
  step('security: the page refuses to write HTML or load scripts from strings');

  await hostile.route('**/proofs/**', (route) => route.abort());
  await evil.goto(`${url}#/season/22`);
  await evil.getByRole('button', { name: 'הוכחה' }).click();
  await evil.getByText('התמונה לא נטענה').waitFor();
  step('security: a proof that fails to load says so instead of spinning');

  assert.deepEqual(dialogs, [], 'nothing opened a dialog');
  assert.deepEqual(crashes, [], 'nothing crashed');
  await hostile.close();
}
