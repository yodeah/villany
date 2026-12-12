import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assessHouse, houseEfficiency, houseStarter, lampLevel, readHouseMeter, solveHouse, traceCircuit, withHouseSwitches } from '../src/workshop/circuit.js';
import { detectiveBoard } from '../src/workshop/model.js';

// Slots 0,1,4,5 are the hall, 2,3,6,7 the living room, 8,9,12,13 the kitchen and 10,11,14,15 the study.
function hallBoard() {
  const board = houseStarter('hall');
  board.parts.push({id:2,type:'lamp',slot:4,closed:false});
  board.next = 3;
  board.wires.push(['1:1','2:0'],['2:1','0:1']);
  return board;
}
function roomsBoard() {
  const board = houseStarter('rooms');
  board.parts.push({id:1,type:'switch',slot:2,closed:false},{id:2,type:'lamp',slot:7},
    {id:3,type:'switch',slot:8,closed:false},{id:4,type:'lamp',slot:13});
  board.next = 5;
  board.wires.push(['0:0','1:0'],['1:1','2:0'],['2:1','0:1'],['0:0','3:0'],['3:1','4:0'],['4:1','0:1']);
  return board;
}
const close = (board,...ids) => withHouseSwitches(board,new Map(ids.map(id => [id,true])));

test('the hall loop passes both switch tests and earns the efficiency badge', () => {
  const board = hallBoard();
  assert.deepEqual(assessHouse(board,'hall'),{kind:'pass',tests:2});
  assert.equal(houseEfficiency(board,'hall'),true);
  board.wires.push(['0:0','0:0']);
  assert.equal(houseEfficiency(board,'hall'),false);
});

test('a closed hall loop puts the full 6 V across the lamp at 3 W', () => {
  const result = solveHouse(close(hallBoard(),1));
  assert.equal(result.fault,false);
  assert.equal(result.power.get(2),3);
  assert.equal(result.amps,0.5);
  assert.equal(readHouseMeter(result,['2:0','2:1']),6);
  assert.equal(solveHouse(hallBoard()).power.get(2),0);
});

test('the hall check reports a lamp outside the hall, a bypassed switch and a short', () => {
  const misplaced = hallBoard();
  misplaced.parts.find(part => part.id === 2).slot = 2;
  assert.equal(assessHouse(misplaced,'hall').kind,'placement');

  const bypass = hallBoard();
  bypass.wires.push(['0:0','2:0']);
  const check = assessHouse(bypass,'hall');
  assert.equal(check.kind,'behavior');
  assert.deepEqual(check.lamps.map(({expected,actual}) => [expected,actual]),[['off','bright']]);

  const short = hallBoard();
  short.wires.push(['1:1','0:1']);
  assert.equal(assessHouse(short,'hall').kind,'short');
  assert.equal(solveHouse(close(short,1)).fault,true);
});

test('the study loop passes once its lamp and switch are wired in the study', () => {
  const board = houseStarter('study');
  board.parts.push({id:2,type:'lamp',slot:11});
  board.wires.push(['0:0','1:0'],['1:1','2:0'],['2:1','0:1']);
  assert.deepEqual(assessHouse(board,'study'),{kind:'pass',tests:2});
  assert.equal(houseEfficiency(board,'study'),true);
});

test('independent rooms pass all four switch combinations', () => {
  const board = roomsBoard();
  assert.deepEqual(assessHouse(board,'rooms'),{kind:'pass',tests:4});
  assert.equal(houseEfficiency(board,'rooms'),true);
  const one = solveHouse(close(board,3));
  assert.equal(lampLevel(one.power.get(2)),'off');
  assert.equal(lampLevel(one.power.get(4)),'bright');
});

test('rooms sharing one series path fail with dim lamps', () => {
  const board = roomsBoard();
  board.wires = [['0:0','1:0'],['1:1','2:0'],['2:1','3:0'],['3:1','4:0'],['4:1','0:1']];
  const check = assessHouse(board,'rooms');
  assert.equal(check.kind,'behavior');
  const both = solveHouse(close(board,1,3));
  assert.equal(lampLevel(both.power.get(2)),'dim');
  assert.equal(lampLevel(both.power.get(4)),'dim');
});

test('the fault starter fails until its missing return wire is restored', () => {
  const broken = houseStarter('fault');
  const check = assessHouse(broken,'fault');
  assert.equal(check.kind,'behavior');
  assert.equal(check.lamps.find(lamp => lamp.id === 2).actual,'off');
  assert.deepEqual(assessHouse(houseStarter('example'),'fault'),{kind:'pass',tests:4});
});

test('the detective boards show the symptoms their reports describe', () => {
  const dark = solveHouse(detectiveBoard(0));
  assert.equal(lampLevel(dark.power.get(2)),'off');
  assert.equal(lampLevel(dark.power.get(4)),'bright');

  const dim = solveHouse(detectiveBoard(1));
  assert.equal(lampLevel(dim.power.get(2)),'dim');
  assert.equal(lampLevel(dim.power.get(4)),'dim');
  assert.equal(solveHouse(withHouseSwitches(detectiveBoard(1),new Map([[1,false]]))).power.get(4),0);

  const cutout = detectiveBoard(2);
  assert.equal(solveHouse(cutout).fault,false);
  assert.equal(lampLevel(solveHouse(cutout).power.get(2)),'bright');
  assert.equal(solveHouse(close(cutout,3)).fault,true);
});

test('a switched-off supply and floating parts give no reading', () => {
  const board = close(hallBoard(),1);
  board.on = false;
  const result = solveHouse(board);
  assert.equal(result.power.get(2),0);
  assert.equal(result.amps,0);
  const floating = hallBoard();
  floating.parts.push({id:3,type:'lamp',slot:5});
  assert.equal(readHouseMeter(solveHouse(floating),['3:0','3:1']),null);
});

test('tracing follows a complete loop from + through the lamp to −', () => {
  const board = close(hallBoard(),1);
  const trace = traceCircuit(board,2);
  assert.equal(trace.kind,'complete');
  assert.equal(trace.steps[0].from,'0:0');
  assert.equal(trace.steps.at(-1).to,'0:1');
  assert.ok(trace.steps.some(step => step.from === '2:0' && step.to === '2:1'));
  for (let i = 1; i < trace.steps.length; i++) assert.equal(trace.steps[i].from,trace.steps[i-1].to);
});

test('tracing explains an open switch, a dead supply, a short and a disconnected lamp', () => {
  const open = traceCircuit(hallBoard(),2);
  assert.equal(open.kind,'open');
  assert.deepEqual(open.steps.at(-1),{from:'1:0',to:'1:1',gap:true});

  const off = close(hallBoard(),1);
  off.on = false;
  assert.equal(traceCircuit(off,2).kind,'power');

  const short = close(hallBoard(),1);
  short.wires.push(['1:1','0:1']);
  const shortTrace = traceCircuit(short,2);
  assert.equal(shortTrace.kind,'short');
  assert.equal(shortTrace.steps[0].from,'0:0');
  assert.equal(shortTrace.steps.at(-1).to,'0:1');

  assert.equal(traceCircuit({...close(hallBoard(),1),disconnectedLamp:2},2).kind,'disconnected');
});

test('tracing a lamp with a missing return wire reports a dark path', () => {
  const board = close(hallBoard(),1);
  board.wires.pop();
  const trace = traceCircuit(board,2);
  assert.equal(trace.kind,'dark');
  assert.ok(trace.steps.length > 0);
});

test('shortWires finds the wires on a path from + to − without a load', async () => {
  const { shortWires } = await import('../src/workshop/circuit.js');
  const board = detectiveBoard(2);
  assert.deepEqual(shortWires(board),[]);
  board.parts.find(part => part.id === 3).closed = true;
  const wires = shortWires(board);
  assert.ok(wires.length > 0);
  assert.ok(wires.includes(board.wires.findIndex(([a,b]) => a === '3:1' && b === '0:1')));
  board.wires.splice(board.wires.findIndex(([a,b]) => a === '3:1' && b === '0:1'),1);
  assert.deepEqual(shortWires(board),[]);
});
