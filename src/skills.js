import { conceptIds, lessons, questionBank } from './data.js';

// The skill check asks about each lesson's concepts in order. A miss or "not sure" stops probing that
// lesson, so a learner who is new to a topic answers one question per lesson and finishes quickly.
const skillAnswers = ['right','wrong','unsure'];

function skillQuestion(concept) {
  const lesson = conceptIds.findIndex(ids => ids.includes(concept));
  return [...questionBank.values()].find(item => item.id.startsWith('lesson-'+lesson+':') && item.concept === concept);
}

function lessonStatus(index, answers) {
  const ids = conceptIds[index];
  const results = ids.map(id => answers[id]);
  const gap = results.findIndex(result => result && result !== 'right');
  if (gap === 0) return {status:'learn', known:[], missing:ids};
  if (gap > 0) return {status:'gap', known:ids.slice(0,gap), missing:ids.slice(gap)};
  if (results.every(result => result === 'right')) return {status:'known', known:ids, missing:[]};
  return {status:'untested', known:ids.filter((_,i) => results[i] === 'right'), missing:[]};
}

function nextSkillConcept(answers) {
  for (const [index,ids] of conceptIds.entries()) {
    if (lessonStatus(index,answers).status !== 'untested') continue;
    return ids.find(id => !answers[id]);
  }
  return null;
}

function skillProgress(answers) {
  const total = conceptIds.length;
  const done = conceptIds.filter((_,index) => lessonStatus(index,answers).status !== 'untested').length;
  return {done,total};
}

function skillMap(answers) {
  const rows = lessons.map((_,index) => ({lesson:index,...lessonStatus(index,answers)}));
  return {
    path:rows.filter(row => row.status === 'learn' || row.status === 'gap'),
    known:rows.filter(row => row.status === 'known'),
    knownConcepts:rows.reduce((sum,row) => sum+row.known.length,0),
    totalConcepts:conceptIds.flat().length
  };
}

function validSkillCheck(value) {
  if (!value || typeof value !== 'object' || !value.answers || typeof value.answers !== 'object') return null;
  const concepts = new Set(conceptIds.flat());
  const answers = Object.fromEntries(Object.entries(value.answers)
    .filter(([id,result]) => concepts.has(id) && skillAnswers.includes(result)));
  return {answers, started:value.started === true || Object.keys(answers).length > 0, done:value.done === true || nextSkillConcept(answers) === null};
}

export { lessonStatus, nextSkillConcept, skillMap, skillProgress, skillQuestion, validSkillCheck };
