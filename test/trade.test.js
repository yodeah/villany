import assert from 'node:assert/strict';
import { test } from 'node:test';
import { concepts, questionBank } from '../src/data.js';
import { restoreProgress, state } from '../src/state.js';
import { breakerZone, capacity, drillQuestion, dropFor } from '../src/trade/calc.js';
import { tradeModules, tradeOrder, tradeTiers } from '../src/trade/modules.js';
import { levelInfo, localDay, moduleStatus, streak } from '../src/trade/progress.js';

// A small seeded generator so drill runs are repeatable.
function seeded(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

test('every trade module sits in exactly one tier and has two concepts and three questions', () => {
  assert.deepEqual([...tradeOrder].sort(),Object.keys(tradeModules).sort());
  assert.equal(new Set(tradeTiers.flatMap(tier => tier.modules)).size,tradeOrder.length);
  for (const id of tradeOrder) {
    const module = tradeModules[id];
    assert.equal(module.concepts.length,2,id);
    assert.equal(module.questions.length,3,id);
  }
});

test('trade questions are registered for review with three options and a known concept', () => {
  const items = [...questionBank.values()].filter(item => item.module);
  assert.equal(items.length,tradeOrder.length*3);
  for (const item of items) {
    assert.equal(item.options.en.length,3,item.id);
    assert.equal(item.options.hu.length,3,item.id);
    assert.ok(item.answer >= 0 && item.answer < 3,item.id);
    const concept = concepts.get(item.concept);
    assert.ok(concept,item.id);
    assert.equal(concept.page,'trade-'+item.module);
  }
});

test('drill questions always offer three different choices including the answer', () => {
  const random = seeded(7);
  for (let i = 0; i < 2000; i++) {
    const question = drillQuestion(random);
    assert.equal(question.options.length,3,question.prompt);
    assert.equal(new Set(question.options).size,3,question.prompt+' '+question.options);
    assert.ok(question.options.includes(question.answer),question.prompt);
  }
});

test('voltage drop follows 2 × L × I × ρ ÷ A for copper', () => {
  assert.ok(Math.abs(dropFor(10,45,1.5)-10.68) < 0.01);
  assert.ok(Math.abs(dropFor(10,45,2.5)/230*100-2.79) < 0.01);
  assert.ok(dropFor(16,40,4) < dropFor(16,40,2.5));
  assert.ok(capacity[2.5] > 20 && capacity[1.5] < 20);
});

test('breaker zones match the B, C and D instant-trip ranges', () => {
  assert.equal(breakerZone(1,'B'),'none');
  assert.equal(breakerZone(1.3,'B'),'slow');
  assert.equal(breakerZone(2.5,'B'),'thermal');
  assert.equal(breakerZone(4,'B'),'grey');
  assert.equal(breakerZone(5,'B'),'instant');
  assert.equal(breakerZone(5,'C'),'grey');
  assert.equal(breakerZone(10,'C'),'instant');
  assert.equal(breakerZone(15,'D'),'grey');
});

test('a streak counts consecutive days ending today or yesterday', () => {
  const now = new Date(2026,11,12,9);
  const day = offset => localDay(new Date(2026,11,12+offset));
  assert.equal(streak([],now),0);
  assert.equal(streak([day(0),day(-1),day(-2)],now),3);
  assert.equal(streak([day(-1),day(-2)],now),2);
  assert.equal(streak([day(-2),day(-3)],now),0);
  assert.equal(streak([day(0),day(-2)],now),1);
});

test('levels rise with XP and the top level has no next step', () => {
  assert.equal(levelInfo(0).index,0);
  assert.equal(levelInfo(100).index,1);
  assert.equal(levelInfo(99999).next,null);
});

test('saved trade progress is restored and bad values are dropped', () => {
  restoreProgress({evidence:{},trade:{xp:120.4,labs:{ac:true},quiz:{ac:[0,1,2]},opened:'nope',best:{drill:80},days:['2026-12-11',5]}});
  assert.equal(state.trade.xp,120);
  assert.deepEqual(state.trade.days,['2026-12-11']);
  assert.equal(typeof state.trade.opened,'object');
  assert.equal(moduleStatus('ac').done,true);
  assert.equal(moduleStatus('motors').done,false);
  restoreProgress({evidence:{},trade:{xp:-5}});
  assert.equal(state.trade.xp,120);
});
