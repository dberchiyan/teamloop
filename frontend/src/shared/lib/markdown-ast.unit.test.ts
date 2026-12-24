import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { parseInlineTokens, parseMarkdownBlocks } from './markdown-ast';
import { applyMarkdownFormatAction, continueListOnEnter } from './markdown-editor-ops';

void describe('markdown-ast and editor-ops', () => {
  void it('parses headings, lists, code fences, and drops unsafe javascript: links', () => {
    const blocks = parseMarkdownBlocks(
      '# Title\n\nCheck **bold** and [bad](javascript:alert(1)) plus [ok](https://osdb.io).\n\n- item 1\n- item 2',
    );
    assert.equal(blocks.length, 3);
    assert.equal(blocks[0]?.type, 'heading');
    assert.equal(blocks[1]?.type, 'paragraph');
    assert.equal(blocks[2]?.type, 'ul');

    const tokens = parseInlineTokens('[bad](javascript:alert(1)) [ok](https://osdb.io)');
    assert.deepEqual(tokens, [
      { type: 'text', text: 'bad' },
      { type: 'text', text: ' ' },
      { type: 'link', label: 'ok', href: 'https://osdb.io' },
    ]);
  });

  void it('wraps/unwraps bold text and continues ordered lists on Enter', () => {
    const wrapped = applyMarkdownFormatAction('bold', 'hello world', 6, 11);
    assert.equal(wrapped.value, 'hello **world**');

    const unwrapped = applyMarkdownFormatAction('bold', wrapped.value, wrapped.selectionStart, wrapped.selectionEnd);
    assert.equal(unwrapped.value, 'hello world');

    const continued = continueListOnEnter('1. First item', 13, 13);
    assert.equal(continued?.value, '1. First item\n2. ');
  });
});
