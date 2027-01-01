/** Reporting a problem (the app built with Supabase settings, against a pretend Supabase). */
import { expect, test, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { answerFor, plainInput } from './helpers';
import { fakeState, serveSupabase } from './fake-supabase';

const Q = 'p1.13.definite-polynomial';
test.use({ serviceWorkers: 'block' });
const axe = async (page: Page) => {
  const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).exclude('.katex-mathml').analyze();
  expect(res.violations.filter((v) => v.impact !== 'minor').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
};

test('a marking report: checked straight away, sent, answered by an admin, and the answer shows', async ({ page, browser, baseURL }) => {
  const s = fakeState([{ username: 'iolo', name: 'Iolo', password: 'admin-pass-1', admin: true }]);
  await serveSupabase(page.context(), s);
  await plainInput(page);

  // not signed in: a wrong answer, then Report
  await page.goto(`./#/q/${Q}/4`);
  const right = Number(answerFor(Q, 4));
  await page.getByLabel('Answer for the question').fill(String(right + 1));
  await page.getByRole('button', { name: 'Check' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Incorrect' })).toBeVisible();
  await page.getByRole('button', { name: 'Report' }).click();
  const sheet = page.getByRole('dialog', { name: 'Report a problem' });
  await expect(sheet).toBeVisible();
  await expect(sheet.getByLabel('Marked wrong but I think it’s right')).toBeChecked();
  // the instant check: the checker was right, and why
  await expect(sheet.getByText('Instant check:')).toBeVisible();
  await expect(sheet.getByText(/the marking looks right/)).toBeVisible();
  await expect(sheet.getByText(/This isn’t equal to the answer/)).toBeVisible();
  await expect(sheet.getByText('Nothing that says who you are.', { exact: false })).toBeVisible();
  await axe(page);
  await sheet.getByLabel('Anything to add? (optional)').fill('I think the limits are the other way round');
  await sheet.getByRole('button', { name: 'Send report' }).click();
  await expect(sheet.getByText('Sent. Thank you!')).toBeVisible();
  expect(s.reports).toHaveLength(1);
  const r = s.reports[0] as { kind: string; question: string; user_id: string | null; message: string; context: { verdict: string; check: unknown[]; parts: { typed: string }[] } };
  expect(r).toMatchObject({ kind: 'marking', question: `${Q}:4`, user_id: null, message: 'I think the limits are the other way round' });
  expect(r.context.verdict).toBe('checker-right');
  expect(r.context.check).toHaveLength(1);
  expect(r.context.parts[0].typed).toBe(String(right + 1));
  await sheet.getByRole('button', { name: 'Done' }).click();
  await expect(sheet).toBeHidden();

  // the admin, on their own computer, answers it
  const ctx = await browser.newContext({ baseURL, serviceWorkers: 'block' });
  await serveSupabase(ctx, s);
  const admin = await ctx.newPage();
  await plainInput(admin);
  await admin.goto('./#/account');
  await admin.getByLabel('Username').fill('iolo');
  await admin.getByRole('button', { name: 'Continue' }).click();
  await admin.getByLabel('Password', { exact: true }).fill('admin-pass-1');
  await Promise.all([admin.waitForEvent('load'), admin.getByRole('button', { name: 'Sign in' }).click()]);
  await admin.goto('./#/problems');
  const item = admin.locator('.report-admin').first();
  await expect(item).toContainText('I think the limits are the other way round');
  await expect(item).toContainText('instant check: checker right');
  await item.getByLabel('Status').selectOption('not-a-fault');
  await item.getByLabel('Reply to report 1').fill('The limits are right: the area is above the axis from 1 to 3.');
  await item.getByRole('button', { name: 'Save answer' }).click();
  await expect(item.getByText('Saved')).toBeVisible();
  expect(s.reports[0]).toMatchObject({ status: 'not-a-fault', reply: 'The limits are right: the area is above the axis from 1 to 3.' });
  await ctx.close();

  // back on the first device: the answer arrives
  await page.goto('./#/');
  await page.reload();
  await expect(page.getByText('A problem you reported has been answered.')).toBeVisible();
  await page.getByRole('link', { name: 'See the answer' }).click();
  const mine = page.locator('.report-item').first();
  await expect(mine).toContainText('Checked: not a fault');
  await expect(mine).toContainText('The limits are right');
  await expect(mine).toContainText('New reply');
  await axe(page);
  // seen: the note on the home page goes
  await page.waitForTimeout(1800);
  await page.goto('./#/');
  await expect(page.getByText('A problem you reported has been answered.')).toBeHidden();
});

test('a report about the app from the Problems page, and one made offline goes when back online', async ({ page }) => {
  const s = fakeState([]);
  await serveSupabase(page.context(), s);
  await plainInput(page);
  await page.goto('./#/settings');
  await page.getByRole('link', { name: 'Report a problem' }).click();
  await expect(page.getByRole('heading', { name: 'Report a problem' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Send report' })).toBeDisabled(); // says nothing yet
  await page.getByLabel('Something doesn’t look right').check();
  await page.getByLabel('Tell us what’s wrong').fill('The graph on the progress page is cut off on my phone');
  await page.getByRole('button', { name: 'Send report' }).click();
  await expect(page.getByText('Sent. Thank you!')).toBeVisible();
  await expect(page.locator('.report-item')).toHaveCount(1);
  await expect(page.locator('.report-item').first()).toContainText('Sent');
  expect(s.reports).toHaveLength(1);
  expect(s.reports[0]).toMatchObject({ kind: 'display', question: null, place: '#/problems' });

  // offline: kept, then sent by itself
  await page.getByRole('button', { name: 'Report something else' }).click();
  await page.context().setOffline(true);
  await page.getByLabel('Something else').check();
  await page.getByLabel('Tell us what’s wrong').fill('Offline one');
  await page.getByRole('button', { name: 'Send report' }).click();
  await expect(page.getByText('Saved. It will send by itself when you’re back online.')).toBeVisible();
  await expect(page.locator('.report-item').first()).toContainText('Waiting to send');
  expect(s.reports).toHaveLength(1);
  await page.context().setOffline(false);
  await expect.poll(() => s.reports.length).toBe(2);
  await expect(page.locator('.report-item').first()).toContainText('Sent');
});

test('Report from a question in a finished timed set sends the set and the checked answer', async ({ page }) => {
  const s = fakeState([]);
  await serveSupabase(page.context(), s);
  await plainInput(page);
  await page.goto(`./#/set/import?c=${encodeURIComponent(`timed~5~${Q}:5~Report set`)}`);
  await page.getByRole('button', { name: /Start — the timer begins now/ }).click();
  await page.getByLabel('Answer for question 1').fill(String(Number(answerFor(Q, 5)) + 2));
  page.once('dialog', (d) => d.accept());
  await page.getByRole('button', { name: /Finish & mark/ }).first().click();
  await page.getByRole('button', { name: /Q1/ }).click();
  const review = page.getByRole('article', { name: 'Review question 1' });
  await review.getByRole('button', { name: 'Report' }).click();
  const sheet = page.getByRole('dialog', { name: 'Report a problem' });
  await expect(sheet.getByText('Instant check:')).toBeVisible();
  await expect(sheet.getByText(/the checker looks right/)).toBeVisible();
  await axe(page);
  await sheet.getByRole('button', { name: 'Send report' }).click();
  await expect(sheet.getByText('Sent. Thank you!')).toBeVisible();
  expect(s.reports).toHaveLength(1);
  const ctx = s.reports[0].context as { question: { id: string; seed: number; mode: string; set: string }; verdict: string };
  expect(s.reports[0]).toMatchObject({ kind: 'marking', question: `${Q}:5` });
  expect(ctx.question).toMatchObject({ id: Q, seed: 5, mode: 'timed' });
  expect(ctx.question.set).toBeTruthy();
  expect(ctx.verdict).toBe('checker-right');
});
