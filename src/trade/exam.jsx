import { useEffect, useState } from 'react';
import { questionBank } from '../data.js';
import { orderedChoices } from '../review.jsx';
import { recordAnswer, save, say, state, tr } from '../state.js';
import { tradeModules, tradeOrder } from './modules.js';
import { answered, buildMock, isCorrect, mockMinutes, mockPass, mockSize, scoreMock } from './mock.js';
import { award, recordBest } from './progress.js';

const clock = ms => {
  const seconds = Math.max(0,Math.ceil(ms/1000));
  return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
};

// Marks every answer for Smart review, opens the modules of missed questions so they join mixed review,
// and gives 2 XP per correct answer plus 20 for a pass.
function finishMock(mock) {
  if (mock.finished) return;
  mock.finished = Date.now();
  const result = scoreMock(mock.ids,mock.answers);
  for (const id of mock.ids) {
    const item = questionBank.get(id);
    const correct = isCorrect(item,mock.answers[id]);
    recordAnswer(item,correct);
    if (!correct) state.trade.opened[item.module] = true;
  }
  recordBest('mock',result.right);
  award(result.right*2 + (result.passed ? 20 : 0));
}

function NumericAnswer({item,value,onChange,id}) {
  return <label className="trade-number" htmlFor={id}><span className="sr-only">{say('Your answer','Válaszod')}</span>
    <span className="trade-number-row"><input id={id} type="text" inputMode="decimal" autoComplete="off" value={value ?? ''}
      onChange={event => onChange(event.target.value)} /><span>{item.numeric.unit}</span></span></label>;
}

function MockQuestion({mock,onAnswer}) {
  const id = mock.ids[mock.index];
  const item = questionBank.get(id);
  const value = mock.answers[id];
  return <div className="trade-mock-question">
    <p className="eyebrow muted">{tr(tradeModules[item.module].title)}</p>
    <p className="trade-prompt" id="mock-prompt" tabIndex={-1}>{tr(item.prompt)}</p>
    {item.numeric ? <NumericAnswer id={'mock-answer-'+mock.index} item={item} value={value} onChange={text => onAnswer(id,text)} /> :
      <div className="trade-options">{orderedChoices(item).map(choice => <button key={choice} type="button" aria-pressed={value === choice}
        className={value === choice ? 'is-chosen' : undefined} onClick={() => onAnswer(id,choice)}>{tr(item.options)[choice]}</button>)}</div>}
  </div>;
}

function MockResult({mock,onRestart}) {
  const result = scoreMock(mock.ids,mock.answers);
  const missed = mock.ids.map(id => questionBank.get(id)).filter(item => !isCorrect(item,mock.answers[item.id]));
  const modules = tradeOrder.filter(id => result.byModule[id]);
  return <section className="panel trade-mock" aria-labelledby="mock-result">
    <h2 id="mock-result" tabIndex={-1}>{say('Your result','Az eredményed')} <span className={'badge '+(result.passed ? 'done' : 'needs')}>{result.passed ? say('Pass','Megfelelt') : say('Not yet','Még nem')}</span></h2>
    <p className="trade-score">{result.right} / {result.total} <small>· {result.percent}%</small></p>
    <p>{result.passed ? say(`Above the ${Math.round(mockPass*100)}% pass mark. +${result.right*2+20} XP.`,`A ${Math.round(mockPass*100)}%-os határ fölött vagy. +${result.right*2+20} XP.`) :
      say(`The pass mark is ${Math.round(mockPass*100)}%. Work on the weak modules below, then try again. +${result.right*2} XP.`,`A megfelelés határa ${Math.round(mockPass*100)}%. Gyakorold az alábbi gyenge modulokat, majd próbáld újra. +${result.right*2} XP.`)}</p>
    <h3>{say('By module','Modulonként')}</h3>
    <ul className="trade-mock-breakdown">{modules.map(id => {
      const {right,total} = result.byModule[id];
      const weak = result.weak.includes(id);
      return <li key={id} className={weak ? 'is-weak' : undefined}>
        <span>{tr(tradeModules[id].title)}</span><b>{right}/{total}</b>
        <span className="trade-meter" aria-hidden="true"><span style={{width:(100*right/total)+'%'}} /></span>
        {weak && <button type="button" className="btn secondary" data-page={'trade-'+id}>{say('Study','Tanulás')}</button>}
      </li>;
    })}</ul>
    {missed.length > 0 && <details className="reference"><summary>{say(`Missed questions (${missed.length})`,`Elhibázott kérdések (${missed.length})`)}</summary>
      <ol className="trade-mock-missed">{missed.map(item => <li key={item.id}><p><b>{tr(item.prompt)}</b></p>
        <p className="small">{say('Your answer','A válaszod')}: {answered(mock.answers[item.id]) ? (item.numeric ? mock.answers[item.id]+' '+item.numeric.unit : tr(item.options)[mock.answers[item.id]]) : say('none','nincs')}
          {' · '}{say('Correct','Helyes')}: <b>{item.numeric ? String(item.numeric.answer).replace('.',state.language === 'hu' ? ',' : '.')+' '+item.numeric.unit : tr(item.options)[item.answer]}</b></p>
        <p className="small muted">{tr(item.why)}</p></li>)}</ol></details>}
    <p className="small muted">{say('Missed questions are now first in line in Smart review.','Az elhibázott kérdések most elsőként jönnek a célzott ismétlésben.')}</p>
    <div className="toolbar">
      {missed.length > 0 && <button type="button" className="btn" data-start-review="" data-review-first={missed[0].id}>{say('Practise the missed ones','Az elhibázottak gyakorlása')}</button>}
      <button type="button" className={missed.length ? 'btn secondary' : 'btn'} onClick={onRestart}>{say('Take a new mock','Új próbavizsga')}</button>
    </div>
  </section>;
}

function MockExam() {
  const [,setTick] = useState(0);
  const mock = state.trade.mock;
  const bump = () => { save(); setTick(value => value+1); };
  const limit = mockMinutes*60000;
  const left = mock && !mock.finished ? mock.started + limit - Date.now() : 0;
  useEffect(() => {
    if (!mock || mock.finished) return;
    const timer = setInterval(() => {
      if (Date.now() >= mock.started + limit) { finishMock(mock); clearInterval(timer); }
      setTick(value => value+1);
    },1000);
    return () => clearInterval(timer);
  },[mock,mock?.finished]);
  useEffect(() => { if (mock && !mock.finished && left <= 0) finishMock(mock); });
  const start = () => {
    state.trade.mock = {ids:buildMock(),answers:{},started:Date.now(),index:0,finished:null};
    bump();
    setTimeout(() => document.getElementById('mock-prompt')?.focus(),0);
  };
  const best = state.trade.best.mock;
  if (!mock) return <section className="panel trade-mock">
    <h2>{say('How it works','Hogyan működik')}</h2>
    <ul>
      <li>{say(`${mockSize} questions drawn from every trade module, in ${mockMinutes} minutes.`,`${mockSize} kérdés az összes szakmai modulból, ${mockMinutes} perc alatt.`)}</li>
      <li>{say('No feedback until you finish, like a real written exam. You can go back and change answers.','A végéig nincs visszajelzés, mint egy valódi írásbeli vizsgán. Visszaléphetsz és módosíthatod a válaszaidat.')}</li>
      <li>{say(`Pass mark: ${Math.round(mockPass*100)}%. This is a practice target for this mock, not the official exam rule.`,`Megfelelési határ: ${Math.round(mockPass*100)}%. Ez a próbavizsga saját gyakorlási célja, nem a hivatalos vizsgaszabály.`)}</li>
      <li>{say('Afterwards you get a breakdown by module, and missed questions go to Smart review.','Utána modulonkénti bontást kapsz, az elhibázott kérdések pedig a célzott ismétlésbe kerülnek.')}</li>
    </ul>
    <div className="toolbar"><button type="button" className="btn" onClick={start}>{say('Start the mock exam','Próbavizsga indítása')}</button></div>
  </section>;
  if (mock.finished) return <>
    <MockResult mock={mock} onRestart={start} />
    {best ? <p className="small muted">{say(`Best so far: ${best} / ${mockSize}.`,`Eddigi legjobb: ${best} / ${mockSize}.`)}</p> : null}
  </>;
  const count = mock.ids.filter(id => answered(mock.answers[id])).length;
  const open = mock.ids.length - count;
  const go = index => { mock.index = index; bump(); setTimeout(() => document.getElementById('mock-prompt')?.focus(),0); };
  const finish = () => {
    finishMock(mock);
    setTick(value => value+1);
    setTimeout(() => document.getElementById('mock-result')?.focus(),0);
  };
  return <section className="panel trade-mock">
    <div className="trade-drill-bar">
      <span className={'trade-timer'+(left < 120000 ? ' is-low' : '')} role="timer" aria-label={say('Time left','Hátralévő idő')}>{clock(left)}</span>
      <span>{say(`Question ${mock.index+1} of ${mock.ids.length}`,`${mock.index+1}. kérdés / ${mock.ids.length}`)}</span>
      <span>{say(`${count} answered`,`${count} megválaszolva`)}</span>
    </div>
    <MockQuestion mock={mock} onAnswer={(id,value) => { mock.answers[id] = value; bump(); }} />
    <div className="toolbar">
      <button type="button" className="btn secondary" disabled={mock.index === 0} onClick={() => go(mock.index-1)}>← {say('Previous','Előző')}</button>
      {mock.index < mock.ids.length-1 && <button type="button" className="btn" onClick={() => go(mock.index+1)}>{say('Next','Következő')} →</button>}
    </div>
    <nav className="trade-mock-grid" aria-label={say('Jump to a question','Ugrás egy kérdésre')}>
      {mock.ids.map((id,i) => <button key={id} type="button" aria-current={i === mock.index ? 'step' : undefined}
        className={answered(mock.answers[id]) ? 'is-answered' : undefined} onClick={() => go(i)}
        aria-label={say(`Question ${i+1}`,`${i+1}. kérdés`)+(answered(mock.answers[id]) ? ', '+say('answered','megválaszolva') : '')}>{i+1}</button>)}
    </nav>
    <div className="toolbar"><button type="button" className={open ? 'btn secondary' : 'btn'} onClick={finish}>
      {open ? say(`Finish with ${open} unanswered`,`Befejezés ${open} megválaszolatlan kérdéssel`) : say('Finish and see my result','Befejezés és eredmény')}</button></div>
  </section>;
}

export { MockExam, finishMock };
