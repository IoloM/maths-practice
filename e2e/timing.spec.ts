/** The question timer counts work done on paper, and the time can be put right. */
import { expect, test, type Page } from '@playwright/test';
import { answerFor, plainInput } from './helpers';

const ID = 'p1.1.simplify-index-laws';
const saved = (page: Page) =>
  page.evaluate(
    () =>
      new Promise<{ durationMs: number; finishedAt: number; startedAt: number }[]>((ok, no) => {
        const open = indexedDB.open('maths-practice');
        open.onerror = () => no(open.error);
        open.onsuccess = () => {
          const all = open.result.transaction('attempts').objectStore('attempts').getAll();
          all.onsuccess = () => ok(all.result);
          all.onerror = () => no(all.error);
        };
      }),
  );
/** as if the phone were locked, or another tab in front */
const hide = (page: Page, hidden: boolean) =>
  page.evaluate((h) => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (h ? 'hidden' : 'visible') });
    document.dispatchEvent(new Event('visibilitychange'));
  }, hidden);
const finish = async (page: Page, seed: number, right = true) => {
  await page.getByLabel('Answer for the question').fill(right ? String(answerFor(ID, seed)) : '12345');
  await page.getByRole('button', { name: 'Check' }).click();
};

test.beforeEach(async ({ page }) => {
  await plainInput(page);
  await page.clock.install({ time: new Date('2026-12-14T16:00:00') });
});

test('working on paper with the page in the background counts', async ({ page }) => {
  await page.goto(`./#/q/${ID}/5`);
  await expect(page.locator('.q-timer')).toBeVisible();
  await hide(page, true);
  await page.clock.fastForward('12:00');
  await hide(page, false);
  await expect(page.locator('.q-timer')).toContainText(/^\s*12:\d\d/);
  await finish(page, 5);
  await expect(page.locator('.q-timer')).toContainText(/took 12:\d\d/);
  await expect.poll(async () => Math.floor((await saved(page))[0]?.durationMs / 60_000)).toBe(12);
});

test('it carries on after the page is reloaded, and a very long time away isn’t all counted', async ({ page }) => {
  await page.goto(`./#/q/${ID}/5`);
  await expect(page.locator('.q-timer')).toBeVisible();
  await page.clock.fastForward('06:00');
  await page.reload();
  await expect(page.locator('.q-timer')).toContainText(/^\s*6:\d\d/);
  await page.clock.fastForward('03:00:00');
  await finish(page, 5);
  await expect(page.locator('.q-timer')).toContainText(/took 21:\d\d/);
  await expect(page.getByText('You were away a long time, so this may not be right.')).toBeVisible();
});

test('ticking marks later doesn’t change the time, and you can put it right', async ({ page }) => {
  await page.goto(`./#/q/${ID}/5`);
  await expect(page.locator('.q-timer')).toBeVisible();
  await page.clock.fastForward('02:00');
  await finish(page, 5, false);
  await expect(page.locator('.q-timer')).toContainText(/took 2:\d\d/);
  await expect.poll(async () => (await saved(page)).length).toBe(1);
  await page.clock.runFor(1000);
  const before = (await saved(page))[0];
  await page.clock.fastForward('10:00');
  await page.getByRole('checkbox', { name: /^Award M1/ }).first().check();
  await page.clock.runFor(1000);
  await expect.poll(async () => JSON.stringify((await saved(page))[0])).toContain('"ticks":[0]');
  expect((await saved(page))[0]).toMatchObject({ durationMs: before.durationMs, finishedAt: before.finishedAt, startedAt: before.startedAt });

  await page.locator('button.q-timer').click();
  await page.getByLabel('Minutes taken').fill('7.5');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.locator('.q-timer')).toContainText('took 7:30');
  await page.clock.runFor(1000);
  await expect.poll(async () => (await saved(page))[0].durationMs).toBe(450_000);
});
