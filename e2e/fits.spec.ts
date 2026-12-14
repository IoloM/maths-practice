/** Nothing is wider than a phone's screen: every page, and a question of every shape. */
import { expect, test, type Page } from '@playwright/test';

/** how far the page, or anything on it that can't be scrolled to, sticks out past the right of the screen */
const tooWide = (page: Page) =>
  page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const scrolls = (e: Element | null): boolean => !!e && e !== document.body && (/(auto|scroll|hidden|clip)/.test(getComputedStyle(e).overflowX) || scrolls(e.parentElement));
    return [...document.querySelectorAll('main *')]
      .filter((e) => {
        const r = e.getBoundingClientRect();
        return r.width > 2 && r.height > 2 && r.right > w + 1 && !scrolls(e.parentElement);
      })
      .map((e) => `${e.tagName.toLowerCase()}.${e.getAttribute('class') ?? ''} +${Math.round(e.getBoundingClientRect().right - w)}px "${(e.textContent ?? '').slice(0, 40)}"`)
      .slice(0, 5);
  });

const PAGES = ['/', '/all', '/topics', '/chapter/SM2.1', '/exams', '/past-papers', '/progress', '/review', '/reference', '/settings'];
// marked by yourself with a long button, coordinates, a hypothesis test, a table, a long option, a box plot, a long stem
const QUESTIONS = ['p1.6.long-circle-tangent-and-triangle/3', 'p1.5.length-and-midpoint/3', 'sm1.7.binomial-test-upper/3', 'sm2.1.linear-or-exponential-model/3', 'p1.14.log-graph-exponential-model/3', 'sm1.3.box-plots-compare/3', 'p2.6.prove-identity-then-solve/3'];

for (const width of [320, 375])
  test(`fits a screen ${width}px wide`, async ({ page }, info) => {
    test.skip(info.project.name !== 'phone-chromium', 'one browser is enough');
    test.setTimeout(120_000);
    await page.setViewportSize({ width, height: 740 });
    for (const path of [...PAGES, ...QUESTIONS.map((q) => `/q/${q}`)]) {
      await page.goto(`./#${path}`);
      await expect(page.locator('main h1, main .paper').first(), path).toBeVisible();
      await page.waitForTimeout(250);
      expect(await tooWide(page), path).toEqual([]);
    }
  });

test('the end of a page scrolls clear of the menu, and the offline note goes by itself', async ({ page }, info) => {
  test.skip(!info.project.name.startsWith('phone-'), 'the menu is along the bottom on phones only');
  await page.goto('./#/reference');
  await expect(page.locator('main h1')).toBeVisible();
  await expect(page.getByText('Ready to work offline.')).toHaveCount(0, { timeout: 15_000 });
  const gap = await page.evaluate(async () => {
    window.scrollTo(0, document.documentElement.scrollHeight);
    await new Promise((r) => setTimeout(r, 300));
    const last = document.querySelector('main')!.lastElementChild!.getBoundingClientRect().bottom;
    return document.querySelector('.tabbar')!.getBoundingClientRect().top - last;
  });
  expect(gap).toBeGreaterThanOrEqual(0);
});
