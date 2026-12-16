/**
 * From a student's report: {x < 3} U {x > 8} was refused. Typed key by key into the real maths box
 * (the other tests use the plain one), since part of the trouble was what the box did with the keys.
 */
import { expect, test, type Page } from '@playwright/test';
import { plainInput } from './helpers';

// seed 2: find the set of values of x for which f(x) is decreasing. Answer: x < 3 or x > 8
const Q = './#/q/p1.12.increasing-decreasing/2';

async function mathsBox(page: Page, hash = Q) {
  await page.addInitScript(() => localStorage.getItem('mp.settings.v1') ?? localStorage.setItem('mp.settings.v1', JSON.stringify({ installDismissed: Date.now() })));
  await page.goto('./?again=' + Math.random() + hash.slice(2));
  const box = page.locator('math-field').first();
  await expect(box).toBeVisible({ timeout: 15000 });
  await box.click();
  await page.waitForTimeout(100);
  return box;
}
async function type(page: Page, s: string) {
  // a real | is Shift and the backslash key; on its own MathLive takes that key as \
  for (const c of s) await (c === '|' ? page.keyboard.press('Shift+Backslash') : page.keyboard.type(c));
}
const value = (page: Page) => page.evaluate(() => (document.querySelector('math-field') as HTMLElement & { value: string }).value);
const correct = (page: Page) => page.getByRole('status').filter({ hasText: 'Correct' });

for (const s of ['{x<3}U{x>8}', '{x : x < 3} U {x : x > 8}', '{x | x < 3} U {x | x > 8}', '{x : x < 3 or x > 8}', '(-oo, 3) U (8, oo)', '(-oo,6/2)U(16/2,oo)', '{x < 6/2} U {x > 16/2}', 'x < 6/2 U x > sqrt64'])
  test(`typed in the maths box: ${s}`, async ({ page }) => {
    await mathsBox(page);
    await type(page, s);
    await page.getByRole('button', { name: 'Check' }).click();
    await expect(correct(page)).toBeVisible();
  });

test('a wrong set typed the same way is still wrong', async ({ page }) => {
  await mathsBox(page);
  await type(page, '{x < 4} U {x > 8}');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Incorrect' })).toBeVisible();
});

test('the symbol buttons build the answer in the maths box', async ({ page }) => {
  await mathsBox(page);
  const press = (name: string) => page.getByRole('group', { name: 'Symbols for this answer' }).getByRole('button', { name, exact: true }).click();
  await press('set notation');
  await type(page, 'x');
  await press('less than or equal to');
  await type(page, '3');
  await press('union'); // closes the first set itself
  await press('set notation');
  await type(page, 'x');
  await press('greater than or equal to');
  await type(page, '8');
  expect(await value(page)).toMatch(/^\\left\\lbrace x:x\\le\s?3\\right\\rbrace\\cup\\left\\lbrace x:x\\ge\s?8\\right\\rbrace$/);
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(correct(page)).toBeVisible();
  await expect(page.getByRole('group', { name: 'Symbols for this answer' })).toHaveCount(0);
});

test('the symbol buttons work in the plain box too, at the cursor', async ({ page }) => {
  await plainInput(page);
  await page.goto(Q);
  const box = page.locator('input.text-answer').first();
  const press = (name: string) => page.getByRole('group', { name: 'Symbols for this answer' }).getByRole('button', { name, exact: true }).click();
  await box.click();
  await press('set notation');
  await expect(box).toBeFocused();
  await page.waitForTimeout(50);
  await page.keyboard.type('x<3');
  await press('union'); // steps past the }
  await page.waitForTimeout(50);
  await press('set notation');
  await page.waitForTimeout(50);
  await page.keyboard.type('x>8');
  await expect(box).toHaveValue('{x : x<3} ∪ {x : x>8}');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(correct(page)).toBeVisible();
});

test('spaces inside brackets stay inside them, and space still leaves a fraction or power', async ({ page }) => {
  // any maths box: seed 22 wants surds, only what is typed matters here
  await mathsBox(page, './#/q/p1.2.quadratic-formula-surds/22');
  await type(page, '(x + 1)(x - 2)');
  expect(await value(page)).toBe('\\left(x+1\\right)\\left(x-2\\right)');
  await mathsBox(page, './#/q/p1.2.quadratic-formula-surds/22');
  await type(page, '(1/2 + x)');
  expect(await value(page)).toBe('\\left(\\frac12+x\\right)');
});
