/**
 * A pen that isn't an Apple Pencil (a Surface or other Windows pen, an S Pen, a Chromebook stylus):
 * it keeps writing after "Pencil only" turns on (the page must not let the browser scroll under it,
 * or the browser cancels the stroke), a stroke the browser cuts short keeps its ink, and with
 * Pencil only a finger scrolls the page instead of writing. Pen and touch input are sent through
 * Chromium's DevTools protocol, so this runs in Chromium only.
 */
import { expect, test, type Page } from '@playwright/test';
import { blankPdf } from './fake-supabase';
import { plainInput } from './helpers';

test.beforeEach(async ({ page }) => plainInput(page));

const savedInk = (page: Page, n: number) =>
  page.evaluate(async (key) => {
    const db = await new Promise<IDBDatabase>((ok) => {
      const r = indexedDB.open('maths-practice');
      r.onsuccess = () => ok(r.result);
    });
    return new Promise<unknown[]>((ok) => {
      const t = db.transaction('settings').objectStore('settings').get(key);
      t.onsuccess = () => ok(t.result?.value ?? []);
    });
  }, `astburyInk:${n}`);

test('a Windows or Android pen keeps writing after Pencil only turns on, and a finger then scrolls', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'pen and touch input go through the Chromium DevTools protocol');
  await page.goto('./#/booklet');
  await page.getByLabel('Mr Astbury – A Level Exam Qs Series – Pure (PDF)').setInputFiles({ name: 'booklet.pdf', mimeType: 'application/pdf', buffer: blankPdf(430) });
  await expect(page.getByText('loaded (booklet.pdf)')).toBeVisible();
  await page.goto('./#/booklet/1.1/6');
  const layer = page.getByRole('img', { name: /Question 6, its page in the booklet \(booklet page 10\)/ });
  await expect(layer).toBeVisible();

  // the page in the same place each time, once it has stopped moving
  const settle = async () => {
    let prev = '';
    for (let i = 0; i < 25; i++) {
      await layer.evaluate((el) => {
        const r = el.getBoundingClientRect();
        const by = r.top + r.height * 0.6 - innerHeight / 2;
        if (Math.abs(by) > 2) window.scrollBy(0, by);
      });
      await page.waitForTimeout(120);
      const b = JSON.stringify(await layer.boundingBox());
      if (b === prev) return JSON.parse(b) as { x: number; y: number; width: number; height: number };
      prev = b;
    }
    throw new Error('the page kept moving');
  };
  const cdp = await page.context().newCDPSession(page);
  const pen = (type: 'mousePressed' | 'mouseMoved' | 'mouseReleased', x: number, y: number) =>
    cdp.send('Input.dispatchMouseEvent', { type, x, y, button: type === 'mouseMoved' ? 'none' : 'left', buttons: type === 'mouseReleased' ? 0 : 1, pointerType: 'pen', force: 0.5, clickCount: type === 'mouseMoved' ? 0 : 1 });
  const penStroke = async (fy: number, lift = true) => {
    const b = await settle();
    const y = b.y + b.height * fy;
    await pen('mousePressed', b.x + b.width * 0.2, y);
    for (let i = 1; i <= 12; i++) await pen('mouseMoved', b.x + b.width * (0.2 + i * 0.03), y + (i % 2 ? 4 : -4));
    if (lift) await pen('mouseReleased', b.x + b.width * 0.56, y);
  };

  // the first stroke with the pen writes, and turns Pencil only on
  await penStroke(0.45);
  await expect.poll(async () => (await savedInk(page, 10)).length).toBe(1);
  await expect(page.getByRole('status').filter({ hasText: 'Apple Pencil found' })).toBeVisible();
  // the page under the pen still never lets the browser scroll (or the next stroke would be cancelled)
  expect(await layer.evaluate((el) => getComputedStyle(el).touchAction)).toBe('none');
  // so the next strokes write too
  await penStroke(0.5);
  await expect.poll(async () => (await savedInk(page, 10)).length).toBe(2);

  // a stroke the browser cuts short keeps the ink drawn so far
  await page.evaluate(() => document.addEventListener('pointerdown', (e) => ((window as unknown as { lastPen: number }).lastPen = e.pointerId), { capture: true }));
  await penStroke(0.55, false);
  await layer.evaluate((el) => {
    const id = (window as unknown as { lastPen: number }).lastPen;
    el.dispatchEvent(new PointerEvent('pointercancel', { pointerId: id, pointerType: 'pen', bubbles: true }));
  });
  await expect.poll(async () => (await savedInk(page, 10)).length).toBe(3);
  const b = await settle();
  await pen('mouseReleased', b.x + b.width * 0.56, b.y + b.height * 0.55);

  // with Pencil only, a finger dragged over the page scrolls it and doesn't write
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  const box = await settle();
  const before = await page.evaluate(() => scrollY);
  const x = box.x + box.width * 0.5;
  let y = box.y + box.height * 0.7;
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 0; i < 10; i++) {
    y -= 15;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y }] });
  }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(before + 100);
  await page.waitForTimeout(600);
  expect(await savedInk(page, 10)).toHaveLength(3);
});
