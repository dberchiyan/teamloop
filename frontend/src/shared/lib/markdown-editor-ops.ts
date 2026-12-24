export interface EditSelectionResult {
  readonly value: string;
  readonly selectionStart: number;
  readonly selectionEnd: number;
}

export type MarkdownFormatAction =
  | 'bold'
  | 'italic'
  | 'strike'
  | 'inlineCode'
  | 'heading'
  | 'bulletList'
  | 'numberedList'
  | 'quote'
  | 'codeBlock'
  | 'link';

const DEFAULT_LINK_PLACEHOLDER = 'https://';
const LINK_OFFSET_BRACKETS = 2;
const STEP_ONE = 1;
const GROUP_TWO = 2;
const GROUP_THREE = 3;
const ZERO = 0;

/** Wrap or unwrap the active textarea selection with symmetric Markdown delimiters. */
export const wrapSelection = (
  value: string,
  start: number,
  end: number,
  marker: string,
  placeholder: string,
): EditSelectionResult => {
  const selected = value.slice(start, end);
  const before = value.slice(ZERO, start);
  const after = value.slice(end);
  const len = marker.length;

  if (selected.length > ZERO && before.endsWith(marker) && after.startsWith(marker)) {
    const nextValue = `${before.slice(ZERO, -len)}${selected}${after.slice(len)}`;
    return { value: nextValue, selectionStart: start - len, selectionEnd: end - len };
  }

  const content = selected.length > ZERO ? selected : placeholder;
  const nextValue = `${before}${marker}${content}${marker}${after}`;
  return {
    value: nextValue,
    selectionStart: start + len,
    selectionEnd: start + len + content.length,
  };
};

/** Toggle a line-start Markdown prefix across selected lines. */
export const toggleLinePrefix = (
  value: string,
  start: number,
  end: number,
  prefix: string,
  isNumbered = false,
): EditSelectionResult => {
  const lineStart = value.lastIndexOf('\n', Math.max(ZERO, start - STEP_ONE)) + STEP_ONE;
  const nextNewline = value.indexOf('\n', end);
  const lineEnd = nextNewline === -STEP_ONE ? value.length : nextNewline;
  const block = value.slice(lineStart, lineEnd);
  const lines = block.split('\n');

  const allPrefixed = lines.every((line) => (isNumbered ? /^\d+\.\s/.test(line) : line.startsWith(prefix)));

  const updatedLines = lines.map((line, idx) => {
    if (allPrefixed) {
      return isNumbered ? line.replace(/^\d+\.\s/, '') : line.slice(prefix.length);
    }
    const nextPrefix = isNumbered ? `${idx + STEP_ONE}. ` : prefix;
    return `${nextPrefix}${line}`;
  });

  const replacement = updatedLines.join('\n');
  const nextValue = `${value.slice(ZERO, lineStart)}${replacement}${value.slice(lineEnd)}`;
  return {
    value: nextValue,
    selectionStart: lineStart,
    selectionEnd: lineStart + replacement.length,
  };
};

/** Insert a fenced code block around the active selection. */
export const insertCodeBlock = (
  value: string,
  start: number,
  end: number,
  placeholder: string,
): EditSelectionResult => {
  const selected = value.slice(start, end) || placeholder;
  const before = value.slice(ZERO, start);
  const after = value.slice(end);
  const needsLeadingBreak = before.length > ZERO && !before.endsWith('\n') ? '\n' : '';
  const needsTrailingBreak = after.length > ZERO && !after.startsWith('\n') ? '\n' : '';
  const openFence = `${needsLeadingBreak}\`\`\`\n`;
  const closeFence = `\n\`\`\`${needsTrailingBreak}`;
  const nextValue = `${before}${openFence}${selected}${closeFence}${after}`;
  const contentStart = before.length + openFence.length;
  return {
    value: nextValue,
    selectionStart: contentStart,
    selectionEnd: contentStart + selected.length,
  };
};

/** Insert a Markdown link `[label](https://)` and highlight the URL slot for immediate typing. */
export const insertLink = (
  value: string,
  start: number,
  end: number,
  placeholderLabel: string,
): EditSelectionResult => {
  const selected = value.slice(start, end) || placeholderLabel;
  const before = value.slice(ZERO, start);
  const after = value.slice(end);
  const inserted = `[${selected}](${DEFAULT_LINK_PLACEHOLDER})`;
  const urlStart = before.length + selected.length + LINK_OFFSET_BRACKETS + STEP_ONE;
  return {
    value: `${before}${inserted}${after}`,
    selectionStart: urlStart,
    selectionEnd: urlStart + DEFAULT_LINK_PLACEHOLDER.length,
  };
};

/** Smart Enter continuation for bullet and ordered lists. */
export const continueListOnEnter = (value: string, start: number, end: number): EditSelectionResult | null => {
  if (start !== end) {
    return null;
  }
  const lineStart = value.lastIndexOf('\n', Math.max(ZERO, start - STEP_ONE)) + STEP_ONE;
  const currentLine = value.slice(lineStart, start);

  const bulletMatch = /^(\s*)([-*+])\s(.*)$/.exec(currentLine);
  if (bulletMatch) {
    const indent = bulletMatch[STEP_ONE] ?? '';
    const bullet = bulletMatch[GROUP_TWO] ?? '-';
    const content = bulletMatch[GROUP_THREE] ?? '';
    if (content.trim().length === ZERO) {
      return {
        value: `${value.slice(ZERO, lineStart)}${value.slice(start)}`,
        selectionStart: lineStart,
        selectionEnd: lineStart,
      };
    }
    const insertion = `\n${indent}${bullet} `;
    const cursor = start + insertion.length;
    return {
      value: `${value.slice(ZERO, start)}${insertion}${value.slice(end)}`,
      selectionStart: cursor,
      selectionEnd: cursor,
    };
  }

  const orderedMatch = /^(\s*)(\d+)\.\s(.*)$/.exec(currentLine);
  if (orderedMatch) {
    const indent = orderedMatch[STEP_ONE] ?? '';
    const num = Number(orderedMatch[GROUP_TWO] ?? '1');
    const content = orderedMatch[GROUP_THREE] ?? '';
    if (content.trim().length === ZERO) {
      return {
        value: `${value.slice(ZERO, lineStart)}${value.slice(start)}`,
        selectionStart: lineStart,
        selectionEnd: lineStart,
      };
    }
    const insertion = `\n${indent}${num + STEP_ONE}. `;
    const cursor = start + insertion.length;
    return {
      value: `${value.slice(ZERO, start)}${insertion}${value.slice(end)}`,
      selectionStart: cursor,
      selectionEnd: cursor,
    };
  }

  return null;
};

/** Apply a toolbar Markdown formatting action to the active selection range. */
export const applyMarkdownFormatAction = (
  action: MarkdownFormatAction,
  value: string,
  start: number,
  end: number,
): EditSelectionResult => {
  switch (action) {
    case 'bold':
      return wrapSelection(value, start, end, '**', 'bold text');
    case 'italic':
      return wrapSelection(value, start, end, '*', 'italic text');
    case 'strike':
      return wrapSelection(value, start, end, '~~', 'strikethrough');
    case 'inlineCode':
      return wrapSelection(value, start, end, '`', 'code');
    case 'heading':
      return toggleLinePrefix(value, start, end, '### ');
    case 'bulletList':
      return toggleLinePrefix(value, start, end, '- ');
    case 'numberedList':
      return toggleLinePrefix(value, start, end, '1. ', true);
    case 'quote':
      return toggleLinePrefix(value, start, end, '> ');
    case 'codeBlock':
      return insertCodeBlock(value, start, end, 'code snippet');
    case 'link':
      return insertLink(value, start, end, 'link label');
  }
};
