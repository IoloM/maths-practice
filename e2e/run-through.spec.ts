/** Work through everything: one button, every question type in order, one more like it when you drop a mark. */
import { expect, test, type Page } from '@playwright/test';
import { answerFor, plainInput } from './helpers';

test.beforeEach(async ({ page }) => plainInput(page));

const onScreen = async (page: Page) => {
  const q = page.locator('[data-question]');
  await expect(q).toBeVisible();
  const [id, seed] = (await q.getAttribute('data-question'))!.split(':');
  return { id, seed: Number(seed) };
};
async function answer(page: Page, right: boolean) {
  const q = await onScreen(page);
  await page.getByLabel('Answer for the question').fill(right ? String(answerFor(q.id, q.seed)) : '12345');
  await page.getByRole('button', { name: 'Check' }).click();
  return q;
}
/** press the button and wait for a different question */
async function move(page: Page, button: string, from: { id: string; seed: number }) {
  await page.getByRole('button', { name: button, exact: true }).click();
  await expect(page.locator(`[data-question="${from.id}:${from.seed}"]`)).toHaveCount(0);
  return onScreen(page);
}

test('one of each type in order, with one more after a dropped mark, and it remembers where you are', async ({ page }) => {
  await page.goto('./');
  const card = page.getByRole('region', { name: 'Work through everything' });
  await card.getByRole('link', { name: 'Start' }).click();
  await expect(page.getByText('Pure Year 1 › 1 Algebraic expressions › 1.1 Index laws')).toBeVisible();
  await expect(page.getByText(/^0 of \d+ question types done/)).toBeVisible();

  // full marks: the next type
  const first = await answer(page, true);
  const second = await move(page, 'Next question type', first);
  expect(second.id).not.toBe(first.id);
  await expect(page.getByText(/^1 of \d+ question types done · 1 with full marks/)).toBeVisible();

  // marks dropped: another of the same type, and only one
  await answer(page, false);
  const again = await move(page, 'Try another like this', second);
  expect(again.id).toBe(second.id);
  expect(again.seed).not.toBe(second.seed);
  await expect(page.getByText(/Second go\. You got 0\/\d+ on the first/)).toBeVisible();

  // leaving half way: the same question is there next time
  await page.reload();
  expect(await onScreen(page)).toEqual(again);
  await expect(page.getByText(/Second go\./)).toBeVisible();

  // wrong again: on to the next type anyway
  await answer(page, false);
  const third = await move(page, 'Next question type', again);
  expect([first.id, second.id]).not.toContain(third.id);
  await expect(page.getByText(/Second go\./)).toHaveCount(0);
  await expect(page.getByText(/^2 of \d+ question types done · 1 with full marks/)).toBeVisible();

  // skip one
  const fourth = await move(page, 'Skip', third);
  expect(fourth.id).not.toBe(third.id);
  await expect(page.getByText(/ · 1 skipped/)).toBeVisible();

  // home says how far you are
  await page.goto('./#/');
  await expect(card.getByText(/^2 of \d+ question types done · next: 1\.\d/)).toBeVisible();
  await card.getByRole('link', { name: 'Carry on' }).click();
  expect(await onScreen(page)).toEqual(fourth);
});

test('carry on from a chapter you choose, and start again', async ({ page }) => {
  await page.goto('./#/all');
  const first = await answer(page, true);
  await move(page, 'Next question type', first);
  await page.getByText('All chapters').click();
  await page.getByRole('button', { name: /^Go to Trigonometric functions/ }).click();
  await expect(page.getByText(/^Pure Year 2 › 6 Trigonometric functions › 6\.1/)).toBeVisible();
  expect((await onScreen(page)).id).toMatch(/^p2\.6\./);

  page.once('dialog', (d) => void d.accept());
  await page.getByRole('button', { name: 'Start again from the beginning' }).click();
  await expect(page.getByText('Pure Year 1 › 1 Algebraic expressions › 1.1 Index laws')).toBeVisible();
  await expect(page.getByText(/^0 of \d+ question types done/)).toBeVisible();
});
