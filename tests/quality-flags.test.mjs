import test from 'node:test';
import assert from 'node:assert/strict';
import { qualityFlagLabel } from '../src/utils/qualityFlags.js';
test('business flags distinguish No from unavailable historical qualification', () => {
  assert.equal(qualityFlagLabel(true), 'Y');
  assert.equal(qualityFlagLabel(false), 'N');
  for (const unknown of [null, undefined, '', 0]) assert.equal(qualityFlagLabel(unknown), '—');
});
