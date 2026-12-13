import { pair, twoLampReview } from '../data.js';
import { Markup } from '../Markup.jsx';
import { head } from '../ui.js';
import { label, number, say, state, tr } from '../state.js';
import { isProtection, isSwitchPart, loadLevel, readMeter, houseParts, houseRoom, houseRooms, houseStarter, houseTargetRooms, houseTerm, lampLabels, lampLevel, predictionLevel, readHouseMeter, shortWires, solveHouse, withHouseSwitches } from './circuit.js';
import { voltageColors, wireColorsFor } from './routing.js';
import { circuitLabels, hasInsulationTester, houseCalls, isMeterLevel, levelGroups, levelParts, meterHunts, meterLessons, meterTiers, nextLevel, tierNames } from './levels.js';
import { activeHallGuide, activeTrace, detectiveCases, displayedHouse, faultLabels, hallGuideHints, hallGuideStep, hallGuideSteps, houseBoardKey, houseFuture, houseHints, houseHistory, houseModes, housePoints, houseTitle, houseUI, probePins } from './model.js';

function switchPosition(closed,part) {
  if (part?.type === 'changeover') return closed ? 'C–L2' : 'C–L1';
  if (part?.type === 'intermediate') return closed ? say('Crossed','Keresztezett') : say('Straight','Egyenes');
  return closed ? say('Closed','Zárt') : say('Open','Nyitott');
}
const loadLabels = {
  off:pair('Off','Ki'),dim:pair('Slow','Lassú'),bright:pair('Full speed','Teljes fordulat')
};
const levelLabel = (type,level) => tr((type === 'fan' ? loadLabels : lampLabels)[level]);
function predictionReason(before,after,oldLevel,newLevel) {
  if (after.fault) return say('This switch setting joins the supply terminals through a path with no load. The virtual supply cuts its output.','Ebben a kapcsolóállásban fogyasztó nélküli út köti össze a táppontokat. A virtuális táp lekapcsol.');
  if (before.fault) return say('Flipping the switch interrupted a short circuit. The remaining paths now determine which lamps receive power.','A kapcsoló átváltása megszakította a rövidzárlatot. A megmaradt áramutak határozzák meg, mely lámpák kapnak energiát.');
  if (oldLevel === newLevel) return say('Its brightness category stayed the same in this switch setting. Compare the power readings for any smaller change.','A lámpa fényerejének kategóriája nem változott. A kisebb változásokat a teljesítményértékek összehasonlításával láthatod.');
  if (newLevel === 'off') return say('There is effectively no voltage across the lamp. The change may open its path or bypass it.','A lámpa két pontja között gyakorlatilag nincs feszültség. A változás megszakíthatta az útját vagy megkerülhette a lámpát.');
  if (newLevel === 'dim') return say('The lamp has some voltage across it, below the full supply voltage, so it receives less power.','A lámpa két pontja között a tápfeszültségnél kisebb feszültség van, így kisebb a teljesítménye.');
  return say('The lamp now has nearly the full supply voltage across it.','A lámpa két pontja között most közel a teljes tápfeszültség mérhető.');
}
function housePrediction(board) {
  const switches = board.parts.filter(isSwitchPart);
  const lamps = board.parts.filter(part => part.type === 'lamp');
  if (!switches.length || !lamps.length) return '';
  const session = houseUI.prediction;
  if (!session) return `<section class="panel house-lesson"><div><h2>${say('Predict a switch flip','Jósolj a kapcsolás előtt')}</h2><p>${say('Choose a switch and predict what each lamp will do before you flip it.','Válassz kapcsolót, majd jósolj minden lámpára, mielőtt átváltod.')}</p></div>
    ${houseTool('predict-start','',say('Make a prediction','Jóslás indítása'))}</section>`;
  const part = switches.find(item => item.id === session.id);
  if (!part) return '';
  return `<section class="panel house-learning" id="house-prediction" tabindex="-1">
    <h2>${say('Predict a switch flip','Jósolj a kapcsolás előtt')}</h2>
    ${session.result ? `<p><strong id="house-prediction-result" tabindex="-1">${say('Your prediction and the result','A jóslatod és az eredmény')}</strong></p>
      <p>${housePartName(part)} · ${switchPosition(session.result.from,part)} → ${switchPosition(!session.result.from,part)}</p>
      <ul class="house-checks">${lamps.map(lamp => {
        const {before,after} = session.result;
        const actual = predictionLevel(after,lamp.id), previous = predictionLevel(before,lamp.id), guess = session.guesses[lamp.id];
        return `<li><strong>${housePartName(lamp)}</strong><span class="badge ${guess === actual ? 'done' : 'needs'}">${guess === actual ? say('Matched','Egyezett') : say('Different','Eltért')}</span>
          <p>${say('Predicted','Jóslat')} <b>${tr(lampLabels[guess])}</b> · ${say('Observed','Megfigyelt')} <b>${tr(lampLabels[actual])}</b> (${number(before.power.get(lamp.id) || 0,3)} W → ${number(after.power.get(lamp.id) || 0,3)} W)</p>
          <p class="small muted">${predictionReason(before,after,previous,actual)}</p></li>`;
      }).join('')}</ul><div class="toolbar">${houseTool('predict-start','',say('Predict another flip','Új kapcsolás jóslása'))}${houseTool('jump-board','',say('See lamps on floor plan','Lámpák megtekintése az alaprajzon'))}</div>` :
      `<div class="house-selects"><label>${say('Switch to flip','Átváltandó kapcsoló')}<select data-house-input="switch" id="house-predict-switch">${switches.map(item => `<option value="${item.id}" ${item.id === part.id ? 'selected' : ''}>${housePartName(item)} · ${tr(houseRooms[houseRoom(item.slot)])}</option>`).join('')}</select></label></div>
      <p>${say('The switch will go from','A kapcsoló állapota megváltozik')}: <strong>${switchPosition(part.closed,part)} → ${switchPosition(!part.closed,part)}</strong>.</p>
      ${board.on ? '' : `<div class="feedback bad prediction-supply"><p>${say('The virtual supply is off.','A virtuális táp ki van kapcsolva.')}</p>
        ${houseTool('power','prediction',say('Turn on supply','Táp bekapcsolása'))}</div>`}
      <div class="house-selects">${lamps.map(lamp => `<label>${housePartName(lamp)} · ${tr(houseRooms[houseRoom(lamp.slot)])}<select data-house-input="guess" data-value="${lamp.id}" id="house-guess-${lamp.id}"><option value="">${say('Choose a prediction','Válassz jóslatot')}</option>
        ${Object.entries(lampLabels).map(([key,title]) => `<option value="${key}" ${session.guesses[lamp.id] === key ? 'selected' : ''}>${tr(title)}</option>`).join('')}</select></label>`).join('')}</div>
      <div class="toolbar">${houseTool('predict-run','',say('Flip and reveal','Átváltás és eredmény'),`data-primary ${board.on && lamps.every(lamp => session.guesses[lamp.id]) ? '' : 'disabled'}`)}</div>`}
    ${houseTool('predict-close','',say('Close prediction','Jóslás bezárása'))}</section>`;
}
function HouseTestReport({board,mode}) {
  const check = houseUI.check;
  const hints = houseHints(mode,check);
  const showHints = houseUI.hintSteps && check?.kind !== 'pass';
  if (!check && !showHints) return null;
  const twoLamp = mode === 'two-lamp';
  return <section className="panel house-learning" id="house-test-report" tabIndex={-1}>
    <h2>{check ? say('Design test result','A tervteszt eredménye') : say('Design hints','Tervezési tippek')}</h2>
    {check?.kind === 'pass' && <><p className="feedback good">{twoLamp ?
      say('Both lamps switch on and off together. With either lamp disconnected, the other still has a closed path and stays at full brightness.','A két lámpa együtt kapcsol be és ki. Bármelyiket lekötöd, a másiknak zárt marad az áramútja, ezért teljes fényerővel tovább világít.') :
      say(`Passed all ${check.tests} switch settings.`,`Mind a(z) ${check.tests} kapcsolóállás megfelelt.`)}</p><NextLevel mode={mode} /></>}
    {check?.kind === 'placement' && check.rows && <ul className="house-checks">{check.rows.map(({room,items,ok}) => <li key={room} className={ok ? undefined : 'house-failed-row'}>
      <strong>{tr(houseRooms[room])}</strong>
      <p>{items.map(({type,have,need}) => `${tr(houseParts[type].name)} ${have}/${need}`).join(' · ')}</p></li>)}</ul>}
    {check?.kind === 'placement' && !check.rows && (check.counts ? <p className="feedback bad">
      {say(`Lamps ${check.counts.lamps}/2 · Switches ${check.counts.switches}/1`,`Lámpák ${check.counts.lamps}/2 · Kapcsolók ${check.counts.switches}/1`)}</p> :
      <ul className="house-checks">{check.missing.map(({room,lamps,switches}) => <li key={room}><strong>{tr(houseRooms[room])}</strong>
        <p>{say(`Lamps ${lamps.length}/1 · Switches ${switches.length}/1`,`Lámpák ${lamps.length}/1 · Kapcsolók ${switches.length}/1`)}</p>
      </li>)}</ul>)}
    {check?.trial && <>
      <p>{twoLamp ? say('First failing test','Az első sikertelen próba') : say('First failing switch setting','Az első hibás kapcsolóállás')} · {[...check.positions].map(([id,closed]) => {
        const part = board.parts.find(item => item.id === id);
        return housePartName(part)+' · '+tr(houseRooms[houseRoom(part.slot)])+' '+switchPosition(closed,part);
      }).join(' / ')}{twoLamp && ' · '+twoLampConnectionLabel(board,check.trial.disconnectedLamp)}</p>
      {check.kind === 'short' && <p className="feedback bad">{say('The virtual supply cuts power in this setting because there is a short circuit.','A virtuális táp ebben az állásban rövidzárlat miatt lekapcsol.')}</p>}
      <ul className="house-checks">{check.lamps.map(({id,room,expected,actual,watts}) => {
        const part = board.parts.find(item => item.id === id);
        return <li key={id} className={expected !== actual ? 'house-failed-row' : undefined}>
        <strong>{housePartName(part)} · {tr(houseRooms[room])}</strong>
        <p>{say('Expected','Elvárt')} <b>{levelLabel(part?.type,expected)}</b> · {say('Observed','Megfigyelt')} <b>{levelLabel(part?.type,actual)}</b> ({number(watts,3)} W)</p>
      </li>;})}</ul>
      <div className="toolbar">
        {houseUI.replay && <Tool action="jump-board" data-primary="">{say('See failed circuit on floor plan','Hibás áramkör megtekintése az alaprajzon')}</Tool>}
        <Tool action="replay" aria-pressed={houseUI.replay}>{houseUI.replay ? say('Exit replay','Kilépés a visszajátszásból') : say('Replay failed setting','Hibás állás visszajátszása')}</Tool>
      </div>
    </>}
    {twoLamp && ['pass','behavior'].includes(check?.kind) && <div className="toolbar"><TwoLampReviewButton /></div>}
    {Boolean(showHints) && <ol className="house-hints">{hints.slice(0,houseUI.hintSteps).map((hint,i) => <li key={i}>{tr(hint)}</li>)}</ol>}
    {check?.kind !== 'pass' && houseUI.hintSteps < hints.length && <div className="toolbar">
      <Tool action="hint">{houseUI.hintSteps ? say('Next hint','Következő tipp') : say('Reveal first hint','Első tipp megjelenítése')}</Tool>
    </div>}
  </section>;
}

function hallGuidePanel(guide,board,result,step) {
  const hint = hallGuideHints(step,board)[guide.hints-1];
  const actual = step === 5 ? predictionLevel(result,board.parts.find(part => part.type === 'lamp').id) : null;
  return `<section class="house-guide" aria-labelledby="hall-guide-title">
    <div class="house-guide-head"><h3 id="hall-guide-title">${say(`Walkthrough · ${step+1} of 6`,`Útmutató · ${step+1}/6`)}${guide.board ? say(' · Practice',' · Gyakorlás') : ''}</h3>
      ${step < 5 ? houseTool('guide-skip','',say('Skip','Kihagyás'),'aria-label="'+say('Skip walkthrough','Útmutató kihagyása')+'"') : ''}</div>
    ${step === 4 ? `<p>${say('Your prediction','A jóslatod')} · <strong>${tr(lampLabels[guide.guess])}</strong></p>` : ''}
    ${actual ? `<p><strong>${guide.guess === actual ? say('Your prediction matched.','A jóslatod helyes volt.') : say('The result differed from your prediction.','Az eredmény eltért a jóslatodtól.')}</strong>
      ${say('Predicted','Jóslat')} <b>${tr(lampLabels[guide.guess])}</b> · ${say('Observed','Megfigyelt')} <b>${tr(lampLabels[actual])}</b></p>` : ''}
    <p>${tr(hallGuideSteps[step])}</p>
    ${hint ? `<p class="house-guide-hint">${tr(hint)}</p>` : ''}
    ${step === 3 ? `<div class="toolbar">${Object.entries(lampLabels).map(([key,title]) => houseTool('guide-guess',key,tr(title))).join('')}</div>` : ''}
    ${step === 5 ? `<div class="toolbar">${houseTool('guide-finish','',say('Finish walkthrough','Útmutató befejezése'),'data-primary')}</div>` : ''}
  </section>`;
}

function detectivePanel(board) {
  const index = state.house.ticket;
  const entry = detectiveCases[index];
  const notes = state.house.meterNotes[index] || [];
  const diagnosis = state.house.diagnoses[index];
  return `<section class="panel house-learning"><h2>${tr(entry.title)}</h2>
    <div class="toolbar">${detectiveCases.map((ticket,i) => houseTool('ticket',i,`${i+1}. ${tr(ticket.title)}${state.house.solved['detective-'+i] ? ' ✓' : ''}`,`aria-pressed="${index === i}"`)).join('')}</div>
    <p>${tr(entry.story)}</p><p>${say('Record a diagnosis, then restore full brightness and independent switching in both rooms. The voltmeter keeps your last five readings for this ticket.','Rögzíts diagnózist, majd állítsd helyre a teljes fényerőt és a független kapcsolást mindkét helyiségben. A voltmérő az ügy utolsó öt mérését megőrzi.')}</p>
    <div class="toolbar">${Object.entries(faultLabels).map(([key,title]) => houseTool('diagnose',key,tr(title),`aria-pressed="${diagnosis === key}"`)).join('')}</div>
    ${diagnosis ? `<p class="feedback ${diagnosis === entry.fault ? 'good' : 'bad'}">${diagnosis === entry.fault ? say('Diagnosis confirmed. Try the repair and test every switch position.','A diagnózis helyes. Javítsd meg, majd ellenőrizd az összes kapcsolóállást.') : say('That diagnosis does not explain the reported symptom. Change one switch at a time and check again.','Ez a diagnózis nem magyarázza a jelentett tünetet. Egyszerre egy kapcsolót válts át, majd vizsgáld újra.')}</p>` : ''}
    ${notes.length ? `<details class="reference"><summary>${say('Meter notes','Mérési jegyzetek')}</summary><ul>${notes.map(note => `<li>${note.pins.map(pin => board.parts.some(part => part.id === Number(pin.split(':')[0])) ? housePinName(board,pin) : pin).join(' → ')} · ${number(note.volts,2)} V</li>`).join('')}</ul></details>` : ''}
  </section>`;
}

function housePartName(part) {
  return tr(houseParts[part.type].name) + (part.id ? ' ' + part.id : '') + (part.circuit ? ' · ' + tr(circuitLabels[part.circuit]) : '');
}
function housePinName(board,pin) {
  const [id,index] = pin.split(':').map(Number);
  const part = board.parts.find(item => item.id === id);
  const terminal = part.type === 'source' ? ['+','−'][index] : part.type === 'changeover' ? ['C','L1','L2'][index] : part.type === 'intermediate' ? ['1','2','3','4'][index] :
    houseParts[part.type].pins === 1 ? '●' : ['A','B'][index];
  return housePartName(part) + ' · ' + terminal;
}
function houseTool(action,value,text,attrs = '') {
  return `<button type="button" class="house-tool" data-work="${action}" data-value="${value}" ${attrs}>${text}</button>`;
}
function HousePart({part,board,result,traceStep}) {
  const {x,y} = housePoints[part.slot];
  const {type,id} = part;
  const spec = houseParts[type];
  const name = housePartName(part);
  const isSwitch = isSwitchPart(part);
  const changeover = type === 'changeover' || type === 'intermediate';
  const protection = isProtection(part);
  const active = isSwitch ? part.closed : Boolean(result.power.get(id) > 0.0001);
  const strength = Math.min(1,result.power.get(id) / (36/spec.ohms) || 0);
  const disconnected = id === board.disconnectedLamp;
  const onOff = flag => flag ? say('On','Be') : say('Off','Ki');
  const displayState = protection && part.tripped ? say('Tripped','Leoldott') : changeover ? switchPosition(part.closed,part) : type === 'lamp' && lampLevel(result.power.get(id)) === 'dim' ? say('Dim','Halvány') :
    type === 'fan' && loadLevel('fan',result.power.get(id) || 0) === 'dim' ? say('Slow','Lassú') : onOff(active);
  const description = [name,tr(houseRooms[houseRoom(part.slot)]),disconnected ? say('Disconnected','Lekötve') : isSwitch || spec.ohms ? displayState : ''].filter(Boolean).join(' · ');
  const classes = ['house-part','type-'+type,active && 'part-active',part.tripped && 'part-tripped',disconnected && 'part-disconnected',houseUI.selected === id && 'part-selected',
    houseUI.check?.lamps?.some(lamp => lamp.id === id && lamp.expected !== lamp.actual) && 'house-failed-part'].filter(Boolean).join(' ');
  return <div className={classes} style={{'--x':x+'%','--y':y+'%','--strength':strength,'--lamp-color':`hsl(47 93% ${96-strength*22}%)`}}>
    <span className="part-label" aria-hidden="true">{part.circuit ? tr(circuitLabels[part.circuit]) : spec.short ? tr(spec.short)+(type === 'rcd' ? '' : ' '+id) : name}</span>
    <button type="button" className="part-body" data-work={isSwitch ? 'flip' : 'select'} data-value={id} id={'part-'+id}
      aria-label={description} aria-pressed={isSwitch && !changeover ? active : houseUI.selected === id}>
      {isSwitch ? <><span className={active ? 'house-toggle is-on' : 'house-toggle'} aria-hidden="true" /><span>{type === 'intermediate' ? (part.closed ? '✕' : '=') : changeover ? (part.closed ? 'L2' : 'L1') : protection ? (part.tripped ? say('Trip','Leold.') : onOff(active)) : onOff(active)}</span></> :
        <><b aria-hidden="true">{spec.sign}</b><span>{type === 'source' ? 'DC' : spec.ohms ? displayState : '●'}</span></>}
    </button>
    {type === 'rcd' && !houseUI.replay && <button type="button" className="part-test" data-work="rcd-test" data-value={id}
      title={say('Test button: trips the RCD on purpose','Tesztgomb: szándékosan leoldja a FI relét')} aria-label={say('Press the test button on','Tesztgomb megnyomása:')+' '+name}>T</button>}
    {id !== 0 && !houseUI.replay && !activeHallGuide() && !isMeterLevel(state.house.mode) && <button type="button" className="part-grip" data-work="move" data-value={id}
      title={say('Move','Mozgatás')+' '+name} aria-label={say('Move','Mozgatás')+' '+name}>⠿</button>}
    {Array.from({length:spec.pins},(_,i) => {
      const pin = houseTerm(id,i);
      const leads = houseUI.tool === 'meter' ? probePins() : {};
      const probe = pin === leads.red ? 0 : pin === leads.black ? 1 : -1;
      const tracing = traceStep?.from === pin || traceStep?.to === pin;
      const wireEnd = houseUI.wireFocus !== null && board.wires[houseUI.wireFocus]?.includes(pin);
      const marked = houseUI.first === pin || probe >= 0 || tracing;
      const pinClasses = ['house-pin','pin-'+i,marked && 'marked',probe >= 0 && 'probe-'+probe,tracing && 'trace-pin',wireEnd && 'wire-end'].filter(Boolean).join(' ');
      return <button key={pin} type="button" className={pinClasses} id={'pin-'+pin} data-work="pin" data-value={pin}
        aria-pressed={marked} title={housePinName(board,pin)} aria-label={housePinName(board,pin)}>
        {type === 'source' ? ['+','−'][i] : type === 'intermediate' ? ['1','2','3','4'][i] : changeover ? ['C','1','2'][i] : activeHallGuide() ? ['A','B'][i] : ''}
      </button>;
    })}
  </div>;
}

function houseMessage(board,result) {
  if (result.fault) return shortWires(board).length ?
    say('Short circuit. The virtual supply cut its output. The wires outlined in red join + to − without a load. Remove one of them, or open a switch on that path.','Rövidzárlat. A virtuális tápegység lekapcsolta a kimenetét. A pirossal körülrajzolt vezetékek fogyasztó nélkül kötik össze a + és − pontot. Bonts közülük egyet, vagy nyiss ki egy kapcsolót ezen az úton.') :
    say('Short circuit. The virtual supply cut its output. Use Connections to remove the wire that completes a path from + to − without a load.','Rövidzárlat. A virtuális tápegység lekapcsolta a kimenetét. A Vezetékek listáján bontsd azt a vezetéket, amely fogyasztó nélkül zárja az áramutat a + és a − pont között.');
  if (houseUI.add) return say('Choose an empty spot in a room.','Válassz egy üres helyet valamelyik helyiségben.');
  if (houseUI.move !== null) return say('Choose an empty spot to move the part. Its wires stay connected.','Válassz üres helyet a mozgatáshoz. A vezetékek csatlakoztatva maradnak.');
  if (houseUI.first) return say('Select a second terminal to connect a wire.','Válassz másik csatlakozási pontot a vezetékhez.');
  if (houseUI.tool === 'meter' && houseUI.probes.length < 2) return say('Measure with the meter below: drag its red and black probes onto terminals, or tap terminals.','Mérj a lenti műszerrel: húzd a piros és a fekete mérőcsúcsot csatlakozási pontokra, vagy koppints a pontokra.');
  return board.on ? say('Select two terminals to connect a wire. Click a switch to flip it.','Vezetékhez válassz két csatlakozási pontot. A kapcsolóra kattintva átválthatod.') :
    say('The supply is off. Turn it on to test your circuit.','A tápegység ki van kapcsolva. Kapcsold be az áramkör kipróbálásához.');
}
const houseJobs = [
  {mode:'hall',room:0,title:pair('Light the hallway','Világítsd meg az előszobát'),brief:pair('Install one lamp with its own switch.','Helyezz el egy lámpát saját kapcsolóval.')},
  {mode:'rooms',room:1,title:pair('Separate the room lights','Válaszd szét a világítást'),brief:pair('Give the living room and kitchen independent controls.','A nappali és a konyha világítása külön kapcsolható legyen.')},
  {mode:'detective',room:2,title:pair('Answer a service call','Vállalj hibajavítást'),brief:pair('Investigate and repair three simulated faults.','Vizsgálj meg és javíts ki három virtuális hibát.')},
  {mode:'study',room:3,title:pair('Add a study light','Világítsd meg a dolgozószobát'),brief:pair('Build a switched reading light across the house.','Építs kapcsolható olvasólámpát a ház másik felében.')}
];

function houseJobPage() {
  const complete = houseJobs.filter(job => state.house.solved[job.mode]).length;
  return `${head(label('practice'),say('Apprentice job board','Tanonc munkatábla'),say('Pick a job on the floor plan. You can try them in any order.','Válassz munkát az alaprajzon. Bármilyen sorrendben kipróbálhatod őket.'))}
    ${houseModeNav('jobs')}
    <p class="house-replay-banner">${say(`Jobs completed: ${complete} / ${houseJobs.length}`,`Elvégzett munkák: ${complete} / ${houseJobs.length}`)}</p>
    <div class="job-map">${houseJobs.map(job => `<article class="panel"><div class="section-heading"><span class="badge">${tr(houseRooms[job.room])}</span>
      ${state.house.solved[job.mode] ? `<span class="badge done">${label('passed')}</span>` : ''}</div>
      <h2>${tr(job.title)}</h2><p>${tr(job.brief)}</p>
      ${state.house.efficient[job.mode] ? `<p class="small"><strong>${say('Parts challenge complete','Alkatrész-kihívás teljesítve')}</strong></p>` : ''}
      <div class="toolbar">${houseTool('mode',job.mode,say('Open job','Munka megnyitása'),'data-primary')}</div></article>`).join('')}</div>`;
}
function houseModeNav(mode) {
  return `<nav class="house-modes" aria-label="${say('Workshop levels','Műhelyszintek')}">${levelGroups.map(group => {
    const scored = group.modes.filter(key => !['sandbox','compare','jobs'].includes(key));
    const solved = scored.filter(key => state.house.solved[key]).length;
    return `<details class="house-tier tier-${group.id}" ${group.modes.includes(mode) ? 'open' : ''}>
      <summary><span>${tr(group.name)}</span>${scored.length ? `<span class="house-tier-count">${solved} / ${scored.length}</span>` : ''}</summary>
      <div class="house-tier-levels">${group.modes.map((key,i) => houseTool('mode',key,
        `${scored.includes(key) ? `<span class="house-level-number" aria-hidden="true">${i+1}</span>` : ''}<span>${tr(houseModes[key].name)}</span>${meterTiers[key] ? `<span class="house-level-tier">${tr(tierNames[meterTiers[key]])}</span>` : ''}${state.house.solved[key] ? '<span class="house-level-done" aria-label="'+label('passed')+'">✓</span>' : ''}`,
        mode === key ? 'aria-current="page"' : '')).join('')}</div></details>`;
  }).join('')}</nav>`;
}
function compareHousePage() {
  const positions = state.house.compare;
  const parallel = withHouseSwitches(houseStarter('example'),new Map([[1,positions[0]],[3,positions[1]]]));
  const series = {...parallel,wires:[['0:0','1:0'],['1:1','2:0'],['2:1','3:0'],['3:1','4:0'],['4:1','0:1']]};
  const lampReading = (result,index) => {
    const lampId = index ? 4 : 2;
    const level = predictionLevel(result,lampId);
    const voltage = readHouseMeter(result,[houseTerm(lampId,0),houseTerm(lampId,1)]);
    const letter = index ? 'B' : 'A';
    return `<div class="compare-path"><span>${switchPosition(positions[index])} · ${letter}</span>
      <span class="compare-lamp compare-${level}" aria-hidden="true">✦</span><strong>${say('Lamp','Lámpa')} ${letter} · ${tr(lampLabels[level])}</strong>
      <span>${voltage === null ? say('Floating','Lebegő') : number(Math.abs(voltage),2)+' V'} · ${number(result.power.get(lampId),3)} W</span></div>`;
  };
  return `${head(label('practice'),houseTitle(),say('Compare the same switch positions on two 6 V circuits.','Hasonlítsd össze ugyanazokat a kapcsolóállásokat két 6 V-os áramkörön.'))}${houseModeNav('compare')}
    <section class="panel house-learning"><h2>${say('Series and parallel','Soros és párhuzamos kapcsolás')}</h2><p>${say('Start with both switches closed. Open A and see which lamp stays lit.','Kezdj mindkét kapcsoló zárt állásában. Nyisd az A kapcsolót, és figyeld, melyik lámpa világít tovább.')}</p>
    <div class="toolbar">${positions.map((closed,i) => houseTool('compare-flip',i,`${say('Switch','Kapcsoló')} ${i ? 'B':'A'} · ${switchPosition(closed)}`,`aria-pressed="${closed}"`)).join('')}</div></section>
    <div class="lesson-grid" aria-live="polite">${[series,parallel].map((board,index) => {
      const result = solveHouse(board);
      return `<section class="panel"><h2>${index ? say('Parallel','Párhuzamos') : say('Series','Soros')}</h2>
        <p>${index ? say('Two separate paths','Két külön áramút') : say('One shared path','Egy közös áramút')} · ${number(result.amps,3)} A</p>
        <div class="compare-diagram ${index ? 'compare-parallel' : ''}">${[0,1].map(i => lampReading(result,i)).join('')}</div></section>`;
    }).join('')}</div>`;
}

function houseTracePanel(board) {
  const lamps = board.parts.filter(part => part.type === 'lamp');
  if (!lamps.length) return '';
  const trace = activeTrace(board);
  if (!trace) return `<div class="toolbar house-trace-open">${houseTool('trace-start','',say('Trace a lamp','Lámpa áramútjának követése'))}</div>`;
  const messages = {
    disconnected:pair('The lamp is disconnected, so current cannot pass through it. Its wiring stays in place.','A lámpa le van kötve, így nem folyhat rajta áram. A vezetékek a helyükön maradnak.'),
    power:pair('The supply is off. Close the trace and turn it on to follow a powered path.','A táp ki van kapcsolva. Zárd be a követést, és kapcsold be a tápegységet az áramút megfigyeléséhez.'),
    short:pair('This path joins the supply terminals through wires and closed switches only. The virtual supply cuts out.','Ez az út csak vezetékeken és zárt kapcsolókon át köti össze a táppontokat. A virtuális táp lekapcsol.'),
    complete:pair('Follow one complete path carrying current through this lamp. A parallel circuit may have other paths.','Kövess egy zárt áramutat ezen a lámpán keresztül. Párhuzamos körben más utak is lehetnek.'),
    open:pair('The trace stops at an open switch connected to the dark lamp.','A követés a sötét lámpához kapcsolódó nyitott kapcsolónál megáll.'),
    dark:pair('The lamp has no effective voltage across it. Check for a break, a bypass, or two terminals at the same potential.','A lámpán nincs számottevő feszültség. Keress szakadást, kerülőutat vagy két azonos potenciálú pontot.')
  };
  const {index,lamp} = houseUI.trace;
  return `<section class="panel house-learning" id="house-trace-panel" tabindex="-1"><h2>${say('Follow the circuit','Az áramút követése')}</h2>
    <div class="house-selects"><label>${say('Choose a lamp','Válassz lámpát')}<select id="trace-lamp" data-house-input="trace">${lamps.map(part => `<option value="${part.id}" ${part.id === lamp ? 'selected' : ''}>${housePartName(part)} · ${tr(houseRooms[houseRoom(part.slot)])}</option>`).join('')}</select></label></div>
    <p>${tr(messages[trace.kind])}</p>
    ${trace.step ? `<p><b>${say('Step','Lépés')} ${index+1} / ${trace.steps.length}</b> · ${housePinName(board,trace.step.from)} → ${housePinName(board,trace.step.to)} ${trace.step.gap ? '· '+say('Open: current stops here','Nyitva: itt megszakad az áramút') : ''}</p>` : ''}
    <div class="toolbar">${houseTool('trace-step',-1,say('Previous step','Előző lépés'),index <= 0 ? 'disabled' : '')}
    ${houseTool('trace-step',1,say('Next step','Következő lépés'),index+1 >= trace.steps.length ? 'disabled' : '')}
    ${houseTool('trace-close','',say('Close trace','Követés bezárása'))}</div></section>`;
}
function TwoLampReviewButton() {
  return <button type="button" className="house-tool" data-start-review="topology" data-review-first={twoLampReview.id}>
    {say('Practice in Smart Review','Gyakorlás a célzott ismétlésben')}
  </button>;
}
function twoLampConnectionLabel(board,id) {
  const lamp = board.parts.find(part => part.id === id);
  return lamp ? say(`${housePartName(lamp)} disconnected`,`${housePartName(lamp)} lekötve`) : say('Both lamps connected','Mindkét lámpa bekötve');
}
function TwoLampDisconnectControl({board}) {
  if (houseUI.replay) return <p className="house-disconnect">{twoLampConnectionLabel(board,board.disconnectedLamp)}</p>;
  const lamps = board.parts.filter(part => part.type === 'lamp');
  if (!lamps.length) return null;
  const disconnected = board.disconnectedLamp ?? '';
  return <label className="house-disconnect">{say('Lamp to disconnect','Lekötendő lámpa')}
    <select id="house-disconnect" key={disconnected} defaultValue={disconnected} data-house-input="disconnect">
      <option value="">{say('None','Egyik sem')}</option>
      {lamps.map(part => <option key={part.id} value={part.id}>{housePartName(part)} · {tr(houseRooms[houseRoom(part.slot)])}</option>)}
    </select>
  </label>;
}

function Tool({action,value='',children,className='',...props}) {
  return <button type="button" className={('house-tool '+className).trim()} data-work={action} data-value={value} {...props}>{children}</button>;
}

function FloorPlan({board,result,traceStep,hasPlacement}) {
  const replay = houseUI.replay;
  return <div id="house-plan" className={`house-plan ${hasPlacement ? 'show-slots' : ''}`} inert={replay}>
    <div className="house-rooms" aria-hidden="true">
      {houseRooms.map((room,i) => <div key={i} className={`house-room room-${i} ${houseUI.check?.missing?.some(row => row.room === i) ? 'house-failed-room' : ''}`}>
        <span>{tr(room)}</span><i />
      </div>)}
    </div>
    <canvas className="house-wires" id="house-wires" aria-hidden="true" />
    {housePoints.map(({x,y},slot) => board.parts.some(part => part.slot === slot) ? null :
      <button key={slot} type="button" className="house-slot" style={{'--x':x+'%','--y':y+'%'}} data-work="place" data-value={slot}
        tabIndex={hasPlacement ? undefined : -1} aria-label={`${tr(houseRooms[houseRoom(slot)])} · ${say('Empty spot','Üres hely')} ${slot+1}`}>+</button>)}
    {board.parts.map(part => <HousePart key={part.id} part={part} board={board} result={result} traceStep={traceStep} />)}
  </div>;
}

function PartsTray({guide,selected,hasPlacement}) {
  return <section className="panel house-kit">
    <div className="house-palette">
      <h2>{say('Parts & tools','Alkatrészek és eszközök')}</h2>
      <p className="small muted">
        {guide ? say('Drag the lamp by its icon, or tap its name and then an empty spot.','Húzd a lámpát az ikonjánál fogva, vagy koppints a nevére, majd egy üres helyre.') :
          say('Drag a part by its icon, or tap its name and then an empty spot. Tap two terminals or drag between them to wire them.','Húzd az alkatrészt az ikonjánál fogva, vagy koppints a nevére, majd egy üres helyre. A vezetékhez koppints két csatlakozási pontra, vagy húzd az egyiket a másikhoz.')}
      </p>
      <div className="house-tray">
        {levelParts(state.house.mode).map(type => [type,houseParts[type]]).map(([type,part]) =>
          <Tool key={type} action="add" value={type} aria-pressed={houseUI.add === type}><span className="house-part-handle" aria-hidden="true">{part.sign}</span><span>{tr(part.name)}</span></Tool>)}
      </div>
    </div>
    {!guide && <div className="house-edit-controls">
      <div className="house-tools">
        <Tool action="wire" aria-pressed={houseUI.tool === 'wire' && !hasPlacement}>{say('Wire','Vezeték')}</Tool>
        <Tool action="meter" aria-pressed={houseUI.tool === 'meter' && !hasPlacement}>{say('Multimeter','Multiméter')}</Tool>
        <Tool action="undo" disabled={!houseHistory[houseBoardKey()]?.length} aria-keyshortcuts="Control+Z Meta+Z">{say('Undo','Visszavonás')}</Tool>
        <Tool action="redo" disabled={!houseFuture[houseBoardKey()]?.length} aria-keyshortcuts="Control+Shift+Z Meta+Shift+Z Control+Y">{say('Redo','Újra')}</Tool>
        <Tool action="cancel" disabled={!(hasPlacement || houseUI.first || houseUI.probes.length)}>{say('Cancel selection','Kijelölés törlése')}</Tool>
      </div>
      {selected && selected.id !== 0 && <div className="house-inspector"><p><strong>{housePartName(selected)}</strong></p>
        <Tool action="move" value={selected.id}>{say('Move','Mozgatás')}</Tool><Tool action="remove" value={selected.id}>{say('Remove','Eltávolítás')}</Tool>
      </div>}
    </div>}
  </section>;
}

function WorkshopBoard({board,result,guide,guideStep,mode,hasPlacement}) {
  const replay = houseUI.replay;
  const meter = readHouseMeter(result,houseUI.probes);
  return <section className="house-board-wrap" id="house-board" tabIndex={-1} aria-label={say('Circuit floor plan','Áramköri alaprajz')}>
    {guide && <Markup html={hallGuidePanel(guide,board,result,guideStep)} />}
    {replay && <div className="house-board-bar house-replay-bar"><strong>{say('Failed test replay · Read only','Hibás teszt visszajátszása · Csak megtekintés')}</strong>
      <Tool action="replay" value="board">{say('Exit and edit','Vissza a szerkesztéshez')}</Tool>
    </div>}
    <div className="house-board-bar">
      <strong>{say('6 V DC practice supply','6 V-os DC gyakorlótáp')}</strong>
      <span className="house-current">{result.fault ? say('Short circuit','Rövidzárlat') : number(result.amps,3) + ' A'}</span>
      {!replay && !guide && <Tool action="power" aria-pressed={board.on}>{board.on ? say('Supply on','Táp bekapcsolva') : say('Supply off','Táp kikapcsolva')}</Tool>}
    </div>
    {mode === 'two-lamp' && <TwoLampDisconnectControl board={board} />}
    <FloorPlan board={board} result={result} traceStep={activeTrace(board)?.step} hasPlacement={hasPlacement} />
    {!guide && <WireBar board={board} result={result} canEdit={!replay && !isMeterLevel(mode)} />}
    {guideStep < 3 && <div className="house-board-foot">
      <p>{replay ? say('Orange outlines mark lamps whose actual result differed from the test goal.','Narancssárga keret jelöli azokat a lámpákat, amelyek működése eltért a tesztben elvárttól.') :
        isMeterLevel(state.house.mode) && houseUI.meterMode === 'ins' ? say('Tap a terminal to test its insulation to earth. Tap the RCD, a breaker or a switch to flip it.','Koppints egy pontra a föld felé mért szigetelés vizsgálatához. A FI relére, kismegszakítóra vagy kapcsolóra koppintva átválthatod.') :
        isMeterLevel(state.house.mode) ? say('Drag the red and black probes from the meter onto two terminals, or tap two terminals: red first, then black. Tap a switch to flip it.','Húzd a piros és a fekete mérőcsúcsot a műszerről két csatlakozási pontra, vagy koppints két pontra: előbb a pirosra, aztán a feketére. A kapcsolóra koppintva átválthatod.') :
        guideStep > 0 && !houseUI.first ? say('Tap two terminals or drag between them to connect a wire.','A vezetékhez koppints két csatlakozási pontra, vagy húzd az egyiket a másikhoz.') : houseMessage(board,result)}</p>
      <TripNote board={board} />
      {houseUI.tool === 'meter' && <Multimeter board={board} />}
    </div>}
  </section>;
}

function NextLevel({mode}) {
  const next = nextLevel(mode);
  if (!next) return null;
  return <div className="toolbar"><Tool action="mode" value={next} data-primary="">{say('Next level','Következő szint')}: {tr(houseModes[next].name)}</Tool></div>;
}

function TripNote({board}) {
  const tripped = board.parts.filter(part => part.tripped);
  if (!tripped.length) return null;
  if (houseUI.rcdTested !== null && houseUI.rcdTested !== undefined && tripped.every(part => part.id === houseUI.rcdTested)) {
    return <p className="house-trip-note" role="status"><b aria-hidden="true">✓</b> {say('Test passed: the RCD tripped as it should. Press T on a real RCD every few months, or as often as its label says, so you know it will protect you. Tap the RCD to reset it.','A teszt sikeres: a FI relé rendben leoldott. Egy valódi FI relén néhány havonta, vagy a címkéje szerinti gyakorisággal nyomd meg a T gombot, hogy biztos lehess a védelemben. Koppints a FI relére a visszakapcsoláshoz.')}</p>;
  }
  return <p className="house-trip-note" role="status"><b aria-hidden="true">⚠</b> {tripped.map(housePartName).join(', ')} · {say('Tripped','Leoldott')}.
    {' '}{say('An RCD trips when current leaks to earth. A breaker trips on a short circuit or an overload. Tap it to reset it.','A FI relé akkor old le, ha áram szivárog a földbe. A kismegszakító rövidzárlatra vagy túlterhelésre old le. Koppints rá a visszakapcsoláshoz.')}</p>;
}

const dialModes = [
  {mode:'volt',angle:-50,label:'V⎓',name:pair('Volts','Volt')},
  {mode:'ohm',angle:0,label:'Ω',name:pair('Ohms','Ohm')},
  {mode:'ins',angle:50,label:'MΩ⏚',name:pair('Insulation','Szigetelés')}
];

function MeterProbe({color,pin,pinName,disabled}) {
  const red = color === 'red';
  const name = red ? say('Red probe','Piros mérőcsúcs') : say('Black probe','Fekete mérőcsúcs');
  const where = disabled ? say('on earth','a földön') : pin ? pinName(pin) : say('in its socket','a helyén');
  return <div className={'meter-jack jack-'+color}>
    <span className="meter-jack-label" aria-hidden="true">{red ? 'VΩ' : 'COM'}</span>
    <button type="button" id={'probe-'+color} className={'meter-probe probe-'+color+(pin ? ' is-out' : '')} data-work="probe" data-value={color}
      disabled={disabled} aria-pressed={houseUI.probeNext === color}
      aria-label={`${name}: ${where}. ${say('Drag it onto a terminal, or tap it and then a terminal.','Húzd egy csatlakozási pontra, vagy koppints rá, majd egy pontra.')}`}>
      <span className="meter-probe-tip" aria-hidden="true" /><span className="meter-probe-grip" aria-hidden="true" />
    </button>
    <span className="meter-jack-where small">{where}</span>
  </div>;
}

function Multimeter({board}) {
  const mode = houseUI.meterMode;
  const insulation = hasInsulationTester(state.house.mode);
  const reading = readMeter(board,houseUI.probes,mode);
  const digits = (value,places) => new Intl.NumberFormat(state.language,{minimumFractionDigits:places,maximumFractionDigits:places}).format(value).replace('-','−');
  const screen = !reading ? '- - -' : reading.live ? say('OFF?','KI?') : reading.mode !== 'volt' ?
    (reading.ohms === Infinity ? 'OL' : digits(reading.ohms,1)+' Ω') : reading.volts === null ? '- - -' : digits(Math.abs(reading.volts) < 0.005 ? 0 : reading.volts,2)+' V';
  const beep = reading?.mode === 'ohm' && reading.ohms === 0;
  const {red,black} = probePins();
  const pinName = pin => board.parts.some(part => part.id === Number(pin.split(':')[0])) ? housePinName(board,pin) : '—';
  const next = houseUI.probeNext;
  const message = next ? (next === 'red' ? say('Red probe in hand: tap a terminal.','Piros mérőcsúcs a kezedben: koppints egy pontra.') : say('Black probe in hand: tap a terminal.','Fekete mérőcsúcs a kezedben: koppints egy pontra.')) :
    mode === 'ins' ? (!reading ? say('Drag the red probe onto one terminal, or tap a terminal. The black lead is on earth.','Húzd a piros mérőcsúcsot egy pontra, vagy koppints egy pontra. A fekete vezeték a földön van.') :
      reading.live ? say('Turn the supply off first. An insulation tester drives its own high test voltage.','Előbb kapcsold ki a tápot. A szigetelésmérő saját, nagy mérőfeszültséget használ.') :
      reading.ohms === Infinity ? say('OL: healthy. No current leaks from here to earth.','OL: rendben. Innen nem szivárog áram a földbe.') :
      say('Low insulation: current leaks to earth somewhere on this circuit. The lowest reading is closest to the fault.','Gyenge szigetelés: ezen az áramkörön valahol áram szivárog a földbe. A legkisebb érték van a legközelebb a hibához.')) :
    !red && !black ? '' :
    !black ? say('Now place the black probe.','Most tedd le a fekete mérőcsúcsot.') :
    !red ? say('Now place the red probe.','Most tedd le a piros mérőcsúcsot.') :
    reading.live ? say('Turn the supply off first. Measuring resistance on a live circuit gives a false reading and can damage a real meter.','Előbb kapcsold ki a tápot. Feszültség alatti áramkörön az ellenállásmérés hamis értéket ad, és egy valódi műszert károsíthat.') :
    reading.mode === 'volt' && reading.volts === null ? say('No reading: these terminals have no path to the supply.','Nincs mérés: ezeknek a pontoknak nincs útja a táphoz.') :
    beep ? say('Beep: continuity. The terminals are joined by a conductor.','Sípolás: folytonosság. A pontokat vezető köti össze.') :
    reading.mode === 'ohm' && reading.ohms === Infinity ? say('OL: open circuit. No path between the probes.','OL: szakadás. Nincs út a mérőcsúcsok között.') : '';
  const verdict = reading?.mode === 'ins' && !reading.live ? (reading.ohms === Infinity ? 'is-pass' : 'is-fail') : '';
  const modes = dialModes.filter(entry => entry.mode !== 'ins' || insulation);
  const angle = (modes.find(entry => entry.mode === mode) || modes[0]).angle;
  return <div className="multimeter" role="group" aria-label={say('Multimeter','Multiméter')}>
    <div className="meter-body">
      <div className="meter-head"><span className="meter-brand">CS-6</span><span className="meter-kind">{say('Digital multimeter','Digitális multiméter')}</span></div>
      <output className={'multimeter-screen'+(reading?.live ? ' is-warning' : '')+(verdict ? ' '+verdict : '')} id="multimeter-screen">
        <span className="meter-mode-tag" aria-hidden="true">{mode === 'volt' ? 'DC' : mode === 'ohm' ? 'Ω' : 'INS'}</span>{screen}{beep && <span aria-hidden="true"> ♪</span>}</output>
      <div className="meter-controls">
      <div className="meter-dial" role="group" aria-label={say('Measuring range','Méréshatár')}>
        {modes.map(entry => <Tool key={entry.mode} action="meter-mode" value={entry.mode} aria-pressed={mode === entry.mode} aria-label={tr(entry.name)}
          className={'meter-range range-'+entry.mode} style={{'--a':entry.angle+'deg'}}>{entry.label}</Tool>)}
        <span className="meter-knob" aria-hidden="true" style={{'--a':angle+'deg'}}><i /></span>
      </div>
      <div className="meter-jacks">
        <MeterProbe color="black" pin={black} pinName={pinName} disabled={mode === 'ins'} />
        <MeterProbe color="red" pin={red} pinName={pinName} />
      </div>
      </div>
    </div>
    {message && <p className="small multimeter-note" role="status">{message}</p>}
  </div>;
}

function suspectList(board) {
  return [
    ...board.parts.filter(part => part.type !== 'source').map(part => ['part:'+part.id,housePartName(part)+(part.circuit ? '' : ' · '+tr(houseRooms[houseRoom(part.slot)]))]),
    ...board.wires.map(([a,b],i) => ['wire:'+i,say('Wire','Vezeték')+' '+(i+1)+' · '+housePinName(board,a)+' – '+housePinName(board,b)])
  ];
}

function HouseCall({mode,board}) {
  const call = state.house.calls[mode] || {fixed:[],wasted:[],unsafe:0,done:false};
  const info = houseCalls[mode];
  const note = houseUI.callNote;
  const names = Object.fromEntries(suspectList(board));
  const stars = 3 - (call.unsafe ? 1 : 0) - (call.wasted.length ? 1 : 0) - ((call.hints || 0) > 1 ? 1 : 0);
  return <section className="panel house-learning house-call" id="house-call" tabIndex={-1}>
    <h2>{say('Your tools','Szerszámaid')}</h2>
    <ul className="house-call-tools">
      <li><b>{say('Consumer unit','Elosztó')}</b> {say('in the hall: tap the RCD or a breaker to switch it off or reset it. The supply button is the main switch.','az előszobában: a FI relére vagy egy kismegszakítóra koppintva lekapcsolhatod vagy visszakapcsolhatod. A táp gombja a főkapcsoló.')}</li>
      <li><b>{say('Multimeter','Multiméter')}</b> {say('below the plan: volts with power on, ohms and the insulation test with power off.','az alaprajz alatt: feszültség bekapcsolt áramnál, ellenállás és szigetelésmérés kikapcsolt áramnál.')}</li>
      <li><b>{say('Spare parts and cable','Pótalkatrész és kábel')}</b> {say('below: replace a part or remake a wire, only once it is isolated.','lent: cserélj alkatrészt vagy köss újra vezetéket, de csak leválasztás után.')}</li>
    </ul>
    {houseUI.huntHints > 0 && <ol className="house-hints">{info.hints.slice(0,houseUI.huntHints).map((hint,i) => <li key={i}>{tr(hint)}</li>)}</ol>}
    {!call.done && houseUI.huntHints < info.hints.length && <div className="toolbar">
      <Tool action="hunt-hint">{houseUI.huntHints ? say('Next hint','Következő tipp') : say('Show a hint','Tipp megjelenítése')}</Tool></div>}
    <h3>{say('Replace or repair','Csere vagy javítás')}</h3>
    <div id="house-call-result" tabIndex={-1}>
      {note && !call.done && <p className={'feedback '+(note.kind === 'fixed' ? 'good' : 'bad')}>{
        note.kind === 'live' ? say(`Stop! ${names[note.key] || ''} is still live. Switch off its breaker, the RCD or the main supply first, then prove it dead with your meter.`,`Állj! ${names[note.key] || ''} még feszültség alatt van. Előbb kapcsold le a kismegszakítóját, a FI relét vagy a főkapcsolót, majd mérővel győződj meg a feszültségmentességről.`) :
        note.kind === 'fixed' ? say(`Replaced ${names[note.key] || ''}. It was faulty. Restore power and check the customer’s complaint is gone.`,`Kicserélted: ${names[note.key] || ''}. Ez volt hibás. Kapcsold vissza az áramot, és ellenőrizd, hogy megszűnt-e a panasz.`) :
        say(`Replaced ${names[note.key] || ''}, but the old one was working. Measure before you replace: parts cost the customer money.`,`Kicserélted: ${names[note.key] || ''}, de a régi működött. Csere előtt mérj: az alkatrész pénzbe kerül az ügyfélnek.`)}</p>}
      {call.done && <>
        <p className="feedback good">{tr(info.done)}</p>
        <div className="house-job-sheet">
          <p className="house-job-stars" aria-label={say(`${stars} of 3 stars`,`3-ból ${stars} csillag`)}>{'★'.repeat(stars)}{'☆'.repeat(3-stars)}</p>
          <ul>
            <li>{call.unsafe ? say(`Safety: ${call.unsafe} attempt${call.unsafe === 1 ? '' : 's'} to work on a live part.`,`Biztonság: ${call.unsafe} kísérlet feszültség alatti munkára.`) : say('Safety: you always isolated before working.','Biztonság: munka előtt mindig leválasztottál.')}</li>
            <li>{call.wasted.length ? say(`Parts: ${call.wasted.length} working part${call.wasted.length === 1 ? '' : 's'} replaced for nothing.`,`Alkatrész: ${call.wasted.length} működő alkatrészt feleslegesen cseréltél.`) : say('Parts: you replaced only what was faulty.','Alkatrész: csak a hibásat cserélted.')}</li>
            <li>{say(`Hints used: ${call.hints || 0}.`,`Felhasznált tippek: ${call.hints || 0}.`)}</li>
          </ul>
        </div>
        <NextLevel mode={mode} /></>}
      {!call.done && !board.faults && <p className="feedback">{say('All faults repaired. Switch the power back on at the board to finish the job.','Minden hiba javítva. A munka befejezéséhez kapcsold vissza az áramot az elosztóban.')}</p>}
    </div>
    {[['part',say('Parts','Alkatrészek')],['wire',say('Wires','Vezetékek')]].map(([kind,heading]) => {
      const items = suspectList(board).filter(([key]) => key.startsWith(kind+':'));
      const buttons = <div className="house-suspects" role="group" aria-label={heading}>
        {items.map(([key,name]) => {
          const fixed = call.fixed.includes(key), wasted = call.wasted.includes(key);
          return <Tool key={key} action="repair" value={key} className={fixed ? 'is-right' : wasted ? 'is-wasted' : ''}
            disabled={call.done || fixed} aria-pressed={fixed}>{fixed ? '✓ ' : wasted ? '↺ ' : ''}{name}</Tool>;
        })}
      </div>;
      return kind === 'part' ? <div key={kind}>{buttons}</div> :
        <details key={kind} className="house-call-wires" open={items.some(([key]) => call.fixed.includes(key) || call.wasted.includes(key)) || undefined}>
          <summary>{heading} ({items.length})</summary>{buttons}</details>;
    })}
    <div className="toolbar"><Tool action="level-reset">{say('Start over','Újrakezdés')}</Tool></div>
  </section>;
}

function MeterLesson({mode}) {
  const lesson = meterLessons[mode];
  const done = state.house.meterTasks[mode] || [];
  const complete = done.length === lesson.tasks.length;
  return <section className="panel house-learning" id="house-meter-lesson">
    <h2>{say('Steps','Lépések')} · {done.length} / {lesson.tasks.length}</h2>
    <ol className="house-meter-steps">{lesson.tasks.map((task,i) => <li key={i} className={done.includes(i) ? 'is-done' : undefined}>
      <span className="house-step-mark" aria-hidden="true">{done.includes(i) ? '✓' : i+1}</span>
      <span>{tr(task.text)}{done.includes(i) && <span className="sr-only"> · {say('done','kész')}</span>}</span></li>)}</ol>
    {complete && <><p className="feedback good">{tr(lesson.done)}</p><NextLevel mode={mode} /></>}
    <div className="toolbar"><Tool action="level-reset">{say('Start over','Újrakezdés')}</Tool></div>
  </section>;
}

function MeterHunt({mode,board}) {
  const hunt = meterHunts[mode];
  const progress = state.house.hunts[mode] || {wrong:[],found:false};
  const suspects = suspectList(board);
  return <section className="panel house-learning" id="house-hunt" tabIndex={-1}>
    <h2>{say('Find the fault','Keresd meg a hibát')}</h2>
    <p>{say('Measure with the multimeter below the floor plan. When you know which part or wire is faulty, choose it here.','Mérj az alaprajz alatti multiméterrel. Ha tudod, melyik alkatrész vagy vezeték hibás, válaszd ki itt.')}</p>
    {houseUI.huntHints > 0 && <ol className="house-hints">{hunt.hints.slice(0,houseUI.huntHints).map((hint,i) => <li key={i}>{tr(hint)}</li>)}</ol>}
    {!progress.found && houseUI.huntHints < hunt.hints.length && <div className="toolbar">
      <Tool action="hunt-hint">{houseUI.huntHints ? say('Next hint','Következő tipp') : say('Show a hint','Tipp megjelenítése')}</Tool></div>}
    <div className="house-suspects" role="group" aria-label={say('Suspects','Gyanúsítottak')}>
      {suspects.map(([key,name]) => {
        const wrong = progress.wrong.includes(key), right = progress.found && key === hunt.answer;
        return <Tool key={key} action="accuse" value={key} className={wrong ? 'is-wrong' : right ? 'is-right' : ''}
          disabled={progress.found || wrong} aria-pressed={right}>{wrong ? '✕ ' : right ? '✓ ' : ''}{name}</Tool>;
      })}
    </div>
    <div id="house-hunt-result" tabIndex={-1}>
      {progress.found ? <><p className="feedback good">{tr(hunt.found)}</p>
        <p className="small muted">{progress.wrong.length ? say(`Found after ${progress.wrong.length} wrong ${progress.wrong.length === 1 ? 'guess' : 'guesses'}.`,`${progress.wrong.length} téves tipp után megtalálva.`) : say('Found on the first try.','Elsőre megtalálva.')}</p>
        <NextLevel mode={mode} /></> :
        progress.wrong.length > 0 && <p className="feedback bad">{say('That one checks out. Compare your readings with what a working circuit would show, then try again.','Az rendben van. Hasonlítsd össze a méréseidet egy működő áramkör értékeivel, majd próbáld újra.')}</p>}
    </div>
    <div className="toolbar"><Tool action="level-reset">{say('Start over','Újrakezdés')}</Tool></div>
  </section>;
}

function WireSwatch({color,index}) {
  return <span className="wire-swatch" style={{'--wire':color}} aria-hidden="true">{index+1}</span>;
}

function WireBar({board,result,canEdit}) {
  const scheme = state.house.wireColors === 'voltage' ? 'voltage' : 'wire';
  const colors = wireColorsFor(board,result,scheme);
  const index = houseUI.wireFocus;
  const wire = index === null ? null : board.wires[index];
  return <div className="house-wire-bar">
    {wire ? <div className="house-wire-focus" id="house-wire-focus" tabIndex={-1}>
      <p><WireSwatch color={colors[index]} index={index} /><span><strong>{say('Wire','Vezeték')} {index+1}</strong> · {housePinName(board,wire[0])} – {housePinName(board,wire[1])}</span></p>
      <div className="house-wire-actions">
        {canEdit && <Tool action="unlink" value={index}>{say('Remove wire','Vezeték bontása')}</Tool>}
        <Tool action="wire-focus" value="">{say('Done','Kész')}</Tool>
      </div>
    </div> : board.wires.length > 0 && <p className="small muted house-wire-tip">{say('Tap a wire to highlight it and see where it goes.','Koppints egy vezetékre, hogy kiemeld, és lásd, hová vezet.')}</p>}
    {board.wires.length > 0 && <div className="house-wire-scheme" role="group" aria-label={say('Wire colors','Vezetékszínek')}>
      <span className="small">{say('Colors','Színek')}</span>
      <Tool action="wire-colors" value="wire" aria-pressed={scheme === 'wire'}>{say('Each wire','Vezetékenként')}</Tool>
      <Tool action="wire-colors" value="voltage" aria-pressed={scheme === 'voltage'}>{say('Voltage','Feszültség')}</Tool>
    </div>}
    {scheme === 'voltage' && board.wires.length > 0 && <p className="small house-wire-legend">
      <span style={{'--wire':voltageColors.positive}}>{say('+ side','+ oldal')}</span>
      <span style={{'--wire':voltageColors.negative}}>{say('− side','− oldal')}</span>
      <span style={{'--wire':voltageColors.none}}>{say('No supply','Nincs táp')}</span>
      <span style={{'--wire':voltageColors.fault}}>{say('Short circuit','Rövidzárlat')}</span>
    </p>}
  </div>;
}

function Connections({board,result,canEdit}) {
  const colors = wireColorsFor(board,result,state.house.wireColors);
  const shorted = shortWires(board);
  return <details className="panel reference house-list" id="house-wire-list" open={houseUI.showWires}>
    <summary>{say('Connections','Vezetékek')} ({board.wires.length})</summary>
    {board.wires.length ? <ul>{board.wires.map(([a,b],i) =>
      <li key={a+'-'+b} className={[houseUI.wireFocus === i && 'wire-focused',shorted.includes(i) && 'wire-shorted'].filter(Boolean).join(' ') || undefined}>
        {canEdit ? <Tool action="wire-focus" value={i} className="house-wire-row" aria-pressed={houseUI.wireFocus === i}
          aria-label={say('Highlight wire','Vezeték kiemelése')+' '+(i+1)+': '+housePinName(board,a)+' – '+housePinName(board,b)}>
          <WireSwatch color={colors[i]} index={i} /><span>{housePinName(board,a)} – {housePinName(board,b)}{shorted.includes(i) && <b className="wire-short-tag"> · {say('Short path','Zárlati út')}</b>}</span></Tool> :
          <span className="house-wire-row"><WireSwatch color={colors[i]} index={i} /><span>{housePinName(board,a)} – {housePinName(board,b)}</span></span>}
        {canEdit && <Tool action="unlink" value={i} aria-label={say('Remove wire','Vezeték bontása')+' '+(i+1)}>{say('Remove','Bontás')}</Tool>}
      </li>)}</ul> : <p>{say('There are no wires yet.','Még nincsenek vezetékek.')}</p>}
  </details>;
}

function Workshop() {
  const mode = state.house.mode;
  if (mode === 'compare') return <Markup html={compareHousePage()} />;
  if (mode === 'jobs') return <Markup html={houseJobPage()} />;
  const {name,goal,hint} = houseModes[mode];
  const board = displayedHouse();
  const result = solveHouse(board);
  const guide = activeHallGuide();
  const guideStep = guide ? hallGuideStep(guide,board) : null;
  const targetCount = houseTargetRooms(mode).length;
  const selected = board.parts.find(part => part.id === houseUI.selected);
  const hasPlacement = Boolean(houseUI.add || houseUI.move !== null);
  const replay = houseUI.replay;
  const meter = isMeterLevel(mode);
  return <>
    <Markup html={head(label('practice'),houseTitle(),say('Build a circuit on the floor plan and see each room respond as you flip its switches.','Építs áramkört az alaprajzon, és figyeld, hogyan reagálnak a helyiségek a kapcsolókra.'))+houseModeNav(mode)} />
    <section className="panel house-mission" id="house-mission" tabIndex={-1}>
      <div><h2>{tr(name)}</h2><p>{tr(goal)}</p>
        {['hall','rooms','study'].includes(mode) && <p className="small muted">
          {state.house.efficient[mode] ? say('Parts challenge complete.','Az alkatrész-kihívás teljesítve.') :
            say(`Optional: pass with ${targetCount*2} parts plus the supply and at most ${targetCount*3} wires.`,`Opcionális: oldd meg ${targetCount*2} alkatrésszel a tápon felül, legfeljebb ${targetCount*3} vezetékkel.`)}
        </p>}
      </div>
      <div className="house-actions">
        {guide && <Tool action="jump-board">{say('Go to walkthrough','Ugrás az útmutatóhoz')}</Tool>}
        {mode === 'hall' && !guide && <Tool action="guide-start">
          {state.house.hallGuide?.status === 'paused' ? say('Resume walkthrough','Útmutató folytatása') :
            state.house.hallGuide?.status === 'complete' ? say('Replay walkthrough','Útmutató újrajátszása') : say('Start walkthrough','Útmutató indítása')}
        </Tool>}
        {hint && !guide && <>
          {!houseUI.check && !houseUI.hintSteps && <Tool action="hint">{say('Reveal first hint','Első tipp megjelenítése')}</Tool>}
          <Tool action="test" data-primary="">{say('Test design','Terv ellenőrzése')}</Tool>
        </>}
        {mode === 'two-lamp' && !houseUI.check && state.house.solved[mode] && <TwoLampReviewButton />}
        {mode === 'sandbox' && board.parts.length === 1 && !board.wires.length && <Tool action="example">{say('Try a working example','Működő példa megnyitása')}</Tool>}
      </div>
    </section>
    {mode === 'detective' && <Markup html={detectivePanel(board)} />}
    {meterLessons[mode] && <MeterLesson mode={mode} />}
    {meterHunts[mode] && <MeterHunt mode={mode} board={board} />}
    <HouseTestReport board={board} mode={mode} />
    {!replay && !guide && !meter && <Markup html={housePrediction(board)} />}
    {!guide && !meter && <Markup html={houseTracePanel(board)} />}
    <div className={`house-workspace ${meter ? 'house-meter-workspace' : ''} ${replay ? 'house-replay-workspace' : ''} ${guide ? 'house-guide-workspace' : ''} ${guideStep === 0 ? 'house-guide-placement' : ''}`}>
      {!replay && !(guideStep > 0) && !meter && <PartsTray guide={guide} selected={selected} hasPlacement={hasPlacement} />}
      <WorkshopBoard board={board} result={result} guide={guide} guideStep={guideStep} mode={mode} hasPlacement={hasPlacement} />
    </div>
    {houseCalls[mode] && <HouseCall mode={mode} board={board} />}
    <Connections board={board} result={result} canEdit={!replay && !guide && !meter} />
    <p className="house-model small muted">
      {say('This model uses a virtual 6 V DC supply and ideal parts. Crossed wires only connect at shared terminals. Use it to explore circuit behavior. Household wiring requires a qualified electrician.','A modell virtuális 6 V-os egyenfeszültségű tápegységet és ideális alkatrészeket használ. A kereszteződő vezetékek csak közös csatlakozási pontokon kapcsolódnak. A modell az áramkör működésének felfedezésére szolgál. A lakás vezetékezését bízd villanyszerelőre.')}
    </p>
  </>;
}

export { Workshop };
