import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { diffPositionUpdates, reorderColumnIds } from './task.position.js';

void describe('task.position', () => {
  void it('moves an existing task earlier in the same column', () => {
    assert.deepEqual(reorderColumnIds(['a', 'b', 'c'], 'c', 0), ['c', 'a', 'b']);
  });

  void it('inserts a task from another column and clamps out-of-range indices', () => {
    assert.deepEqual(reorderColumnIds(['a', 'b'], 'x', 99), ['a', 'b', 'x']);
    assert.deepEqual(reorderColumnIds(['a', 'b'], 'x', -5), ['x', 'a', 'b']);
  });

  void it('returns only changed positions when diffing column order', () => {
    const current = new Map<string, number>([
      ['a', 0],
      ['b', 1],
      ['c', 2],
    ]);
    assert.deepEqual(diffPositionUpdates(current, ['a', 'c', 'b']), [
      { id: 'c', position: 1 },
      { id: 'b', position: 2 },
    ]);
  });
});
