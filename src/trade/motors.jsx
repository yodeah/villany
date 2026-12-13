import { useEffect, useRef, useState } from 'react';
import { pair } from '../data.js';
import { number, say, state, tr } from '../state.js';
import { ContactorLab, HoldButton, reducedMotion } from './labs.jsx';
import { solveLab } from './progress.js';
import { runUp } from './calc.js';
import { Segmented, Slider } from './shared.jsx';

// Two more control circuits for the motors module. Each has its own task list and its own XP;
// the module counts as complete with the start/stop panel, as before.

function Tasks({tasks,done}) {
  return <ol className="trade-tasks">{tasks.map((task,i) => <li key={i} className={done.includes(i) ? 'is-done' : undefined}>
    <span aria-hidden="true">{done.includes(i) ? '✓' : i+1}</span>{tr(task)}{done.includes(i) && <span className="sr-only"> · {say('done','kész')}</span>}</li>)}</ol>;
}

// Keeps a task list in step with clicks that arrive faster than renders.
function useTasks(id,count,xp) {
  const solved = Boolean(state.trade.labs[id]);
  const [done,setDone] = useState(() => solved ? Array.from({length:count},(_,i) => i) : []);
  const ref = useRef(done);
  const reach = (...indexes) => {
    const next = [...new Set([...ref.current,...indexes])];
    if (next.length === ref.current.length) return;
    ref.current = next;
    setDone(next);
    if (next.length === count) solveLab(id,xp);
  };
  return [done,reach,solved];
}

function MotorIcon({direction,label}) {
  const spin = direction && !reducedMotion() ? (direction > 0 ? 'spinning' : 'spinning reverse') : '';
  return <svg className="trade-chart trade-motor-icon" viewBox="0 0 120 90" role="img" aria-label={label}>
    <g transform="translate(60 45)"><g className={'motor '+spin}><circle r="30" className="device" />
      <text y="7" className="chart-label center big">M</text>
      <path d={direction < 0 ? 'M0 -24 L-6 -14 L6 -14 Z' : 'M0 -24 L6 -14 L-6 -14 Z'} className="motor-arrow" /></g></g>
    <text x="60" y="86" className="chart-label center">3~</text>
  </svg>;
}

// ---------------------------------------------------------------- Forward/reverse
const reverseTasks = [
  pair('Run the motor forward, then stop it.','Indítsd előre a motort, majd állítsd le.'),
  pair('Run it in reverse.','Indítsd hátra.'),
  pair('While it runs forward, press REVERSE. The interlock blocks it.','Előre járás közben nyomd meg a HÁTRA gombot. A reteszelés megakadályozza.'),
  pair('Remove the interlock and try the same. See why it is there, then reset.','Kösd ki a reteszelést, és próbáld meg ugyanezt. Lásd, miért kell, majd állítsd vissza.')
];
function ReversingLab() {
  const [panel,setPanel] = useState({fwd:false,rev:false,stop:false,k1:false,k2:false,interlock:true,fault:false});
  const [done,reach] = useTasks('motors-reverse',reverseTasks.length,40);
  const {fwd,rev,stop,k1,k2,interlock,fault} = panel;
  const update = patch => {
    const next = {...panel,...patch};
    const feed = !next.fault && !next.stop;
    // K1 is checked first, so if both buttons are pressed together forward wins.
    next.k1 = feed && (next.fwd || panel.k1) && (!next.interlock || !panel.k2);
    next.k2 = feed && (next.rev || panel.k2) && (!next.interlock || !next.k1);
    if (next.k1 && next.k2) { next.fault = true; next.k1 = next.k2 = false; }
    if (panel.k1 && !next.k1 && next.stop) reach(0);
    if (next.k2) reach(1);
    if (panel.k1 && next.k1 && next.rev && !panel.rev && next.interlock) reach(2);
    if (next.fault && !panel.fault) reach(3);
    setPanel(next);
  };
  const set = key => value => value !== panel[key] && update({[key]:value});
  const feed = !fault && !stop;
  const live = on => 'ladder'+(on ? ' live' : '');
  const holdF = feed && (fwd || k1), holdR = feed && (rev || k2);
  const branch = (x,start,hold,label,holdLabel,lock,lockLabel,coil,coilLabel,pressed) => <g>
    <line x1={x} y1="104" x2={x} y2="116" className={live(feed)} />
    <line x1={x} y1="104" x2={x+44} y2="104" className={live(feed)} />
    <rect x={x-15} y="116" width="30" height="22" rx="3" className={'device '+(pressed ? 'pressed' : '')} /><text x={x} y="131" className="chart-label center tiny">{label}</text>
    <line x1={x+44} y1="104" x2={x+44} y2="116" className={live(feed)} />
    <rect x={x+30} y="116" width="28" height="22" rx="3" className={'device '+(hold ? 'pressed' : '')} /><text x={x+44} y="131" className="chart-label center tiny">{holdLabel}</text>
    <line x1={x} y1="138" x2={x} y2="150" className={live(feed && pressed)} /><line x1={x+44} y1="138" x2={x+44} y2="150" className={live(feed && hold)} />
    <line x1={x} y1="150" x2={x+44} y2="150" className={live(start)} />
    <line x1={x} y1="150" x2={x} y2="160" className={live(start)} />
    {interlock ? <><rect x={x-15} y="160" width="30" height="22" rx="3" className={'device '+(lock ? '' : 'tripped')} /><text x={x} y="175" className="chart-label center tiny">{lockLabel}</text></> :
      <><line x1={x} y1="160" x2={x} y2="182" className={live(start)} /><text x={x+12} y="175" className="chart-label cut">✂</text></>}
    <line x1={x} y1="182" x2={x} y2="194" className={live(coil)} />
    <rect x={x-17} y="194" width="34" height="18" className={'device coil '+(coil ? 'on' : '')} /><text x={x} y="207" className="chart-label center">{coilLabel}</text>
    <line x1={x} y1="212" x2={x} y2="224" className="ladder" />
  </g>;
  return <div className="trade-motor-panel">
    <p className="small muted">{say('K1 runs the motor forward. K2 swaps two lines, so it runs in reverse. A normally closed contact of each contactor sits in the other’s coil circuit: that is the electrical interlock.','A K1 előre forgatja a motort. A K2 felcserél két fázist, így a motor hátrafelé forog. Mindkét mágneskapcsoló egy-egy bontó érintkezője a másik tekercskörében van: ez a villamos reteszelés.')}</p>
    <div className="trade-lab-grid">
      <svg className="trade-chart trade-ladder" viewBox="0 0 320 232" role="img"
        aria-label={say(`Forward/reverse control. K1 ${k1 ? 'on' : 'off'}, K2 ${k2 ? 'on' : 'off'}${interlock ? '' : ', interlock removed'}.`,`Irányváltó vezérlés. K1 ${k1 ? 'be' : 'ki'}, K2 ${k2 ? 'be' : 'ki'}${interlock ? '' : ', reteszelés kikötve'}.`)}>
        <text x="8" y="16" className="chart-label">L</text><text x="8" y="230" className="chart-label">N</text>
        <line x1="20" y1="12" x2="20" y2="30" className={live(!fault)} />
        <rect x="8" y="30" width="24" height="22" rx="3" className={'device '+(fault ? 'tripped' : '')} /><text x="20" y="45" className="chart-label center">Q1</text>
        <line x1="20" y1="52" x2="20" y2="62" className={live(!fault)} />
        <rect x="8" y="62" width="24" height="22" rx="3" className={'device '+(stop ? 'pressed' : '')} /><text x="20" y="77" className="chart-label center tiny">STOP</text>
        <line x1="20" y1="84" x2="20" y2="104" className={live(feed)} /><line x1="20" y1="104" x2="180" y2="104" className={live(feed)} />
        {branch(60,holdF,k1,say('FWD','ELŐRE'),'K1',!k2,'K2',k1,'K1',fwd)}
        {branch(180,holdR,k2,say('REV','HÁTRA'),'K2',!k1,'K1',k2,'K2',rev)}
        <line x1="60" y1="224" x2="180" y2="224" className="ladder" /><line x1="20" y1="224" x2="60" y2="224" className="ladder" />
        <text x="290" y="120" className="chart-label center">{k1 ? 'L1 L2 L3' : k2 ? 'L3 L2 L1' : '—'}</text>
        <text x="290" y="134" className="chart-label center">→ U V W</text>
      </svg>
      <div className="trade-controls">
        <MotorIcon direction={k1 ? 1 : k2 ? -1 : 0} label={say(k1 ? 'Motor running forward' : k2 ? 'Motor running in reverse' : 'Motor stopped',k1 ? 'A motor előre forog' : k2 ? 'A motor hátra forog' : 'A motor áll')} />
        <div className="trade-panel-buttons">
          <HoldButton label={say('FWD','ELŐRE')} className="start" pressed={fwd} onChange={set('fwd')} />
          <HoldButton label={say('REV','HÁTRA')} className="start alt" pressed={rev} onChange={set('rev')} />
          <HoldButton label="STOP" className="stop" pressed={stop} onChange={set('stop')} />
        </div>
        {fault && <p className="feedback bad" role="alert">{say('Both contactors closed: L1 and L3 were shorted together through the main contacts, and the motor circuit breaker Q1 tripped. In a real panel this can weld contacts or start a fire.','Mindkét mágneskapcsoló behúzott: az L1 és az L3 a főérintkezőkön át rövidre záródott, és a Q1 motorvédő kismegszakító leoldott. Valódi szekrényben ez összehegesztheti az érintkezőket vagy tüzet okozhat.')}</p>}
        <div className="toolbar">
          {!fault && <button type="button" className="btn secondary" aria-pressed={!interlock} onClick={() => update({interlock:!interlock})}>{interlock ? say('Remove the interlock','Reteszelés kikötése') : say('Reconnect the interlock','Reteszelés visszakötése')}</button>}
          {fault && <button type="button" className="btn" onClick={() => update({fault:false,interlock:true})}>{say('Reconnect the interlock and reset Q1','Reteszelés visszakötése és Q1 visszakapcsolása')}</button>}
        </div>
        <Tasks tasks={reverseTasks} done={done} />
        {done.length === reverseTasks.length && <p className="feedback good" role="status">{say('You can wire a reversing circuit safely. +40 XP the first time.','Biztonságosan be tudsz kötni egy irányváltó kapcsolást. Első alkalommal +40 XP.')}</p>}
      </div>
    </div>
  </div>;
}

// ---------------------------------------------------------------- Star-delta
// Currents are rough multiples of the rated current, for comparison only.
const starDeltaTasks = [
  pair('Press START. The motor starts in star.','Nyomd meg a START-ot. A motor csillagban indul.'),
  pair('Let the timer switch it over to delta.','Hagyd, hogy az időrelé átkapcsolja deltába.'),
  pair('Set the timer so the changeover happens once the motor is up to speed.','Állítsd be az időrelét úgy, hogy az átkapcsolás a felpörgés után történjen.'),
  pair('Stop the motor while it runs in delta.','Állítsd le a deltában járó motort.')
];
function StarDeltaLab() {
  const [delay,setDelay] = useState(2);
  const [panel,setPanel] = useState({start:false,stop:false,tripped:false,k1:false,phase:'off',since:0,surge:null});
  const [now,setNow] = useState(() => Date.now());
  const [done,reach] = useTasks('motors-stardelta',starDeltaTasks.length,40);
  const {start,stop,tripped,k1,phase,since,surge} = panel;
  useEffect(() => {
    if (phase !== 'star') return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (time-since >= delay*1000) {
        const speed = runUp((time-since)/1000);
        setPanel(value => value.phase === 'star' ? {...value,phase:'delta',surge:1+5*(1-speed)} : value);
        reach(1);
        if (speed >= 0.9) reach(2);
      }
    },100);
    return () => clearInterval(timer);
  },[phase,since,delay]);
  const update = patch => {
    const next = {...panel,...patch};
    next.k1 = !next.tripped && !next.stop && (next.start || panel.k1);
    if (next.k1 && !panel.k1) { next.phase = 'star'; next.since = Date.now(); next.surge = null; setNow(next.since); reach(0); }
    if (!next.k1) next.phase = 'off';
    if (panel.phase === 'delta' && !next.k1 && next.stop) reach(3);
    setPanel(next);
  };
  const set = key => value => value !== panel[key] && update({[key]:value});
  const elapsed = phase === 'star' ? Math.max(0,(now-since)/1000) : 0;
  const speed = phase === 'off' ? 0 : phase === 'delta' ? 1 : runUp(elapsed);
  const current = phase === 'off' ? 0 : phase === 'star' ? Math.max(1,2-1.6*speed) : 1;
  const star = phase === 'star', delta = phase === 'delta';
  const feed = !tripped && !stop;
  const live = on => 'ladder'+(on ? ' live' : '');
  const column = (x,parts,coil,label) => <g>
    <line x1={x} y1="150" x2={x} y2="160" className={live(k1)} />
    {parts.map(([text,closed],i) => <g key={i}><rect x={x-17} y={160+i*28} width="34" height="20" rx="3" className={'device '+(closed ? 'pressed' : '')} />
      <text x={x} y={174+i*28} className="chart-label center tiny">{text}</text>
      <line x1={x} y1={180+i*28} x2={x} y2={188+i*28} className={live(k1 && parts.slice(0,i+1).every(([,c]) => c))} /></g>)}
    <rect x={x-17} y={160+parts.length*28} width="34" height="18" className={'device coil '+(coil ? 'on' : '')} /><text x={x} y={173+parts.length*28} className="chart-label center">{label}</text>
    <line x1={x} y1={178+parts.length*28} x2={x} y2="236" className="ladder" />
  </g>;
  return <div className="trade-motor-panel">
    <p className="small muted">{say('K1 is the main contactor. KY makes the star connection and KΔ the delta. The timer KT opens KY and then closes KΔ. KY and KΔ interlock each other. Simplified model: real changeovers include a short dead time, and the timer is set from the motor’s real run-up.','A K1 a fő mágneskapcsoló, a KY hozza létre a csillag-, a KΔ a deltakapcsolást. A KT időrelé bontja a KY-t, majd zárja a KΔ-t. A KY és a KΔ reteszeli egymást. Egyszerűsített modell: a valódi átkapcsolásban rövid holtidő van, az időt pedig a motor valós felfutásához állítják.')}</p>
    <div className="trade-lab-grid">
      <svg className="trade-chart trade-ladder" viewBox="0 0 320 244" role="img"
        aria-label={say(`Star-delta control. ${phase === 'off' ? 'Stopped' : phase === 'star' ? 'Running in star' : 'Running in delta'}.`,`Csillag-delta vezérlés. ${phase === 'off' ? 'Áll' : phase === 'star' ? 'Csillagban jár' : 'Deltában jár'}.`)}>
        <text x="8" y="16" className="chart-label">L</text><text x="8" y="240" className="chart-label">N</text>
        <line x1="20" y1="12" x2="20" y2="26" className={live(true)} />
        <rect x="8" y="26" width="24" height="22" rx="3" className={'device '+(tripped ? 'tripped' : '')} /><text x="20" y="41" className="chart-label center">OL</text>
        <line x1="20" y1="48" x2="20" y2="58" className={live(!tripped)} />
        <rect x="8" y="58" width="24" height="22" rx="3" className={'device '+(stop ? 'pressed' : '')} /><text x="20" y="73" className="chart-label center tiny">STOP</text>
        <line x1="20" y1="80" x2="20" y2="96" className={live(feed)} /><line x1="20" y1="96" x2="80" y2="96" className={live(feed)} />
        <rect x="6" y="104" width="28" height="22" rx="3" className={'device '+(start ? 'pressed' : '')} /><text x="20" y="119" className="chart-label center tiny">START</text>
        <line x1="20" y1="96" x2="20" y2="104" className={live(feed)} />
        <line x1="80" y1="96" x2="80" y2="104" className={live(feed)} />
        <rect x="66" y="104" width="28" height="22" rx="3" className={'device '+(k1 ? 'pressed' : '')} /><text x="80" y="119" className="chart-label center">K1</text>
        <line x1="20" y1="126" x2="20" y2="150" className={live(k1)} /><line x1="80" y1="126" x2="80" y2="150" className={live(k1)} />
        <line x1="20" y1="150" x2="270" y2="150" className={live(k1)} />
        {column(40,[],k1,'K1')}
        {column(110,[],k1,'KT')}
        {column(180,[['KT',!delta],['KΔ',!delta]],star,'KY')}
        {column(250,[['KT',delta],['KY',!star]],delta,'KΔ')}
        <line x1="20" y1="236" x2="250" y2="236" className="ladder" />
      </svg>
      <div className="trade-controls">
        <MotorIcon direction={phase === 'off' ? 0 : 1} label={say(`Motor ${phase === 'off' ? 'stopped' : phase === 'star' ? 'running up in star' : 'running in delta'}`,`A motor ${phase === 'off' ? 'áll' : phase === 'star' ? 'csillagban gyorsul' : 'deltában jár'}`)} />
        <div className="trade-panel-buttons">
          <HoldButton label="START" className="start" pressed={start} onChange={set('start')} />
          <HoldButton label="STOP" className="stop" pressed={stop} onChange={set('stop')} />
        </div>
        <Slider id="kt-delay" label={say('Timer KT','KT időrelé')} value={delay} min={1} max={8} step={0.5} unit="s" format={value => number(value,1)} onChange={setDelay} />
        <div className="readout trade-readout" aria-live="polite">
          <span>{say('Connection','Kapcsolás')}</span><strong>{phase === 'off' ? '—' : phase === 'star' ? say('Star (Y)','Csillag (Y)') : 'Delta (Δ)'}</strong>
          <span>{say('Speed','Fordulatszám')}</span><strong>{number(speed*100,0)}%</strong>
          <span>{say('Current','Áram')}</span><strong>{number(current,1)} × In</strong>
        </div>
        <div className="trade-meter" aria-hidden="true"><div style={{width:(speed*100)+'%'}} /></div>
        {surge !== null && <p className={'feedback '+(surge <= 1.5 ? 'good' : 'bad')} role="status">{surge <= 1.5 ?
          say(`Smooth changeover: the motor was up to speed, so the switch to delta drew only about ${number(surge,1)} × In.`,`Sima átkapcsolás: a motor már felpörgött, így a deltára váltáskor csak kb. ${number(surge,1)} × In áramot vett fel.`) :
          say(`Too early: the motor was not up to speed, so the switch to delta drew a surge of about ${number(surge,1)} × In. Lengthen the timer.`,`Túl korán: a motor még nem pörgött fel, így a deltára váltáskor kb. ${number(surge,1)} × In áramlökés lépett fel. Növeld az időt.`)}</p>}
        <div className="toolbar"><button type="button" className="btn secondary" aria-pressed={tripped} onClick={() => update({tripped:!tripped})}>{tripped ? say('Reset overload relay','Hőrelé visszaállítása') : say('Trip overload relay','Hőrelé leoldása')}</button></div>
        <p className="small muted">{say('Direct-on-line, the same motor would draw about 6 × In at start. In star it draws about a third of that.','Közvetlen indításkor ugyanez a motor kb. 6 × In áramot venne fel. Csillagban ennek nagyjából a harmadát.')}</p>
        <Tasks tasks={starDeltaTasks} done={done} />
        {done.length === starDeltaTasks.length && <p className="feedback good" role="status">{say('You can set up a star-delta starter. +40 XP the first time.','Be tudsz állítani egy csillag-delta indítót. Első alkalommal +40 XP.')}</p>}
      </div>
    </div>
  </div>;
}

function MotorLabs({solved}) {
  const [circuit,setCircuit] = useState('hold');
  const mark = id => state.trade.labs[id] ? ' ✓' : '';
  return <>
    <section className="panel trade-lab trade-motor-picker">
      <h2>{say('Control circuits','Vezérlések')}</h2>
      <Segmented label={say('Choose a control circuit','Válassz vezérlést')} value={circuit} onChange={setCircuit}
        options={[['hold',say('Start/stop','Indítás/leállítás')+mark('motors')],['reverse',say('Forward/reverse','Irányváltás')+mark('motors-reverse')],['stardelta',say('Star-delta','Csillag-delta')+mark('motors-stardelta')]]} />
    </section>
    {circuit === 'hold' ? <ContactorLab solved={solved} /> : <section className="panel trade-lab">
      <h2>{circuit === 'reverse' ? say('Forward/reverse with interlock','Irányváltás reteszeléssel') : say('Star-delta starter','Csillag-delta indító')}</h2>
      {circuit === 'reverse' ? <ReversingLab /> : <StarDeltaLab />}
    </section>}
  </>;
}

export { MotorLabs };
