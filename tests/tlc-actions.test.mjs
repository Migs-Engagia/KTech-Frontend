import test from 'node:test';
import assert from 'node:assert/strict';
import { actionPayload, changedKilos, TLC_ACTIONS } from '../src/utils/tlcActions.js';

test('four actions have the required order and units', () => {
  assert.deepEqual(TLC_ACTIONS.map(x => x[1]), ['Set Date of Visit','Recruitment Status','Bags Purchase (in kilos)','Tag as Duplicate']);
});
test('monthly patch preserves blank and zero and never converts kilos', () => {
  assert.deepEqual(changedKilos({1:'12.5',2:'',3:'0',4:'7'}, {4:{kilos:7}}), {1:'12.5',3:'0'});
  for (const value of ['-1','NaN','1e2','Infinity']) assert.throws(() => changedKilos({1:value},{}));
  assert.throws(() => changedKilos({1:''},{}));
});
test('payloads include only action-specific fields and the selected year', () => {
  assert.deepEqual(actionPayload('visit-date',{date:'2027-01-01',status:2},{}),{date:'2027-01-01'});
  assert.deepEqual(actionPayload('recruitment',{status:1,remarks:' Follow up ',date:'2027-01-01'},{}),{status:1,remarks:'Follow up'});
  assert.throws(() => actionPayload('recruitment',{status:2,date:'2027-01-01'},{}));
  assert.deepEqual(actionPayload('bags-purchase',{months:{1:'12.5'}},{year:2027,months:{}}),{year:2027,months:{1:'12.5'}});
  assert.throws(() => actionPayload('duplicate',{remarks:' '},{}));
});
