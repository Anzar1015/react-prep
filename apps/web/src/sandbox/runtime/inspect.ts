const MAX_LENGTH = 2000;

/** Formats a value roughly the way browser consoles do, without huge output. */
export function inspect(value: unknown, depth = 0, seen = new Set<unknown>()): string {
  if (typeof value === 'string') return depth === 0 ? value : JSON.stringify(value);
  if (typeof value === 'function') return `ƒ ${value.name || 'anonymous'}()`;
  if (typeof value === 'symbol' || typeof value === 'bigint') return value.toString();
  if (typeof value !== 'object' || value === null) return String(value);
  if (value instanceof Error) return `${value.name}: ${value.message}`;
  if (typeof Element !== 'undefined' && value instanceof Element) {
    return `<${value.tagName.toLowerCase()}>`;
  }
  if (seen.has(value)) return '[Circular]';
  if (depth > 2) return Array.isArray(value) ? '[…]' : '{…}';
  seen.add(value);

  const child = (item: unknown) => inspect(item, depth + 1, seen);
  if (Array.isArray(value)) return `[${value.map(child).join(', ')}]`;
  if (value instanceof Map) {
    const entries = [...value].map(([k, v]) => `${child(k)} => ${child(v)}`);
    return `Map(${value.size}) {${entries.join(', ')}}`;
  }
  if (value instanceof Set)
    return `Set(${value.size}) {${[...value].map(child).join(', ')}}`;
  if (value instanceof Date) return value.toISOString();

  const entries = Object.entries(value).map(([key, item]) => `${key}: ${child(item)}`);
  return entries.length ? `{ ${entries.join(', ')} }` : '{}';
}

/** Joins console arguments, filling %s-style placeholders as consoles do. */
export function formatConsoleArgs(args: unknown[]): string {
  const [first, ...rest] = args;
  let text: string;
  if (typeof first === 'string' && /%[sdifoOc]/.test(first)) {
    text = first.replace(/%([sdifoOc])/g, (match, code: string) => {
      if (!rest.length) return match;
      const arg = rest.shift();
      if (code === 'c') return '';
      if (code === 'd' || code === 'i') return String(parseInt(String(arg), 10));
      if (code === 'f') return String(Number(arg));
      return inspect(arg, code === 's' ? 0 : 1);
    });
    text = [text, ...rest.map((arg) => inspect(arg))].join(' ');
  } else {
    text = args.map((arg) => inspect(arg)).join(' ');
  }
  return text.length > MAX_LENGTH ? `${text.slice(0, MAX_LENGTH)}…` : text;
}

export function describeError(error: unknown) {
  return error instanceof Error ? error.message : inspect(error);
}
