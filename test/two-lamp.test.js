import assert from 'node:assert/strict';
import { test } from 'node:test';
import { assessHouse, houseStarter, solveHouse } from '../src/workshop/circuit.js';

const mode = 'two-lamp';
function parallelBoard() {
  const board = houseStarter(mode);
  board.wires.push(['1:1','2:0'],['2:1','0:1'],['1:1','3:0'],['3:1','0:1']);
  return board;
}

test('the design test passes parallel branches in all four cases without changing the saved design', () => {
  const board = parallelBoard();
  board.on = false;
  const snapshot = structuredClone(board);
  assert.deepEqual(assessHouse(board,mode),{kind:'pass',tests:4});
  assert.deepEqual(board,snapshot);
});

test('disconnecting either parallel lamp opens its load and leaves the other at full brightness', () => {
  const board = parallelBoard();
  board.parts.find(part => part.id === 1).closed = true;
  for (const [disconnectedLamp,remainingLamp] of [[2,3],[3,2]]) {
    const result = solveHouse({...board,disconnectedLamp});
    assert.equal(result.amps,0.5);
    assert.equal(result.power.get(disconnectedLamp) ?? 0,0);
    assert.equal(result.power.get(remainingLamp),3);
  }
  assert.equal(solveHouse(board).amps,1);
});

test('series wiring fails when one lamp is disconnected and replay retains the pins', () => {
  const board = houseStarter(mode);
  board.wires.push(['1:1','2:0'],['2:1','3:0'],['3:1','0:1']);
  const check = assessHouse(board,mode);
  assert.equal(check.kind,'behavior');
  assert.equal(check.trial.disconnectedLamp,2);
  assert.deepEqual(check.trial.wires,board.wires);
  assert.equal(check.lamps.find(lamp => lamp.id === 3).actual,'off');
  assert.equal(check.lamps.find(lamp => lamp.id === 3).expected,'bright');
});

test('a bypassed switch, a short and missing parts cannot pass', () => {
  const bypass = parallelBoard();
  bypass.wires.push(['0:0','2:0']);
  assert.equal(assessHouse(bypass,mode).kind,'behavior');
  const short = parallelBoard();
  short.wires.push(['1:1','0:1']);
  assert.equal(assessHouse(short,mode).kind,'short');
  const missing = parallelBoard();
  missing.parts = missing.parts.filter(part => part.id !== 2);
  assert.deepEqual(assessHouse(missing,mode),{kind:'placement',counts:{lamps:1,switches:1}});
});
