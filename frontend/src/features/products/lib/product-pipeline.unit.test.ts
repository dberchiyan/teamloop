import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { TASK_STATUSES } from '@teamloop/contracts';

import { buildProductPipeline, formatCompactCount } from './product-pipeline';

void describe('formatCompactCount', () => {
  void it('keeps counts under 1000 exact and compacts thousands cleanly without overflow', () => {
    assert.equal(formatCompactCount(0), '0');
    assert.equal(formatCompactCount(9), '9');
    assert.equal(formatCompactCount(428), '428');
    assert.equal(formatCompactCount(999), '999');
    assert.equal(formatCompactCount(1000), '1k');
    assert.equal(formatCompactCount(1240), '1.2k');
    assert.equal(formatCompactCount(9950), '10k');
    assert.equal(formatCompactCount(14_600), '15k');
    assert.equal(formatCompactCount(100_000), '100k');
    assert.equal(formatCompactCount(999_600), '1M');
    assert.equal(formatCompactCount(1_250_000), '1.3M');
    assert.equal(formatCompactCount(-5), '0');
  });
});

void describe('buildProductPipeline', () => {
  void it('handles empty products with zero tasks', () => {
    const result = buildProductPipeline({
      backlog: 0,
      todo: 0,
      inProgress: 0,
      inReview: 0,
      done: 0,
      total: 0,
    });

    assert.equal(result.total, 0);
    assert.equal(result.open, 0);
    assert.equal(result.done, 0);
    assert.equal(result.completionPercent, 0);
    assert.equal(result.segments.length, 5);
    assert.equal(
      result.segments.every((seg) => seg.count === 0 && seg.percent === 0 && !seg.isSubOnePercent),
      true,
    );
  });

  void it('orders segments progress-forward and flags sub-1% non-zero stages at high task scale', () => {
    const result = buildProductPipeline({
      backlog: 340,
      todo: 110,
      inProgress: 28,
      inReview: 1,
      done: 21,
      total: 500,
    });

    assert.equal(result.total, 500);
    assert.equal(result.open, 479);
    assert.equal(result.done, 21);
    assert.equal(result.completionPercent, 4);
    assert.deepEqual(
      result.segments.map((seg) => seg.status),
      [
        TASK_STATUSES.DONE,
        TASK_STATUSES.IN_REVIEW,
        TASK_STATUSES.IN_PROGRESS,
        TASK_STATUSES.TODO,
        TASK_STATUSES.BACKLOG,
      ],
    );

    const reviewSeg = result.segments.find((seg) => seg.status === TASK_STATUSES.IN_REVIEW);
    assert.ok(reviewSeg);
    assert.equal(reviewSeg.count, 1);
    assert.equal(reviewSeg.percent, 0);
    assert.equal(reviewSeg.isSubOnePercent, true);

    const backlogSeg = result.segments.find((seg) => seg.status === TASK_STATUSES.BACKLOG);
    assert.ok(backlogSeg);
    assert.equal(backlogSeg.percent, 68);
    assert.equal(backlogSeg.isSubOnePercent, false);
  });
});
