import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { questionBank } from '../src/data.js';
import { restoreProgress, state } from '../src/state.js';
import { cleanBoard, houseStarter } from '../src/workshop/circuit.js';

const fresh = JSON.stringify(state);
beforeEach(() => {
  for (const key of Object.keys(state)) delete state[key];
  Object.assign(state,JSON.parse(fresh));
});

test('unknown pages and languages fall back to the defaults', () => {
  restoreProgress({language:'de',page:'nowhere',evidence:{}});
  assert.equal(state.language,'en');
  assert.equal(state.page,'home');
  restoreProgress({language:'hu',page:'lesson-2',evidence:{}});
  assert.equal(state.language,'hu');
  assert.equal(state.page,'lesson-2');
});

test('a review queue with unknown questions is dropped', () => {
  const id = [...questionBank.keys()][0];
  restoreProgress({reviewSession:{queue:[id,'missing:9']},evidence:{}});
  assert.equal(state.reviewSession,null);
  restoreProgress({reviewSession:{queue:[id]},evidence:{}});
  assert.deepEqual(state.reviewSession.queue,[id]);
});

test('older saves without evidence import it from quiz results', () => {
  restoreProgress({scores:{'lesson-0':3},results:{}});
  const lessonItems = [...questionBank.values()].filter(item => item.id.startsWith('lesson-0:'));
  assert.ok(lessonItems.length > 0);
  assert.ok(lessonItems.every(item => state.evidence[item.id]?.recalled));
});

test('an unknown workshop mode keeps the default workshop', () => {
  restoreProgress({evidence:{},house:{mode:'warp-drive',boards:{},solved:{}}});
  assert.equal(state.house.mode,'hall');
});

test('saved boards keep valid wires and lose ones to missing terminals', () => {
  const board = houseStarter('example');
  board.wires.push(['2:1','9:0'],['1:5','2:0'],'junk');
  restoreProgress({evidence:{},house:{mode:'rooms',boards:{rooms:board,sandbox:{parts:'x'}},solved:{rooms:true}}});
  assert.equal(state.house.boards.rooms.wires.length,6);
  assert.equal('sandbox' in state.house.boards,false);
  assert.equal(state.house.solved.rooms,true);
});

test('saved progress missing newer workshop fields gets their defaults', () => {
  restoreProgress({evidence:{},house:{mode:'hall',boards:{},solved:{},calls:null}});
  assert.deepEqual(state.house.calls,{});
  assert.deepEqual(state.house.hunts,{});
  assert.deepEqual(state.house.compare,[true,true]);
});

test('cleanBoard rejects boards whose parts cannot be trusted', () => {
  assert.equal(cleanBoard(null),null);
  assert.equal(cleanBoard({parts:[],wires:[]}),null);
  const twoInOneSlot = houseStarter('hall');
  twoInOneSlot.parts.push({id:2,type:'lamp',slot:1});
  assert.equal(cleanBoard(twoInOneSlot),null);
  const unknownType = houseStarter('hall');
  unknownType.parts.push({id:2,type:'toaster',slot:4});
  assert.equal(cleanBoard(unknownType),null);
});

test('cleanBoard drops a faulty board with a bad wire so fault numbers stay right', () => {
  const board = {...houseStarter('example'),faults:{wires:[2]}};
  assert.ok(cleanBoard(board));
  board.wires.push(['0:0','7:0']);
  assert.equal(cleanBoard(board),null);
});

test('cleanBoard repairs a next id that would reuse a part id', () => {
  const board = {...houseStarter('example'),next:2};
  assert.equal(cleanBoard(board).next,5);
});
