import { parseMarkdown } from '@/lib/markdown';
import { CodeBlock } from './CodeBlock';
import { renderInlineMarkdown } from './InlineMarkdown';

export function Markdown({ source }: { source: string }) {
  return (
    <div className="space-y-4 leading-relaxed text-muted">
      {parseMarkdown(source).map((block, index) => {
        switch (block.type) {
          case 'heading':
            return block.level === 2 ? (
              <h2 key={index} className="pt-2 text-xl text-ink">
                {renderInlineMarkdown(block.text)}
              </h2>
            ) : (
              <h3 key={index} className="pt-1 text-lg text-ink">
                {renderInlineMarkdown(block.text)}
              </h3>
            );
          case 'list': {
            const List = block.ordered ? 'ol' : 'ul';
            return (
              <List
                key={index}
                className={`space-y-1.5 pl-5 marker:text-faint ${block.ordered ? 'list-decimal' : 'list-disc'}`}
              >
                {block.items.map((item, itemIndex) => (
                  <li key={itemIndex}>{renderInlineMarkdown(item)}</li>
                ))}
              </List>
            );
          }
          case 'code':
            return (
              <CodeBlock
                key={index}
                code={block.code}
                className="rounded-lg border border-line bg-canvas text-ink"
              />
            );
          case 'paragraph':
            return <p key={index}>{renderInlineMarkdown(block.text)}</p>;
        }
      })}
    </div>
  );
}
