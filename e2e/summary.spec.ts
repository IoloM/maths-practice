/** The daily summary: what you did since your last one, to copy into a planner, with the earlier ones kept. */
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { answerFor, plainInput } from './helpers';

const Q = 'p1.13.definite-polynomial';

test.beforeEach(async ({ page }) => plainInput(page));

async function answer(page: import('@playwright/test').Page, seed: number, right: boolean) {
  await page.goto(`./#/q/${Q}/${seed}`);
  await page.getByLabel('Answer for the question').fill(right ? String(answerFor(Q, seed)) : '12345');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(right ? page.getByRole('status').filter({ hasText: 'Correct' }) : page.getByText('Incorrect')).toBeVisible();
}

test('a summary covers what you did since the last one, and the earlier ones are kept', async ({ page }) => {
  await answer(page, 2, false);
  await answer(page, 3, true);

  await page.goto('./#/progress');
  await page.getByRole('link', { name: 'Daily summary' }).click();
  const now = page.getByRole('region', { name: 'Your summary' });
  const text = now.getByLabel('Summary text');
  await expect(text).toContainText('Today so far:');
  await expect(text).toContainText('Questions: 2 (2 this week)');
  await expect(text).toContainText('- P1 ch13 Integration: 2 questions, 50%');
  await expect(text).toContainText('Predicted grade: none yet');
  await expect(text).toContainText('Next session:');

  await now.getByRole('button', { name: 'Copy summary' }).click();
  await expect(now.getByRole('status')).toHaveText(/Copied: paste it into your planner|Couldn’t copy/);

  const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).exclude('.katex-mathml').analyze();
  expect(res.violations.filter((v) => v.impact !== 'minor').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);

  // nothing new: the same one back, not another
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Nothing new since your last summary' })).toBeVisible();
  await expect(page.getByText('Your earlier summaries will be kept here.')).toBeVisible();

  // one more question, finished from a practice session: the next summary covers just that
  await page.goto(`./#/practice?t=${Q}`);
  await page.getByLabel('Answer for the question').fill('12345');
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Finish and see summary' }).click();
  await page.getByRole('region', { name: 'Session summary' }).getByRole('link', { name: 'Daily summary' }).click();
  await expect(page.getByLabel('Summary text')).toContainText(/Since my last summary \(\w{3} \d+ \w{3}, \d\d:\d\d\):/);
  await expect(page.getByLabel('Summary text')).toContainText('Questions: 1 (3 this week)');
  const past = page.getByRole('region', { name: /Past summaries/ });
  await expect(past.getByText(/2 questions · 50%/)).toBeVisible();
  await past.getByText(/2 questions · 50%/).click();
  await expect(past.getByText('- P1 ch13 Integration: 2 questions, 50%')).toBeVisible();
  await expect(past.getByRole('button', { name: 'Copy summary' })).toBeVisible();
});

test("Copy summary gives the planner's format, for what was done since the last copy", async ({ page }) => {
  // keep what's copied, as not every browser lets a test read the clipboard
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: async (s: string) => void ((window as unknown as { copied: string }).copied = s) } });
  });
  const copied = () => page.evaluate(() => (window as unknown as { copied: string }).copied);
  const format = (qs: number, acc: number) =>
    new RegExp(
      `^IOLO MATHS SUMMARY v1\\ndate: \\d{4}-\\d\\d-\\d\\d\\nsession_minutes: \\d+\\nweek_minutes: \\d+\\npredicted_grade: none \\(flat\\)\\ntopics:\\n- Integration \\(Y1\\) \\| mins:\\d+ \\| qs:${qs} \\| acc:${acc}\\nweakest: Integration \\(Y1\\)\\nEND$`,
    );
  await answer(page, 2, false);
  await answer(page, 3, true);
  await page.goto('./#/progress');
  await page.getByRole('button', { name: 'Copy summary' }).click();
  await expect(page.getByText('Copied: paste it into your planner')).toBeVisible();
  expect(await copied()).toMatch(format(2, 50));

  // nothing new: the same one again
  const before = await copied();
  await page.reload();
  await page.getByRole('button', { name: 'Copy summary' }).click();
  await expect(page.getByText(/Copied again: nothing new since/)).toBeVisible();
  expect(await copied()).toBe(before);

  // at the end of a session: just what's new
  await page.goto(`./#/practice?t=${Q}`);
  await page.getByLabel('Answer for the question').fill('12345');
  await page.getByRole('button', { name: 'Check' }).click();
  await page.getByRole('button', { name: 'Finish and see summary' }).click();
  await page.getByRole('region', { name: 'Session summary' }).getByRole('button', { name: 'Copy summary' }).click();
  await expect(page.getByText('Copied: paste it into your planner')).toBeVisible();
  expect(await copied()).toMatch(format(1, 0));

  // the daily summary keeps its own place: all of today is still in it
  await page.goto('./#/summary');
  await expect(page.getByLabel('Summary text')).toContainText('Questions: 3 (3 this week)');
});
