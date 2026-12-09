/**
 * Two fixes from a student's report: 1 ± root(6)/3 typed with the maths keyboard was marked wrong
 * (root was read as letters), and when the checker misses a right answer you can now say so and
 * give yourself the final answer mark.
 */
import { expect, test } from '@playwright/test';
import { plainInput } from './helpers';

// seed 22: Solve 3x² − 6x + 1 = 0, giving your answers in simplest surd form
const Q = './#/q/p1.2.quadratic-formula-surds/22';

test('1 ± root(6)/3 from the maths keyboard is marked correct', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('mp.settings.v1', JSON.stringify({ installDismissed: Date.now() })));
  await page.goto(Q);
  // the maths keyboard fields (they replace plain boxes once loaded)
  const fields = page.locator('math-field');
  await expect(fields.first()).toBeVisible({ timeout: 15000 });
  await page.getByRole('button', { name: /Add another/ }).click();
  await expect(fields).toHaveCount(2);
  // exactly what the maths keyboard gives for 1+root(6)/3 and 1-root(6)/3 typed on it
  const put = (i: number, latex: string) =>
    fields.nth(i).evaluate((el, v) => {
      (el as HTMLElement & { value: string }).value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, latex);
  await put(0, '1+\\frac{root\\left(6\\right)}{3}');
  await put(1, '1-\\frac{root\\left(6\\right)}{3}');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Correct' })).toBeVisible();
});

test('an answer marked wrong before the fix is re-checked once and gets its marks', async ({ page }) => {
  await plainInput(page);
  await page.goto('./#/progress');
  // wait for the app to have made its database (opening it first would make an empty one)
  await page.waitForFunction(async () => {
    const dbs = await indexedDB.databases();
    if (!dbs.some((d) => d.name === 'maths-practice')) return false;
    const db = await new Promise<IDBDatabase>((ok) => {
      const r = indexedDB.open('maths-practice');
      r.onsuccess = () => ok(r.result);
    });
    const ready = db.objectStoreNames.contains('attempts');
    db.close();
    return ready;
  });
  // an attempt saved by the old checker: 1 ± root(6)/3 marked 0/3, self-marked 2/3
  await page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((ok) => {
      const r = indexedDB.open('maths-practice');
      r.onsuccess = () => ok(r.result);
    });
    await new Promise<void>((ok, no) => {
      const t = db.transaction('attempts', 'readwrite');
      t.objectStore('attempts').add({
        templateId: 'p1.2.quadratic-formula-surds',
        seed: 22,
        family: 'p1.2.formula',
        spec: ['P2.3'],
        chapter: 'P1.2',
        difficulty: 2,
        mode: 'practice',
        startedAt: Date.now() - 120000,
        finishedAt: Date.now() - 60000,
        durationMs: 60000,
        marks: 3,
        parts: [{ label: '', response: ['1+\\frac{root\\left(6\\right)}{3}', '1-\\frac{root\\left(6\\right)}{3}'], auto: { score: 0, max: 3, verdict: 'incorrect' }, self: { score: 2, ticks: [0, 1] }, hints: 0 }],
        gaveUp: false,
      });
      t.oncomplete = () => ok();
      t.onerror = () => no(t.error);
    });
  });
  await page.reload();
  const score = () =>
    page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((ok) => {
        const r = indexedDB.open('maths-practice');
        r.onsuccess = () => ok(r.result);
      });
      return new Promise<number>((ok) => {
        const t = db.transaction('attempts').objectStore('attempts').getAll();
        t.onsuccess = () => ok((t.result as { templateId: string; parts: { auto: { score: number } }[] }[]).find((a) => a.templateId === 'p1.2.quadratic-formula-surds')!.parts[0].auto.score);
      });
    });
  await expect.poll(score, { timeout: 15000 }).toBe(3);
});

test('when the checker misses a right answer, say so and give yourself the answer mark', async ({ page }) => {
  await plainInput(page);
  await page.goto(Q);
  // an answer the checker can't accept
  await page.getByLabel(/^Solution 1 for/).fill('1 + r6/3');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status').filter({ hasText: /Incorrect/ })).toBeVisible();
  // the mark scheme opens by itself after a wrong answer
  await expect(page.getByRole('button', { name: 'Mark scheme' })).toHaveAttribute('aria-expanded', 'true');
  const a1 = page.getByRole('checkbox', { name: /^Award A1/ });
  await expect(a1).toBeDisabled();
  await expect(page.getByText(/tick “My final answer is right” above if it missed your answer/)).toBeVisible();
  // only the working marks before
  await page.getByRole('checkbox', { name: /^Award M1/ }).first().check();
  await page.getByRole('checkbox', { name: /^Award M1/ }).last().check();
  await expect(page.locator('.scheme-total')).toContainText('2/3');
  // say the answer is right: every mark, the answer mark too
  await page.getByRole('checkbox', { name: /My final answer is right/ }).check();
  await expect(a1).toBeEnabled();
  await expect(a1).toBeChecked();
  await expect(page.locator('.scheme-total')).toContainText('3/3');
  await expect(page.locator('.scheme-total')).toContainText('as you said your final answer is right');
  // untick working you didn't show: what depends on it goes too
  await page.getByRole('checkbox', { name: /^Award M1/ }).last().uncheck();
  await expect(a1).not.toBeChecked();
  await expect(page.locator('.scheme-total')).toContainText('1/3');
  // take it back: the answer mark is the checker's again
  await page.getByRole('checkbox', { name: /^Award M1/ }).last().check();
  await page.getByRole('checkbox', { name: /My final answer is right/ }).uncheck();
  await expect(a1).toBeDisabled();
  await expect(page.locator('.scheme-total')).toContainText('2/3');
});
