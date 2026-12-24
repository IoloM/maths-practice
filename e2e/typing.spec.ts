/**
 * Typing on a keyboard into the real maths box (the other tests mostly use the plain box). Left alone, MathLive kept the
 * cursor in whatever it last made: 3/4x became 3/(4x), sqrt(3)/2 became √(3/2), e^x(x+1) put the bracket in the power, and
 * log_2(8) couldn't be read at all. Every right answer in the bank, typed like this, was checked when this was fixed.
 */
import { expect, test, type Page } from '@playwright/test';

async function mathsBox(page: Page, hash: string) {
  await page.addInitScript(() => localStorage.getItem('mp.settings.v1') ?? localStorage.setItem('mp.settings.v1', JSON.stringify({ installDismissed: Date.now() })));
  await page.goto('./?again=' + Math.random() + hash.slice(2));
  const box = page.locator('math-field').first();
  await expect(box).toBeVisible({ timeout: 15000 });
  return box;
}
const value = (page: Page) => page.evaluate(() => (document.querySelector('math-field') as HTMLElement & { value: string }).value);
async function typeFresh(page: Page, s: string) {
  await page.evaluate(() => ((document.querySelector('math-field') as HTMLElement & { value: string }).value = ''));
  await page.locator('math-field').first().click();
  await expect(page.locator('math-field').first()).toBeFocused();
  for (const c of s) await page.keyboard.type(c);
}

const TYPED: [string, string][] = [
  ['3/4x', '\\frac34x'],
  ['1/x+2', '\\frac{1}{x}+2'],
  ['sqrt(3)/2', '\\frac{\\sqrt{\\left(3\\right)}}{2}'],
  ['e^x(x+1)', 'e^{x}\\left(x+1\\right)'],
  ['e^(2x)(x+1)', 'e^{\\left(2x\\right)}\\left(x+1\\right)'],
  ['cos^5(x)', '\\cos^5\\left(x\\right)'],
  ['log_2(8)', '\\log_{_2}\\left(8\\right)'],
  ['2/(x+1)+3', '\\frac{2}{\\left(x+1\\right)}+3'],
  ['1/(2x)', '\\frac{1}{\\left(2x\\right)}'],
  ['x^(1/2)+1', 'x^{\\left(\\frac12\\right)}+1'],
  ['f^-1(x)', 'f^{-1}\\left(x\\right)'],
  ['e^-2(x+1)', 'e^{-2}\\left(x+1\\right)'],
];

test('keys typed in the maths box go where the plain box would read them', async ({ page }) => {
  await mathsBox(page, './#/q/p1.14.write-as-single-log/1');
  const got: [string, string][] = [];
  for (const [s] of TYPED) {
    await typeFresh(page, s);
    got.push([s, await value(page)]);
  }
  expect(got).toEqual(TYPED);
});

test("a fraction from the box's own command keeps what's typed in it", async ({ page }) => {
  await mathsBox(page, './#/q/p1.14.write-as-single-log/1');
  await typeFresh(page, '');
  await page.evaluate(() => (document.querySelector('math-field') as HTMLElement & { executeCommand(c: unknown): void }).executeCommand(['insert', '\\frac{1}{#?}', { selectionMode: 'placeholder' }]));
  for (const c of '2x') await page.keyboard.type(c);
  expect(await value(page)).toBe('\\frac{1}{2x}');
});

for (const [hash, s] of [
  ['./#/q/p1.14.write-as-single-log/1', 'log_a(x^3y^2/sqrt(z))'],
  ['./#/q/p1.5.perpendicular-line/1', 'y = -1/6x + 25/6'],
  ['./#/q/p2.11.reverse-chain-power/2', '1/5cos^5(x) + c'],
])
  test(`typed in the maths box and marked right: ${s}`, async ({ page }) => {
    await mathsBox(page, hash);
    await typeFresh(page, s);
    await page.getByRole('button', { name: 'Check' }).click();
    await expect(page.getByRole('status').filter({ hasText: 'Correct' })).toBeVisible();
  });

test('a decimal answer box says the accuracy wanted, when the question may not', async ({ page }) => {
  await page.addInitScript(() => localStorage.getItem('mp.settings.v1') ?? localStorage.setItem('mp.settings.v1', JSON.stringify({ installDismissed: Date.now() })));
  // "Find y when x = 1." — 3 s.f., unsaid
  await page.goto('./?again=' + Math.random() + '#/q/p1.4.proportion/1');
  const box = page.getByRole('textbox', { name: /^Answer for the question \(number\), to 3 s\.f\.$/ });
  await expect(box).toHaveAttribute('placeholder', '3 s.f.');
});

test('x2 typed for x² gets a tip, and the answer can be put right', async ({ page }) => {
  await mathsBox(page, './#/q/p1.7.polynomial-division/1');
  await typeFresh(page, '3x2 - 2x - 2');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByText('x2 reads as x × 2. For a power, type x^2.')).toBeVisible();
  await typeFresh(page, '3x^2 - 2x - 2');
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Correct' })).toBeVisible();
});

test('on a touch screen a number box has a ± button, as the iPhone number pad has no minus', async ({ page, hasTouch }) => {
  await page.addInitScript(() => localStorage.getItem('mp.settings.v1') ?? localStorage.setItem('mp.settings.v1', JSON.stringify({ installDismissed: Date.now() })));
  await page.goto('./?again=' + Math.random() + '#/q/p1.2.quadratic-model/1');
  const box = page.getByRole('textbox', { name: /^Answer for .*part \(a\)/ });
  await expect(box).toBeVisible({ timeout: 15000 });
  const sign = page.getByRole('button', { name: /^Plus or minus, Answer for .*part \(a\)/ });
  if (!hasTouch) return expect(sign).toHaveCount(0);
  await box.fill('12.5');
  await sign.click();
  await expect(box).toHaveValue('-12.5');
  await sign.click();
  await expect(box).toHaveValue('12.5');
});
