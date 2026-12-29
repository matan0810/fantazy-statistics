import assert from 'node:assert/strict';

// The first visit opens the tour: each step lights a real control, with its card inside the screen
// and off the light. The last one opens the competitions counted. It opens once.
export async function tour({ url, open, step }) {
  const walk = async (options, stops) => {
    const { context, page } = await open(options, `tour ${options.viewport.width}`);
    await context.addInitScript(() => {
      if (!sessionStorage.getItem('began')) localStorage.removeItem('fantazy-statistics:tour');
      sessionStorage.setItem('began', '1');
    });
    await page.goto(url);
    const guide = page.getByRole('dialog', { name: /מדריך|Guide/ });
    for (const [i, stop] of stops.entries()) {
      await guide.getByText(new RegExp(`^${i + 1} (of|מתוך) 5$`)).waitFor();
      // Once the light has arrived.
      await page.waitForFunction((name) => {
        const [light, card] = document.querySelector('dialog[open]').children;
        const target = document.querySelector(`[data-tour="${name}"]`).getBoundingClientRect();
        const [a, b] = [light.getBoundingClientRect(), card.getBoundingClientRect()];
        const near = Math.abs(a.left + 6 - target.left) < 1 && Math.abs(a.top + 6 - target.top) < 1;
        const inside =
          b.left >= 0 && b.top >= 0 && b.right <= innerWidth && b.bottom <= innerHeight;
        return near && inside && (b.top >= a.bottom || b.bottom <= a.top);
      }, stop);
      if (i < 4) await guide.getByRole('button', { name: /^(הבא|Next)$/ }).click();
    }
    await guide.getByRole('button', { name: /בחירת תחרויות|Choose competitions/ }).click();
    await page
      .getByRole('dialog', { name: /תחרויות בחישוב|Competitions counted/ })
      .getByRole('switch')
      .first()
      .waitFor();
    await page.reload();
    await page.locator('h1').first().waitFor();
    await page.locator('[data-tour="holder"]').waitFor();
    assert.equal(await guide.count(), 0, 'the tour opens by itself once');
    await context.close();
  };
  const stops = ['holder', 'seasons', 'players', 'records', 'counted'];
  await Promise.all([
    walk({ viewport: { width: 1280, height: 800 }, locale: 'he-IL' }, stops),
    walk({ viewport: { width: 390, height: 844 }, locale: 'he-IL', hasTouch: true }, stops),
    walk({ viewport: { width: 320, height: 568 }, locale: 'en-US', hasTouch: true }, stops),
  ]);
  step('tour: a first visit is shown round, on the real controls, and only once');
}
