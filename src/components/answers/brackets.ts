/**
 * Typing brackets in MathLive. Left alone, the space bar jumps out of a bracket you're still typing in,
 * so "{x : x < 3 or x > 8}" comes out as {x} : …, and a } typed after a fraction or a root is added
 * twice. Runs before MathLive sees the key. It needs to know what the cursor is inside, which MathLive
 * keeps to itself; if that ever moves, keys just do what MathLive does (e2e/set-notation.spec.ts would fail).
 */
interface Atom {
  type: string;
  parent?: Atom;
  isLastSibling: boolean;
  leftDelim?: string;
  rightDelim?: string;
}
interface Model {
  position: number;
  at(i: number): Atom | undefined;
  offsetOf(a: Atom): number;
}
type Field = HTMLElement & { executeCommand(c: string | [string, ...unknown[]]): boolean; selectionIsCollapsed?: boolean };

const model = (mf: Field) => (mf as unknown as { _mathfield?: { model?: Model } })._mathfield?.model;
const isBracket = (a?: Atom) => a?.type === 'leftright';
/** typed on a keyboard and not closed yet */
const unfinished = (a?: Atom) => isBracket(a) && (a!.rightDelim === '?' || a!.rightDelim === '.');
const isBrace = (a?: Atom) => isBracket(a) && /^(\{|\\\{|\\lbrace)$/.test(a!.leftDelim ?? '');

/** Move the cursor out of a bracket, fraction, power or root where the key belongs outside it. True if that's all the key should do. */
export function stepOut(mf: Field, e: KeyboardEvent, isSet: boolean): boolean {
  if (e.metaKey || (e.ctrlKey && !e.altKey) || e.isComposing || mf.selectionIsCollapsed === false) return false;
  const m = model(mf);
  const at = m?.at(m.position);
  if (!m || !at) return false;
  if (e.key === ' ') return unfinished(at.parent) || isBrace(at.parent);
  // x < 1/2 ∪ x > 8, (1/2, 8): these never go in a fraction, power or root
  const between = isSet && /^[<>≤≥=,;:U∪∩]$/.test(e.key);
  if (between || e.key === ')' || e.key === ']' || e.key === '}') {
    let a: Atom | undefined = at;
    let steps = 0;
    while (a?.parent?.parent && !isBracket(a.parent) && a.isLastSibling) {
      a = a.parent;
      steps++;
    }
    if (steps && (between ? !a?.parent?.parent || isBracket(a.parent) : unfinished(a?.parent) && a!.isLastSibling)) for (; steps > 0; steps--) mf.executeCommand('moveAfterParent');
  }
  return false;
}

/** Put a symbol in at the cursor. ∪ goes after the set you're in, not inside it. */
export function insertSymbol(mf: Field, latex: string) {
  const m = model(mf);
  const at = m?.at(m.position);
  if (latex === '\\cup' && at && isBrace(at.parent) && at.isLastSibling) {
    if (unfinished(at.parent)) mf.executeCommand(['typedText', '}']);
    else mf.executeCommand('moveAfterParent');
  }
  mf.executeCommand(['insert', latex, { focus: true, format: 'latex', selectionMode: 'placeholder' }]);
}
