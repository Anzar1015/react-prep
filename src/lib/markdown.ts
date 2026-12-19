export type Block =
  | { type: 'paragraph'; text: string }
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'list'; ordered: boolean; items: string[] }
  | { type: 'code'; code: string };

const listItem = /^(?:[-*]|\d+\.)\s+/;

/** Parses the small Markdown subset our lessons use. */
export function parseMarkdown(source: string): Block[] {
  const lines = source.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    if (!line.trim()) {
      i++;
    } else if (line.startsWith('```')) {
      const end = lines.findIndex((l, index) => index > i && l.startsWith('```'));
      const stop = end === -1 ? lines.length : end;
      blocks.push({ type: 'code', code: lines.slice(i + 1, stop).join('\n') });
      i = stop + 1;
    } else if (/^#{2,3}\s/.test(line)) {
      const level = line.startsWith('###') ? 3 : 2;
      blocks.push({ type: 'heading', level, text: line.replace(/^#+\s+/, '') });
      i++;
    } else if (listItem.test(line)) {
      const ordered = /^\d/.test(line);
      const items: string[] = [];
      while (i < lines.length && listItem.test(lines[i] ?? '')) {
        items.push((lines[i] ?? '').replace(listItem, ''));
        i++;
      }
      blocks.push({ type: 'list', ordered, items });
    } else {
      const text: string[] = [];
      while (i < lines.length) {
        const next = lines[i] ?? '';
        if (
          !next.trim() ||
          next.startsWith('```') ||
          /^#{2,3}\s/.test(next) ||
          listItem.test(next)
        )
          break;
        text.push(next.trim());
        i++;
      }
      blocks.push({ type: 'paragraph', text: text.join(' ') });
    }
  }
  return blocks;
}
