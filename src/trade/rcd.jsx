import { useState } from 'react';
import { pair } from '../data.js';
import { number, say, state, tr } from '../state.js';
import { LoopLab } from './labs.jsx';
import { solveLab } from './progress.js';
import { rcdLimits, rcdPass, rcdTrip } from './calc.js';
import { ChoiceChallenge, Segmented } from './shared.jsx';

// A simulated RCD tester on a board with three 30 mA RCDs, one per flat.
const flats = [
  {id:'1',device:'good',name:pair('Flat 1','1. lakás')},
  {id:'2',device:'slow',name:pair('Flat 2','2. lakás')},
  {id:'3',device:'touchy',name:pair('Flat 3','3. lakás')}
];
const multiples = [0.5,1,5];
const expected = {
  0.5:pair('must not trip','nem oldhat le'),
  1:pair('trip within 300 ms','300 ms-on belül leold'),
  5:pair('trip within 40 ms','40 ms-on belül leold')
};

function RcdTester() {
  const [flat,setFlat] = useState('1');
  const [multiple,setMultiple] = useState(0.5);
  const [log,setLog] = useState([]);
  const solved = Boolean(state.trade.labs['earthing-rcd']);
  const run = () => {
    const device = flats.find(item => item.id === flat).device;
    const ms = rcdTrip(device,multiple);
    setLog([{flat,multiple,ms,pass:rcdPass(multiple,ms),at:Date.now()},...log.filter(row => row.flat !== flat || row.multiple !== multiple)]);
  };
  const last = log[0];
  const rows = flats.flatMap(item => multiples.map(m => log.find(row => row.flat === item.id && row.multiple === m)).filter(Boolean));
  const result = row => row.ms === null ? say('No trip','Nem oldott le') : say(`Tripped in ${row.ms} ms`,`Leoldott ${row.ms} ms alatt`);
  return <section className="panel trade-lab">
    <h2>{say('RCD tester','ÁVK-vizsgáló')}{solved && <span className="badge done">{say('Solved','Megoldva')}</span>}</h2>
    <p className="small muted">{say('Simplified: a general-purpose 30 mA RCD (not type S). Real testers also check the touch voltage first and test at 0° and 180°, recording the slower result. The T button only proves the mechanism; this test measures the trip time.','Egyszerűsítve: általános célú 30 mA-es ÁVK (nem S típus). A valódi műszerek előbb az érintési feszültséget is ellenőrzik, és 0° és 180° fázisszögnél is mérnek, a lassabb eredményt rögzítve. A T gomb csak a szerkezet működését igazolja, ez a mérés a kioldási időt méri.')}</p>
    <div className="trade-lab-grid">
      <div className="trade-controls">
        <Segmented label={say('RCD under test','A vizsgált ÁVK')} value={flat} onChange={setFlat} options={flats.map(item => [item.id,tr(item.name)])} />
        <Segmented label={say('Test current','Vizsgálóáram')} value={multiple} onChange={setMultiple}
          options={multiples.map(m => [m,(m === 0.5 ? '½' : m)+' × IΔn · '+number(30*m,0)+' mA'])} />
        <div className="toolbar"><button type="button" className="btn" onClick={run}>{say('Run test','Mérés indítása')}</button></div>
        <p className="small"><b>{say('Expected','Elvárt')}:</b> {(multiple === 0.5 ? '½' : multiple)} × IΔn {tr(expected[multiple])}.</p>
        {last && <p className={'feedback '+(last.pass ? 'good' : 'bad')} role="status">
          {tr(flats.find(item => item.id === last.flat).name)}, {last.multiple === 0.5 ? '½' : last.multiple} × IΔn: {result(last)}. {last.pass ? say('Pass.','Megfelel.') :
            last.multiple === 0.5 ? say('Fail: it trips at half its rating, so it will cause nuisance trips.','Nem felel meg: már a névleges érték felénél leold, ezért indokolatlan leoldásokat fog okozni.') :
            last.ms === null ? say('Fail: it did not trip at all.','Nem felel meg: egyáltalán nem oldott le.') :
            say(`Fail: slower than the ${rcdLimits[last.multiple]} ms limit.`,`Nem felel meg: lassabb a ${rcdLimits[last.multiple]} ms-os határnál.`)}</p>}
      </div>
      <div>
        <table className="trade-rcd-table">
          <caption className="small muted">{say('Test record','Mérési jegyzőkönyv')}</caption>
          <thead><tr><th scope="col">{say('RCD','ÁVK')}</th><th scope="col">{say('Test','Mérés')}</th><th scope="col">{say('Result','Eredmény')}</th><th scope="col"><span className="sr-only">{say('Verdict','Értékelés')}</span></th></tr></thead>
          <tbody>{rows.length ? rows.map(row => <tr key={row.flat+'-'+row.multiple} className={row.pass ? 'is-right' : 'is-wrong'}>
            <td>{tr(flats.find(item => item.id === row.flat).name)}</td><td>{row.multiple === 0.5 ? '½' : row.multiple} ×</td>
            <td>{row.ms === null ? say('no trip','nincs') : row.ms+' ms'}</td><td>{row.pass ? '✓' : '✗'}</td></tr>) :
            <tr><td colSpan="4" className="muted">{say('Run a test to start the record.','Indíts egy mérést a jegyzőkönyvhöz.')}</td></tr>}</tbody>
        </table>
      </div>
    </div>
    <ChoiceChallenge solved={solved} onSolve={() => solveLab('earthing-rcd',30)} answer={1}
      options={[pair('Only flat 2','Csak a 2. lakásé'),pair('Flats 2 and 3','A 2. és a 3. lakásé'),pair('All three','Mindhárom')]}
      prompt={pair('Test all three RCDs at ½ ×, 1 × and 5 × IΔn. Which ones must be replaced?','Vizsgáld meg mindhárom ÁVK-t ½ ×, 1 × és 5 × IΔn árammal. Melyiket kell kicserélni?')}
      hint={pair('Run all three tests on each RCD. A fail at any one test is a fail, including a trip at ½ × IΔn.','Mindhárom mérést végezd el minden ÁVK-n. Bármelyik mérés hibája kizáró ok, a ½ × IΔn-nél történő leoldás is.')}
      why={pair('Right. Flat 2 is too slow at 1 × IΔn (340 ms > 300 ms) even though it passes at 5 ×. Flat 3 trips at ½ × IΔn, so it will trip on normal leakage. +30 XP the first time.','Így van. A 2. lakásé 1 × IΔn-nél túl lassú (340 ms > 300 ms), bár 5 ×-nél megfelel. A 3. lakásé már ½ × IΔn-nél leold, így a normál szivárgó áramokra is leoldana. Első alkalommal +30 XP.')} />
  </section>;
}

function EarthingLabs({solved}) {
  return <><LoopLab solved={solved} /><RcdTester /></>;
}

export { EarthingLabs, RcdTester };
