/**
 * Stops infinite loops in learner code. Every `while`, `do…while` and
 * `for (;;)` condition gets a call to the guard, which throws once one
 * synchronous run has looped for more than a second. Without it, a single
 * `while (true)` would freeze the browser tab.
 */

export const LOOP_GUARD = '__reactprepLoopGuard';

interface Token {
  kind: 'word' | 'punct' | 'other';
  value: string;
  start: number;
  end: number;
}

/** After these words a `/` starts a regular expression rather than a division. */
const regexAfterWords = new Set([
  'return',
  'typeof',
  'case',
  'do',
  'else',
  'in',
  'of',
  'new',
  'delete',
  'void',
  'throw',
  'yield',
  'await',
  'instanceof',
]);

/** Splits code into just enough tokens to find loop headers safely. */
function tokenize(code: string): Token[] {
  const tokens: Token[] = [];
  /** Brace depth at which each open template `${` expression started. */
  const templates: number[] = [];
  let depth = 0;
  let i = 0;

  const regexAllowed = () => {
    const last = tokens.at(-1);
    if (!last) return true;
    if (last.kind === 'word') return regexAfterWords.has(last.value);
    return last.kind === 'punct' && !')]}'.includes(last.value);
  };

  /** Reads template text from i; stops after the closing backtick or at `${`. */
  const scanTemplate = () => {
    const start = i;
    while (i < code.length) {
      if (code[i] === '\\') {
        i += 2;
      } else if (code[i] === '`') {
        i++;
        tokens.push({ kind: 'other', value: '`', start, end: i });
        return;
      } else if (code[i] === '$' && code[i + 1] === '{') {
        i += 2;
        templates.push(depth);
        tokens.push({ kind: 'punct', value: '${', start, end: i });
        return;
      } else {
        i++;
      }
    }
  };

  while (i < code.length) {
    const ch = code.charAt(i);
    const next = code.charAt(i + 1);

    if (/\s/.test(ch)) {
      i++;
    } else if (ch === '/' && next === '/') {
      const end = code.indexOf('\n', i);
      i = end === -1 ? code.length : end;
    } else if (ch === '/' && next === '*') {
      const end = code.indexOf('*/', i + 2);
      i = end === -1 ? code.length : end + 2;
    } else if (ch === '"' || ch === "'") {
      const start = i++;
      while (i < code.length && code[i] !== ch && code[i] !== '\n') {
        i += code[i] === '\\' ? 2 : 1;
      }
      i++;
      tokens.push({ kind: 'other', value: ch, start, end: i });
    } else if (ch === '`') {
      i++;
      scanTemplate();
    } else if (ch === '}' && templates.at(-1) === depth) {
      templates.pop();
      i++;
      scanTemplate();
    } else if (ch === '/' && regexAllowed()) {
      const start = i++;
      let inClass = false;
      while (i < code.length && code[i] !== '\n') {
        const c = code[i];
        if (c === '\\') {
          i += 2;
          continue;
        }
        i++;
        if (inClass) inClass = c !== ']';
        else if (c === '[') inClass = true;
        else if (c === '/') break;
      }
      while (/[a-z]/i.test(code.charAt(i))) i++;
      tokens.push({ kind: 'other', value: '/', start, end: i });
    } else if (/[A-Za-z_$]/.test(ch)) {
      const start = i;
      while (/[\w$]/.test(code.charAt(i))) i++;
      tokens.push({ kind: 'word', value: code.slice(start, i), start, end: i });
    } else if (/[0-9]/.test(ch)) {
      const start = i;
      while (/[\w.]/.test(code.charAt(i))) i++;
      tokens.push({ kind: 'other', value: '0', start, end: i });
    } else {
      if (ch === '{') depth++;
      if (ch === '}') depth--;
      tokens.push({ kind: 'punct', value: ch, start: i, end: i + 1 });
      i++;
    }
  }
  return tokens;
}

export function addLoopGuards(code: string): string {
  const tokens = tokenize(code);
  const inserts: { at: number; text: string }[] = [];
  const guard = `${LOOP_GUARD}()`;

  tokens.forEach((token, index) => {
    if (token.kind !== 'word' || (token.value !== 'while' && token.value !== 'for'))
      return;
    if (tokens[index - 1]?.value === '.') return; // A property such as `x.for`.
    const open = tokens[index + 1];
    if (open?.value !== '(') return;

    let level = 0;
    let close: Token | undefined;
    const semicolons: Token[] = [];
    for (const inner of tokens.slice(index + 1)) {
      if (inner.kind !== 'punct') continue;
      if ('([{'.includes(inner.value)) level++;
      else if (')]}'.includes(inner.value)) level--;
      else if (inner.value === ';' && level === 1) semicolons.push(inner);
      if (level === 0) {
        close = inner;
        break;
      }
    }
    if (!close) return;

    if (token.value === 'while') {
      inserts.push(
        { at: open.end, text: `${guard} && (` },
        { at: close.start, text: ')' },
      );
      return;
    }
    const [first, second] = semicolons;
    if (!first || !second || semicolons.length !== 2) return; // for…of and for…in.
    const emptyCondition = !code.slice(first.end, second.start).trim();
    if (emptyCondition) {
      inserts.push({ at: first.end, text: ` ${guard}` });
    } else {
      inserts.push(
        { at: first.end, text: ` ${guard} && (` },
        { at: second.start, text: ')' },
      );
    }
  });

  let result = code;
  for (const { at, text } of inserts.sort((a, b) => b.at - a.at)) {
    result = result.slice(0, at) + text + result.slice(at);
  }
  return result;
}

/** One guard per run. It forgets the time once the current synchronous work ends. */
export function createLoopGuard(limitMs = 1000) {
  let startedAt: number | null = null;
  let count = 0;

  return () => {
    if (startedAt === null) {
      startedAt = performance.now();
      count = 0;
      queueMicrotask(() => {
        startedAt = null;
      });
    }
    if (++count % 1000 === 0 && performance.now() - startedAt > limitMs) {
      throw new Error(
        `A loop ran for more than ${limitMs / 1000} second, so it was stopped. Check that its condition eventually becomes false.`,
      );
    }
    return true;
  };
}
