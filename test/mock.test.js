import assert from 'node:assert/strict';
import { test } from 'node:test';
import { questionBank } from '../src/data.js';
import { restoreProgress, state } from '../src/state.js';
import { tradeOrder } from '../src/trade/modules.js';
import { buildMock, isCorrect, mockSize, scoreMock, validMock } from '../src/trade/mock.js';

function seeded(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

test('a mock has 20 different trade questions and covers every module', () => {
  for (let seed = 1; seed < 30; seed++) {
    const ids = buildMock(seeded(seed));
    assert.equal(ids.length,mockSize);
    assert.equal(new Set(ids).size,mockSize);
    const modules = new Set(ids.map(id => questionBank.get(id).module));
    assert.deepEqual([...modules].sort(),[...tradeOrder].sort());
  }
});

test('scoring counts right answers per module and lists weak modules', () => {
  const ids = buildMock(seeded(3));
  const answers = {};
  ids.forEach((id,i) => {
    const item = questionBank.get(id);
    if (item.module !== 'earthing') answers[id] = item.numeric ? String(item.numeric.answer) : item.answer;
    else if (i % 2) answers[id] = (item.answer+1) % 3;
  });
  const result = scoreMock(ids,answers);
  const earthing = ids.filter(id => questionBank.get(id).module === 'earthing').length;
  assert.equal(result.right,mockSize-earthing);
  assert.equal(result.byModule.earthing.right,0);
  assert.deepEqual(result.weak,['earthing']);
  assert.equal(result.passed,result.right/mockSize >= 0.7);
});

test('numeric answers accept a comma and a tolerance', () => {
  const item = {numeric:{answer:2.875,tolerance:0.05,unit:'Ω'}};
  assert.ok(isCorrect(item,'2,9'));
  assert.ok(isCorrect(item,' 2.85 '));
  assert.ok(!isCorrect(item,'3'));
  assert.ok(!isCorrect(item,''));
  assert.ok(!isCorrect({answer:0},undefined));
  assert.ok(isCorrect({answer:0},0));
});

test('a saved mock survives a reload only if its questions still exist', () => {
  const ids = buildMock(seeded(9));
  restoreProgress({evidence:{},trade:{mock:{ids,answers:{[ids[0]]:1},started:1000,index:4,finished:null}}});
  assert.deepEqual(state.trade.mock.ids,ids);
  assert.equal(state.trade.mock.index,4);
  restoreProgress({evidence:{},trade:{mock:{ids:['nope:1'],answers:{},started:1000}}});
  assert.equal(state.trade.mock,null);
  assert.equal(validMock({ids,started:'x'}),null);
});
