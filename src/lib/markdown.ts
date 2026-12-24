/** Markdown-lite + KaTeX → HTML. Supports paragraphs, **bold**, *italic*, lists, tables (`| a | b |` lines), $inline$ and $$display$$ maths. */
import katex from 'katex';
import { speakText } from './tex-speech';

const cache = new Map<string, string>();

export function escapeHtml(s: string): string {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

export function renderTex(tex: string, display = false): string {
  const key = (display ? 'D:' : 'I:') + tex;
  const hit = cache.get(key);
  if (hit) return hit;
  let html: string;
  try {
    html = katex.renderToString(tex, { displayMode: display, throwOnError: false, output: 'htmlAndMathml', strict: 'ignore', trust: false });
  } catch {
    html = `<code class="tex-error">${escapeHtml(tex)}</code>`;
  }
  if (cache.size > 5000) cache.clear();
  cache.set(key, html);
  return html;
}

/** roughly how many characters a piece of LaTeX shows */
const shown = (tex: string) => tex.replace(/\\(?:sin|cos|tan|cot|sec|ln|log|operatorname)(?![a-z])/g, 'xxx').replace(/\\[a-zA-Z]+/g, 'x').replace(/[{}^_\\\s]/g, '').length;

function inline(src: string): string {
  // split on $…$ (not \$)
  const out: string[] = [];
  const re = /\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g;
  let last = 0;
  let m: RegExpExecArray | null;
  const s = src.replace(/\\\$/g, '\u0000');
  while ((m = re.exec(s))) {
    const before = s.slice(last, m.index);
    last = re.lastIndex;
    if (m[1] !== undefined) {
      out.push(text(before), `<span class="math-display">${renderTex(m[1].replace(/\u0000/g, '\\$'), true)}</span>`);
      continue;
    }
    const maths = renderTex(m[2].replace(/\u0000/g, '\\$'), false);
    // a browser may start a new line on either side of maths: never between "m s" and its power,
    // between a number and its unit, or between a letter and its full stop. (Long maths is left free to wrap.)
    // nor between £ and its amount, or a bracket and what it opens with
    const unit = /^\^/.test(m[2]) ? (/(?:\b(?:k?m|cm|mm|N|kg|rad|knots?) )?[^\s*$]{1,12}$/.exec(before)?.[0] ?? '') : (/[£€\u0000([]$/.exec(before)?.[0] ?? '');
    const stop = /^(?: (?:m|s|N|g|kg|cm|mm|km|J|W|kW|°C)(?![\w$]| s\$))?[.,;:?!)]*(?=\s|$)/.exec(s.slice(last))?.[0] ?? '';
    if ((!unit && !stop) || shown(m[2]) > 16) {
      out.push(text(before), maths);
      continue;
    }
    out.push(text(before.slice(0, before.length - unit.length)), `<span class="nobr">${text(unit)}${maths}${text(stop)}</span>`);
    last += stop.length;
    re.lastIndex = last;
  }
  out.push(text(s.slice(last)));
  return out.join('');
}

function text(s: string): string {
  return escapeHtml(s.replace(/\u0000/g, '$'))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>')
    .replace(/\n/g, ' ');
}

const isTableLine = (l: string) => /^\s*\|.*\|\s*$/.test(l);
const isRule = (l: string) => /^\s*\|?\s*:?-{2,}/.test(l);
const cellsOf = (l: string) =>
  l
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

/** A header cell with maths in it is named in words ("P(X = x)"): typeset maths alone gives a header no name. */
const named = (c: string) => (c.includes('$') ? ` aria-label="${escapeHtml(speakText(c))}"` : '');

/** A table's rows, and whether its first row is a header across the top (a `|---|` line under it). */
export function parseTable(lines: string[]): { head: string[] | null; rows: string[][] } {
  const hasHead = lines.length > 1 && isRule(lines[1]);
  const rows = lines.filter((l) => !isRule(l)).map(cellsOf);
  return { head: hasHead ? rows.shift()! : null, rows };
}

/**
 * A table. Without a header row its labels run down the first column (x, Frequency, P(X = x)), as
 * in exam papers: those cells are row headers. With a header row whose first cell is empty (a
 * two-way table), the first column is row headers too. Roles are spelt out so the table is still a
 * table to a screen reader when a narrow screen lays it out differently (see fitTables).
 */
function table(lines: string[]): string {
  const { head, rows } = parseTable(lines);
  const rowHeads = !head || head[0] === '';
  const cols = Math.max(head?.length ?? 0, ...rows.map((r) => r.length));
  let h = `<div class="table-wrap" tabindex="0" role="region" aria-label="Table"><table class="md-table${head ? '' : ' md-rows'}" role="table" style="--cols:${cols};--rows:${rows.length + (head ? 1 : 0)}">`;
  if (head) h += `<thead role="rowgroup"><tr role="row">${head.map((c) => (c ? `<th scope="col" role="columnheader"${named(c)}>${inline(c)}</th>` : '<td role="cell"></td>')).join('')}</tr></thead>`;
  h += `<tbody role="rowgroup">${rows.map((r) => `<tr role="row">${r.map((c, i) => (i === 0 && rowHeads ? `<th scope="row" role="rowheader"${named(c)}>${inline(c)}</th>` : `<td role="cell">${inline(c)}</td>`)).join('')}</tr>`).join('')}</tbody></table></div>`;
  return h;
}

/** A table read out: "x: 0, 1, 2. Frequency: 14, 8, 11." (with a two-way table, each cell with its column). */
export function tableSpeech(lines: string[]): string {
  const { head, rows } = parseTable(lines);
  if (head && head[0] === '') return rows.map((r) => `${r[0]}: ${r.slice(1).map((c, i) => `${head[i + 1]} ${c}`).join(', ')}.`).join(' ');
  return (head ? [head, ...rows] : rows).map((r) => `${r[0]}: ${r.slice(1).map((c) => c || 'blank').join(', ')}.`).join(' ');
}

/** Split a block into runs of table lines and of other lines (a table needn't have blank lines round it). */
function pieces(block: string): { table: boolean; lines: string[] }[] {
  const out: { table: boolean; lines: string[] }[] = [];
  for (const l of block.split('\n')) {
    const t = isTableLine(l);
    const last = out[out.length - 1];
    if (last && last.table === t) last.lines.push(l);
    else out.push({ table: t, lines: [l] });
  }
  return out;
}

function blockHtml(b: string): string {
  const lines = b.split('\n');
  if (lines.every((l) => /^\s*[-*] /.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*] /, ''))}</li>`).join('')}</ul>`;
  if (lines.every((l) => /^\s*\d+\. /.test(l))) return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\s*\d+\. /, ''))}</li>`).join('')}</ol>`;
  const t = b.trim();
  if (/^\$\$[\s\S]+\$\$$/.test(t) && t.indexOf('$$', 2) === t.length - 2) return `<div class="math-display">${renderTex(t.slice(2, -2), true)}</div>`;
  return `<p>${inline(b)}</p>`;
}

export function renderMarkdown(src: string, opts: { inline?: boolean } = {}): string {
  const key = (opts.inline ? 'i:' : 'b:') + src;
  const hit = cache.get(key);
  if (hit) return hit;
  let html: string;
  if (opts.inline) html = inline(src);
  else {
    html = src
      .split(/\n\s*\n/)
      .filter((b) => b.trim())
      .flatMap((b) => pieces(b).map((p) => (p.table ? table(p.lines) : p.lines.join('\n').trim() ? blockHtml(p.lines.join('\n')) : '')))
      .join('');
  }
  if (cache.size > 5000) cache.clear();
  cache.set(key, html);
  return html;
}
