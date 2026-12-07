/**
 * Two fixes from a student's report: 1 ± root(6)/3 typed with the maths keyboard was marked wrong
 * (root was read as letters), and when the checker misses a right answer you can now say so and
 * give yourself the final answer mark.
 */
import { expect, test } from '@playwright/test';
import { plainInput } from './helpers';

// seed 22: Solve 3x² − 6x + 1 = 0, giving your answers in simplest surd form
const Q = './#/q/p1.2.quadratic-formula-surds/22';

test('1 ± root(6)/3 typed with the maths keyboard is marked correct', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'typing into the maths keyboard field is tested in Chromium');
  await page.addInitScript(() => localStorage.setItem('mp.settings.v1', JSON.stringify({ installDismissed: Date.now() })));
  await page.goto(Q);
  await expect(page.getByText('Solve', { exact: false }).first()).toBeVisible();
  const one = page.getByLabel(/^Solution 1 for/);
  await expect(one).toBeVisible();
  // wait for the maths keyboard field (it replaces a plain box once loaded)
  await expect(page.locator('math-field').first()).toBeVisible({ timeout: 15000 });
  await page.locator('math-field').first().click();
  await page.keyboard.type('1+root(6)/3');
  await page.getByRole('button', { name: /Add another/ }).click();
  const fields = page.locator('math-field');
  await fields.nth(1).click();
  await page.keyboard.type('1-root(6)/3');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Correct' })).toBeVisible();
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
