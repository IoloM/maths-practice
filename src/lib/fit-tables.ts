/**
 * Tables on a narrow screen (a phone). A table whose labels run down its first column (x and y,
 * Class and Frequency: the usual exam layout) that is wider than the space it has turns upright,
 * so its labels go across the top and the values run down the page. Any table still too wide
 * scrolls sideways, with its far edge faded until you reach the end. Checked again whenever the
 * space changes (turning a phone round) and once the maths fonts have loaded.
 */
export function fitTables(root: HTMLElement): () => void {
  const wraps = [...root.querySelectorAll<HTMLElement>('.table-wrap')];
  if (!wraps.length) return () => {};
  const edge = (w: HTMLElement) => w.classList.toggle('at-end', w.scrollLeft + w.clientWidth >= w.scrollWidth - 2);
  const fit = (w: HTMLElement) => {
    const t = w.querySelector('table');
    const space = w.parentElement?.clientWidth ?? 0;
    if (!t || !space) return;
    w.classList.remove('stacked');
    // its width laid out across, as in the exam
    if (t.offsetWidth > space + 1 && t.classList.contains('md-rows') && t.rows.length <= 4) w.classList.add('stacked');
    w.classList.toggle('scrolls', w.scrollWidth > w.clientWidth + 1);
    edge(w);
  };
  const fitAll = () => wraps.forEach(fit);
  let last = -1;
  const ro = new ResizeObserver(() => {
    if (root.clientWidth === last) return;
    last = root.clientWidth;
    fitAll();
  });
  ro.observe(root);
  const onScroll = (e: Event) => edge(e.currentTarget as HTMLElement);
  for (const w of wraps) w.addEventListener('scroll', onScroll, { passive: true });
  fitAll();
  let alive = true;
  void document.fonts?.ready.then(() => alive && fitAll());
  return () => {
    alive = false;
    ro.disconnect();
    for (const w of wraps) w.removeEventListener('scroll', onScroll);
  };
}
