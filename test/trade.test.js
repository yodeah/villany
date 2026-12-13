import assert from 'node:assert/strict';
import { test } from 'node:test';
import { concepts, questionBank } from '../src/data.js';
import { restoreProgress, state } from '../src/state.js';
import { breakerZone, capacity, drillQuestion, dropFor, isCorrect, powerTriangle, rcdPass, rcdTrip, runUp } from '../src/trade/calc.js';
import { tradeModules, tradeOrder, tradeTiers } from '../src/trade/modules.js';
import { planCounts, plans } from '../src/trade/plans.js';
import { addDaily, levelInfo, localDay, moduleStatus, streak, tierDone, todayXp, weekXp } from '../src/trade/progress.js';

// A small seeded generator so drill runs are repeatable.
function seeded(seed) {
  return () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32;
}

test('every trade module sits in exactly one tier and has two concepts and eight questions', () => {
  assert.deepEqual([...tradeOrder].sort(),Object.keys(tradeModules).sort());
  assert.equal(new Set(tradeTiers.flatMap(tier => tier.modules)).size,tradeOrder.length);
  for (const id of tradeOrder) {
    const module = tradeModules[id];
    assert.equal(module.concepts.length,2,id);
    assert.equal(module.questions.length,8,id);
    assert.ok(module.questions.length - module.questions.filter(item => item.numeric).length >= 5,id);
  }
});

test('trade questions are registered for review with three options or a numeric answer, and a known concept', () => {
  const items = [...questionBank.values()].filter(item => item.module);
  assert.equal(items.length,tradeOrder.length*8);
  assert.ok(items.filter(item => item.numeric).length >= 10);
  for (const item of items) {
    assert.ok(item.prompt.en && item.prompt.hu && item.why.en && item.why.hu,item.id);
    if (item.numeric) {
      assert.ok(Number.isFinite(item.numeric.answer) && item.numeric.tolerance >= 0 && item.numeric.unit,item.id);
      assert.ok(isCorrect(item,String(item.numeric.answer).replace('.',',')),item.id);
    } else {
    assert.equal(item.options.en.length,3,item.id);
    assert.equal(item.options.hu.length,3,item.id);
    assert.ok(item.answer >= 0 && item.answer < 3,item.id);
    }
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
  restoreProgress({evidence:{},trade:{xp:120.4,labs:{ac:true},quiz:{ac:[0,1,2,3,4,5]},opened:'nope',best:{drill:80},days:['2026-12-11',5]}});
  assert.equal(state.trade.xp,120);
  assert.deepEqual(state.trade.days,['2026-12-11']);
  assert.equal(typeof state.trade.opened,'object');
  assert.equal(moduleStatus('ac').done,true);
  assert.equal(moduleStatus('motors').done,false);
  restoreProgress({evidence:{},trade:{xp:-5}});
  assert.equal(state.trade.xp,120);
});

test('numeric answers in the question bank match their worked examples', () => {
  const find = text => [...questionBank.values()].find(item => item.numeric && item.prompt.en.includes(text)).numeric.answer;
  assert.ok(Math.abs(find('30 m single-phase run')-dropFor(16,30,2.5)) < 0.01);
  assert.ok(Math.abs(find('20 m of 1.5 mm²')-dropFor(10,20,1.5)/230*100) < 0.01);
  assert.equal(find('C10 breaker. What is the highest'),230/100);
  assert.equal(find('Zs = 0.8'),230/0.8);
  assert.ok(Math.abs(find('phase voltage is 230 V')-Math.sqrt(3)*230) < 1);
  assert.equal(find('2 kW kettle'),2*0.25*30*70);
});

test('a module quiz passes with six of eight right', () => {
  restoreProgress({evidence:{},trade:{quiz:{ac:[0,1,2,3,4]}}});
  assert.equal(moduleStatus('ac').quiz,false);
  restoreProgress({evidence:{},trade:{quiz:{ac:[0,1,2,3,4,7]}}});
  assert.equal(moduleStatus('ac').quiz,true);
});

test('the lighting module counts intermediates and timer energy correctly', () => {
  const module = tradeModules.lighting;
  assert.equal(module.questions[0].options.en[module.questions[0].answer],String(5-2));
  const energy = module.questions.find(item => item.numeric?.unit === 'Wh').numeric.answer;
  assert.equal(energy,6*10*(40*3/60));
  assert.ok(tradeTiers.find(tier => tier.id === 'core').modules.includes('lighting'));
});

test('the star-delta run-up model is up to speed after about 3.5 s', () => {
  assert.ok(runUp(0) === 0 && runUp(2) < 0.9);
  assert.ok(runUp(3.5) >= 0.9);
});

test('the RCD tester applies the ½ ×, 1 × and 5 × IΔn rules', () => {
  const verdicts = device => [0.5,1,5].map(m => rcdPass(m,rcdTrip(device,m)));
  assert.deepEqual(verdicts('good'),[true,true,true]);
  assert.deepEqual(verdicts('slow'),[true,false,true]);
  assert.deepEqual(verdicts('touchy'),[false,true,true]);
  assert.deepEqual(verdicts('stuck'),[true,false,false]);
  assert.equal(rcdPass(1,300),true);
  assert.equal(rcdPass(5,41),false);
});

test('the power triangle gives P = S cos φ and three-phase P = √3 U I cos φ', () => {
  const heater = powerTriangle(230,10,0);
  assert.equal(heater.p,2300);
  assert.ok(Math.abs(heater.q) < 1e-9);
  const motor = powerTriangle(400,10,Math.acos(0.85)*180/Math.PI,true);
  assert.ok(Math.abs(motor.p-5889) < 1);
  assert.ok(Math.abs(motor.s**2-(motor.p**2+motor.q**2)) < 1e-6);
});

test('plan bills of materials come from the drawn symbols and the cable ticks', () => {
  assert.deepEqual(planCounts(plans[0]),{socket:8,lamp:4,switch:3,twoway:2,cores:3});
  assert.deepEqual(planCounts(plans[1]),{socket:11,lamp:6,switch:4,twoway:2,cores:3});
  for (const plan of plans) {
    for (const [,x,y] of plan.items) assert.ok(x >= 0 && x <= 320 && y >= 0 && y <= 220,plan.id);
    assert.equal(new Set(plan.items.map(([,x,y]) => x+','+y)).size,plan.items.length,plan.id);
  }
});

test('XP per day adds up, keeps 60 days and fills a seven-day week with zeros', () => {
  let daily = {};
  daily = addDaily(daily,'2026-12-12',10);
  daily = addDaily(daily,'2026-12-12',5.4);
  daily = addDaily(daily,'2026-12-13',20);
  assert.deepEqual(daily,{'2026-12-12':15,'2026-12-13':20});
  const now = new Date(2026,11,13,9);
  const week = weekXp(daily,now);
  assert.equal(week.length,7);
  assert.equal(week[0].day,'2026-12-07');
  assert.deepEqual(week.map(entry => entry.xp),[0,0,0,0,0,15,20]);
  assert.equal(todayXp(daily,now),20);
  let many = {};
  for (let i = 1; i <= 70; i++) many = addDaily(many,localDay(new Date(2026,0,i)),1);
  assert.equal(Object.keys(many).length,60);
  assert.equal(Object.keys(many)[0],localDay(new Date(2026,0,11)));
});

test('saved daily XP and goal are validated on restore', () => {
  restoreProgress({evidence:{},trade:{daily:{'2026-12-12':30,'bad':5,'2026-12-11':-1,'2026-12-10':'x'},goal:50}});
  assert.deepEqual(state.trade.daily,{'2026-12-12':30});
  assert.equal(state.trade.goal,50);
  restoreProgress({evidence:{},trade:{daily:[1,2],goal:7}});
  assert.equal(state.trade.goal,50);
  assert.equal(typeof state.trade.daily,'object');
});

test('a tier badge needs every module in the tier done', () => {
  const tier = tradeTiers.find(item => item.id === 'pro');
  const saved = {labs:state.trade.labs,quiz:state.trade.quiz};
  state.trade.labs = {}; state.trade.quiz = {};
  assert.equal(tierDone(tier),false);
  for (const id of tier.modules) {
    state.trade.labs[id] = true;
    state.trade.quiz[id] = tradeModules[id].questions.map((_,i) => i);
  }
  assert.equal(tierDone(tier),true);
  state.trade.labs = saved.labs; state.trade.quiz = saved.quiz;
});

test('the who-may-do-it sorter grades every task and has sources for each link', async () => {
  const { gradeRules, roles, ruleLinks, ruleTasks } = await import('../src/trade/rules.js');
  const ids = new Set(roles.map(role => role.id));
  assert.ok(ruleTasks.every(task => ids.has(task.role)));
  assert.ok(roles.every(role => ruleTasks.some(task => task.role === role.id)));
  assert.deepEqual(gradeRules({}),{right:0,total:ruleTasks.length,done:false});
  const all = Object.fromEntries(ruleTasks.map(task => [task.id,task.role]));
  assert.equal(gradeRules(all).done,true);
  assert.ok(Object.values(ruleLinks).every(link => /^https:\/\//.test(link.href) && link.label.en && link.label.hu));
});
