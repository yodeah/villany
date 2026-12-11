import { concepts, lessons } from './data.js';
import { flagCircuitReview, orderedChoices } from './review.jsx';
import { recordAnswer, say, state, tr } from './state.js';
import { nextSkillConcept, skillMap, skillProgress, skillQuestion } from './skills.js';

const skillTitle = () => say('Skill check','Tudásfelmérés');

function SkillIntro({onStart}) {
  return <section className="panel study-panel">
    <h2>{say('Find your starting point','Találd meg a kiindulópontodat')}</h2>
    <p>{say('Answer a few questions about each lesson. A miss or “Not sure” moves straight on to the next topic, so it takes 8 to 16 questions, about three minutes.','Válaszolj néhány kérdésre minden leckéből. Tévedés vagy „Nem tudom” esetén rögtön a következő témára lépsz, így 8–16 kérdés, nagyjából három perc az egész.')}</p>
    <p>{say('You get a learning map: the lessons to study in order, the gaps to fill, and what you already know.','A végén tanulási térképet kapsz: a sorrendben átveendő leckéket, a pótolandó hiányokat és azt, amit már tudsz.')}</p>
    <div className="toolbar"><button type="button" className="btn" onClick={onStart}>{say('Start skill check','Felmérés indítása')}</button></div>
  </section>;
}

function SkillQuestion({concept,onAnswer,onFinish}) {
  const item = skillQuestion(concept);
  const lesson = concepts.get(concept).lesson;
  const {done,total} = skillProgress(state.skillCheck.answers);
  return <section className="panel study-panel">
    <div className="section-heading"><h2>{tr(lessons[lesson].title)}</h2>
      <span className="badge">{say(`Topic ${done+1} of ${total}`,`${done+1}. téma / ${total}`)}</span></div>
    <div className="skill-track" role="progressbar" aria-label={say('Skill check progress','Felmérés állása')} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
      <div style={{width:(100*done/total)+'%'}} /></div>
    <fieldset className="skill-question">
      <legend id="skill-question" tabIndex={-1}>{tr(item.prompt)}</legend>
      {orderedChoices(item).map(index => <button key={index} type="button" className="choice skill-choice"
        onClick={() => onAnswer(item,index === item.answer ? 'right' : 'wrong')}>{tr(item.options)[index]}</button>)}
      <button type="button" className="choice skill-choice unsure" onClick={() => onAnswer(item,'unsure')}>{say('Not sure','Nem tudom')}</button>
    </fieldset>
    <div className="toolbar"><button type="button" className="btn secondary" onClick={onFinish}>{say('Stop and see my map','Befejezem, mutasd a térképet')}</button></div>
  </section>;
}

function conceptNames(ids) {
  return ids.map(id => tr(concepts.get(id).title)).join(' · ');
}

function SkillMap({onRestart}) {
  const {path,known,knownConcepts,totalConcepts} = skillMap(state.skillCheck.answers);
  const untested = lessons.length - path.length - known.length;
  const circuits = path.some(row => row.lesson === 2);
  return <>
    <section className="panel study-panel">
      <h2 id="skill-map" tabIndex={-1}>{say('Your learning map','A tanulási térképed')}</h2>
      <p>{say(`You showed ${knownConcepts} of ${totalConcepts} concepts.`,`${totalConcepts} fogalomból ${knownConcepts} ment.`)}
        {' '}{path.length ? say(`${path.length} ${path.length === 1 ? 'lesson needs' : 'lessons need'} your attention.`,`${path.length} lecke vár rád.`) :
          say('No gaps found in the topics you answered.','A megválaszolt témákban nem találtunk hiányt.')}</p>
      {untested > 0 && <p className="muted small">{say(`You stopped early, so ${untested} ${untested === 1 ? 'lesson was' : 'lessons were'} not checked. They are not on the map yet.`,`Korábban befejezted, ezért ${untested} leckét nem mértünk fel. Ezek még nincsenek a térképen.`)}</p>}
    </section>
    {path.length > 0 && <section className="section">
      <h2>{say('Learn next','Ezt tanuld meg')}</h2>
      <ol className="skill-path">{path.map((row,i) => <li key={row.lesson} className="panel">
        <div className="section-heading"><h3>{tr(lessons[row.lesson].title)}</h3>
          <span className={'badge '+(row.status === 'learn' ? 'needs' : 'due')}>{i === 0 ? say('Start here','Itt kezdd') + ' · ' : ''}{row.status === 'learn' ? say('New topic','Új téma') : say('Fill a gap','Hiánypótlás')}</span></div>
        <p className="small">{say('To learn: ','Tanulandó: ')}{conceptNames(row.missing)}</p>
        {row.known.length > 0 && <p className="small muted">{say('Already showed: ','Már ment: ')}{conceptNames(row.known)}</p>}
        <div className="toolbar"><button type="button" className={i === 0 ? 'btn' : 'btn secondary'} data-page={'lesson-'+row.lesson}>{say('Open lesson','Lecke megnyitása')}</button></div>
      </li>)}</ol>
      {circuits && <div className="panel"><p>{say('Circuits make more sense when you build them. After the lesson, try the Hall light in the workshop.','Az áramkörök építés közben válnak érthetővé. A lecke után próbáld ki a műhelyben az Előszobai lámpát.')}</p>
        <div className="toolbar"><button type="button" className="btn secondary" data-page="house">{say('Open the workshop','Műhely megnyitása')}</button></div></div>}
    </section>}
    {known.length > 0 && <section className="section">
      <h2>{say('You already know','Ezt már tudod')}</h2>
      <p className="muted small">{say('Skim these lessons and pass their knowledge check to count them toward your progress.','Fusd át ezeket a leckéket, és teljesítsd a tudáspróbájukat, hogy beszámítsanak a haladásodba.')}</p>
      <ul className="skill-known">{known.map(row => <li key={row.lesson}>
        <button type="button" className="btn secondary" data-page={'lesson-'+row.lesson}>✓ {tr(lessons[row.lesson].title)}</button></li>)}</ul>
    </section>}
    <div className="toolbar">
      <button type="button" className="btn secondary" data-start-review="">{say('Practice missed questions','Elhibázott kérdések gyakorlása')}</button>
      <button type="button" className="btn secondary" onClick={onRestart}>{say('Retake skill check','Felmérés újrakezdése')}</button>
    </div>
  </>;
}

function SkillCheckPage({refresh}) {
  const check = state.skillCheck;
  const concept = check.done ? null : nextSkillConcept(check.answers);
  const started = Object.keys(check.answers).length > 0 || check.started;
  const answer = (item,result) => {
    check.answers[item.concept] = result;
    if (result !== 'unsure') recordAnswer(item,result === 'right');
    if (result !== 'right') flagCircuitReview(item.concept);
    check.done = nextSkillConcept(check.answers) === null;
    refresh(check.done ? 'skill-map' : 'skill-question');
  };
  const header = <header className="page-head"><div className="eyebrow muted">{say('Practice','Gyakorlás')}</div>
    <h1>{skillTitle()}</h1>
    <p className="muted">{say('A quick check of what you already know, turned into a plan for what to learn.','Gyors felmérés arról, mit tudsz már, és terv arról, mit érdemes megtanulnod.')}</p></header>;
  let body;
  if (!started) body = <SkillIntro onStart={() => { check.started = true; refresh('skill-question'); }} />;
  else if (concept) body = <SkillQuestion concept={concept} onAnswer={answer} onFinish={() => { check.done = true; refresh('skill-map'); }} />;
  else body = <SkillMap onRestart={() => { state.skillCheck = {answers:{},done:false,started:true}; refresh('skill-question'); }} />;
  return <>{header}{body}</>;
}

export { SkillCheckPage, skillTitle };
