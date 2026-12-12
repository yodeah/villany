import { useEffect, useRef, useState } from 'react';
import { pair } from '../data.js';
import { number, save, say, state, tr } from '../state.js';
import { award, recordBest, solveLab } from './progress.js';
import { drillQuestion, shuffle } from './calc.js';

// ---------------------------------------------------------------- Core colours
const cores = [
  {id:'L1',color:'#7a4a26',name:pair('Brown','Barna')},
  {id:'L2',color:'#1d1d1d',name:pair('Black','Fekete')},
  {id:'L3',color:'#8b9096',name:pair('Grey','Szürke')},
  {id:'N',color:'#2a63b8',name:pair('Blue','Kék')},
  {id:'PE',color:'repeating-linear-gradient(135deg,#2f8a3a 0 8px,#f2d43a 8px 16px)',name:pair('Green-and-yellow','Zöld-sárga')}
];
const roles = {L1:pair('Line 1','1. fázis'),L2:pair('Line 2','2. fázis'),L3:pair('Line 3','3. fázis'),N:pair('Neutral','Nulla'),PE:pair('Protective earth','Védővezető')};
function ColourGame({solved}) {
  const [order,setOrder] = useState(() => shuffle(cores));
  const [placed,setPlaced] = useState({});
  const [held,setHeld] = useState(null);
  const [checked,setChecked] = useState(false);
  const [started,setStarted] = useState(null);
  const [time,setTime] = useState(null);
  const free = order.filter(core => !Object.values(placed).includes(core.id));
  const pick = id => { setHeld(held === id ? null : id); setChecked(false); if (!started) setStarted(Date.now()); };
  const drop = slot => {
    if (!held) {
      if (placed[slot]) { const next = {...placed}; delete next[slot]; setPlaced(next); setChecked(false); }
      return;
    }
    const next = Object.fromEntries(Object.entries(placed).filter(([,core]) => core !== held));
    next[slot] = held;
    setPlaced(next);
    setHeld(null);
    setChecked(false);
  };
  const allPlaced = Object.keys(placed).length === cores.length;
  const right = allPlaced && cores.every(core => placed[core.id] === core.id);
  const check = () => {
    setChecked(true);
    if (!right) return;
    const seconds = Math.max(1,Math.round((Date.now()-started)/1000));
    setTime(seconds);
    const best = state.trade.best.colours;
    if (!best || seconds < best) {
      state.trade.best.colours = seconds;
      save();
    }
    solveLab('conductors');
  };
  const reset = () => { setOrder(shuffle(cores)); setPlaced({}); setHeld(null); setChecked(false); setStarted(null); setTime(null); };
  const coreById = id => cores.find(core => core.id === id);
  return <section className="panel trade-lab">
    <h2>{say('Core colour match','Érszín-párosító')}{solved && <span className="badge done">{say('Solved','Megoldva')}</span>}</h2>
    <p className="small muted">{say('Tap a core, then tap the job it does. Beat your best time.','Koppints egy érre, majd arra a szerepre, amelyet betölt. Döntsd meg a saját idődet.')}
      {state.trade.best.colours ? ' '+say(`Best: ${state.trade.best.colours} s.`,`Legjobb: ${state.trade.best.colours} mp.`) : ''}</p>
    <div className="trade-cores" role="group" aria-label={say('Cores to place','Elhelyezendő erek')}>
      {free.map(core => <button key={core.id} type="button" className="trade-core" aria-pressed={held === core.id} onClick={() => pick(core.id)}>
        <i style={{background:core.color}} aria-hidden="true" />{tr(core.name)}</button>)}
      {!free.length && <p className="small muted">{say('All cores placed. Check your answer.','Minden ér a helyén. Ellenőrizd.')}</p>}
    </div>
    <ul className="trade-slots">{cores.map(({id}) => {
      const core = placed[id] && coreById(placed[id]);
      const mark = checked && core ? (core.id === id ? 'is-right' : 'is-wrong') : '';
      return <li key={id}><button type="button" className={'trade-slot '+mark} onClick={() => drop(id)}
        aria-label={tr(roles[id])+' ('+id+'): '+(core ? tr(core.name) : say('empty','üres'))}>
        <b>{id}</b><span>{tr(roles[id])}</span>
        {core ? <span className="trade-slot-core"><i style={{background:core.color}} aria-hidden="true" />{tr(core.name)}</span> : <span className="muted small">{held ? say('Tap to place','Koppints ide') : '—'}</span>}
      </button></li>;
    })}</ul>
    <div className="toolbar"><button type="button" className="btn" disabled={!allPlaced} onClick={check}>{say('Check','Ellenőrzés')}</button>
      <button type="button" className="btn secondary" onClick={reset}>{say('Shuffle and restart','Keverés és újrakezdés')}</button></div>
    {checked && <p className={'feedback '+(right ? 'good' : 'bad')} role="status">{right ?
      say(`All correct in ${time} s! Remember: colour is a hint, testing is proof.`,`Minden helyes, ${time} mp alatt! Ne feledd: a szín csak utalás, a mérés a bizonyíték.`) :
      say('Some cores are in the wrong place. Tap a slot to take a core back.','Néhány ér rossz helyen van. Egy helyre koppintva visszaveheted az eret.')}</p>}
  </section>;
}

// ---------------------------------------------------------------- Symbols
const S = {stroke:'currentColor',strokeWidth:2.5,fill:'none',strokeLinecap:'round'};
const symbols = [
  ['lamp',pair('Lamp','Lámpa'),<g {...S}><circle cx="40" cy="30" r="14" /><path d="M30 20 L50 40 M50 20 L30 40" /><path d="M10 30 H26 M54 30 H70" /></g>],
  ['switch',pair('Switch (normally open)','Kapcsoló (záró)'),<g {...S}><path d="M10 34 H28 L50 20 M52 34 H70" /><circle cx="28" cy="34" r="2" /></g>],
  ['push-no',pair('Push button, normally open (START)','Nyomógomb, záró (START)'),<g {...S}><path d="M10 38 H28 M52 38 H70 M26 30 H54" /><path d="M40 30 V12 M34 12 H46" /></g>],
  ['push-nc',pair('Push button, normally closed (STOP)','Nyomógomb, bontó (STOP)'),<g {...S}><path d="M10 38 H28 L54 30 M54 30 V40 M54 40 H70" /><path d="M40 34 V12 M34 12 H46" /></g>],
  ['two-way',pair('Two-way switch','Váltókapcsoló'),<g {...S}><path d="M10 30 H28 L52 18 M52 18 H70 M52 42 H70" /><circle cx="28" cy="30" r="2" /></g>],
  ['socket',pair('Socket outlet','Dugaszolóaljzat'),<g {...S}><path d="M24 40 A16 16 0 0 1 56 40" /><path d="M24 40 H56 M40 40 V56" /></g>],
  ['fuse',pair('Fuse','Olvadóbiztosító'),<g {...S}><rect x="24" y="22" width="32" height="16" /><path d="M10 30 H70" /></g>],
  ['breaker',pair('Circuit breaker','Kismegszakító'),<g {...S}><path d="M10 34 H28 L50 20 M52 34 H70" /><path d="M48 30 L56 38 M56 30 L48 38" /></g>],
  ['rcd',pair('RCD','Áram-védőkapcsoló (ÁVK)'),<g {...S}><path d="M10 34 H28 L50 20 M52 34 H70" /><rect x="30" y="42" width="20" height="12" /><text x="40" y="51" fontSize="9" textAnchor="middle" stroke="none" fill="currentColor">IΔ</text><path d="M40 42 V30" strokeDasharray="2 3" /></g>],
  ['earth',pair('Earth','Földelés'),<g {...S}><path d="M40 8 V30 M24 30 H56 M30 38 H50 M36 46 H44" /></g>],
  ['motor',pair('Motor','Motor'),<g {...S}><circle cx="40" cy="30" r="18" /><text x="40" y="37" fontSize="20" textAnchor="middle" stroke="none" fill="currentColor">M</text></g>],
  ['coil',pair('Contactor coil','Mágneskapcsoló tekercse'),<g {...S}><rect x="26" y="20" width="28" height="20" /><path d="M40 6 V20 M40 40 V54" /></g>],
  ['resistor',pair('Resistor','Ellenállás'),<g {...S}><rect x="22" y="23" width="36" height="14" /><path d="M8 30 H22 M58 30 H72" /></g>],
  ['transformer',pair('Transformer','Transzformátor'),<g {...S}><circle cx="32" cy="30" r="14" /><circle cx="48" cy="30" r="14" /></g>],
  ['battery',pair('Cell or battery (DC source)','Galvánelem (egyenáramú forrás)'),<g {...S}><path d="M10 30 H34 M46 30 H70 M34 16 V44 M46 22 V38" /></g>]
];
function SymbolIcon({svg,label}) {
  return <svg className="trade-symbol" viewBox="0 0 80 60" role="img" aria-label={label}>{svg}</svg>;
}
const symbolRounds = 10;
function makeRounds() {
  return shuffle(symbols).slice(0,symbolRounds).map(([id]) => {
    const wrong = shuffle(symbols.filter(([other]) => other !== id)).slice(0,2).map(([other]) => other);
    return {id,options:shuffle([id,...wrong])};
  });
}
function SymbolGame({solved}) {
  const [rounds,setRounds] = useState(makeRounds);
  const [index,setIndex] = useState(0);
  const [picked,setPicked] = useState(null);
  const [score,setScore] = useState(0);
  const [combo,setCombo] = useState(0);
  const finished = index >= rounds.length;
  const round = rounds[index];
  const byId = id => symbols.find(([key]) => key === id);
  useEffect(() => {
    if (!finished) return;
    recordBest('symbols',score);
    if (score >= 8) solveLab('symbols');
    else if (score) award(score);
  },[finished]);
  const answer = id => {
    if (picked) return;
    setPicked(id);
    if (id === round.id) { setScore(score+1); setCombo(combo+1); } else setCombo(0);
  };
  const restart = () => { setRounds(makeRounds()); setIndex(0); setPicked(null); setScore(0); setCombo(0); };
  if (finished) return <section className="panel trade-lab">
    <h2>{say('Symbol match','Rajzjel-párosító')}{solved && <span className="badge done">{say('Solved','Megoldva')}</span>}</h2>
    <p className="trade-score">{score} / {rounds.length}</p>
    <p className={'feedback '+(score >= 8 ? 'good' : 'bad')} role="status">{score >= 8 ? say('Great reading! 8 or more solves the lab.','Remek! 8 vagy több helyes válasz teljesíti a labort.') :
      say('Get 8 or more right to solve the lab. Study the ones you missed and try again.','A labor teljesítéséhez legalább 8 helyes válasz kell. Nézd át, amit elrontottál, és próbáld újra.')}</p>
    <p className="small muted">{say(`Best: ${state.trade.best.symbols || 0} / ${symbolRounds}`,`Legjobb: ${state.trade.best.symbols || 0} / ${symbolRounds}`)}</p>
    <div className="toolbar"><button type="button" className="btn" onClick={restart}>{say('Play again','Új játék')}</button></div>
    <details className="reference"><summary>{say('All symbols','Az összes rajzjel')}</summary>
      <ul className="trade-symbol-list">{symbols.map(([id,name,svg]) => <li key={id}><SymbolIcon svg={svg} label={tr(name)} /><span>{tr(name)}</span></li>)}</ul></details>
  </section>;
  const [, name, svg] = byId(round.id);
  return <section className="panel trade-lab">
    <div className="section-heading"><h2>{say('Symbol match','Rajzjel-párosító')}</h2>
      <span className="badge">{index+1} / {rounds.length} · ✓ {score}{combo > 1 ? ` · 🔥 ${combo}` : ''}</span></div>
    <SymbolIcon svg={svg} label={say('Which symbol is this?','Melyik rajzjel ez?')} />
    <div className="trade-options">{round.options.map(id => <button key={id} type="button" aria-pressed={picked === id}
      className={picked ? (id === round.id ? 'is-right' : picked === id ? 'is-wrong' : undefined) : undefined}
      onClick={() => answer(id)}>{tr(byId(id)[1])}</button>)}</div>
    {picked && <div role="status"><p className={'feedback '+(picked === round.id ? 'good' : 'bad')}>{picked === round.id ? say('Correct.','Helyes.') : say(`Not quite. This one is: ${tr(name)}.`,`Nem egészen. Ez a jel: ${tr(name)}.`)}</p>
      <div className="toolbar"><button type="button" className="btn" onClick={() => { setIndex(index+1); setPicked(null); }}>{say('Next','Tovább')}</button></div></div>}
  </section>;
}

// ---------------------------------------------------------------- Test order
const orderSets = {
  isolation:{title:pair('Safe isolation','Biztonságos leválasztás'),steps:[
    pair('Identify the circuit to work on','Azonosítsd az áramkört'),
    pair('Switch it off at the isolator or breaker','Kapcsold le a leválasztón vagy a kismegszakítón'),
    pair('Lock it off and fit a warning tag','Zárd le, és tegyél ki figyelmeztető táblát'),
    pair('Prove the voltage tester on a known live source','Ellenőrizd a feszültségvizsgálót biztosan feszültség alatti ponton'),
    pair('Test dead between all conductors','Mérd ki a feszültségmentességet minden vezetőpár között'),
    pair('Prove the tester again','Ellenőrizd újra a vizsgálót')]},
  verification:{title:pair('Initial verification','Első ellenőrzés'),steps:[
    pair('Visual inspection','Szemrevételezés'),
    pair('Continuity of protective conductors','Védővezető folytonossága'),
    pair('Insulation resistance (500 V DC)','Szigetelési ellenállás (500 V DC)'),
    pair('Polarity','Polaritás'),
    pair('Earth fault loop impedance (power on)','Hurokimpedancia (bekapcsolt táp)'),
    pair('RCD trip time','ÁVK kioldási idő'),
    pair('Functional test','Működéspróba')]}
};
function OrderSet({id,onSolved}) {
  const set = orderSets[id];
  const [order,setOrder] = useState(() => {
    let list;
    do list = shuffle(set.steps.map((_,i) => i)); while (list.every((step,i) => step === i));
    return list;
  });
  const [held,setHeld] = useState(null);
  const [checked,setChecked] = useState(false);
  const [tries,setTries] = useState(0);
  const move = (from,to) => {
    if (to < 0 || to >= order.length) return;
    const next = [...order];
    [next[from],next[to]] = [next[to],next[from]];
    setOrder(next);
    setChecked(false);
  };
  const tap = i => {
    if (held === null) return setHeld(i);
    if (held !== i) move(held,i);
    setHeld(null);
  };
  const right = order.every((step,i) => step === i);
  const check = () => { setChecked(true); setTries(tries+1); if (right) onSolved(); };
  return <div className="trade-order">
    <h3>{tr(set.title)}</h3>
    <ol>{order.map((step,i) => <li key={step} className={checked ? (step === i ? 'is-right' : 'is-wrong') : held === i ? 'is-held' : undefined}>
      <button type="button" className="trade-order-text" aria-pressed={held === i} onClick={() => tap(i)}>{tr(set.steps[step])}</button>
      <span className="trade-order-moves">
        <button type="button" aria-label={say('Move up','Feljebb')+': '+tr(set.steps[step])} disabled={i === 0} onClick={() => move(i,i-1)}>↑</button>
        <button type="button" aria-label={say('Move down','Lejjebb')+': '+tr(set.steps[step])} disabled={i === order.length-1} onClick={() => move(i,i+1)}>↓</button>
      </span></li>)}</ol>
    <div className="toolbar"><button type="button" className="btn" onClick={check}>{say('Check order','Sorrend ellenőrzése')}</button></div>
    {checked && <p className={'feedback '+(right ? 'good' : 'bad')} role="status">{right ? say(`Correct order${tries > 1 ? ` after ${tries} tries` : ' first time'}!`,`Helyes sorrend${tries > 1 ? `, ${tries}. próbálkozásra` : ', elsőre'}!`) :
      say('Green steps are in place. Tap two steps to swap them, or use the arrows.','A zöld lépések a helyükön vannak. Két lépésre koppintva felcserélheted őket, vagy használd a nyilakat.')}</p>}
  </div>;
}
function OrderGame({solved}) {
  const [done,setDone] = useState(() => solved ? ['isolation','verification'] : []);
  const finish = id => {
    const list = done.includes(id) ? done : [...done,id];
    setDone(list);
    if (list.length === 2) solveLab('testing',30);
  };
  return <section className="panel trade-lab">
    <h2>{say('Put the steps in order','Állítsd sorrendbe a lépéseket')}{solved && <span className="badge done">{say('Solved','Megoldva')}</span>}</h2>
    <p className="small muted">{say('Tap a step, then tap where it should go. Or use the arrows. Solve both lists.','Koppints egy lépésre, majd oda, ahová kerülnie kell. Vagy használd a nyilakat. Mindkét listát oldd meg.')}</p>
    <div className="trade-lab-grid">{Object.keys(orderSets).map(id => <OrderSet key={id} id={id} onSolved={() => finish(id)} />)}</div>
  </section>;
}

// ---------------------------------------------------------------- Speed drill
const drillSeconds = 60;
function SpeedDrill() {
  const [phase,setPhase] = useState('ready');
  const [left,setLeft] = useState(drillSeconds);
  const [question,setQuestion] = useState(() => drillQuestion());
  const [score,setScore] = useState(0);
  const [combo,setCombo] = useState(0);
  const [stats,setStats] = useState({right:0,wrong:0});
  const [flash,setFlash] = useState(null);
  const [record,setRecord] = useState(false);
  const timer = useRef();
  useEffect(() => () => clearInterval(timer.current),[]);
  useEffect(() => {
    if (phase !== 'playing' || left > 0) return;
    clearInterval(timer.current);
    setPhase('done');
    setRecord(recordBest('drill',score));
    award(Math.round(score/10));
  },[left,phase]);
  const start = () => {
    setScore(0); setCombo(0); setStats({right:0,wrong:0}); setLeft(drillSeconds); setQuestion(drillQuestion()); setFlash(null); setRecord(false);
    setPhase('playing');
    clearInterval(timer.current);
    timer.current = setInterval(() => setLeft(value => value-1),1000);
  };
  const answer = option => {
    if (phase !== 'playing') return;
    const right = option === question.answer;
    const bonus = right ? 10 + Math.min(combo,5)*2 : 0;
    setScore(score+bonus);
    setCombo(right ? combo+1 : 0);
    setStats({right:stats.right+Number(right),wrong:stats.wrong+Number(!right)});
    setFlash(right ? {good:true,text:'+'+bonus} : {good:false,text:question.answer});
    setQuestion(drillQuestion());
  };
  const best = state.trade.best.drill || 0;
  return <section className="panel trade-drill">
    <div className="section-heading"><h2>{say('60-second speed drill','60 másodperces gyorsasági kör')}</h2>
      <span className="badge">{say('Best','Legjobb')} {best}</span></div>
    {phase === 'ready' && <><p>{say('Ohm’s law, power, energy, series and parallel resistance and breaker trips. Fast answers in a row build a combo bonus. Every 10 points is 1 XP.','Ohm törvénye, teljesítmény, energia, soros és párhuzamos eredő ellenállás, kismegszakító-kioldás. Az egymás utáni helyes válaszok kombóbónuszt adnak. Minden 10 pont 1 XP.')}</p>
      <div className="toolbar"><button type="button" className="btn" onClick={start}>{say('Start','Indítás')}</button></div></>}
    {phase === 'playing' && <>
      <div className="trade-drill-bar"><span className="trade-timer" aria-label={say(`${left} seconds left`,`${left} másodperc van hátra`)}>{left}s</span>
        <span>{say('Score','Pont')} <b>{score}</b></span>{combo > 1 && <span className="trade-combo">🔥 ×{combo}</span>}</div>
      <div className="trade-meter" aria-hidden="true"><div style={{width:(left/drillSeconds*100)+'%'}} /></div>
      <p className="trade-drill-question" aria-live="polite">{question.prompt}</p>
      <div className="trade-options trade-drill-options">{question.options.map(option => <button key={option} type="button" onClick={() => answer(option)}>{option}</button>)}</div>
      {flash && <p className={'trade-flash '+(flash.good ? 'good' : 'bad')} aria-live="polite">{flash.good ? flash.text : say('Answer was ','A helyes válasz: ')+flash.text}</p>}
    </>}
    {phase === 'done' && <>
      <p className="trade-score">{score}</p>
      <p role="status">{record ? say('New personal best!','Új egyéni csúcs!') : say(`Your best is ${best}.`,`A legjobb eredményed: ${best}.`)} {say(`${stats.right} right, ${stats.wrong} wrong. +${Math.round(score/10)} XP.`,`${stats.right} helyes, ${stats.wrong} hibás. +${Math.round(score/10)} XP.`)}</p>
      <div className="toolbar"><button type="button" className="btn" onClick={start}>{say('Play again','Új kör')}</button></div>
    </>}
  </section>;
}

export { ColourGame, OrderGame, SpeedDrill, SymbolGame, orderSets, symbols };
