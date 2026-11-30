import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatCommentCount } from '../src/app/shared/formatCommentCount.ts';

test('formats singular and plural comment counts', () => {
    assert.equal(formatCommentCount(1), '1 comment');
    assert.equal(formatCommentCount(20), '20 comments');
});

test('shows discuss when there is no positive count', () => {
    for (const count of [0, -1, NaN]) assert.equal(formatCommentCount(count), 'discuss');
});
