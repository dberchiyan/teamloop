import {
  Bold,
  Code,
  Eye,
  Heading3,
  Italic,
  Link2,
  List,
  ListOrdered,
  PencilLine,
  Quote,
  SquareCode,
  Strikethrough,
} from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useRef, useState } from 'react';

import { cn } from '../lib/cn';
import {
  applyMarkdownFormatAction,
  continueListOnEnter,
  type EditSelectionResult,
  type MarkdownFormatAction,
} from '../lib/markdown-editor-ops';
import { MarkdownPreview } from './markdown-preview';

export interface RichDescriptionEditorLabels {
  readonly write: string;
  readonly preview: string;
  readonly emptyPreview: string;
  readonly hint: string;
  readonly bold: string;
  readonly italic: string;
  readonly strike: string;
  readonly inlineCode: string;
  readonly heading: string;
  readonly bulletList: string;
  readonly numberedList: string;
  readonly quote: string;
  readonly codeBlock: string;
  readonly link: string;
}

export interface RichDescriptionEditorProps {
  readonly id: string;
  readonly value: string;
  readonly onChange: (nextValue: string) => void;
  readonly placeholder: string;
  readonly maxLength: number;
  readonly labels: RichDescriptionEditorLabels;
  readonly className?: string;
}

type EditorMode = 'write' | 'preview';

const INLINE_ACTIONS = [
  { action: 'bold', icon: Bold },
  { action: 'italic', icon: Italic },
  { action: 'strike', icon: Strikethrough },
  { action: 'inlineCode', icon: Code },
] as const;

const BLOCK_ACTIONS = [
  { action: 'heading', icon: Heading3 },
  { action: 'bulletList', icon: List },
  { action: 'numberedList', icon: ListOrdered },
  { action: 'quote', icon: Quote },
  { action: 'codeBlock', icon: SquareCode },
  { action: 'link', icon: Link2 },
] as const;

const WARN_RATIO = 0.9;

/** STY-12 & FSEC-1: Talmo Studio rich Markdown description editor with toolbar, shortcuts, and safe live preview. */
export const RichDescriptionEditor = ({
  id,
  value,
  onChange,
  placeholder,
  maxLength,
  labels,
  className,
}: RichDescriptionEditorProps): ReactNode => {
  const [mode, setMode] = useState<EditorMode>('write');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const applyEdit = (transform: (start: number, end: number) => EditSelectionResult): void => {
    const el = textareaRef.current;
    const start = el ? el.selectionStart : value.length;
    const end = el ? el.selectionEnd : value.length;
    const result = transform(start, end);
    const bounded = result.value.slice(0, maxLength);
    onChange(bounded);

    requestAnimationFrame(() => {
      const target = textareaRef.current;
      if (!target) {
        return;
      }
      target.focus();
      target.setSelectionRange(
        Math.min(result.selectionStart, bounded.length),
        Math.min(result.selectionEnd, bounded.length),
      );
    });
  };

  const runAction = (action: MarkdownFormatAction): void => {
    applyEdit((start, end) => applyMarkdownFormatAction(action, value, start, end));
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>): void => {
    const mod = event.metaKey || event.ctrlKey;
    if (mod) {
      const key = event.key.toLowerCase();
      if (key === 'b' || key === 'i' || key === 'e' || key === 'k' || (event.shiftKey && key === 'x')) {
        event.preventDefault();
        if (key === 'k') {
          event.stopPropagation();
        }
        const actionMap: Record<string, MarkdownFormatAction> = {
          b: 'bold',
          i: 'italic',
          e: 'inlineCode',
          k: 'link',
          x: 'strike',
        };
        const mapped = actionMap[key];
        if (mapped) {
          runAction(mapped);
        }
        return;
      }
    }

    if (event.key === 'Enter' && !mod && !event.shiftKey) {
      const el = event.currentTarget;
      const next = continueListOnEnter(value, el.selectionStart, el.selectionEnd);
      if (next) {
        event.preventDefault();
        applyEdit(() => next);
      }
    }
  };

  const isNearLimit = value.length >= Math.floor(maxLength * WARN_RATIO);

  return (
    <div
      className={cn(
        'overflow-hidden rounded-[14px] bg-raised app-hairline-2 shadow-task transition-[box-shadow] duration-150 focus-within:ring-2 focus-within:ring-brand/25',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-surface-2/80 px-2.5 py-1.5 sm:flex-nowrap">
        <div role="toolbar" aria-label={labels.write} className="flex flex-wrap items-center gap-0.5 sm:flex-nowrap">
          {INLINE_ACTIONS.map(({ action, icon: Icon }) => (
            <button
              key={action}
              type="button"
              title={labels[action]}
              aria-label={labels[action]}
              disabled={mode !== 'write'}
              onMouseDown={(event) => {
                event.preventDefault();
              }}
              onClick={() => {
                runAction(action);
              }}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] text-fg/80 transition-colors hover:bg-raised hover:text-fg hover:shadow-task disabled:pointer-events-none disabled:opacity-40"
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={2} aria-hidden="true" />
            </button>
          ))}

          <span aria-hidden="true" className="mx-1 h-4 w-px bg-line-2" />

          {BLOCK_ACTIONS.map(({ action, icon: Icon }) => (
            <button
              key={action}
              type="button"
              title={labels[action]}
              aria-label={labels[action]}
              disabled={mode !== 'write'}
              onMouseDown={(event) => {
                event.preventDefault();
              }}
              onClick={() => {
                runAction(action);
              }}
              className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-[8px] text-fg/80 transition-colors hover:bg-raised hover:text-fg hover:shadow-task disabled:pointer-events-none disabled:opacity-40"
            >
              <Icon className="h-3.5 w-3.5" strokeWidth={1.9} aria-hidden="true" />
            </button>
          ))}
        </div>

        <div
          role="tablist"
          aria-label={labels.preview}
          className="inline-flex items-center gap-0.5 rounded-pill bg-surface-3 p-0.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'write'}
            onClick={() => {
              setMode('write');
            }}
            className={cn(
              'inline-flex h-6 cursor-pointer items-center gap-1 rounded-pill px-2.5 text-micro font-bold transition-colors',
              mode === 'write' ? 'bg-raised text-fg shadow-task' : 'text-muted hover:text-fg',
            )}
          >
            <PencilLine className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
            {labels.write}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'preview'}
            onClick={() => {
              setMode('preview');
            }}
            className={cn(
              'inline-flex h-6 cursor-pointer items-center gap-1 rounded-pill px-2.5 text-micro font-bold transition-colors',
              mode === 'preview' ? 'bg-raised text-fg shadow-task' : 'text-muted hover:text-fg',
            )}
          >
            <Eye className="h-3 w-3" strokeWidth={2} aria-hidden="true" />
            {labels.preview}
          </button>
        </div>
      </div>

      {mode === 'write' ? (
        <textarea
          ref={textareaRef}
          id={id}
          rows={5}
          maxLength={maxLength}
          placeholder={placeholder}
          value={value}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          onKeyDown={handleKeyDown}
          className="block min-h-[7.5rem] w-full resize-y bg-transparent px-3.5 py-3 text-base font-medium leading-relaxed text-fg placeholder:text-muted outline-none sm:text-sm"
        />
      ) : (
        <div className="min-h-[7.5rem] px-3.5 py-3">
          <MarkdownPreview content={value} emptyText={labels.emptyPreview} />
        </div>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-line/80 bg-surface-2/40 px-3 py-1.5 text-micro font-medium text-muted">
        <span className="truncate">{labels.hint}</span>
        <span className={cn('shrink-0 tabular-nums', isNearLimit && 'font-bold text-warn')}>
          {value.length} / {maxLength}
        </span>
      </div>
    </div>
  );
};
