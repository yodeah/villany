import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conceptIds, lessons } from '../src/data.js';
import { lessonStatus, nextSkillConcept, skillMap, skillProgress, skillQuestion, validSkillCheck } from '../src/skills.js';

function answerAll(pick) {
  const answers = {};
  for (let concept = nextSkillConcept(answers), asked = 0; concept; concept = nextSkillConcept(answers), asked++) {
    answers[concept] = pick(concept);
    assert.ok(asked < 20,'the check must end');
  }
  return answers;
}

test('every concept has a lesson question to ask', () => {
  for (const [index,ids] of conceptIds.entries()) for (const id of ids) {
    const item = skillQuestion(id);
    assert.ok(item,id);
    assert.ok(item.id.startsWith('lesson-'+index+':'));
    assert.equal(item.concept,id);
  }
});

test('a beginner answers one question per lesson and every lesson goes on the path in order', () => {
  const answers = answerAll(() => 'unsure');
  assert.equal(Object.keys(answers).length,lessons.length);
  const map = skillMap(answers);
  assert.deepEqual(map.path.map(row => row.lesson),lessons.map((_,i) => i));
  assert.ok(map.path.every(row => row.status === 'learn'));
  assert.equal(map.knownConcepts,0);
});

test('an expert answers every concept and nothing is left to learn', () => {
  const answers = answerAll(() => 'right');
  assert.equal(Object.keys(answers).length,conceptIds.flat().length);
  const map = skillMap(answers);
  assert.equal(map.path.length,0);
  assert.equal(map.known.length,lessons.length);
  assert.equal(map.knownConcepts,map.totalConcepts);
});

test('a miss on the second concept marks only that concept as a gap', () => {
  const [first,second] = conceptIds[1];
  const answers = {...answerAll(() => 'right'),[second]:'wrong'};
  assert.deepEqual(lessonStatus(1,answers),{status:'gap',known:[first],missing:[second]});
  const map = skillMap(answers);
  assert.deepEqual(map.path.map(row => row.lesson),[1]);
  assert.equal(map.knownConcepts,map.totalConcepts-1);
});

test('a miss on the first concept skips the rest of that lesson', () => {
  const [first] = conceptIds[0];
  const answers = {[first]:'wrong'};
  assert.equal(nextSkillConcept(answers),conceptIds[1][0]);
  assert.equal(lessonStatus(0,answers).status,'learn');
  assert.deepEqual(skillProgress(answers),{done:1,total:lessons.length});
});

test('stopping early leaves the remaining lessons off the map', () => {
  const answers = {[conceptIds[0][0]]:'right',[conceptIds[0][1]]:'right',[conceptIds[1][0]]:'wrong'};
  const map = skillMap(answers);
  assert.deepEqual(map.known.map(row => row.lesson),[0]);
  assert.deepEqual(map.path.map(row => row.lesson),[1]);
});

test('saved checks drop unknown concepts and results', () => {
  const [first,second] = conceptIds[0];
  assert.equal(validSkillCheck(null),null);
  assert.equal(validSkillCheck({answers:'x'}),null);
  assert.deepEqual(validSkillCheck({answers:{[first]:'right',[second]:'maybe',bogus:'right'},done:'yes'}),
    {answers:{[first]:'right'},started:true,done:false});
  assert.equal(validSkillCheck({answers:answerAll(() => 'right')}).done,true);
});
