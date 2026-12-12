import { useState } from 'react';
import { orderedChoices } from '../review.jsx';
import { recordAnswer, save, say, state, tr } from '../state.js';
import { award } from './progress.js';

// Reads "2,9" or "2.9" as a number.
function parseNumber(text) {
  const value = Number(String(text).trim().replace(',','.').replace(/\s/g,''));
  return String(text).trim() === '' ? NaN : value;
}

function Slider({id,label,value,min,max,step = 1,unit,format = value => value,onChange}) {
  return <div className="trade-slider">
    <label htmlFor={id}>{label}<output htmlFor={id}>{format(value)} {unit}</output></label>
    <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={event => onChange(Number(event.target.value))} />
  </div>;
}

function Segmented({label,options,value,onChange}) {
  return <div className="trade-segmented" role="group" aria-label={label}>
    {options.map(([key,text]) => <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>{text}</button>)}
  </div>;
}

// A worked-number challenge. Gives the lab's XP the first time it's answered within tolerance.
function NumberChallenge({prompt,answer,tolerance = 0,unit,hint,solved,onSolve}) {
  const [text,setText] = useState('');
  const [result,setResult] = useState(null);
  const check = event => {
    event.preventDefault();
    const value = parseNumber(text);
    const right = Math.abs(value-answer) <= tolerance + 1e-9;
    setResult(Number.isNaN(value) ? 'empty' : right ? 'right' : 'wrong');
    if (right) onSolve();
  };
  return <form className="trade-challenge" onSubmit={check}>
    <h3>{say('Challenge','Kihívás')}{solved && <span className="badge done">{say('Solved','Megoldva')}</span>}</h3>
    <label className="trade-number"><span>{tr(prompt)}</span>
      <span className="trade-number-row"><input type="text" inputMode="decimal" autoComplete="off" value={text} onChange={event => { setText(event.target.value); setResult(null); }} />
        <span>{unit}</span><button type="submit" className="btn">{say('Check','Ellenőrzés')}</button></span></label>
    {result === 'right' && <p className="feedback good" role="status">{say('Correct! +25 XP the first time you solve it.','Helyes! Első megoldásra +25 XP.')}</p>}
    {result === 'wrong' && <p className="feedback bad" role="status">{say('Not quite. ','Nem egészen. ')}{tr(hint)}</p>}
    {result === 'empty' && <p className="feedback bad" role="status">{say('Type a number first.','Előbb írj be egy számot.')}</p>}
  </form>;
}

function ChoiceChallenge({prompt,options,answer,hint,why,solved,onSolve}) {
  const [picked,setPicked] = useState(null);
  return <div className="trade-challenge">
    <h3>{say('Challenge','Kihívás')}{solved && <span className="badge done">{say('Solved','Megoldva')}</span>}</h3>
    <p>{tr(prompt)}</p>
    <div className="trade-options">{options.map((option,i) => <button key={i} type="button"
      className={picked === i ? (i === answer ? 'is-right' : 'is-wrong') : undefined} aria-pressed={picked === i}
      onClick={() => { setPicked(i); if (i === answer) onSolve(); }}>{typeof option === 'string' ? option : tr(option)}</button>)}</div>
    {picked !== null && <p className={'feedback '+(picked === answer ? 'good' : 'bad')} role="status">{picked === answer ? tr(why) : tr(hint)}</p>}
  </div>;
}

// One question at a time with instant feedback. Each first correct answer gives 10 XP and
// every answer is recorded for Smart review.
function TradeQuiz({module}) {
  const right = state.trade.quiz[module.id] || [];
  const firstOpen = module.questions.findIndex((_,i) => !right.includes(i));
  const [index,setIndex] = useState(firstOpen < 0 ? 0 : firstOpen);
  const [picked,setPicked] = useState(null);
  const [finished,setFinished] = useState(firstOpen < 0);
  const item = module.questions[index];
  const answer = choice => {
    if (picked !== null) return;
    setPicked(choice);
    const correct = choice === item.answer;
    recordAnswer(item,correct);
    if (correct && !right.includes(index)) {
      state.trade.quiz[module.id] = [...right,index];
      award(10);
    } else save();
  };
  const next = () => {
    const done = state.trade.quiz[module.id] || [];
    const remaining = module.questions.map((_,i) => i).filter(i => !done.includes(i));
    const after = remaining.find(i => i > index) ?? remaining[0];
    setPicked(null);
    if (after === undefined) setFinished(true);
    else setIndex(after);
  };
  if (finished) return <section className="panel trade-quiz" id={'quiz-'+module.id}>
    <h2>{say('Knowledge check','Tudáspróba')} <span className="badge done">{say('Passed','Sikeres')}</span></h2>
    <p>{say('You answered every question correctly. They come back in Smart review so you keep them.','Minden kérdésre helyesen válaszoltál. A célzott ismétlésben visszatérnek, hogy meg is maradjanak.')}</p>
    <div className="toolbar"><button type="button" className="btn secondary" onClick={() => { setFinished(false); setIndex(0); setPicked(null); }}>{say('Go through them again','Átnézem újra')}</button>
      <button type="button" className="btn secondary" data-start-review={module.concepts[0][0]}>{say('Practice in Smart review','Gyakorlás a célzott ismétlésben')}</button></div>
  </section>;
  return <section className="panel trade-quiz" id={'quiz-'+module.id}>
    <div className="section-heading"><h2>{say('Knowledge check','Tudáspróba')}</h2>
      <span className="badge">{say(`Question ${index+1} of ${module.questions.length}`,`${index+1}. kérdés / ${module.questions.length}`)} · ✓ {(state.trade.quiz[module.id] || []).length}</span></div>
    <p className="trade-prompt">{tr(item.prompt)}</p>
    <div className="trade-options">{orderedChoices(item).map(choice => <button key={choice} type="button" disabled={picked !== null && picked !== choice && choice !== item.answer}
      className={picked === null ? undefined : choice === item.answer ? 'is-right' : picked === choice ? 'is-wrong' : undefined}
      aria-pressed={picked === choice} onClick={() => answer(choice)}>{tr(item.options)[choice]}</button>)}</div>
    {picked !== null && <div role="status">
      <p className={'feedback '+(picked === item.answer ? 'good' : 'bad')}><strong>{picked === item.answer ? say('Correct.','Helyes.') : say('Not this time.','Most nem talált.')}</strong> {tr(item.why)}</p>
      <div className="toolbar"><button type="button" className="btn" onClick={next}>{say('Next','Tovább')}</button></div>
    </div>}
  </section>;
}

export { ChoiceChallenge, NumberChallenge, Segmented, Slider, TradeQuiz, parseNumber };
