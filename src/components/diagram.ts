import { clearLabels } from '../engine/core/labels';

/**
 * Diagram SVG for embedding inside a labelled wrapper (role="img" + aria-label). The inner <svg>
 * must not announce itself a second time, so its own role is replaced by aria-hidden.
 */
export function diagramHtml(svg: string): string {
  const seen = cache.get(svg);
  if (seen) return seen;
  const html = draw(svg);
  // a question redraws every second while its clock runs
  if (cache.size > 60) cache.clear();
  cache.set(svg, html);
  return html;
}

const cache = new Map<string, string>();

function draw(svg: string): string {
  return clearLabels(svg).replace(/<svg\b([^>]*)>/, (_m, attrs: string) => `<svg${attrs.replace(/\s+role="img"/, '')} aria-hidden="true" focusable="false">`);
}
