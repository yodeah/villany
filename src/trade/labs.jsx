import { useEffect, useState } from 'react';
import { pair } from '../data.js';
import { number, say, state, tr } from '../state.js';
import { solveLab } from './progress.js';
import { breakerZone, capacity, curveRange, dropFor, sections } from './calc.js';
import { ChoiceChallenge, NumberChallenge, Segmented, Slider } from './shared.jsx';

const reducedMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// Advances an angle in degrees while playing, one mains cycle every two seconds.
function usePhase(initial = 0) {
  const [angle,setAngle] = useState(initial);
  const [playing,setPlaying] = useState(false);
  useEffect(() => {
    if (!playing) return;
    let frame, last = performance.now();
    const tick = now => {
      setAngle(value => (value + (now-last)*0.18) % 360);
      last = now;
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  },[playing]);
  return {angle,setAngle,playing,setPlaying};
}

function PlayControls({phase,label,ms}) {
  return <div className="trade-play">
    <button type="button" className="btn secondary" aria-pressed={phase.playing} onClick={() => phase.setPlaying(!phase.playing)}>
      {phase.playing ? say('Pause','Szünet') : say('Play','Lejátszás')}</button>
    <Slider id={label} label={ms ? say('Time','Idő') : say('Moment in the cycle','Pillanat a perióduson belül')} value={Math.round(phase.angle)} min={0} max={359}
      unit={ms ? 'ms' : '°'} format={value => ms ? number(value/360*ms,1) : value} onChange={value => { phase.setPlaying(false); phase.setAngle(value); }} />
  </div>;
}

function wavePath(fn,width,height,samples = 160) {
  return Array.from({length:samples+1},(_,i) => {
    const x = i/samples*width;
    return (i ? 'L' : 'M')+x.toFixed(1)+' '+(height/2 - fn(i/samples)*height*0.42).toFixed(1);
  }).join(' ');
}

// ---------------------------------------------------------------- Mains AC
function SineLab({solved}) {
  const [rms,setRms] = useState(230);
  const [hz,setHz] = useState(50);
  const phase = usePhase(45);
  const window = 0.04; // seconds shown
  const peak = rms*Math.SQRT2;
  const scale = 400*Math.SQRT2;
  const cursor = phase.angle/360;
  const width = 320, height = 170;
  const instant = peak*Math.sin(2*Math.PI*hz*window*cursor);
  return <section className="panel trade-lab">
    <h2>{say('Waveform lab','Hullámforma-labor')}</h2>
    <p className="small muted">{say('The chart always shows 40 ms. Change the RMS voltage and the frequency and watch the peak and the number of cycles.','Az ábra mindig 40 ms-ot mutat. Változtasd az effektív feszültséget és a frekvenciát, és figyeld a csúcsértéket és a periódusok számát.')}</p>
    <div className="trade-lab-grid">
      <div>
        <svg className="trade-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={say(`Sine wave, ${rms} volts RMS, ${hz} hertz`,`Szinuszhullám, ${rms} V effektív, ${hz} Hz`)}>
          <line x1="0" x2={width} y1={height/2} y2={height/2} className="axis" />
          {[1,-1].map(sign => <line key={sign} x1="0" x2={width} y1={height/2-sign*(rms/scale)*height*0.42} y2={height/2-sign*(rms/scale)*height*0.42} className="rms-line" />)}
          <path d={wavePath(t => peak/scale*Math.sin(2*Math.PI*hz*window*t),width,height)} className="wave wave-l1" />
          <line x1={cursor*width} x2={cursor*width} y1="0" y2={height} className="cursor" />
          <circle cx={cursor*width} cy={height/2 - instant/scale*height*0.42} r="5" className="dot" />
          <text x="4" y="12" className="chart-label">{say('dashed: RMS level','szaggatott: effektív szint')}</text>
        </svg>
        <PlayControls phase={phase} label="ac-phase" ms={40} />
      </div>
      <div className="trade-controls">
        <Slider id="ac-rms" label={say('RMS voltage','Effektív feszültség')} value={rms} min={10} max={400} step={10} unit="V" onChange={setRms} />
        <Slider id="ac-hz" label={say('Frequency','Frekvencia')} value={hz} min={10} max={100} step={5} unit="Hz" onChange={setHz} />
        <div className="readout trade-readout" aria-live="polite">
          <span>{say('Peak','Csúcsérték')} = RMS × √2</span><strong>{number(peak,0)} V</strong>
          <span>{say('Peak to peak','Csúcstól csúcsig')}</span><strong>{number(2*peak,0)} V</strong>
          <span>{say('Period','Periódusidő')} = 1 ÷ f</span><strong>{number(1000/hz,1)} ms</strong>
          <span>{say('Right now','Ebben a pillanatban')}</span><strong>{number(instant,0)} V</strong>
        </div>
      </div>
    </div>
    <NumberChallenge solved={solved} onSolve={() => solveLab('ac')} answer={325} tolerance={5} unit="V"
      prompt={pair('Hungarian sockets supply 230 V RMS. What peak voltage does the waveform reach?','A magyar aljzatok 230 V effektív feszültséget adnak. Mekkora a hullám csúcsértéke?')}
      hint={pair('Multiply the RMS value by √2 ≈ 1.414. Set the slider to 230 V to check.','Szorozd meg az effektív értéket √2 ≈ 1,414-gyel. A csúszkát 230 V-ra állítva ellenőrizheted.')} />
  </section>;
}

// ---------------------------------------------------------------- Three-phase
const phaseColors = ['#7a4a26','#1d1d1d','#8b9096'];
function ThreePhaseLab({solved}) {
  const phase = usePhase(30);
  const [between,setBetween] = useState('ln');
  const [currents,setCurrents] = useState([12,6,3]);
  const width = 320, height = 170, scale = 325;
  const values = [0,1,2].map(k => 325*Math.sin((phase.angle - k*120)*Math.PI/180));
  const cursor = phase.angle/360;
  // Neutral current is the phasor sum of the three line currents.
  const [re,im] = currents.reduce(([x,y],amps,k) => [x+amps*Math.cos(-k*2*Math.PI/3),y+amps*Math.sin(-k*2*Math.PI/3)],[0,0]);
  const neutral = Math.hypot(re,im);
  const balanced = neutral < 0.5 && currents[0] === 12;
  useEffect(() => { if (balanced && !solved) solveLab('three-phase'); },[balanced,solved]);
  const measured = between === 'ln' ? values[0] : values[0]-values[1];
  return <section className="panel trade-lab">
    <h2>{say('Three-phase lab','Háromfázisú labor')}</h2>
    <div className="trade-lab-grid">
      <div>
        <svg className="trade-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={say('Three sine waves 120 degrees apart','Három, egymáshoz képest 120°-kal eltolt szinuszhullám')}>
          <line x1="0" x2={width} y1={height/2} y2={height/2} className="axis" />
          {[0,1,2].map(k => <path key={k} d={wavePath(t => Math.sin(2*Math.PI*t - k*2*Math.PI/3),width,height)} className="wave" style={{stroke:phaseColors[k]}} />)}
          <line x1={cursor*width} x2={cursor*width} y1="0" y2={height} className="cursor" />
          {values.map((v,k) => <circle key={k} cx={cursor*width} cy={height/2 - v/scale*height*0.42} r="5" style={{fill:phaseColors[k]}} />)}
        </svg>
        <PlayControls phase={phase} label="tp-phase" />
        <ul className="trade-phase-values">{values.map((v,k) => <li key={k}><i style={{background:phaseColors[k]}} />L{k+1} <b>{number(v,0)} V</b></li>)}
          <li><i className="sum" />{say('Sum','Összeg')} <b>{number(Math.abs(values.reduce((a,b) => a+b,0)) < 0.5 ? 0 : values.reduce((a,b) => a+b,0),0)} V</b></li></ul>
      </div>
      <div className="trade-controls">
        <Segmented label={say('Meter connected between','A műszer bekötése')} value={between} onChange={setBetween}
          options={[['ln',say('L1 and N','L1 és N')],['ll',say('L1 and L2','L1 és L2')]]} />
        <div className="readout trade-readout" aria-live="polite">
          <span>{say('Meter (RMS)','Műszer (effektív)')}</span><strong>{between === 'ln' ? '230 V' : '400 V'}</strong>
          <span>{say('At this moment','Ebben a pillanatban')}</span><strong>{number(measured,0)} V</strong>
        </div>
        <h3>{say('Loads on each line','Terhelés fázisonként')}</h3>
        {currents.map((amps,k) => <Slider key={k} id={'tp-i'+k} label={'L'+(k+1)} value={amps} min={0} max={20} unit="A"
          onChange={value => setCurrents(currents.map((old,j) => j === k ? value : old))} />)}
        <div className={'readout trade-readout'+(neutral < 0.5 ? ' is-good' : '')} aria-live="polite"><span>{say('Neutral current','Nullavezető árama')}</span><strong>{number(neutral,1)} A</strong></div>
      </div>
    </div>
    <div className="trade-challenge"><h3>{say('Challenge','Kihívás')}{solved && <span className="badge done">{say('Solved','Megoldva')}</span>}</h3>
      <p>{say('Keep L1 at 12 A and set L2 and L3 so that the neutral carries less than 0.5 A.','Hagyd L1-et 12 A-en, és állítsd be L2-t és L3-at úgy, hogy a nullán 0,5 A-nél kevesebb folyjon.')}</p>
      {balanced && <p className="feedback good" role="status">{say('Balanced! The three currents cancel in the neutral. +25 XP the first time.','Kiegyenlítve! A három áram kioltja egymást a nullán. Első alkalommal +25 XP.')}</p>}
    </div>
  </section>;
}

// ---------------------------------------------------------------- Cable sizing
function CableLab({solved}) {
  const [amps,setAmps] = useState(16);
  const [metres,setMetres] = useState(25);
  const [area,setArea] = useState(2.5);
  const [kind,setKind] = useState('other');
  const drop = dropFor(amps,metres,area);
  const percent = drop/230*100;
  const limit = kind === 'light' ? 3 : 5;
  const hot = amps > capacity[area];
  return <section className="panel trade-lab">
    <h2>{say('Cable calculator','Kábelkalkulátor')}</h2>
    <p className="small muted">{say('Single-phase 230 V, copper, simplified: capacities are approximate for PVC cable clipped to a wall. Real design uses the standard’s tables and correction factors.','Egyfázisú 230 V, réz, egyszerűsítve: a terhelhetőség falra rögzített PVC kábelre vonatkozó közelítés. A valódi tervezés a szabvány táblázatait és korrekciós tényezőit használja.')}</p>
    <div className="trade-lab-grid">
      <div className="trade-controls">
        <Slider id="cable-i" label={say('Load current','Terhelőáram')} value={amps} min={1} max={40} unit="A" onChange={setAmps} />
        <Slider id="cable-l" label={say('Cable length','Kábelhossz')} value={metres} min={5} max={100} step={5} unit="m" onChange={setMetres} />
        <Segmented label={say('Cross-section','Keresztmetszet')} value={area} onChange={setArea} options={sections.map(a => [a,number(a,1)+' mm²'])} />
        <Segmented label={say('Circuit type','Áramkör típusa')} value={kind} onChange={setKind} options={[['light',say('Lighting · 3%','Világítás · 3%')],['other',say('Other · 5%','Egyéb · 5%')]]} />
      </div>
      <div>
        <div className="trade-cable" aria-hidden="true"><span style={{'--core':Math.sqrt(area)*14+'px'}} /><span style={{'--core':Math.sqrt(area)*14+'px'}} className="blue" /></div>
        <div className="readout trade-readout" aria-live="polite">
          <span>ΔU = 2 × L × I × 0.0178 ÷ A</span><strong>{number(drop,1)} V · {number(percent,1)}%</strong>
          <span>{say('Capacity (approx.)','Terhelhetőség (kb.)')}</span><strong>{number(capacity[area],1)} A</strong>
        </div>
        <div className="trade-meter" aria-hidden="true"><div style={{width:Math.min(100,percent/limit*100)+'%'}} className={percent > limit ? 'over' : ''} /></div>
        <p className={'feedback '+(hot || percent > limit ? 'bad' : 'good')} role="status">
          {hot ? say('Too much current for this cross-section: it would overheat.','Túl nagy áram ehhez a keresztmetszethez: túlmelegedne.') :
            percent > limit ? say(`Voltage drop above the ${limit}% limit. Try a larger cross-section.`,`A feszültségesés a ${limit}%-os határ fölött van. Próbálj nagyobb keresztmetszetet.`) :
            say('Passes both checks.','Mindkét feltételnek megfelel.')}</p>
      </div>
    </div>
    <ChoiceChallenge solved={solved} onSolve={() => solveLab('cables')} answer={1} options={sections.slice(0,4).map(a => number(a,1)+' mm²')}
      prompt={pair('Job: garden lights drawing 10 A at the end of a 45 m run, lighting limit 3%. What is the smallest cross-section that passes? Use the calculator.','Feladat: kerti világítás, 10 A, 45 m-es vezetékszakasz végén, világítási határ 3%. Mi a legkisebb megfelelő keresztmetszet? Használd a kalkulátort.')}
      hint={pair('Set 10 A, 45 m and Lighting, then try each size. Lighting is often 1.5 mm², but long runs change that.','Állíts be 10 A-t, 45 m-t és Világítást, majd próbáld végig a méreteket. A világítás gyakran 1,5 mm², de hosszú szakaszon ez változik.')}
      why={pair('Right: 1.5 mm² drops about 4.6%, 2.5 mm² about 2.8%. A long run needs a bigger cable even for lights. +25 XP the first time.','Így van: 1,5 mm²-en kb. 4,6%, 2,5 mm²-en kb. 2,8% az esés. Hosszú szakaszon a világításhoz is vastagabb kábel kell. Első alkalommal +25 XP.')} />
  </section>;
}

// ---------------------------------------------------------------- Breaker curves
const zoneText = {
  none:pair('No trip. The breaker carries this current indefinitely.','Nincs kioldás. A kismegszakító tartósan elviseli ezt az áramot.'),
  slow:pair('Small overload: the thermal trip may take over an hour.','Kis túlterhelés: a hőkioldó akár egy óránál tovább is várhat.'),
  thermal:pair('Overload: the thermal trip opens it in seconds to minutes.','Túlterhelés: a hőkioldó másodpercek–percek alatt nyit.'),
  grey:pair('Grey zone: the magnetic trip may act instantly, but it is not guaranteed.','Bizonytalan sáv: az elektromágneses kioldó azonnal működhet, de nem garantált.'),
  instant:pair('Short circuit: guaranteed instant magnetic trip, under 0.1 s.','Zárlat: garantált azonnali elektromágneses kioldás, 0,1 s alatt.')
};
function BreakerLab({solved}) {
  const [curve,setCurve] = useState('B');
  const [rated,setRated] = useState(16);
  const [amps,setAmps] = useState(40);
  const multiple = amps/rated;
  const zone = breakerZone(multiple,curve);
  const [low,high] = curveRange[curve];
  // Log scales: 1–40 × In across, 0.01 s – 2 h down.
  const W = 320, H = 180;
  const x = m => Math.log(m)/Math.log(40)*W;
  const y = t => H - (Math.log10(t)+2)/(Math.log10(7200)+2)*H;
  const thermal = m => Math.min(7200,1800/((m*m)-1));
  // Sampled band: upper edge = slowest trip, lower edge = fastest trip at each multiple of In.
  const samples = [];
  for (let m = 1.13; m <= 40; m *= 1.04) samples.push(m);
  const upper = samples.map(m => `${x(m)},${y(m < high ? Math.min(7200,thermal(m)*3) : 0.1)}`).join(' ');
  const lower = samples.map(m => `${x(m)},${y(m < low ? Math.min(7200,thermal(m)/3) : 0.01)}`).reverse().join(' ');
  return <section className="panel trade-lab">
    <h2>{say('Breaker curve lab','Jelleggörbe-labor')}</h2>
    <div className="trade-lab-grid">
      <div>
        <svg className="trade-chart" viewBox={`0 0 ${W} ${H+18}`} role="img" aria-label={say(`Trip curve ${curve}${rated} with the current at ${number(multiple,1)} times rated`,`${curve}${rated} kioldási görbe, az áram a névleges ${number(multiple,1)}-szerese`)}>
          <polygon points={`${upper} ${lower}`} className="trip-band" />
          {[1,3,5,10,20].map(m => <g key={m}><line x1={x(m)} x2={x(m)} y1="0" y2={H} className="grid" /><text x={x(m)+2} y={H+14} className="chart-label">{m}×</text></g>)}
          {[0.01,1,60,3600].map(t => <g key={t}><line x1="0" x2={W} y1={y(t)} y2={y(t)} className="grid" /><text x="2" y={y(t)-2} className="chart-label">{t < 1 ? '10 ms' : t < 60 ? '1 s' : t < 3600 ? '1 min' : '1 h'}</text></g>)}
          <line x1={x(Math.min(39,Math.max(1,multiple)))} x2={x(Math.min(39,Math.max(1,multiple)))} y1="0" y2={H} className={'cursor zone-'+zone} />
        </svg>
        <p className="small muted">{say('Shaded band: where the breaker trips. Left part thermal, right drop magnetic. Illustrative shape.','Árnyékolt sáv: itt old le a kismegszakító. Bal oldalt a hőkioldó, a függőleges esés az elektromágneses kioldó. Szemléltető alak.')}</p>
      </div>
      <div className="trade-controls">
        <Segmented label={say('Curve','Jelleg')} value={curve} onChange={setCurve} options={['B','C','D'].map(c => [c,c])} />
        <Segmented label={say('Rated current','Névleges áram')} value={rated} onChange={setRated} options={[6,10,16,20,32].map(a => [a,a+' A'])} />
        <Slider id="mcb-i" label={say('Current flowing','Átfolyó áram')} value={amps} min={1} max={400} unit="A" onChange={setAmps} />
        <div className="readout trade-readout" aria-live="polite">
          <span>{say('Breaker','Kismegszakító')}</span><strong>{curve}{rated}</strong>
          <span>{say('Multiple of In','In többszöröse')}</span><strong>{number(multiple,1)} ×</strong>
          <span>{say('Instant trip from','Azonnali kioldás ettől')}</span><strong>{low*rated}–{high*rated} A</strong>
        </div>
        <p className={'feedback '+(zone === 'none' ? '' : zone === 'instant' ? 'good' : 'bad')} role="status">{tr(zoneText[zone])}</p>
      </div>
    </div>
    <NumberChallenge solved={solved} onSolve={() => solveLab('protection')} answer={80} unit="A"
      prompt={pair('What is the smallest current that is guaranteed to trip a B16 breaker instantly?','Mekkora az a legkisebb áram, amely egy B16-os kismegszakítót garantáltan azonnal lekapcsol?')}
      hint={pair('B curves trip instantly between 3 and 5 × In. Guaranteed means the top of that range.','A B jelleg 3 és 5 × In között old le azonnal. A garantált érték a sáv teteje.')} />
  </section>;
}

// ---------------------------------------------------------------- Earthing and fault loops
const systems = {
  'TN-S':pair('Separate N and PE from the transformer. Low loop impedance.','Külön N és PE a transzformátortól. Kis hurokimpedancia.'),
  'TN-C-S':pair('Combined PEN in the street, split into N and PE at the building. The most common supply in Hungary.','Közös PEN az utcai hálózatban, az épületnél szétválasztva N-re és PE-re. Magyarországon a leggyakoribb.'),
  TT:pair('The house has its own earth electrode. Loop impedance is high, so an RCD gives the protection.','A háznak saját földelője van. Nagy a hurokimpedancia, ezért az ÁVK adja a védelmet.')
};
function EarthingDiagram({system}) {
  const pen = system === 'TN-C-S';
  return <svg className="trade-chart trade-earth" viewBox="0 0 320 150" role="img" aria-label={system+': '+tr(systems[system])}>
    <circle cx="34" cy="60" r="22" className="device" /><text x="34" y="64" className="chart-label center">~</text>
    <text x="42" y="98" className="chart-label">{say('Transformer','Transzformátor')}</text>
    <line x1="56" y1="40" x2="300" y2="40" className="fault-path" /><text x="290" y="34" className="chart-label">L</text>
    <line x1="56" y1="70" x2="300" y2="70" style={{stroke:'#2a63b8'}} /><text x="290" y="84" className="chart-label">N</text>
    {system === 'TN-S' && <><line x1="56" y1="96" x2="300" y2="96" className="pe fault-path-return" /><text x="285" y="112" className="chart-label">PE</text></>}
    {pen && <><line x1="56" y1="70" x2="170" y2="70" className="pen" /><text x="100" y="64" className="chart-label">PEN</text>
      <line x1="170" y1="70" x2="170" y2="96" className="pe" /><line x1="170" y1="96" x2="300" y2="96" className="pe fault-path-return" /><text x="285" y="112" className="chart-label">PE</text></>}
    {system === 'TT' && <><line x1="260" y1="96" x2="260" y2="130" className="pe" /><line x1="250" y1="130" x2="270" y2="130" className="pe" />
      <line x1="34" y1="82" x2="34" y2="130" className="pe" /><line x1="24" y1="130" x2="44" y2="130" className="pe" />
      <path d="M44 138 Q150 150 250 138" className="earth-path" /><text x="150" y="128" className="chart-label center">{say('through the ground','a földön át')}</text>
      <line x1="230" y1="96" x2="300" y2="96" className="pe" /><text x="285" y="112" className="chart-label">PE</text></>}
    <rect x="230" y="30" width="30" height="76" rx="4" className="device appliance" /><text x="245" y="122" className="chart-label center">{say('Fault','Hiba')}</text>
    <line x1="245" y1="40" x2="245" y2="96" className="fault-path" />
  </svg>;
}
function LoopLab({solved}) {
  const [system,setSystem] = useState('TN-C-S');
  const [zs,setZs] = useState(1.2);
  const [rated,setRated] = useState(16);
  const [curve,setCurve] = useState('B');
  const fault = 230/zs;
  const needed = curveRange[curve][1]*rated;
  const maxZs = 230/needed;
  const ok = fault >= needed;
  const tt = system === 'TT';
  return <section className="panel trade-lab">
    <h2>{say('Fault loop lab','Hibahurok-labor')}</h2>
    <Segmented label={say('Earthing system','Földelési rendszer')} value={system} onChange={value => { setSystem(value); setZs(value === 'TT' ? 40 : 1.2); }} options={Object.keys(systems).map(key => [key,key])} />
    <p className="small">{tr(systems[system])}</p>
    <div className="trade-lab-grid">
      <div><EarthingDiagram system={system} />
        <p className="small muted">{say('Red: the fault current’s path from line, through the metal case, back on the protective conductor.','Piros: a hibaáram útja a fázistól a fém házon át, vissza a védővezetőn.')}</p></div>
      <div className="trade-controls">
        <Slider id="zs" label={say('Loop impedance Zs','Hurokimpedancia Zs')} value={zs} min={tt ? 5 : 0.1} max={tt ? 200 : 6} step={tt ? 5 : 0.1} unit="Ω" format={value => number(value,1)} onChange={setZs} />
        <Segmented label={say('Curve','Jelleg')} value={curve} onChange={setCurve} options={[['B','B'],['C','C']]} />
        <Segmented label={say('Breaker','Kismegszakító')} value={rated} onChange={setRated} options={[6,10,16,20,32].map(a => [a,a+' A'])} />
        <div className="readout trade-readout" aria-live="polite">
          <span>{say('Fault current','Hibaáram')} ≈ 230 ÷ Zs</span><strong>{number(fault,0)} A</strong>
          <span>{say('Needed for instant trip','Azonnali kioldáshoz kell')}</span><strong>{number(needed,0)} A</strong>
          <span>{say('Maximum Zs','Legnagyobb Zs')}</span><strong>{number(maxZs,2)} Ω</strong>
        </div>
        <p className={'feedback '+(ok ? 'good' : 'bad')} role="status">{ok ? say('The breaker disconnects the fault in time.','A kismegszakító időben lekapcsolja a hibát.') :
          tt ? say('Far too little current for the breaker. Only a 30 mA RCD protects this installation.','Túl kicsi az áram a kismegszakítóhoz. Ezt a berendezést csak a 30 mA-es ÁVK védi.') :
          say('Too little current: the case could stay live. Find the high resistance or add an RCD.','Túl kicsi az áram: a ház feszültség alatt maradhat. Keresd meg a nagy ellenállást, vagy alkalmazz ÁVK-t.')}</p>
      </div>
    </div>
    <NumberChallenge solved={solved} onSolve={() => solveLab('earthing')} answer={2.875} tolerance={0.08} unit="Ω"
      prompt={pair('What is the highest loop impedance a B16 circuit can have and still trip instantly? (230 V, no correction factors)','Legfeljebb mekkora lehet a hurokimpedancia egy B16-os áramkörben, hogy a védelem még azonnal leoldjon? (230 V, korrekciós tényezők nélkül)')}
      hint={pair('B16 needs 5 × 16 = 80 A. Zs = 230 ÷ 80.','A B16-hoz 5 × 16 = 80 A kell. Zs = 230 ÷ 80.')} />
  </section>;
}

// ---------------------------------------------------------------- Contactor control
const contactorTasks = [
  pair('Start the motor and let go of START. It keeps running.','Indítsd el a motort, és engedd el a START-ot. Tovább jár.'),
  pair('Stop it with STOP.','Állítsd le a STOP-pal.'),
  pair('While it runs, trip the overload relay. It stops, then reset it.','Járás közben old le a hőrelét. A motor megáll, utána állítsd vissza a relét.'),
  pair('Cut the hold wire, then try START. Now it only runs while you hold it.','Vágd el a tartóvezetéket, majd próbáld a START-ot. Most csak addig jár, amíg nyomod.')
];
function HoldButton({label,className,onChange,pressed}) {
  const set = value => event => { event.preventDefault(); onChange(value); };
  return <button type="button" className={'trade-push '+className} aria-pressed={pressed}
    onPointerDown={set(true)} onPointerUp={set(false)} onPointerLeave={() => pressed && onChange(false)} onPointerCancel={() => onChange(false)}
    onKeyDown={event => { if ((event.key === ' ' || event.key === 'Enter') && !event.repeat) set(true)(event); }}
    onKeyUp={event => { if (event.key === ' ' || event.key === 'Enter') set(false)(event); }}
    onContextMenu={event => event.preventDefault()}>{label}</button>;
}
function ContactorLab({solved}) {
  const [panel,setPanel] = useState({start:false,stop:false,tripped:false,hold:true,running:false});
  const [done,setDone] = useState(() => solved ? [0,1,2,3] : []);
  const {start,stop,tripped,hold,running} = panel;
  // The coil is fed through OL (NC) and STOP (NC), then START or the hold contact in parallel.
  const update = patch => {
    const next = {...panel,...patch};
    next.running = !next.tripped && !next.stop && (next.start || (next.hold && panel.running));
    const reached = [];
    if (panel.start && !next.start && next.running && next.hold) reached.push(0);
    if (panel.running && !next.running && next.stop) reached.push(1);
    if (panel.running && !next.running && next.tripped) reached.push(2);
    if (!next.hold && panel.start && !next.start && panel.running && !next.running) reached.push(3);
    setPanel(next);
    if (reached.some(index => !done.includes(index))) {
      const list = [...new Set([...done,...reached])];
      setDone(list);
      if (list.length === contactorTasks.length && !solved) solveLab('motors',40);
    }
  };
  const coil = running;
  const setStart = value => value !== start && update({start:value});
  const setStop = value => value !== stop && update({stop:value});
  const live = cls => (cls ? 'live ' : '')+'ladder';
  const feedOk = !tripped && !stop;
  return <section className="panel trade-lab">
    <h2>{say('Start/stop control panel','Indító–leállító vezérlés')}</h2>
    <p className="small muted">{say('Hold START or STOP with a finger, the mouse, or Space. Yellow lines carry control current.','Tartsd nyomva a START-ot vagy a STOP-ot ujjal, egérrel vagy a Szóközzel. A sárga vonalakon folyik vezérlőáram.')}</p>
    <div className="trade-lab-grid">
      <svg className="trade-chart trade-ladder" viewBox="0 0 320 210" role="img" aria-label={say(`Control circuit. Coil ${coil ? 'energised' : 'off'}. Motor ${running ? 'running' : 'stopped'}.`,`Vezérlőkör. Tekercs ${coil ? 'gerjesztve' : 'kikapcsolva'}. Motor ${running ? 'jár' : 'áll'}.`)}>
        <text x="8" y="16" className="chart-label">L</text><text x="8" y="204" className="chart-label">N</text>
        <line x1="20" y1="12" x2="20" y2="30" className={live(true)} />
        <rect x="8" y="30" width="24" height="24" rx="3" className={'device '+(tripped ? 'tripped' : '')} /><text x="20" y="47" className="chart-label center">OL</text>
        <line x1="20" y1="54" x2="20" y2="70" className={live(!tripped)} />
        <rect x="8" y="70" width="24" height="24" rx="3" className={'device '+(stop ? 'pressed' : '')} /><text x="20" y="86" className="chart-label center tiny">STOP</text>
        <line x1="20" y1="94" x2="20" y2="112" className={live(feedOk)} />
        <line x1="20" y1="112" x2="120" y2="112" className={live(feedOk)} />
        <line x1="20" y1="112" x2="20" y2="124" className={live(feedOk)} />
        <rect x="6" y="124" width="28" height="24" rx="3" className={'device '+(start ? 'pressed' : '')} /><text x="20" y="140" className="chart-label center tiny">START</text>
        <line x1="20" y1="148" x2="20" y2="160" className={live(feedOk && start)} />
        {hold ? <><line x1="120" y1="112" x2="120" y2="124" className={live(feedOk)} />
          <rect x="106" y="124" width="28" height="24" rx="3" className={'device '+(running ? 'pressed' : '')} /><text x="120" y="140" className="chart-label center">K1</text>
          <line x1="120" y1="148" x2="120" y2="160" className={live(feedOk && running)} /></> :
          <text x="120" y="140" className="chart-label center cut">✂</text>}
        <line x1="20" y1="160" x2="120" y2="160" className={live(coil)} />
        <line x1="70" y1="160" x2="70" y2="170" className={live(coil)} />
        <rect x="52" y="170" width="36" height="18" className={'device coil '+(coil ? 'on' : '')} /><text x="70" y="183" className="chart-label center">K1</text>
        <line x1="70" y1="188" x2="70" y2="200" className="ladder" />
        <text x="196" y="40" className="chart-label">{say('Main circuit','Főáramkör')}</text>
        {[0,1,2].map(k => <line key={k} x1={200+k*20} y1="48" x2={200+k*20} y2="120" className={'ladder '+(running ? 'live' : '')} />)}
        <rect x="190" y="74" width="60" height="16" className={'device '+(running ? 'on' : '')} /><text x="220" y="86" className="chart-label center">K1</text>
        <g className={'motor '+(running && !reducedMotion() ? 'spinning' : '')} transform="translate(220 160)"><circle r="30" className="device" />
          <text y="7" className="chart-label center big">M</text><path d="M0 -24 L6 -14 L-6 -14 Z" className="motor-arrow" /></g>
      </svg>
      <div className="trade-controls">
        <div className="trade-panel-buttons">
          <HoldButton label="START" className="start" pressed={start} onChange={setStart} />
          <HoldButton label="STOP" className="stop" pressed={stop} onChange={setStop} />
        </div>
        <div className="toolbar">
          <button type="button" className="btn secondary" aria-pressed={tripped} onClick={() => update({tripped:!tripped})}>{tripped ? say('Reset overload relay','Hőrelé visszaállítása') : say('Trip overload relay','Hőrelé leoldása')}</button>
          <button type="button" className="btn secondary" aria-pressed={!hold} onClick={() => update({hold:!hold})}>{hold ? say('Cut the hold wire','Tartóvezeték elvágása') : say('Reconnect hold wire','Tartóvezeték visszakötése')}</button>
        </div>
        <p className="readout trade-readout" aria-live="polite"><span>{say('Motor','Motor')}</span><strong>{running ? say('Running','Jár') : say('Stopped','Áll')}</strong></p>
        <ol className="trade-tasks">{contactorTasks.map((task,i) => <li key={i} className={done.includes(i) ? 'is-done' : undefined}>
          <span aria-hidden="true">{done.includes(i) ? '✓' : i+1}</span>{tr(task)}{done.includes(i) && <span className="sr-only"> · {say('done','kész')}</span>}</li>)}</ol>
        {done.length === contactorTasks.length && <p className="feedback good" role="status">{say('You know how self-holding works. +40 XP the first time.','Érted az öntartás működését. Első alkalommal +40 XP.')}</p>}
      </div>
    </div>
  </section>;
}

export { BreakerLab, CableLab, ContactorLab, HoldButton, LoopLab, SineLab, ThreePhaseLab, reducedMotion };
