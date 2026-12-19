import { Fragment, type ReactNode } from 'react';

const inlinePattern =
  /(`[^`]+`|\*\*[^*]+\*\*|(?<![\w*])\*[^*\s](?:[^*]*[^*\s])?\*(?![\w*])|\[[^\]]+\]\([^)\s]+\))/g;

/** Links go to web pages or this site, never `javascript:` and the like. */
const isSafeHref = (href: string) => /^(https?:\/\/|\/(?!\/))/.test(href);

/**
 * Renders `code`, **bold**, *emphasis* and [links](url) inside a line of text.
 * Also used for the AI tutor's answers, so it builds elements, never HTML.
 */
export function renderInlineMarkdown(text: string): ReactNode[] {
  // With a capturing pattern, split puts the matches at the odd indexes.
  return text.split(inlinePattern).map((part, index) => {
    if (index % 2 === 0) return <Fragment key={index}>{part}</Fragment>;
    if (part.startsWith('`') && part.endsWith('`') && part.length > 1) {
      return (
        <code
          key={index}
          className="rounded bg-raised px-1.5 py-0.5 font-mono text-[0.88em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    if (part.startsWith('**') && part.endsWith('**')) {
      return (
        <strong key={index} className="font-semibold text-ink">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (!part.startsWith('[')) {
      return <em key={index}>{part.slice(1, -1)}</em>;
    }
    const link = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(part);
    if (link?.[2] && !isSafeHref(link[2]))
      return <Fragment key={index}>{link[1]}</Fragment>;
    if (link) {
      return (
        <a
          key={index}
          href={link[2]}
          target="_blank"
          rel="noreferrer"
          className="font-medium text-learn underline underline-offset-2"
        >
          {link[1]}
        </a>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}
