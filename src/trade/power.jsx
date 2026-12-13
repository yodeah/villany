import { useState } from 'react';
import { pair } from '../data.js';
import { number, say, state } from '../state.js';
import { ThreePhaseLab } from './labs.jsx';
import { solveLab } from './progress.js';
import { powerTriangle } from './calc.js';
import { NumberChallenge, Segmented, Slider } from './shared.jsx';

// Typical displacement angles. Real values depend on the device and how loaded it is.
const presets = [
  ['heater',pair('Heater','Fűtőtest'),0],
  ['motor',pair('Motor, full load','Motor, teljes terhelés'),Math.round(Math.acos(0.85)*180/Math.PI)],
  ['idle',pair('Motor, nearly idle','Motor, közel üresjárásban'),Math.round(Math.acos(0.3)*180/Math.PI)]
];

function wave(shift,width,height,amplitude) {
  return Array.from({length:121},(_,i) => {
    const t = i/120;
    return (i ? 'L' : 'M')+(t*width).toFixed(1)+' '+(height/2 - amplitude*Math.sin(2*Math.PI*2*t - shift)).toFixed(1);
  }).join(' ');
}

function PowerLab() {
  const [supply,setSupply] = useState('single');
  const [amps,setAmps] = useState(10);
  const [phi,setPhi] = useState(32);
  const three = supply === 'three';
  const volts = three ? 400 : 230;
  const {s,p,q,pf} = powerTriangle(volts,amps,phi,three);
  const solved = Boolean(state.trade.labs['three-phase-power']);
  // Power triangle: P along the bottom, Q up the side, S the hypotenuse. Scaled so the largest S on this supply fits.
  const W = 300, H = 196, scale = 180/powerTriangle(volts,20,0,three).s;
  const px = Math.max(2,p*scale), qy = q*scale;
  const fmt = value => value >= 1000 ? number(value/1000,2)+' k' : number(value,0)+' ';
  return <section className="panel trade-lab">
    <h2>{say('Power factor lab','Teljesítménytényező-labor')}{solved && <span className="badge done">{say('Solved','Megoldva')}</span>}</h2>
    <p className="small muted">{say('In a motor the current lags the voltage by an angle φ. Only part of the current does work. Simplified: sine waves only. Electronic loads such as LED drivers also distort the current, so their power factor is more than just cos φ.','A motorban az áram φ szöggel késik a feszültséghez képest. Az áramnak csak egy része végez munkát. Egyszerűsítve: csak szinuszos jelekkel. Az elektronikus fogyasztók, például a LED-tápok torzítják is az áramot, ezért náluk a teljesítménytényező nem csak cos φ.')}</p>
    <div className="trade-lab-grid">
      <div>
        <svg className="trade-chart" viewBox={`0 0 ${W} 100`} role="img" aria-label={say(`Voltage and current, current lagging by ${phi} degrees`,`Feszültség és áram, az áram ${phi} fokkal késik`)}>
          <line x1="0" x2={W} y1="55" y2="55" className="axis" />
          <path d={wave(0,W,110,32)} className="wave wave-l1" />
          <path d={wave(phi*Math.PI/180,W,110,22)} className="wave" style={{stroke:'#2a63b8'}} />
          <text x="4" y="11" className="chart-label">{say('brown: voltage · blue: current','barna: feszültség · kék: áram')}</text>
        </svg>
        <svg className="trade-chart trade-power-triangle" viewBox={`0 0 ${W} ${H+8}`} role="img"
          aria-label={say(`Power triangle: P ${fmt(p)}W, Q ${fmt(q)}var, S ${fmt(s)}VA`,`Teljesítményháromszög: P ${fmt(p)}W, Q ${fmt(q)}var, S ${fmt(s)}VA`)}>
          <g transform={`translate(14 ${H})`}>
            <line x1="0" y1="0" x2={px} y2="0" className="power-p" />
            <line x1={px} y1="0" x2={px} y2={-qy} className="power-q" />
            <line x1="0" y1="0" x2={px} y2={-qy} className="power-s" />
            <text x="24" y="-5" className="chart-label">φ</text>
          </g>
          <text x={W-6} y="16" textAnchor="end" className="chart-label power-label-s">S {fmt(s)}VA</text>
          <text x={W-6} y="32" textAnchor="end" className="chart-label power-label-p">P {fmt(p)}W</text>
          <text x={W-6} y="48" textAnchor="end" className="chart-label power-label-q">Q {fmt(q)}var</text>
        </svg>
      </div>
      <div className="trade-controls">
        <Segmented label={say('Supply','Táplálás')} value={supply} onChange={setSupply}
          options={[['single',say('Single-phase 230 V','Egyfázisú 230 V')],['three',say('Three-phase 400 V','Háromfázisú 400 V')]]} />
        <Segmented label={say('Typical load','Jellemző fogyasztó')} value={presets.find(([,,angle]) => angle === phi)?.[0]} onChange={key => setPhi(presets.find(([id]) => id === key)[2])}
          options={presets.map(([id,name]) => [id,say(name.en,name.hu)])} />
        <Slider id="pf-phi" label={say('Phase angle φ','Fázisszög φ')} value={phi} min={0} max={80} unit="°" onChange={setPhi} />
        <Slider id="pf-i" label={three ? say('Line current','Vonali áram') : say('Current','Áram')} value={amps} min={1} max={20} unit="A" onChange={setAmps} />
        <div className="readout trade-readout" aria-live="polite">
          <span>{three ? 'S = √3 × U × I' : 'S = U × I'}</span><strong>{fmt(s)}VA</strong>
          <span>P = S × cos φ</span><strong>{fmt(p)}W</strong>
          <span>Q = S × sin φ</span><strong>{fmt(q)}var</strong>
          <span>cos φ</span><strong>{number(pf,2)}</strong>
        </div>
        <p className="small">{three ? say('Three-phase: P = √3 × U × I × cos φ, with U the line voltage (400 V) and I the line current.','Háromfázisú: P = √3 × U × I × cos φ, ahol U a vonali feszültség (400 V), I a vonali áram.') :
          say('A low cos φ means more current, and bigger cables and losses, for the same useful power.','Kis cos φ mellett ugyanakkora hasznos teljesítményhez nagyobb áram, így nagyobb keresztmetszet és veszteség tartozik.')}</p>
      </div>
    </div>
    <NumberChallenge solved={solved} onSolve={() => solveLab('three-phase-power',25)} answer={5.89} tolerance={0.05} unit="kW"
      prompt={pair('A three-phase motor draws 10 A per line at 400 V with cos φ = 0.85. What is its input power in kW?','Egy háromfázisú motor 400 V-on vonalanként 10 A-t vesz fel, cos φ = 0,85. Hány kW a felvett teljesítménye?')}
      hint={pair('P = √3 × 400 × 10 × 0.85. Set Three-phase, 10 A and the full-load motor in the lab to check, then convert W to kW.','P = √3 × 400 × 10 × 0,85. Ellenőrzéshez állítsd be a laborban a háromfázisú táplálást, 10 A-t és a teljes terhelésű motort, majd váltsd át W-ot kW-ra.')} />
  </section>;
}

function ThreePhaseLabs({solved}) {
  return <><ThreePhaseLab solved={solved} /><PowerLab /></>;
}

export { PowerLab, ThreePhaseLabs };
