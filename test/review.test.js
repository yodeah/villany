import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { questionBank } from '../src/data.js';
import { recordAnswer, state } from '../src/state.js';

const day = 86400000;
const now = Date.UTC(2026,0,1);
const item = [...questionBank.values()][0];

beforeEach(() => { state.evidence = {}; });

test('a first correct answer schedules the question for the next day', () => {
  recordAnswer(item,true,false,now);
  assert.deepEqual(state.evidence[item.id],{attempts:1,recalled:true,needs:false,streak:1,due:now+day});
});

test('answering again before the due date keeps the schedule', () => {
  recordAnswer(item,true,false,now);
  recordAnswer(item,true,false,now+day/2);
  assert.equal(state.evidence[item.id].streak,1);
  assert.equal(state.evidence[item.id].due,now+day);
  assert.equal(state.evidence[item.id].attempts,2);
});

test('recall on each due date steps through 1, 3, 7, 14 and 30 days and then stays at 30', () => {
  let time = now;
  const gaps = [];
  for (let i = 0; i < 6; i++) {
    recordAnswer(item,true,false,time);
    gaps.push((state.evidence[item.id].due - time) / day);
    time = state.evidence[item.id].due;
  }
  assert.deepEqual(gaps,[1,3,7,14,30,30]);
});

test('a miss or a hinted answer resets the streak and makes the question due now', () => {
  recordAnswer(item,true,false,now);
  recordAnswer(item,false,false,now+2*day);
  assert.deepEqual(state.evidence[item.id],{attempts:2,recalled:false,needs:true,streak:0,due:now+2*day});
  recordAnswer(item,true,true,now+3*day);
  assert.equal(state.evidence[item.id].needs,true);
  assert.equal(state.evidence[item.id].due,now+3*day);
  recordAnswer(item,true,false,now+3*day);
  assert.equal(state.evidence[item.id].streak,1);
  assert.equal(state.evidence[item.id].due,now+4*day);
});

test('workshop review questions are in the bank with both languages and three options', () => {
  const items = [...questionBank.values()].filter(entry => entry.id.startsWith('workshop-review:'));
  assert.equal(items.length,5);
  for (const entry of items) {
    assert.ok(entry.concept);
    assert.equal(entry.options.en.length,3);
    assert.equal(entry.options.hu.length,3);
    assert.ok(entry.prompt.hu && entry.why.hu);
  }
});
