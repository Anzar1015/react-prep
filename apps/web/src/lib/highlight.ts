export type TokenKind =
  'comment' | 'string' | 'keyword' | 'number' | 'tag' | 'function' | 'plain';

export interface Token {
  kind: TokenKind;
  text: string;
}

const pattern = new RegExp(
  [
    /(?<comment>\/\/[^\n]*)/,
    /(?<string>'[^'\n]*'|"[^"\n]*"|`[^`]*`)/,
    /(?<tag><\/?[A-Za-z][\w.]*|\/>)/,
    /(?<keyword>\b(?:const|let|function|return|if|else|import|from|export|default|new|await|async|class|extends)\b)/,
    /(?<number>\b\d+\b)/,
    /(?<function>\b[A-Za-z_$][\w$]*(?=\())/,
  ]
    .map(({ source }) => source)
    .join('|'),
  'g',
);

/**
 * Splits short JSX samples into coloured tokens. Good enough for the snippets
 * we write ourselves; the exercise editor uses a real parser.
 */
export function highlight(code: string): Token[] {
  const tokens: Token[] = [];
  let position = 0;

  for (const match of code.matchAll(pattern)) {
    if (match.index > position) {
      tokens.push({ kind: 'plain', text: code.slice(position, match.index) });
    }
    const kind = Object.entries(match.groups ?? {}).find(([, text]) => text)?.[0];
    tokens.push({ kind: (kind ?? 'plain') as TokenKind, text: match[0] });
    position = match.index + match[0].length;
  }
  if (position < code.length) tokens.push({ kind: 'plain', text: code.slice(position) });
  return tokens;
}
