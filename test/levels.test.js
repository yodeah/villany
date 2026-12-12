import assert from 'node:assert/strict';
import { test } from 'node:test';
import { measureResistance, readMeter, solveHouse, withHouseSwitches } from '../src/workshop/circuit.js';
import { assessLevel, levelGroups, levelModeIds, levelStarter, meterHunts, meterLessons, nextLevel } from '../src/workshop/levels.js';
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
  assert.equal(nextLevel('hunt-switch'),null);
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
