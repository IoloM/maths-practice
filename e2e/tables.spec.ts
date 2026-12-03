/**
 * Questions with tables: each table is a real table on its own (never bars and dashes in the text),
 * accessible, turned upright on a narrow screen when it's too wide, and a wide two-way table scrolls.
 */
import { expect, test } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { plainInput } from './helpers';

test.beforeEach(async ({ page }) => plainInput(page));

const axe = async (page: import('@playwright/test').Page) => {
  await page.waitForTimeout(300);
  const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice']).exclude('.katex-mathml').analyze();
  expect(res.violations.filter((v) => v.impact !== 'minor').map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
};

test('a frequency table is a table, upright on a narrow screen', async ({ page }) => {
  await page.goto('./#/q/sm1.2.mean-sd-frequency-table/2');
  const tbl = page.getByRole('table');
  await expect(tbl).toBeVisible();
  await expect(tbl.getByRole('rowheader', { name: 'Frequency f' })).toBeVisible();
  await expect(page.locator('article.paper')).not.toContainText('|---');
  await expect(page.locator('article.paper')).not.toContainText('\\n');
  const wrap = page.locator('.table-wrap');
  const [space, natural] = await wrap.evaluate((w) => {
    w.classList.remove('stacked');
    const r = [w.parentElement!.clientWidth, w.querySelector('table')!.offsetWidth];
    window.dispatchEvent(new Event('resize'));
    return r;
  });
  await page.reload();
  await expect(page.getByRole('table')).toBeVisible();
  await page.waitForTimeout(300);
  if (natural > space) await expect(page.locator('.table-wrap')).toHaveClass(/stacked/);
  else await expect(page.locator('.table-wrap')).not.toHaveClass(/stacked/);
  // nothing spills off the side of the page
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await axe(page);
});

test('a two-way table has headers both ways, and scrolls if it must', async ({ page }) => {
  await page.goto('./#/q/sm2.2.two-way-table-conditional/2');
  const tbl = page.getByRole('table');
  await expect(tbl.getByRole('columnheader', { name: 'Football' })).toBeVisible();
  await expect(tbl.getByRole('rowheader', { name: 'Year 12' })).toBeVisible();
  await expect(tbl.getByRole('rowheader', { name: 'Total' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
  await axe(page);
});

test('a probability distribution sits on its own line, not inside the sentence', async ({ page }) => {
  await page.goto('./#/q/sm1.6.discrete-two-unknowns/2');
  const stem = page.locator('.stem-body');
  await expect(stem.locator('> p').first()).toContainText('probability distribution');
  await expect(stem.locator('> .table-wrap')).toBeVisible();
  await expect(stem.getByRole('rowheader', { name: /P\(X\s*=\s*x\)/ })).toBeVisible();
});
