import assert from 'node:assert/strict';

// A visit is counted once a day for a device, by its name alone, and never for a browser that
// asks not to be followed.
export async function counted({ url, open, step }) {
  const visits = async (tag, prepare) => {
    const { context, page } = await open({ locale: 'en-US' }, tag);
    if (prepare) await context.addInitScript(prepare);
    const told = [];
    page.on('request', (r) => r.url().endsWith('/uses') && told.push(r));
    // The code that counts has come and run: then whatever it tells was asked for already.
    const ran = async (go) => {
      const [code] = await Promise.all([
        page.waitForResponse((r) => /\/reportUses-[\w-]+\.js$/.test(r.url())),
        go(),
      ]);
      await page.evaluate(async (file) => {
        await import(file);
        await new Promise((done) => setTimeout(done));
      }, code.url());
    };
    await ran(() => page.goto(url));
    await ran(() => page.reload());
    await context.close();
    return told;
  };
  const [told, refused] = await Promise.all([
    visits('counted'),
    visits('not counted', () =>
      Object.defineProperty(navigator, 'globalPrivacyControl', { value: true }),
    ),
  ]);
  assert.deepEqual(
    told.map((r) => r.postDataJSON()),
    [{ uses: ['visit'] }],
  );
  assert.equal(told[0].headers().authorization, undefined);
  assert.equal(refused.length, 0);
  step('a visit is counted once a day, and not for a browser that asks not to be');
}
