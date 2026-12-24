const HEADING_LEVEL_1 = 1;
const HEADING_LEVEL_2 = 2;
const HEADING_LEVEL_3 = 3;

export type HeadingLevel = typeof HEADING_LEVEL_1 | typeof HEADING_LEVEL_2 | typeof HEADING_LEVEL_3;

export type InlineToken =
  | { readonly type: 'text'; readonly text: string }
  | { readonly type: 'bold'; readonly children: readonly InlineToken[] }
  | { readonly type: 'italic'; readonly children: readonly InlineToken[] }
  | { readonly type: 'strike'; readonly children: readonly InlineToken[] }
  | { readonly type: 'code'; readonly text: string }
  | { readonly type: 'link'; readonly label: string; readonly href: string };

export type MarkdownBlock =
  | { readonly type: 'heading'; readonly level: HeadingLevel; readonly children: readonly InlineToken[] }
  | { readonly type: 'paragraph'; readonly children: readonly InlineToken[] }
  | { readonly type: 'ul'; readonly items: readonly (readonly InlineToken[])[] }
  | { readonly type: 'ol'; readonly items: readonly (readonly InlineToken[])[] }
  | { readonly type: 'quote'; readonly lines: readonly (readonly InlineToken[])[] }
  | { readonly type: 'code'; readonly lang: string; readonly code: string }
  | { readonly type: 'hr' };

const MAX_INLINE_DEPTH = 4;
const ZERO = 0;

const SAFE_URL_RE = /^https?:\/\/[^\s]+$/i;
const INLINE_TOKEN_RE =
  /(`[^`\n]+`|\*\*[^*\n]+?\*\*|~~[^~\n]+?~~|\*[^*\n]+?\*|\[([^\]\n]+)\]\(((?:[^()\s\n]|\([^()\s\n]*\))+)\))/;

const isSafeHref = (href: string): boolean => SAFE_URL_RE.test(href.trim());

/** FSEC-1: Pure inline Markdown tokenizer producing safe React-renderable AST nodes. */
export const parseInlineTokens = (input: string, depth = ZERO): readonly InlineToken[] => {
  if (depth >= MAX_INLINE_DEPTH || input.length === ZERO) {
    return input.length > ZERO ? [{ type: 'text', text: input }] : [];
  }

  const tokens: InlineToken[] = [];
  let rest = input;

  while (rest.length > ZERO) {
    const match = INLINE_TOKEN_RE.exec(rest);
    if (!match) {
      tokens.push({ type: 'text', text: rest });
      break;
    }

    const matchIndex = match.index;
    if (matchIndex > ZERO) {
      tokens.push({ type: 'text', text: rest.slice(ZERO, matchIndex) });
    }

    const full = match[ZERO];
    if (full.startsWith('`')) {
      tokens.push({ type: 'code', text: full.slice(HEADING_LEVEL_1, -HEADING_LEVEL_1) });
    } else if (full.startsWith('**')) {
      tokens.push({
        type: 'bold',
        children: parseInlineTokens(full.slice(HEADING_LEVEL_2, -HEADING_LEVEL_2), depth + HEADING_LEVEL_1),
      });
    } else if (full.startsWith('~~')) {
      tokens.push({
        type: 'strike',
        children: parseInlineTokens(full.slice(HEADING_LEVEL_2, -HEADING_LEVEL_2), depth + HEADING_LEVEL_1),
      });
    } else if (full.startsWith('*')) {
      tokens.push({
        type: 'italic',
        children: parseInlineTokens(full.slice(HEADING_LEVEL_1, -HEADING_LEVEL_1), depth + HEADING_LEVEL_1),
      });
    } else if (full.startsWith('[')) {
      const label = match[HEADING_LEVEL_2] ?? '';
      const href = (match[HEADING_LEVEL_3] ?? '').trim();
      if (isSafeHref(href)) {
        tokens.push({ type: 'link', label, href });
      } else {
        tokens.push({ type: 'text', text: label });
      }
    }

    rest = rest.slice(matchIndex + full.length);
  }

  return tokens;
};

/** FSEC-1: Pure block Markdown parser supporting headings, lists, quotes, code fences, and inline styles. */
export const parseMarkdownBlocks = (source: string): readonly MarkdownBlock[] => {
  const lines = source.replace(/\r\n?/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let i = ZERO;

  while (i < lines.length) {
    const line = lines[i] ?? '';
    const trimmed = line.trim();

    if (trimmed.length === ZERO) {
      i += HEADING_LEVEL_1;
      continue;
    }

    if (trimmed.startsWith('```')) {
      const lang = trimmed.slice(HEADING_LEVEL_3).trim();
      const codeLines: string[] = [];
      i += HEADING_LEVEL_1;
      while (i < lines.length && !(lines[i] ?? '').trim().startsWith('```')) {
        codeLines.push(lines[i] ?? '');
        i += HEADING_LEVEL_1;
      }
      if (i < lines.length) {
        i += HEADING_LEVEL_1;
      }
      blocks.push({ type: 'code', lang, code: codeLines.join('\n') });
      continue;
    }

    if (/^([-*_])\1{2,}$/.test(trimmed)) {
      blocks.push({ type: 'hr' });
      i += HEADING_LEVEL_1;
      continue;
    }

    const headingMatch = /^(#{1,3})\s+(.+)$/.exec(trimmed);
    if (headingMatch) {
      const hashes = (headingMatch[HEADING_LEVEL_1] ?? '#').length;
      const level =
        hashes === HEADING_LEVEL_1 ? HEADING_LEVEL_1 : hashes === HEADING_LEVEL_2 ? HEADING_LEVEL_2 : HEADING_LEVEL_3;
      blocks.push({ type: 'heading', level, children: parseInlineTokens(headingMatch[HEADING_LEVEL_2] ?? '') });
      i += HEADING_LEVEL_1;
      continue;
    }

    if (/^>\s?/.test(trimmed)) {
      const quoteLines: (readonly InlineToken[])[] = [];
      while (i < lines.length && /^>\s?/.test((lines[i] ?? '').trim())) {
        const content = (lines[i] ?? '').trim().replace(/^>\s?/, '');
        quoteLines.push(parseInlineTokens(content));
        i += HEADING_LEVEL_1;
      }
      blocks.push({ type: 'quote', lines: quoteLines });
      continue;
    }

    if (/^[-*+]\s+/.test(trimmed)) {
      const items: (readonly InlineToken[])[] = [];
      while (i < lines.length && /^[-*+]\s+/.test((lines[i] ?? '').trim())) {
        items.push(parseInlineTokens((lines[i] ?? '').trim().replace(/^[-*+]\s+/, '')));
        i += HEADING_LEVEL_1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    if (/^\d+\.\s+/.test(trimmed)) {
      const items: (readonly InlineToken[])[] = [];
      while (i < lines.length && /^\d+\.\s+/.test((lines[i] ?? '').trim())) {
        items.push(parseInlineTokens((lines[i] ?? '').trim().replace(/^\d+\.\s+/, '')));
        i += HEADING_LEVEL_1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    const paragraphLines: string[] = [];
    while (i < lines.length) {
      const nextLine = lines[i] ?? '';
      const nextTrimmed = nextLine.trim();
      if (
        nextTrimmed.length === ZERO ||
        nextTrimmed.startsWith('```') ||
        /^#{1,3}\s+/.test(nextTrimmed) ||
        /^>\s?/.test(nextTrimmed) ||
        /^[-*+]\s+/.test(nextTrimmed) ||
        /^\d+\.\s+/.test(nextTrimmed) ||
        /^([-*_])\1{2,}$/.test(nextTrimmed)
      ) {
        break;
      }
      paragraphLines.push(nextLine);
      i += HEADING_LEVEL_1;
    }
    blocks.push({ type: 'paragraph', children: parseInlineTokens(paragraphLines.join(' ')) });
  }

  return blocks;
};
