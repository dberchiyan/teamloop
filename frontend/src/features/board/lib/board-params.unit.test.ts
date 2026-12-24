import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { buildBoardSearchParams, parseBoardSearchParams } from './board-params';

void describe('board-params', () => {
  void it('falls back safely on invalid URL parameters via Zod catch defaults', () => {
    const parsed = parseBoardSearchParams(new URLSearchParams('view=invalid&type=epic&priority=critical'));
    assert.deepEqual(parsed, {
      view: 'board',
      q: '',
      type: 'all',
      priority: 'all',
      assignee: 'all',
      story: 'all',
    });
  });

  void it('round-trips non-default board filter state cleanly', () => {
    const input = {
      view: 'list' as const,
      q: 'handoff',
      type: 'story' as const,
      priority: 'urgent' as const,
      assignee: 'unassigned',
      story: 'story-123',
    };
    const serialized = buildBoardSearchParams(input);
    assert.deepEqual(parseBoardSearchParams(serialized), input);
    assert.equal(buildBoardSearchParams(parseBoardSearchParams(new URLSearchParams())).toString(), '');
  });
});
