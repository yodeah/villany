import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findTrip, liveTerminals, measureInsulation, measureResistance, readMeter, settleProtection, solveHouse, withHouseSwitches } from '../src/workshop/circuit.js';
import { assessLevel, callFinished, faultKeys, houseCalls, repairFault, levelGroups, levelModeIds, levelStarter, meterHunts, meterLessons, nextLevel } from '../src/workshop/levels.js';
import { houseModes } from '../src/workshop/model.js';

const withParts = (mode,parts,wires) => {
  const board = levelStarter(mode);
  board.parts.push(...parts);
  board.next = Math.max(...board.parts.map(part => part.id))+1;
  board.wires.push(...wires);
  return board;
};

test('every level belongs to one group and has a name in both languages', () => {
  assert.equal(new Set(levelModeIds).size,levelModeIds.length);
  assert.deepEqual(levelGroups.slice(0,3).map(group => group.id),['beginner','intermediate','pro']);
  for (const mode of levelModeIds) {
    assert.ok(houseModes[mode]?.name.en && houseModes[mode].name.hu,mode);
  }
  assert.equal(nextLevel('two-lamp'),'rooms');
  assert.equal(nextLevel('hunt-switch'),'consumer-unit');
  assert.equal(nextLevel('call-storm'),null);
});

test('the kitchen fan passes with one switched loop', () => {
  const board = withParts('kitchen-fan',[{id:1,type:'switch',slot:8},{id:2,type:'fan',slot:12}],
    [['0:0','1:0'],['1:1','2:0'],['2:1','0:1']]);
  assert.deepEqual(assessLevel(board,'kitchen-fan'),{kind:'pass',tests:2});
  const placement = assessLevel(levelStarter('kitchen-fan'),'kitchen-fan');
  assert.equal(placement.kind,'placement');
  assert.deepEqual(placement.rows[0].items,[{type:'switch',have:0,need:1},{type:'fan',have:0,need:1}]);
});

test('the repair levels start broken and pass once fixed', () => {
  const bypass = levelStarter('bypass');
  assert.equal(assessLevel(bypass,'bypass').kind,'behavior');
  bypass.wires.pop();
  assert.equal(assessLevel(bypass,'bypass').kind,'pass');
  const dim = levelStarter('dim-repair');
  assert.equal(assessLevel(dim,'dim-repair').kind,'behavior');
  dim.wires = dim.wires.filter(([a,b]) => !(a === '2:1' && b === '3:0'));
  dim.wires.push(['2:1','0:1'],['0:0','3:0']);
  assert.equal(assessLevel(dim,'dim-repair').kind,'pass');
});

test('either kitchen switch may drive the lamp, but each load needs its own', () => {
  const parts = [{id:1,type:'switch',slot:8},{id:2,type:'switch',slot:9},{id:3,type:'lamp',slot:12},{id:4,type:'fan',slot:13}];
  const good = withParts('lamp-fan',parts,[['0:0','1:0'],['0:0','2:0'],['1:1','4:0'],['2:1','3:0'],['3:1','0:1'],['4:1','0:1']]);
  assert.deepEqual(assessLevel(good,'lamp-fan'),{kind:'pass',tests:4});
  const shared = withParts('lamp-fan',parts,[['0:0','1:0'],['1:1','3:0'],['1:1','4:0'],['3:1','0:1'],['4:1','0:1'],['0:0','2:0']]);
  assert.equal(assessLevel(shared,'lamp-fan').kind,'behavior');
});

test('an intermediate switch lets three switches control one corridor lamp', () => {
  const lamp = [{id:4,type:'lamp',slot:4}];
  // + → hall C; hall L1/L2 → intermediate 1/2; intermediate 3/4 → kitchen L1/L2; kitchen C → lamp → −.
  const good = withParts('corridor',lamp,[['0:0','1:0'],['1:1','2:0'],['1:2','2:1'],['2:2','3:1'],['2:3','3:2'],['3:0','4:0'],['4:1','0:1']]);
  assert.deepEqual(assessLevel(good,'corridor'),{kind:'pass',tests:8});
  const swapped = withParts('corridor',lamp,[['0:0','1:0'],['1:1','2:0'],['1:2','2:1'],['2:2','3:2'],['2:3','3:1'],['3:0','4:0'],['4:1','0:1']]);
  assert.equal(assessLevel(swapped,'corridor').kind,'pass');
  // Wiring both travellers into one side of the intermediate switch leaves it out of the circuit.
  const skipped = withParts('corridor',lamp,[['0:0','1:0'],['1:1','2:0'],['1:2','2:1'],['2:0','3:1'],['2:1','3:2'],['3:0','4:0'],['4:1','0:1']]);
  assert.equal(assessLevel(skipped,'corridor').kind,'behavior');
  const board = levelStarter('corridor');
  const crossed = withHouseSwitches(board,new Map([[2,true]]),true);
  assert.equal(crossed.parts.find(part => part.id === 2).closed,true);
});

test('two-way switches control the lamp from either end, wired either way round', () => {
  const lamp = [{id:3,type:'lamp',slot:4}];
  const straight = withParts('staircase',lamp,[['0:0','1:0'],['1:1','2:1'],['1:2','2:2'],['2:0','3:0'],['3:1','0:1']]);
  assert.deepEqual(assessLevel(straight,'staircase'),{kind:'pass',tests:4});
  const crossed = withParts('staircase',lamp,[['0:0','1:0'],['1:1','2:2'],['1:2','2:1'],['2:0','3:0'],['3:1','0:1']]);
  assert.equal(assessLevel(crossed,'staircase').kind,'pass');
  const oneWay = withParts('staircase',lamp,[['0:0','1:0'],['1:1','2:1'],['2:0','3:0'],['3:1','0:1']]);
  assert.equal(assessLevel(oneWay,'staircase').kind,'behavior');
  const flipped = solveHouse(withHouseSwitches(straight,new Map([[1,true]])));
  assert.equal(flipped.power.get(3),0);
  assert.equal(solveHouse(withHouseSwitches(straight,new Map([[1,true],[2,true]]))).power.get(3),3);
});

test('the master switch must cut both kitchen loads', () => {
  const parts = [{id:1,type:'switch',slot:1},{id:2,type:'switch',slot:8},{id:3,type:'switch',slot:9},{id:4,type:'lamp',slot:12},{id:5,type:'fan',slot:13}];
  const good = withParts('master',parts,[['0:0','1:0'],['1:1','2:0'],['1:1','3:0'],['2:1','4:0'],['3:1','5:0'],['4:1','0:1'],['5:1','0:1']]);
  assert.deepEqual(assessLevel(good,'master'),{kind:'pass',tests:8});
  const noMaster = withParts('master',parts,[['0:0','1:0'],['0:0','2:0'],['0:0','3:0'],['2:1','4:0'],['3:1','5:0'],['4:1','0:1'],['5:1','0:1']]);
  assert.equal(assessLevel(noMaster,'master').kind,'behavior');
  const short = withParts('master',parts,[['0:0','1:0'],['1:1','0:1']]);
  assert.equal(assessLevel(short,'master').kind,'short');
});

test('the meter reads volts with polarity, and resistance only with the supply off', () => {
  const board = levelStarter('meter-basics');
  assert.deepEqual(readMeter(board,['0:0','0:1'],'volt'),{mode:'volt',volts:6});
  assert.deepEqual(readMeter(board,['0:1','0:0'],'volt'),{mode:'volt',volts:-6});
  assert.deepEqual(readMeter(board,['2:0','2:1'],'ohm'),{mode:'ohm',live:true});
  const off = {...board,on:false};
  assert.equal(readMeter(off,['2:0','2:1'],'ohm').ohms,12);
  assert.equal(measureResistance(off,'1:0','1:1'),Infinity);
  assert.equal(measureResistance(withHouseSwitches(off,new Map([[1,true]])),'1:0','1:1'),0);
  assert.equal(readMeter(board,['0:0'],'volt'),null);
});

test('each meter lesson can be completed by measuring', () => {
  const run = (mode,steps) => {
    const done = new Set();
    for (const {board,probes,meter} of steps) {
      const m = {board,probes,reading:readMeter(board,probes,meter)};
      meterLessons[mode].tasks.forEach((task,i) => { if (task.check(m)) done.add(i); });
    }
    return done.size === meterLessons[mode].tasks.length;
  };
  const open = levelStarter('meter-basics'), shut = withHouseSwitches(open,new Map([[1,true]]));
  const off = {...open,on:false}, offShut = {...shut,on:false};
  assert.ok(run('meter-basics',[{board:open,probes:['0:0','0:1'],meter:'volt'},{board:open,probes:['0:1','0:0'],meter:'volt'},{board:shut,probes:['2:0','2:1'],meter:'volt'}]));
  assert.ok(run('meter-drops',[{board:open,probes:['1:0','1:1'],meter:'volt'},{board:open,probes:['2:0','2:1'],meter:'volt'},{board:shut,probes:['1:1','1:0'],meter:'volt'}]));
  assert.ok(run('meter-ohms',[{board:open,probes:['2:0','2:1'],meter:'ohm'},{board:off,probes:['2:0','2:1'],meter:'ohm'},
    {board:offShut,probes:['1:0','1:1'],meter:'ohm'},{board:off,probes:['1:0','1:1'],meter:'ohm'}]));
  assert.equal(run('meter-basics',[{board:open,probes:['2:0','2:1'],meter:'volt'}]),false);
});

test('each hunt hides one fault that measurements can reveal', () => {
  const lamp = levelStarter('hunt-lamp');
  assert.equal(solveHouse(lamp).power.get(2) ?? 0,0);
  assert.equal(readMeter(lamp,['2:0','2:1'],'volt').volts,6);
  const isolated = {...withHouseSwitches(lamp,new Map([[1,false]])),on:false};
  assert.equal(measureResistance(isolated,'2:0','2:1'),Infinity);

  const wire = levelStarter('hunt-wire');
  assert.deepEqual(wire.wires[4],['4:1','0:1']);
  assert.equal(readMeter(wire,['4:0','4:1'],'volt').volts,0);
  assert.equal(readMeter(wire,['4:1','0:1'],'volt').volts,6);

  const stuck = levelStarter('hunt-switch');
  assert.equal(stuck.parts.find(part => part.id === 3).closed,true);
  assert.equal(readMeter(stuck,['3:0','3:1'],'volt').volts,6);

  for (const [mode,board] of [['hunt-lamp',lamp],['hunt-wire',wire],['hunt-switch',stuck]]) {
    const [kind,id] = meterHunts[mode].answer.split(':');
    assert.deepEqual(board.faults,{[kind+'s']:[Number(id)]},mode);
    const repaired = {...board,faults:undefined};
    assert.equal(assessLevel(repaired,'rooms').kind,'pass',mode+' works once repaired');
  }
});

const flip = (board,id,closed) => {
  const part = board.parts.find(item => item.id === id);
  part.closed = closed;
  delete part.tripped;
  return settleProtection(board);
};

test('a breaker trips on a short circuit and on overload, and stays off until reset', () => {
  const board = {on:true,next:6,parts:[{id:0,type:'source',slot:0},{id:1,type:'breaker',slot:1,closed:true},
    {id:2,type:'lamp',slot:8},{id:3,type:'lamp',slot:9},{id:4,type:'lamp',slot:12},{id:5,type:'switch',slot:13,closed:false}],
    wires:[['0:0','1:0'],['1:1','2:0'],['1:1','3:0'],['2:1','0:1'],['3:1','0:1'],['1:1','5:0'],['5:1','4:0'],['4:1','0:1']]};
  assert.equal(findTrip(board),null);
  assert.deepEqual(flip(board,5,true),[{id:1,reason:'overload'}]);
  assert.equal(board.parts[1].tripped,true);
  assert.equal(solveHouse(board).power.get(2),0);
  board.wires.push(['1:1','0:1']);
  flip(board,5,false);
  assert.deepEqual(flip(board,1,true),[{id:1,reason:'short'}]);
});

test('the RCD trips only when current leaks to earth', () => {
  const board = levelStarter('call-leak');
  assert.equal(board.parts.find(part => part.id === 1).tripped,true);
  assert.deepEqual(flip(board,1,true),[{id:1,reason:'leak'}]);
  flip(board,6,false);
  assert.deepEqual(flip(board,1,true),[]);
  assert.deepEqual(flip(board,6,true),[{id:1,reason:'leak'}]);
  const off = {...board,on:false};
  assert.equal(measureInsulation(off,'7:0'),24);
  assert.equal(measureInsulation(off,'5:0'),Infinity);
  assert.deepEqual(readMeter(board,['7:0'],'ins'),{mode:'ins',live:true});
});

test('switching off a breaker isolates its circuit, but a light switch does not', () => {
  const board = levelStarter('call-switch');
  const live = liveTerminals(board);
  assert.ok(live.has('10:0') && live.has('5:1'));
  assert.ok(!live.has('11:0'),'nothing reaches the lamp past the burnt-out switch');
  const living = withHouseSwitches(board,new Map([[4,false]]));
  assert.ok(liveTerminals(living).has('5:0'),'an open light switch leaves the lamp live');
  const isolated = liveTerminals(withHouseSwitches(board,new Map([[2,false]])));
  assert.ok(!isolated.has('10:0') && !isolated.has('5:0') && !isolated.has('5:1'));
  assert.ok(isolated.has('6:0'),'the kitchen stays live on its own breaker');
  assert.equal(liveTerminals({...board,on:false}).size,0);
});

test('each house call starts with its fault and finishes once repaired with power restored', () => {
  const expected = {'call-switch':['part:10'],'call-short':['part:9'],'call-leak':['part:7'],'call-neutral':['wire:14'],'call-storm':['part:11','part:5']};
  for (const [mode,keys] of Object.entries(expected)) {
    const board = levelStarter(mode);
    assert.deepEqual(faultKeys(board.faults).sort(),[...keys].sort(),mode);
    assert.equal(houseCalls[mode].hints.length,3);
    assert.ok(houseModes[mode].goal.en && houseModes[mode].goal.hu && houseCalls[mode].done.hu);
    assert.equal(callFinished(board),false);
    assert.equal(repairFault(board,'part:1'),false);
    for (const key of keys) assert.equal(repairFault(board,key),true);
    for (const part of board.parts) if (part.tripped) flip(board,part.id,true);
    assert.equal(callFinished(board),true,mode);
    for (const part of board.parts) if (part.type === 'switch') flip(board,part.id,true);
    assert.equal(board.parts.some(part => part.tripped),false,mode+' holds with everything on');
    const result = solveHouse(board);
    for (const id of [5,7,9,11]) assert.ok(result.power.get(id) > 0,mode+' load '+id);
  }
});

test('the broken neutral leaves the kitchen neutral at full voltage', () => {
  const board = levelStarter('call-neutral');
  assert.equal(readMeter(board,['9:1','0:1'],'volt').volts,6);
  assert.equal(readMeter(board,['7:0','7:1'],'volt').volts,0);
});

test('the consumer unit level needs the RCD ahead of both breakers', () => {
  const base = levelStarter('consumer-unit');
  const parts = [{id:8,type:'rcd',slot:1},{id:9,type:'breaker',slot:4},{id:10,type:'breaker',slot:5}];
  const good = withParts('consumer-unit',parts,[['0:0','8:0'],['8:1','9:0'],['8:1','10:0'],['9:1','4:0'],['10:1','6:0']]);
  assert.deepEqual(assessLevel(good,'consumer-unit'),{kind:'pass',tests:32});
  const bypass = withParts('consumer-unit',parts,[['0:0','8:0'],['0:0','9:0'],['8:1','10:0'],['9:1','4:0'],['10:1','6:0']]);
  assert.equal(assessLevel(bypass,'consumer-unit').kind,'behavior');
  assert.equal(assessLevel(base,'consumer-unit').kind,'placement');
});
