import assert from 'node:assert/strict';

// A visit is counted once a day for a device, by its name alone, and never for a browser that
// asks not to be followed.
export async function counted({ url, open, step }) {
  const visits = async (tag, prepare) => {
    const { context, page } = await open({ locale: 'en-US' }, tag);
    if (prepare) await context.addInitScript(prepare);
    const told = [];
    page.on('request', (r) => r.url().endsWith('/uses') && told.push(r));
    for (let i = 0; i < 2; i++) {
      await page.goto(url);
      await page.reload({ waitUntil: 'networkidle' });
    }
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
