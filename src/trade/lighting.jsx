import { useEffect, useRef, useState } from 'react';
import { pair } from '../data.js';
import { number, say, state, tr } from '../state.js';
import { solveLab } from './progress.js';
import { Segmented, Slider } from './shared.jsx';

// A staircase timer (lépcsőházi automata): push buttons in parallel trigger a timer relay that keeps the
// lights on for a set time. Simplified: the lab counts seconds where real timers are set in minutes.
const floors = [pair('Ground floor','Földszint'),pair('1st floor','1. emelet'),pair('2nd floor','2. emelet')];
const timerTasks = [
  pair('Light the stairs with any push button.','Kapcsold fel a lépcsőházat bármelyik nyomógombbal.'),
  pair('Wait: the timer switches the lights off by itself.','Várj: az automata magától lekapcsolja a világítást.'),
  pair('With the lights on, press another button. The time starts again.','Égő világításnál nyomj meg egy másik gombot. Az idő elölről indul.'),
  pair('Switch on permanent light for cleaning, then back to automatic.','Kapcsold tartós világításra a takarításhoz, majd vissza automatára.')
];

function StaircaseLab({solved}) {
  const [seconds,setSeconds] = useState(20);
  const [until,setUntil] = useState(null);
  const [now,setNow] = useState(() => Date.now());
  const [retrigger,setRetrigger] = useState('yes');
  const [permanent,setPermanent] = useState(false);
  const [pressed,setPressed] = useState(null);
  const [done,setDone] = useState(() => solved ? [0,1,2,3] : []);
  const doneRef = useRef(done);
  doneRef.current = done;
  const lit = permanent || (until !== null && until > now);
  const reach = index => {
    const list = doneRef.current;
    if (list.includes(index)) return;
    const next = [...list,index];
    doneRef.current = next;
    setDone(next);
    if (next.length === timerTasks.length && !solved) solveLab('lighting',30);
  };
  useEffect(() => {
    if (until === null) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time >= until) {
        setUntil(null);
        if (!permanent) reach(1);
      }
    },200);
    return () => clearInterval(timer);
  },[until,permanent]);
  const press = floor => {
    setPressed(floor);
    setTimeout(() => setPressed(value => value === floor ? null : value),300);
    if (permanent) return;
    const time = Date.now();
    setNow(time);
    const running = until !== null && until > time;
    if (running && retrigger === 'no') return;
    if (running) reach(2);
    else reach(0);
    setUntil(time + seconds*1000);
  };
  const togglePermanent = () => {
    if (permanent) reach(3);
    setPermanent(!permanent);
  };
  const left = until !== null && until > now ? (until-now)/1000 : 0;
  const lamp = (x,y,key) => <g key={key} transform={`translate(${x} ${y})`}><circle r="11" className={'device lamp'+(lit ? ' on' : '')} />
    <path d="M-7 -7 L7 7 M7 -7 L-7 7" className="lamp-cross" /></g>;
  return <section className="panel trade-lab">
    <h2>{say('Staircase timer lab','Lépcsőházi automata labor')}</h2>
    <p className="small muted">{say('Simplified: real timers are set in minutes, typically about 0.5 to 10, and have their own 3- or 4-wire diagrams. Here the timer counts seconds so you can watch it.','Egyszerűsítve: a valódi automatákat percekben állítják, jellemzően kb. 0,5 és 10 perc között, és saját 3 vagy 4 vezetékes bekötési rajzuk van. Itt az automata másodperceket számol, hogy követhesd.')}</p>
    <div className="trade-lab-grid">
      <svg className="trade-chart trade-stairs" viewBox="0 0 320 200" role="img"
        aria-label={say(`Three push buttons in parallel feed the timer. Lights ${lit ? 'on' : 'off'}.`,`Három párhuzamos nyomógomb vezérli az automatát. A világítás ${lit ? 'ég' : 'nem ég'}.`)}>
        <text x="6" y="16" className="chart-label">L</text><text x="6" y="192" className="chart-label">N</text>
        <line x1="16" y1="12" x2="16" y2="188" className="ladder live" />
        {[0,1,2].map(k => <g key={k}>
          <line x1="16" y1={40+k*40} x2="60" y2={40+k*40} className="ladder live" />
          <rect x="60" y={30+k*40} width="34" height="20" rx="4" className={'device'+(pressed === k ? ' pressed' : '')} />
          <text x="77" y={44+k*40} className="chart-label center tiny">{say('PUSH','NYOMÓ')}</text>
          <line x1="94" y1={40+k*40} x2="124" y2={40+k*40} className={'ladder'+(pressed === k ? ' live' : '')} />
        </g>)}
        <line x1="124" y1="40" x2="124" y2="120" className={'ladder'+(pressed !== null ? ' live' : '')} />
        <rect x="134" y="62" width="62" height="56" rx="6" className={'device timer'+(lit ? ' on' : '')} />
        <text x="165" y="84" className="chart-label center">{say('Timer','Automata')}</text>
        <text x="165" y="104" className="chart-label center big-ish">{permanent ? '∞' : left ? number(Math.ceil(left))+' s' : '—'}</text>
        <line x1="124" y1="80" x2="134" y2="80" className={'ladder'+(pressed !== null ? ' live' : '')} />
        <line x1="196" y1="90" x2="232" y2="90" className={'ladder'+(lit ? ' live' : '')} />
        <line x1="232" y1="40" x2="232" y2="160" className={'ladder'+(lit ? ' live' : '')} />
        {[40,100,160].map((y,k) => <g key={k}><line x1="232" y1={y} x2="262" y2={y} className={'ladder'+(lit ? ' live' : '')} />{lamp(274,y,k)}
          <line x1="285" y1={y} x2="304" y2={y} className="ladder" /></g>)}
        <line x1="304" y1="40" x2="304" y2="188" className="ladder" />
        <line x1="16" y1="188" x2="304" y2="188" className="ladder" />
        <line x1="165" y1="118" x2="165" y2="188" className="ladder" />
      </svg>
      <div className="trade-controls">
        <div className="trade-stair-buttons" role="group" aria-label={say('Push buttons on each floor','Nyomógombok az emeleteken')}>
          {floors.map((floor,k) => <button key={k} type="button" className="btn secondary" onClick={() => press(k)}>{tr(floor)}</button>)}
        </div>
        <div className="trade-meter" aria-hidden="true"><div style={{width:(permanent ? 100 : 100*left/seconds)+'%'}} /></div>
        <p className="readout trade-readout" aria-live="polite"><span>{say('Lights','Világítás')}</span>
          <strong>{permanent ? say('On (permanent)','Bekapcsolva (tartós)') : lit ? say(`On, ${Math.ceil(left)} s left`,`Ég, még ${Math.ceil(left)} mp`) : say('Off','Nem ég')}</strong></p>
        <Slider id="stair-time" label={say('Timer setting','Beállított idő')} value={seconds} min={10} max={60} step={5} unit="s" onChange={setSeconds} />
        <Segmented label={say('Pressing while lit','Megnyomás égő világításnál')} value={retrigger} onChange={setRetrigger}
          options={[['yes',say('Restarts the time','Újraindítja az időt')],['no',say('Is ignored','Nincs hatása')]]} />
        <div className="toolbar"><button type="button" className="btn secondary" aria-pressed={permanent} onClick={togglePermanent}>
          {permanent ? say('Back to automatic','Vissza automatára') : say('Permanent light','Tartós világítás')}</button></div>
        <ol className="trade-tasks">{timerTasks.map((task,i) => <li key={i} className={done.includes(i) ? 'is-done' : undefined}>
          <span aria-hidden="true">{done.includes(i) ? '✓' : i+1}</span>{tr(task)}{done.includes(i) && <span className="sr-only"> · {say('done','kész')}</span>}</li>)}</ol>
        {done.length === timerTasks.length && <p className="feedback good" role="status">{say('You can run a staircase timer. +30 XP the first time.','Már kezeled a lépcsőházi automatát. Első alkalommal +30 XP.')}</p>}
      </div>
    </div>
    <div className="trade-challenge">
      <h3>{say('Wire it in the workshop','Kösd be a műhelyben')}</h3>
      <p>{say('Build the switch version yourself: one corridor lamp controlled from three places with two two-way switches and an intermediate switch.','Építsd meg a kapcsolós változatot: egy folyosói lámpa három helyről, két váltókapcsolóval és egy keresztkapcsolóval.')}</p>
      <div className="toolbar"><button type="button" className="btn" data-page="house" onClick={() => { state.house.mode = 'corridor'; }}>
        {say('Open the corridor level','A folyosó szint megnyitása')}{state.house.solved.corridor ? ' ✓' : ''}</button></div>
    </div>
  </section>;
}

export { StaircaseLab, timerTasks };
