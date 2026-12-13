import { useState } from 'react';
import { pair } from '../data.js';
import { say, state, tr } from '../state.js';
import { solveLab } from './progress.js';
import { planCounts, plans } from './plans.js';
import { SymbolGame } from './games.jsx';

// Installation-plan symbols in the IEC 60617 style, simplified, centred on 0,0.
const planSymbols = {
  lamp:<g><circle r="6" /><path d="M-4.2 -4.2 L4.2 4.2 M4.2 -4.2 L-4.2 4.2" /></g>,
  socket:<g><path d="M-7 1 A7 7 0 0 1 7 1 Z" /><path d="M0 1 V7" /></g>,
  switch:<g><circle r="2.6" className="fill" /><path d="M1.8 -1.8 L8 -8 L11 -5" /></g>,
  twoway:<g><circle r="2.6" className="fill" /><path d="M1.8 -1.8 L8 -8 L11 -5 M-1.8 1.8 L-8 8 L-11 5" /></g>,
  board:<g><rect x="-9" y="-5" width="18" height="10" /><path d="M-9 -5 L9 5 L-9 5 Z" className="fill" /></g>
};
const names = {
  socket:pair('Socket outlets','Dugaszolóaljzatok'),lamp:pair('Lamps (lighting points)','Lámpák (lámpahelyek)'),
  switch:pair('One-way switches','Egypólusú kapcsolók'),twoway:pair('Two-way switches','Váltókapcsolók'),
  cores:pair('Cores in the cable between the two-way switches','Erek száma a váltókapcsolók közötti kábelben'),
  board:pair('Distribution board','Elosztó')
};
const rows = ['socket','lamp','switch','twoway','cores'];

function Ticks({from,to,count}) {
  const [x1,y1] = from, [x2,y2] = to;
  const mx = (x1+x2)/2, my = (y1+y2)/2, length = Math.hypot(x2-x1,y2-y1);
  const ux = (x2-x1)/length, uy = (y2-y1)/length;
  return <g className="plan-run"><line x1={x1} y1={y1} x2={x2} y2={y2} />
    {Array.from({length:count},(_,i) => {
      const offset = (i-(count-1)/2)*4, cx = mx+ux*offset, cy = my+uy*offset;
      return <line key={i} x1={cx-uy*5+ux*2} y1={cy+ux*5+uy*2} x2={cx+uy*5-ux*2} y2={cy-ux*5-uy*2} />;
    })}</g>;
}

function PlanDrawing({plan}) {
  return <svg className="trade-chart trade-plan" viewBox="-4 -4 328 228" role="img"
    aria-label={say(`Installation plan: ${tr(plan.title)}. Count the symbols in each room.`,`Szerelési rajz: ${tr(plan.title)}. Számold meg a jeleket a helyiségekben.`)}>
    {plan.rooms.map(([x,y,w,h,name],i) => <g key={i}><rect x={x} y={y} width={w} height={h} className="plan-room" />
      <text x={x+w/2} y={y+11} className="chart-label center plan-room-label">{tr(name)}</text></g>)}
    {plan.runs.map(([from,to,count],i) => <Ticks key={i} from={from} to={to} count={count} />)}
    {plan.items.map(([type,x,y],i) => <g key={i} transform={`translate(${x} ${y}) scale(1.25)`} className="plan-symbol">{planSymbols[type]}</g>)}
  </svg>;
}

function PlanGame() {
  const [index,setIndex] = useState(0);
  const [answers,setAnswers] = useState({});
  const [checked,setChecked] = useState(false);
  const plan = plans[index];
  const counts = planCounts(plan);
  const solved = Boolean(state.trade.labs['symbols-plan']);
  const value = key => answers[key] ?? 0;
  const set = (key,next) => { setAnswers({...answers,[key]:Math.max(0,Math.min(30,next))}); setChecked(false); };
  const right = rows.every(key => value(key) === counts[key]);
  const check = () => { setChecked(true); if (right) solveLab('symbols-plan',30); };
  return <section className="panel trade-lab">
    <h2>{say('Read the plan','Olvasd le a rajzot')}{solved && <span className="badge done">{say('Solved','Megoldva')}</span>}</h2>
    <p className="small muted">{say('Write the bill of materials for this plan: count each kind of fitting, and read the core count from the ticks on the cable. Simplified symbols in the IEC 60617 installation style; real plans also show circuits, heights and cable types.','Készítsd el az anyagkiírást ehhez a rajzhoz: számold meg a szerelvényeket fajtánként, és olvasd le a kábel erszámát a vonásokról. Egyszerűsített, IEC 60617 szerinti szerelési rajzjelek; a valódi rajzok az áramköröket, a szerelési magasságot és a kábeltípust is jelölik.')}</p>
    <div className="trade-lab-grid">
      <div>
        <PlanDrawing plan={plan} />
        <ul className="trade-plan-legend">{Object.keys(planSymbols).map(type => <li key={type}>
          <svg viewBox="-14 -12 28 24" aria-hidden="true" className="plan-symbol">{planSymbols[type]}</svg>{tr(names[type])}</li>)}</ul>
      </div>
      <div className="trade-controls">
        <h3>{tr(plan.title)}</h3>
        {rows.map(key => <div key={key} className={'trade-count'+(checked ? (value(key) === counts[key] ? ' is-right' : ' is-wrong') : '')}>
          <label htmlFor={'plan-'+key}>{tr(names[key])}</label>
          <span className="trade-count-input">
            <button type="button" aria-label={say('One less','Eggyel kevesebb')+': '+tr(names[key])} onClick={() => set(key,value(key)-1)}>−</button>
            <input id={'plan-'+key} type="number" inputMode="numeric" min="0" max="30" value={value(key)}
              onChange={event => set(key,Number(event.target.value) || 0)} />
            <button type="button" aria-label={say('One more','Eggyel több')+': '+tr(names[key])} onClick={() => set(key,value(key)+1)}>+</button>
          </span>
        </div>)}
        <div className="toolbar"><button type="button" className="btn" onClick={check}>{say('Check the list','Lista ellenőrzése')}</button>
          <button type="button" className="btn secondary" onClick={() => { setIndex((index+1) % plans.length); setAnswers({}); setChecked(false); }}>{say('Another plan','Másik rajz')}</button></div>
        {checked && <p className={'feedback '+(right ? 'good' : 'bad')} role="status">{right ?
          say('Your bill of materials matches the plan. +30 XP the first time.','Az anyagkiírásod egyezik a rajzzal. Első alkalommal +30 XP.') :
          say('Some counts are off (marked red). Go room by room, and remember a two-way switch has two flags.','Néhány szám nem stimmel (pirossal jelölve). Haladj helyiségről helyiségre, és ne feledd: a váltókapcsoló jelén két zászló van.')}</p>}
      </div>
    </div>
  </section>;
}

function SymbolLabs({solved}) {
  return <><SymbolGame solved={solved} /><PlanGame /></>;
}

export { PlanGame, SymbolLabs };
