import { memo, useLayoutEffect, useRef } from 'react';
import { renderMarkdown } from '../lib/markdown';
import { fitTables } from '../lib/fit-tables';

/** Renders Markdown-lite with $LaTeX$ via KaTeX (HTML + MathML for screen readers). Tables fit the screen (fitTables). */
export const MathText = memo(function MathText({ src, inline, className, as }: { src: string; inline?: boolean; className?: string; as?: 'div' | 'span' }) {
  const Tag = as ?? (inline ? 'span' : 'div');
  const ref = useRef<HTMLElement>(null);
  const html = renderMarkdown(src, { inline });
  useLayoutEffect(() => {
    if (!ref.current || !html.includes('table-wrap')) return;
    return fitTables(ref.current);
  }, [html]);
  return <Tag ref={ref as never} className={className} dangerouslySetInnerHTML={{ __html: html }} />;
});

/** A single LaTeX expression. */
export const Tex = memo(function Tex({ tex, display }: { tex: string; display?: boolean }) {
  return <MathText src={display ? `$$${tex}$$` : `$${tex}$`} inline={!display} />;
});
