import { Fragment, type ReactNode } from 'react';

import { type InlineToken, parseMarkdownBlocks } from '../lib/markdown-ast';

export interface MarkdownPreviewProps {
  readonly content: string;
  readonly emptyText: string;
}

const renderInline = (tokens: readonly InlineToken[], keyPrefix: string): ReactNode =>
  tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case 'text':
        return <Fragment key={key}>{token.text}</Fragment>;
      case 'bold':
        return <strong key={key}>{renderInline(token.children, key)}</strong>;
      case 'italic':
        return <em key={key}>{renderInline(token.children, key)}</em>;
      case 'strike':
        return <del key={key}>{renderInline(token.children, key)}</del>;
      case 'code':
        return <code key={key}>{token.text}</code>;
      case 'link':
        return (
          <a key={key} href={token.href} target="_blank" rel="noopener noreferrer">
            {token.label}
          </a>
        );
    }
  });

/** FSEC-1 & TYPO-2: Safe React-node Markdown renderer styled with `.app-prose` (no raw HTML injection). */
export const MarkdownPreview = ({ content, emptyText }: MarkdownPreviewProps): ReactNode => {
  if (content.trim().length === 0) {
    return <p className="text-body-sm text-muted italic">{emptyText}</p>;
  }

  const blocks = parseMarkdownBlocks(content);

  return (
    <div className="app-prose">
      {blocks.map((block, idx) => {
        const key = `block-${idx}`;
        switch (block.type) {
          case 'heading':
            if (block.level === 1) {
              return <h4 key={key}>{renderInline(block.children, key)}</h4>;
            }
            if (block.level === 2) {
              return <h5 key={key}>{renderInline(block.children, key)}</h5>;
            }
            return <h6 key={key}>{renderInline(block.children, key)}</h6>;
          case 'paragraph':
            return <p key={key}>{renderInline(block.children, key)}</p>;
          case 'ul':
            return (
              <ul key={key}>
                {block.items.map((item, itemIdx) => (
                  <li key={`${key}-li-${itemIdx}`}>{renderInline(item, `${key}-li-${itemIdx}`)}</li>
                ))}
              </ul>
            );
          case 'ol':
            return (
              <ol key={key}>
                {block.items.map((item, itemIdx) => (
                  <li key={`${key}-ol-${itemIdx}`}>{renderInline(item, `${key}-ol-${itemIdx}`)}</li>
                ))}
              </ol>
            );
          case 'quote':
            return (
              <blockquote key={key}>
                {block.lines.map((line, lineIdx) => (
                  <p key={`${key}-q-${lineIdx}`}>{renderInline(line, `${key}-q-${lineIdx}`)}</p>
                ))}
              </blockquote>
            );
          case 'code':
            return (
              <pre key={key}>
                <code>{block.code}</code>
              </pre>
            );
          case 'hr':
            return <hr key={key} />;
        }
      })}
    </div>
  );
};
