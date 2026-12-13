import { casebook, circuitReviewItems, conceptIds, concepts, lessons, pair, questionBank, twoLampReview } from './data.js';
import { Markup } from './Markup.jsx';
import { button, card, head } from './ui.js';
import { label, recordAnswer, save, say, state, tr } from './state.js';
import { isCorrect } from './trade/calc.js';

function studyStats(concept, now = Date.now()) {
  const items = [...questionBank.values()].filter(item => item.concept === concept);
  const records = items.map(item => state.evidence[item.id]).filter(Boolean);
  const recalled = records.filter(record => record.recalled).length;
  const misses = records.filter(record => record.needs).length;
  const due = records.filter(record => !record.needs && record.due <= now).length;
  const status = misses ? 'needs' : due ? 'due' : recalled >= 2 ? 'familiar' : records.length ? 'learning' : 'new';
  return {status, recalled, total:items.length, misses, due};
}
const studyLabels = {
  needs:pair("Needs practice","Gyakorlandó"), due:pair("Review due","Esedékes ismétlés"),
  familiar:pair("Familiar","Ismerős"), learning:pair("Learning","Tanulás alatt"), new:pair("Unpracticed","Még nem gyakorolt")
};
function pendingCount(now = Date.now()) {
  return [...questionBank.keys()].filter(id => state.evidence[id]?.due <= now).length;
}
function flagCircuitReview(concept) {
  if (circuitReviewItems.some(item => item[0] === concept)) state.house.practice[concept] = true;
}
function buildQueue(concept, now = Date.now()) {
  // Trade questions join a mixed review only once their module has been opened.
  const items = [...questionBank.values()].filter(item => concept ? item.concept === concept : !item.module || state.trade?.opened?.[item.module]);
  const seenConcepts = new Set(items.filter(item => state.evidence[item.id]).map(item => item.concept));
  const variants = new Map();
  for (const item of items.filter(item => item.diagram && state.house.practice[item.concept])) {
    const current = variants.get(item.concept);
    const order = candidate => state.evidence[candidate.id]?.due || 0;
    if (!current || order(item) < order(current)) variants.set(item.concept,item);
  }
  const priority = item => {
    const record = state.evidence[item.id];
    if (record?.needs) return 0;
    if (state.house.practice[item.id]) return 0.25;
    if (variants.get(item.concept) === item) return 0.5;
    if (record?.due <= now) return 1;
    if (!record) return seenConcepts.has(item.concept) ? 2 : 3;
    return 4;
  };
  return items.sort((a,b) => priority(a)-priority(b) ||
    (state.evidence[a.id]?.due || 0)-(state.evidence[b.id]?.due || 0)).slice(0,5).map(item => item.id);
}
export function orderedChoices(item, turn = 0) {
  const seed = [...item.id].reduce((hash,char) => (hash * 31 + char.charCodeAt(0)) >>> 0,0);
  const orders = [[0,1,2],[1,2,0],[2,0,1],[0,2,1],[2,1,0],[1,0,2]];
  return orders[(seed + turn) % orders.length];
}
const escape = text => String(text).replace(/[&<>"]/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[char]);
function choiceMarkup(item, name, selection, locked, turn = 0) {
  if (item.numeric) return `<label class="trade-number"><span class="sr-only">${say('Your answer','Válaszod')}</span><span class="trade-number-row">
    <input type="text" name="${name}" aria-label="${say('Your answer','Válaszod')}" inputmode="decimal" autocomplete="off" required value="${typeof selection === 'string' ? escape(selection) : ''}" ${locked ? 'readonly' : ''}>
    <span>${item.numeric.unit}</span></span></label>`;
  return orderedChoices(item,turn).map(index =>
    `<label class="choice"><input type="radio" name="${name}" value="${index}" required ${selection === index ? 'checked' : ''} ${locked ? 'disabled' : ''}><span>${tr(item.options)[index]}</span></label>`
  ).join('');
}
function answerFeedback(item, answer) {
  const correct = isCorrect(item,answer);
  const right = item.numeric ? String(item.numeric.answer).replace('.',say('.',','))+' '+item.numeric.unit : tr(item.options)[item.answer];
  return `<p class="feedback ${correct ? 'good' : 'bad'}"><strong>${correct ? label('correct') : say('Correct answer','Helyes válasz')}.</strong>
  ${correct ? '' : `${right}<br>`} ${tr(item.why)}</p>`;
}
const reviewTitle = () => say('Smart review','Célzott ismétlés');
const conceptTitle = () => say('Concept tracker','Fogalmak követése');
const caseTitle = () => say('Case studies','Esettanulmányok');
function startReview(concept = '',first = '') {
  const suggested = buildQueue(concept);
  const queue = first ? [first,...suggested.filter(id => id !== first).slice(0,4)] : suggested;
  state.reviewSession = {concept,queue,index:0,selection:null,answer:null,hint:false,right:0};
}
function exerciseMarkup(item, practice, turn = 0) {
  const locked = practice.answer !== null;
  const concept = concepts.get(item.concept);
  return `<form class="quiz exercise" data-exercise>
    ${item.diagram ? `<pre class="circuit-review-diagram">${tr(item.diagram)}</pre>` : ''}
    <fieldset id="practice-question" tabindex="-1"><legend>${tr(item.prompt)}</legend>
    ${choiceMarkup(item,'answer',practice.selection,locked,turn)}</fieldset>
    ${practice.hint ? `<div class="hint" id="practice-hint" tabindex="-1"><strong>${tr(concept.title)}</strong><p>${tr(concept.body)}</p></div>` : ''}
    ${locked ? `<div id="practice-feedback" tabindex="-1">${answerFeedback(item,practice.answer)}
      ${practice.hint && isCorrect(item,practice.answer) ? `<p class="small muted">${say('You used a hint. This question stays in your review queue.','Tippet használtál. A kérdés az ismétlési sorban marad.')}</p>` : ''}</div>
      <div class="toolbar"><button type="button" class="btn" data-advance>${say('Continue','Tovább')}</button>
      ${button(concept.page || 'lesson-'+concept.lesson,say('Read the lesson','Lecke megnyitása'),true)}</div>` :
      `<div class="toolbar"><button class="btn" type="submit">${say('Check answer','Válasz ellenőrzése')}</button>
      ${practice.hint ? '' : `<button class="btn secondary" type="button" data-hint>${say('Show hint','Tipp megjelenítése')}</button>`}
      <button class="btn secondary" type="button" data-unsure>${say('Not sure','Nem tudom')}</button></div>`}
  </form>`;
}
function ReviewPage() {
  const session = state.reviewSession;
  const item = session && questionBank.get(session.queue[session.index]);
  const intro = head(label('practice'),reviewTitle(),say("Missed questions come first, followed by questions due for review and material you haven’t tried.","Először a hibás válaszok térnek vissza, majd az esedékes ismétlések és a még ki nem próbált kérdések következnek."));
  if (item) return <>
    <Markup html={intro} />
    <section className="panel study-panel">
      <div className="section-heading"><h2>{tr(concepts.get(item.concept).title)}</h2>
        <span className="badge">{say('Question','Kérdés')} {session.index+1} / {session.queue.length}</span></div>
      <Markup html={exerciseMarkup(item,session,session.index)} />
      {item === twoLampReview && state.house.mode === 'two-lamp' && <div className="toolbar">
        <button type="button" className="btn secondary" data-page="house">{say('Back to the two-lamp challenge','Vissza a kétlámpás kihíváshoz')}</button>
      </div>}
    </section>
  </>;
  const now = Date.now();
  const ready = pendingCount(now);
  const upcoming = Object.values(state.evidence).map(record => record.due).filter(due => due > now);
  const nextDate = upcoming.length ? new Intl.DateTimeFormat(state.language,{dateStyle:'medium',timeStyle:'short'}).format(Math.min(...upcoming)) : '';
  return <>
    <Markup html={intro} />
    <section className="panel study-panel">
      <h2>{session ? say('Review finished','Az ismétlés véget ért') : say('Start a review set','Kezdj egy ismétlési kört')}</h2>
      {session && <p>{say(`${session.right} / ${session.queue.length} answers recalled without a hint.`,`${session.right} / ${session.queue.length} válasz sikerült tipp nélkül.`)}</p>}
      <p>{say(`Questions ready to revisit: ${ready}.`,`Ismétlésre váró kérdések: ${ready}.`)}</p>
      {!ready && nextDate && <p>{say(`Next scheduled review: ${nextDate}.`,`A következő ütemezett ismétlés: ${nextDate}.`)}</p>}
      <p className="muted">{say('A missed question can repeat once in this set. Correct recall schedules the question again in 1, 3, 7, 14, or 30 days.','Egy elhibázott kérdés egyszer visszatérhet ebben a körben. Sikeres felidézés után a kérdés 1, 3, 7, 14 vagy 30 nap múlva lesz újra esedékes.')}</p>
      <div className="toolbar">
        <button className="btn" type="button" data-start-review={session?.concept || ''}>{session ? say('Practice again','Gyakorlás újra') : say('Start review','Ismétlés indítása')}</button>
        {session?.concept && <button className="btn secondary" type="button" data-start-review="">{say('Review all concepts','Összes fogalom gyakorlása')}</button>}
        <button className="btn secondary" type="button" data-page="concepts">{conceptTitle()}</button>
      </div>
    </section>
  </>;
}

function conceptPage() {
  const now = Date.now();
  const groups = lessons.map((lesson,index) => {
    const tiles = conceptIds[index].map(id => {
      const concept = concepts.get(id);
      const {status,recalled,total,misses,due} = studyStats(id,now);
      return `<article class="panel concept-panel"><div class="section-heading"><h3>${tr(concept.title)}</h3><span class="badge ${status}">${tr(studyLabels[status])}</span></div>
        <p class="muted small">${say(`${recalled} / ${total} questions recalled · ${misses + due} ready to revisit`,`${recalled} / ${total} felidézett kérdés · ${misses + due} ismétlésre vár`)}</p>
        <button type="button" class="btn secondary" data-start-review="${id}">${say('Practice this concept','Fogalom gyakorlása')}</button></article>`;
    }).join('');
    return `<section class="section"><div class="section-heading"><h2>${tr(lesson.title)}</h2>${button('lesson-'+index,say('Open lesson','Lecke megnyitása'),true)}</div><div class="lesson-grid">${tiles}</div></section>`;
  }).join('');
  const trade = [...new Set([...concepts.values()].map(concept => concept.page).filter(Boolean))].map(page => {
    const ids = [...concepts.entries()].filter(([,concept]) => concept.page === page).map(([id]) => id);
    const tiles = ids.map(id => {
      const concept = concepts.get(id);
      const {status,recalled,total,misses,due} = studyStats(id,now);
      return `<article class="panel concept-panel"><div class="section-heading"><h3>${tr(concept.title)}</h3><span class="badge ${status}">${tr(studyLabels[status])}</span></div>
        <p class="muted small">${say(`${recalled} / ${total} questions recalled · ${misses + due} ready to revisit`,`${recalled} / ${total} felidézett kérdés · ${misses + due} ismétlésre vár`)}</p>
        <button type="button" class="btn secondary" data-start-review="${id}">${say('Practice this concept','Fogalom gyakorlása')}</button></article>`;
    }).join('');
    return `<section class="section"><div class="section-heading"><h2>${say('Trade track','Szakmai képzés')} · ${tr(concepts.get(ids[0]).moduleTitle)}</h2>${button(page,say('Open module','Modul megnyitása'),true)}</div><div class="lesson-grid">${tiles}</div></section>`;
  }).join('');
  const statuses = [...concepts.keys()].map(id => studyStats(id,now).status);
  const familiar = statuses.filter(status => status === 'familiar').length;
  const attention = statuses.filter(status => status === 'needs' || status === 'due').length;
  return `${head(label('practice'),conceptTitle(),say('See what you can recall and what to practice next. A concept becomes familiar after you recall two different questions without hints and clear its missed and due questions.','Nézd meg, mit tudsz felidézni, és mit érdemes gyakorolnod. Egy fogalom akkor lesz ismerős, ha két különböző kérdésre tipp nélkül válaszolsz helyesen, és az elrontott vagy esedékes kérdéseit is megoldod.'))}
    <div class="panel study-panel"><h2>${say(`${familiar} of ${concepts.size} concepts familiar`,`${familiar} / ${concepts.size} ismerős fogalom`)}</h2><p>${say(`Concepts with missed or due questions: ${attention}.`,`Elhibázott vagy esedékes kérdést tartalmazó fogalmak: ${attention}.`)}</p>
    <div class="toolbar">${button('review',reviewTitle(),true)}</div></div>${groups}${trade}`;
}
function caseState(entry) {
  return state.caseProgress[entry.id] ||= {index:0,selection:null,answer:null,hint:false,right:0};
}
function casePage(entry) {
  const progress = caseState(entry);
  const item = entry.steps[progress.index]?.[1];
  return `${head(caseTitle(),tr(entry.title),tr(entry.description))}
    <section class="panel study-panel">${item ?
      `<div class="section-heading"><h2>${say('Make a decision','Döntsd el')}</h2><span class="badge">${progress.index+1} / ${entry.steps.length}</span></div>${exerciseMarkup(item,progress)}` :
      `<h2>${say('Case finished','Az eset véget ért')}</h2>
      <p>${say(`${progress.right} / ${entry.steps.length} correct without a hint. Missed questions move to Smart review.`,`${progress.right} / ${entry.steps.length} helyes válasz tipp nélkül. Az elhibázott kérdések a célzott ismétlésbe kerülnek.`)}</p>
      <div class="toolbar"><button class="btn" type="button" data-restart-case>${label('retry')}</button>${button('review',reviewTitle(),true)}</div>`}
    </section><div class="toolbar">${button('cases',caseTitle(),true)}${entry.lab ? button(entry.lab,label('openLab'),true) : ''}</div>`;
}
function casesPage() {
  return `${head(label('practice'),caseTitle(),say('Work through a household situation one decision at a time. Each answer explains the reasoning.','Haladj végig egy otthoni helyzeten döntésről döntésre. Minden válaszhoz magyarázat jár.'))}
    <div class="cards">${casebook.map(entry => card(entry.id,entry.icon,tr(entry.title),tr(entry.description),state.caseProgress[entry.id]?.index >= entry.steps.length ? say('Finished','Befejezve') : '')).join('')}</div>`;
}
function activeExercise() {
  if (state.page === 'review') {
    const progress = state.reviewSession;
    return {progress, item:progress && questionBank.get(progress.queue[progress.index])};
  }
  const entry = casebook.find(candidate => candidate.id === state.page);
  if (!entry) return {};
  const progress = caseState(entry);
  return {progress,item:entry.steps[progress.index]?.[1]};
}
function respond(answer) {
  const {progress,item} = activeExercise();
  if (!item || progress.answer !== null) return;
  progress.answer = answer;
  const correct = isCorrect(item,answer);
  const recalled = correct && !progress.hint;
  progress.right += Number(recalled);
  recordAnswer(item,correct,progress.hint);
  if (!recalled) flagCircuitReview(item.concept);
  else if (item.diagram) {
    delete state.house.practice[item.concept];
    delete state.house.practice[item.id];
  }
  if (state.page === 'review' && !recalled && progress.queue.filter(id => id === item.id).length === 1) {
    progress.queue.push(item.id);
  }
  return true;
}

export { ReviewPage, activeExercise, answerFeedback, casePage, caseTitle, casesPage, choiceMarkup, conceptPage, conceptTitle, flagCircuitReview, pendingCount, respond, reviewTitle, startReview, studyLabels, studyStats };
