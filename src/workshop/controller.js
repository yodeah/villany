import { twoLampReview } from '../data.js';
import { flagCircuitReview } from '../review.jsx';
import { number, save, say, state, tr } from '../state.js';
import { assessLevel, callFinished, hasInsulationTester, houseCalls, isMeterLevel, meterHunts, meterLessons, repairFault } from './levels.js';
import { houseEfficiency, isProtection, liveTerminals, settleProtection, isSwitchPart, readMeter, houseParts, houseRoom, houseStarter, lampLabels, predictionLevel, readHouseMeter, shortWires, solveHouse } from './circuit.js';
import { nearestWire, nextWireColor, pointAlong, routeWires, wireColorsFor } from './routing.js';
import { probePins, activeHallGuide, activeTrace, currentHouse, detectiveCases, displayedHouse, hallGuideHints, hallGuideStep, hallGuideSteps, houseBoardKey, houseFuture, houseHints, houseHistory, housePoints, houseUI } from './model.js';

let houseObserver;
let drawnWires = [];
let refreshCourse;

function connectWorkshopView(refresh) {
  refreshCourse = refresh;
}

function drawHouseWires() {
  const plan = document.getElementById('house-plan');
  if (!plan) return;
  const canvas = document.getElementById('house-wires');
  const rect = canvas.getBoundingClientRect();
  if (!rect.width || !rect.height) return;
  const ratio = Math.min(window.devicePixelRatio || 1,2);
  canvas.width = Math.round(rect.width*ratio);
  canvas.height = Math.round(rect.height*ratio);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.scale(ratio,ratio);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const board = displayedHouse(), result = solveHouse(board);
  const tracedWire = activeTrace(board)?.step?.wire;
  const focus = tracedWire ?? houseUI.wireFocus;
  const relative = box => ({left:box.left-rect.left,top:box.top-rect.top,right:box.right-rect.left,bottom:box.bottom-rect.top});
  const grow = (box,by) => ({left:box.left-by,top:box.top-by,right:box.right+by,bottom:box.bottom+by});
  const obstacles = [], soft = [];
  for (const part of plan.querySelectorAll('.house-part')) {
    obstacles.push(grow(relative(part.getBoundingClientRect()),2));
    for (const handle of part.querySelectorAll('.part-grip, .part-test')) obstacles.push(relative(handle.getBoundingClientRect()));
    const label = part.querySelector('.part-label');
    if (label) soft.push(grow(relative(label.getBoundingClientRect()),1));
  }
  const terminal = pin => {
    const element = document.getElementById('pin-'+pin);
    if (!element) return null;
    const box = element.getBoundingClientRect();
    const junction = element.closest('.type-junction');
    const below = (element.closest('.type-changeover') && pin.endsWith(':2')) || (element.closest('.type-intermediate') && /:[13]$/.test(pin));
    return {x:box.left+box.width/2-rect.left,y:box.top+box.height/2-rect.top,
      dx:junction || below ? 0 : pin.endsWith(':0') ? -1 : 1,dy:junction ? -1 : below ? 1 : 0};
  };
  const ends = board.wires.map(([a,b]) => ({a:terminal(a),b:terminal(b)}));
  const valid = ends.map(end => Boolean(end.a && end.b));
  const routes = routeWires({width:rect.width,height:rect.height,cell:rect.width < 500 ? 7 : 8,obstacles,soft,
    wires:ends.filter((_,i) => valid[i])});
  drawnWires = ends.map(() => []);
  valid.forEach((ok,i) => { if (ok) drawnWires[i] = routes.shift(); });
  const colors = wireColorsFor(board,result,state.house.wireColors);
  const order = board.wires.map((_,i) => i).filter(i => i !== focus);
  if (focus !== null && focus !== undefined && drawnWires[focus]?.length) order.push(focus);
  const trace = points => {
    ctx.beginPath();
    points.forEach(([x,y],j) => j ? ctx.lineTo(x,y) : ctx.moveTo(x,y));
  };
  const shorted = new Set(shortWires(board));
  for (const i of order) {
    const points = drawnWires[i];
    if (!points.length) continue;
    const focused = i === focus, faded = focus !== null && focus !== undefined && !focused;
    ctx.globalAlpha = faded ? 0.22 : 1;
    trace(points);
    if (shorted.has(i)) {
      // Outline the wires that join + to − without a load, so the short is easy to find in any color scheme.
      ctx.strokeStyle = '#d92d20';
      ctx.lineWidth = focused ? 12 : 10;
      ctx.stroke();
    }
    ctx.strokeStyle = '#fffdf1';
    ctx.lineWidth = focused ? 8 : 6;
    ctx.stroke();
    ctx.strokeStyle = tracedWire === i ? '#543bd1' : colors[i];
    ctx.lineWidth = focused ? 4.5 : 3;
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  // Number each wire to match the Connections list, nudging labels apart when they would touch.
  const placed = [];
  ctx.font = '700 10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const i of order) {
    const points = drawnWires[i];
    if (points.length < 2) continue;
    const faded = focus !== null && focus !== undefined && i !== focus;
    let spot = pointAlong(points,0.5);
    for (const fraction of [0.5,0.35,0.65,0.22,0.78]) {
      const candidate = pointAlong(points,fraction);
      if (!placed.some(([x,y]) => Math.hypot(x-candidate[0],y-candidate[1]) < 17)) { spot = candidate; break; }
    }
    placed.push(spot);
    ctx.globalAlpha = faded ? 0.3 : 1;
    ctx.beginPath();
    ctx.arc(spot[0],spot[1],7.5,0,Math.PI*2);
    ctx.fillStyle = tracedWire === i ? '#543bd1' : colors[i];
    ctx.fill();
    ctx.strokeStyle = '#fffdf1';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(i+1),spot[0],spot[1]+0.5);
  }
  ctx.globalAlpha = 1;
  if (houseUI.tool === 'meter') drawMeterLeads(ctx,rect,terminal);
}
// The meter sits below the plan, so each lead rises from the bottom edge to the terminal its probe touches.
function drawMeterLeads(ctx,rect,terminal) {
  const {red,black} = probePins();
  const leads = [[black,'#1d1d1b',0.42],[red,'#c8321f',0.58]];
  for (const [pin,color,at] of leads) {
    const end = pin && terminal(pin);
    if (!end) continue;
    const x0 = rect.width*at, y0 = rect.height+4;
    const tipX = end.x, tipY = end.y+16;
    ctx.beginPath();
    ctx.moveTo(x0,y0);
    ctx.bezierCurveTo(x0,y0-50,tipX,tipY+60,tipX,tipY);
    ctx.strokeStyle = '#fffdf1';
    ctx.lineWidth = 7;
    ctx.stroke();
    ctx.strokeStyle = color;
    ctx.lineWidth = 4;
    ctx.stroke();
    // Probe body and metal tip touching the terminal.
    ctx.beginPath();
    ctx.moveTo(tipX,tipY);
    ctx.lineTo(end.x,end.y+6);
    ctx.lineWidth = 7;
    ctx.strokeStyle = color;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(end.x,end.y+6);
    ctx.lineTo(end.x,end.y);
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = '#9aa3a0';
    ctx.stroke();
  }
}
function houseWireAt(clientX,clientY) {
  const plan = document.getElementById('house-plan');
  if (!plan || !drawnWires.length) return null;
  const rect = plan.getBoundingClientRect();
  return nearestWire(drawnWires,clientX-rect.left,clientY-rect.top);
}
// On a phone only the row of parts stays stuck to the top: the heading and hint scroll away so the board stays visible.
function fitHousePalette() {
  const palette = document.querySelector('.house-palette');
  const tray = palette?.querySelector('.house-tray');
  if (tray) palette.style.setProperty('--tray-top',Math.max(0,tray.offsetTop-6)+'px');
}
function observeHouse() {
  houseObserver?.disconnect();
  if (state.page !== 'house' || !document.getElementById('house-plan')) return;
  drawHouseWires();
  fitHousePalette();
  if (typeof ResizeObserver !== 'undefined') {
    houseObserver ||= new ResizeObserver(() => { drawHouseWires(); fitHousePalette(); });
    houseObserver.observe(document.getElementById('house-plan'));
  }
}
// Marks multimeter lesson steps done when the current reading matches one.
function checkMeterTasks() {
  const lesson = meterLessons[state.house.mode];
  if (!lesson || houseUI.probes.length !== 2) return;
  const board = displayedHouse();
  const m = {probes:houseUI.probes,board,reading:readMeter(board,houseUI.probes,houseUI.meterMode)};
  const done = state.house.meterTasks[state.house.mode] ||= [];
  lesson.tasks.forEach((task,i) => {
    if (done.includes(i) || !task.check(m)) return;
    done.push(i);
    houseAnnounce('Step done: '+task.text.en,'Lépés kész: '+task.text.hu);
  });
  if (done.length === lesson.tasks.length && !state.house.solved[state.house.mode]) {
    state.house.solved[state.house.mode] = true;
    houseAnnounce('Lesson complete.','A lecke kész.');
  }
  save();
}
// Marks a house call done once every fault is repaired and power is back on.
function checkCall() {
  const mode = state.house.mode;
  if (!houseCalls[mode]) return;
  const call = state.house.calls[mode];
  if (!call || call.done || !callFinished(displayedHouse())) return;
  call.done = true;
  state.house.solved[mode] = true;
  save();
  houseAnnounce('Job done. The customer has power again.','Kész a munka. Az ügyfélnek újra van áram.');
}
function tripAnnouncement(trips,before) {
  if (!trips.length) return;
  const board = displayedHouse();
  const names = trips.map(({id}) => {
    const part = board.parts.find(item => item.id === id);
    return {en:houseParts[part.type].name.en+' '+id,hu:houseParts[part.type].name.hu+' '+id};
  });
  const again = trips.some(({id}) => before.includes(id));
  houseAnnounce(names.map(name => name.en).join(', ')+(again ? ' tripped again straight away.' : ' tripped.'),
    names.map(name => name.hu).join(', ')+(again ? ' azonnal újra leoldott.' : ' leoldott.'));
}
function meterAnnouncement() {
  const reading = readMeter(displayedHouse(),houseUI.probes,houseUI.meterMode);
  if (!reading) return;
  if (reading.live) houseAnnounce('Turn the supply off before measuring resistance.','Ellenállásmérés előtt kapcsold ki a tápot.');
  else if (reading.mode === 'ins') houseAnnounce(reading.ohms === Infinity ? 'Insulation OL, healthy' : 'Insulation '+number(reading.ohms,1)+' ohms, leak to earth',
    reading.ohms === Infinity ? 'Szigetelés OL, rendben' : 'Szigetelés '+number(reading.ohms,1)+' ohm, földzárlat');
  else if (reading.mode === 'ohm') houseAnnounce(reading.ohms === Infinity ? 'OL, open circuit' : number(reading.ohms,1)+' ohms',
    reading.ohms === Infinity ? 'OL, szakadás' : number(reading.ohms,1)+' ohm');
  else if (reading.volts === null) houseAnnounce('No valid reading.','Nincs értelmezhető mérés.');
  else houseAnnounce(number(reading.volts,2)+' V',number(reading.volts,2)+' V');
}
function updateHouse(focus = '') {
  checkMeterTasks();
  checkCall();
  refreshCourse();
  if (focus) {
    const element = document.getElementById(focus) || document.querySelector(focus);
    element?.focus({preventScroll:true});
  }
}
function houseAnnounce(en,hu) {
  const region = document.getElementById('house-announcer');
  if (region) region.textContent = say(en,hu);
}
function clearHouseSelection() {
  Object.assign(houseUI,{add:null,move:null,first:null,probes:[],blackPin:null,probeNext:null,wireFocus:null});
}
function showHallGuide(focus,hint) {
  const guide = activeHallGuide();
  const step = hallGuideStep(guide,currentHouse());
  updateHouse(focus);
  document.querySelector('.house-guide').scrollIntoView({block:step === 5 ? 'start' : 'nearest'});
  const message = hint || hallGuideSteps[step];
  houseAnnounce(message.en,message.hu);
}
function hallGuideMistake(focus) {
  const guide = activeHallGuide(), board = currentHouse();
  const hints = hallGuideHints(hallGuideStep(guide,board),board);
  if (!hints.length) return;
  guide.hints = Math.min(guide.hints+1,hints.length);
  save();
  showHallGuide(focus,hints[guide.hints-1]);
}
function hallGuideAction(action,value,board,guide) {
  if (action === 'guide-start') {
    const saved = state.house.hallGuide;
    if (saved?.status === 'paused') {
      if (saved.checkpoint && saved.checkpoint !== JSON.stringify(board)) saved.board = JSON.parse(saved.checkpoint);
      delete saved.checkpoint;
      saved.status = 'active';
    } else state.house.hallGuide = {status:'active',hints:0,board:houseStarter('hall')};
  } else if (action === 'guide-skip' || action === 'guide-finish') {
    if (action === 'guide-skip') {
      if (!guide.board) guide.checkpoint = JSON.stringify(board);
      guide.status = 'paused';
    } else state.house.hallGuide = {status:'complete'};
  } else if (action === 'guide-guess') {
    clearHouseSelection();
    guide.guess = value;
    guide.hints = 0;
    save();
    showHallGuide('part-1');
    return;
  }
  clearHouseSelection();
  Object.assign(houseUI,{tool:'wire',selected:0,check:null,hintSteps:0,replay:false,prediction:null,trace:null});
  save();
  updateHouse(action === 'guide-start' ? 'house-board' : '[data-work="guide-start"]');
  if (action === 'guide-start') houseAction('jump-board','');
  else document.querySelector('[data-work="guide-start"]')?.scrollIntoView({block:'nearest'});
}
function editHouse(edit,focus = '',renderNow = true) {
  const key = houseBoardKey();
  const board = currentHouse();
  if (!activeHallGuide()?.board) {
    const history = houseHistory[key] ||= [];
    history.push(JSON.stringify(board));
    if (history.length > 20) history.shift();
    delete houseFuture[key];
  }
  const tripped = board.parts.filter(part => part.tripped).map(part => part.id);
  edit(board);
  const trips = settleProtection(board);
  Object.assign(houseUI,{check:null,replay:false,prediction:null,trace:null,hintSteps:0,wireFocus:null,trips,rcdTested:null});
  save();
  if (renderNow) updateHouse(focus);
  tripAnnouncement(trips,tripped);
}
function placeHousePart(action,value,slot) {
  const board = currentHouse();
  const guide = activeHallGuide();
  if (!housePoints[slot] || board.parts.some(part => part.slot === slot)) return;
  const id = action === 'add' ? board.next : Number(value);
  if (action === 'add' && (!Object.hasOwn(houseParts,value) || value === 'source')) return;
  if (action === 'move' && (!id || !board.parts.some(part => part.id === id))) return;
  clearHouseSelection();
  if (guide && (hallGuideStep(guide,board) !== 0 || action !== 'add' || value !== 'lamp' || houseRoom(slot) !== 0)) {
    hallGuideMistake('[data-work="add"][data-value="lamp"]');
    return;
  }
  if (guide) guide.hints = 0;
  houseUI.selected = id;
  editHouse(current => {
    if (action === 'add') {
      current.parts.push({id,type:value,slot,closed:false});
      current.next++;
    } else current.parts.find(part => part.id === id).slot = slot;
  },'part-'+id,!guide);
  if (guide) showHallGuide('part-'+id);
  else houseAnnounce(action === 'add' ? 'Part placed.' : 'Part moved.',action === 'add' ? 'Alkatrész elhelyezve.' : 'Alkatrész áthelyezve.');
}
function liftProbes(pin) {
  Object.assign(houseUI,{probes:[],blackPin:null,probeNext:null});
  updateHouse('pin-'+pin);
}
function placeProbe(color,pin) {
  houseUI.tool = 'meter';
  houseUI.probeNext = null;
  if (houseUI.meterMode === 'ins') {
    if (color === 'black') return houseAnnounce('The black lead stays on earth for the insulation test.','A szigetelésméréshez a fekete vezeték a földön marad.');
    houseUI.probes = [pin];
  } else {
    let {red,black} = probePins();
    if (color === 'red') { red = pin; if (black === pin) black = null; }
    else { black = pin; if (red === pin) red = null; }
    houseUI.probes = red && black ? [red,black] : red ? [red] : [];
    houseUI.blackPin = !red && black ? black : null;
  }
  updateHouse('pin-'+pin);
  if (houseUI.meterMode === 'ins' || houseUI.probes.length === 2) {
    const measurement = houseUI.meterMode === 'volt' ? readHouseMeter(solveHouse(displayedHouse()),houseUI.probes) : null;
    if (state.house.mode === 'detective' && measurement !== null) {
      const notes = state.house.meterNotes[state.house.ticket] ||= [];
      notes.push({pins:[...houseUI.probes],volts:measurement});
      if (notes.length > 5) notes.shift();
      save();
      updateHouse('pin-'+pin);
    }
    meterAnnouncement();
  } else houseAnnounce(color === 'red' ? 'Red probe placed.' : 'Black probe placed.',color === 'red' ? 'Piros mérőcsúcs a helyén.' : 'Fekete mérőcsúcs a helyén.');
}
function selectHousePin(pin) {
  const board = currentHouse();
  if (isMeterLevel(state.house.mode)) houseUI.tool = 'meter';
  if (houseUI.tool === 'meter') {
    if (houseUI.probeNext) return placeProbe(houseUI.probeNext,pin);
    if (houseUI.meterMode === 'ins' || houseUI.probes.length === 2) {
      if (houseUI.probes[0] === pin && houseUI.meterMode === 'ins') return liftProbes(pin);
      Object.assign(houseUI,{probes:[],blackPin:null});
      return placeProbe('red',pin);
    }
    if (houseUI.probes[0] === pin) return liftProbes(pin);
    return placeProbe(houseUI.probes.length ? 'black' : 'red',pin);
  }
  if (houseUI.add || houseUI.move !== null) clearHouseSelection();
  const first = houseUI.first;
  houseUI.first = null;
  const guide = activeHallGuide();
  if (guide && first && first !== pin) {
    const lamp = board.parts.find(part => part.type === 'lamp');
    const ends = [first,pin];
    const lampPin = lamp && ends.find(end => end.startsWith(lamp.id+':'));
    const otherPin = ends.find(end => end !== lampPin);
    if (!lampPin || !['1:1','0:1'].includes(otherPin) || board.wires.some(wire => ends.some(end => wire.includes(end)))) {
      hallGuideMistake('pin-'+pin);
      return;
    }
    guide.hints = 0;
    editHouse(current => current.wires.push(ends),'',false);
    showHallGuide(board.wires.length === 3 ? '[data-work="guide-guess"]' : 'pin-'+pin);
    return;
  }
  if (first && first !== pin && !board.wires.some(([a,b]) => (a === first && b === pin) || (a === pin && b === first))) {
    editHouse(current => current.wires.push([first,pin]),'pin-'+pin);
    if (solveHouse(displayedHouse()).fault) houseAnnounce('Short circuit. The virtual supply cut its output.','Rövidzárlat. A virtuális tápegység lekapcsolta a kimenetét.');
    else houseAnnounce('Wire connected.','Vezeték csatlakoztatva.');
  } else {
    if (!first) houseUI.first = pin;
    updateHouse('pin-'+pin);
    if (houseUI.first) houseAnnounce('Choose the other terminal.','Válaszd ki a másik csatlakozási pontot.');
  }
}
function houseAction(action,value,origin = '') {
  const mode = state.house.mode;
  const id = Number(value);
  const focus = `[data-work="${action}"][data-value="${value}"]`;
  if (action === 'mode') {
    state.house.mode = value;
    clearHouseSelection();
    Object.assign(houseUI,{selected:0,check:null,hintSteps:0,replay:false,prediction:null,trace:null,tool:isMeterLevel(value) ? 'meter' : 'wire',disconnectedLamp:null,huntHints:0,callNote:null,trips:[],rcdTested:null});
    if (houseUI.meterMode === 'ins' && !hasInsulationTester(value)) houseUI.meterMode = 'volt';
    save();
    updateHouse(document.querySelector(focus) ? focus : 'house-mission');
    document.getElementById('house-mission')?.scrollIntoView({block:'nearest'});
    return;
  }
  if (action === 'probe') {
    // Tapping a probe picks it up; the next terminal tapped gets it. Tapping it again puts it back.
    const color = value === 'black' ? 'black' : 'red';
    houseUI.tool = 'meter';
    houseUI.probeNext = houseUI.probeNext === color ? null : color;
    if (houseUI.probeNext) houseAnnounce(color === 'red' ? 'Red probe picked up. Tap a terminal.' : 'Black probe picked up. Tap a terminal.',
      color === 'red' ? 'Piros mérőcsúcs a kezedben. Koppints egy pontra.' : 'Fekete mérőcsúcs a kezedben. Koppints egy pontra.');
    updateHouse('probe-'+color);
    return;
  }
  if (action === 'meter-mode') {
    const next = value === 'ohm' ? 'ohm' : value === 'ins' && hasInsulationTester(mode) ? 'ins' : 'volt';
    if ((next === 'ins') !== (houseUI.meterMode === 'ins')) Object.assign(houseUI,{probes:[],blackPin:null,probeNext:null});
    houseUI.meterMode = next;
    houseUI.tool = 'meter';
    updateHouse(focus);
    meterAnnouncement();
    return;
  }
  if (action === 'level-reset' && isMeterLevel(mode)) {
    delete state.house.boards[mode];
    delete state.house.meterTasks[mode];
    delete state.house.hunts[mode];
    delete state.house.calls[mode];
    clearHouseSelection();
    Object.assign(houseUI,{selected:0,check:null,trace:null,prediction:null,huntHints:0,tool:'meter',callNote:null,trips:[]});
    save();
    updateHouse('house-mission');
    return;
  }
  if (action === 'hunt-hint' && (meterHunts[mode] || houseCalls[mode])) {
    const hints = (meterHunts[mode] || houseCalls[mode]).hints;
    houseUI.huntHints = Math.min(houseUI.huntHints+1,hints.length);
    if (houseCalls[mode]) {
      const call = state.house.calls[mode] ||= {fixed:[],wasted:[],unsafe:0,done:false};
      call.hints = Math.max(call.hints || 0,houseUI.huntHints);
      save();
    }
    updateHouse(houseCalls[mode] ? 'house-call' : 'house-hunt');
    return;
  }
  if (action === 'repair' && houseCalls[mode]) {
    const call = state.house.calls[mode] ||= {fixed:[],wasted:[],unsafe:0,done:false};
    if (call.done) return;
    const board = currentHouse();
    const [kind,raw] = String(value).split(':'), index = Number(raw);
    const part = kind === 'part' ? board.parts.find(item => item.id === index && item.type !== 'source') : null;
    const pins = kind === 'wire' ? board.wires[index] : part ? Array.from({length:houseParts[part.type].pins},(_,i) => part.id+':'+i) : null;
    if (!pins) return;
    const live = liveTerminals(board);
    if (pins.some(pin => live.has(pin))) {
      call.unsafe++;
      houseUI.callNote = {kind:'live',key:value};
      save();
      updateHouse('house-call-result');
      houseAnnounce('Stop: it is still live. Switch off its circuit at the board first.','Állj: még feszültség alatt van. Előbb kapcsold le az áramkörét az elosztóban.');
      return;
    }
    let fixed = false;
    editHouse(current => {
      fixed = repairFault(current,value);
      if (fixed) call.fixed.push(value);
      else if (!call.wasted.includes(value)) call.wasted.push(value);
    },'',false);
    houseUI.callNote = {kind:fixed ? 'fixed' : 'good',key:value};
    save();
    updateHouse('house-call-result');
    houseAnnounce(fixed ? 'Replaced. That one was faulty.' : 'Replaced, but the old one was working.',fixed ? 'Kicserélve. Ez volt hibás.' : 'Kicserélve, pedig a régi működött.');
    return;
  }
  if (action === 'accuse' && meterHunts[mode]) {
    const hunt = state.house.hunts[mode] ||= {wrong:[],found:false};
    if (hunt.found) return;
    const board = currentHouse();
    if (value === meterHunts[mode].answer) {
      hunt.found = true;
      state.house.solved[mode] = true;
      delete board.faults;
      houseAnnounce('Fault found and repaired.','Hiba megtalálva és javítva.');
    } else if (!hunt.wrong.includes(value)) {
      hunt.wrong.push(value);
      houseAnnounce('Not that one. Keep measuring.','Nem az. Mérj tovább.');
    }
    save();
    updateHouse('house-hunt-result');
    return;
  }
  if (action === 'rcd-test') {
    const board = currentHouse();
    const part = board.parts.find(item => item.id === id && item.type === 'rcd');
    if (!part || houseUI.replay || activeHallGuide()) return;
    if (!board.on || !part.closed) {
      houseAnnounce('The test button needs power: switch the supply and the RCD on first.','A tesztgombhoz áram kell: előbb kapcsold be a tápot és a FI relét.');
      return;
    }
    houseUI.selected = id;
    editHouse(current => {
      const rcd = current.parts.find(item => item.id === id);
      rcd.closed = false;
      rcd.tripped = true;
    },'',false);
    houseUI.rcdTested = id;
    updateHouse('part-'+id);
    houseAnnounce('Test passed: the RCD tripped. Tap it to reset it.','A teszt sikeres: a FI relé leoldott. Koppints rá a visszakapcsoláshoz.');
    return;
  }
  if (mode === 'jobs') return;
  if (mode === 'compare') {
    if (action === 'compare-flip') {
      state.house.compare[id] = !state.house.compare[id];
      save();
      updateHouse(focus);
    }
    return;
  }
  const board = currentHouse();
  if (action === 'ticket') {
    state.house.ticket = id;
    clearHouseSelection();
    Object.assign(houseUI,{selected:0,check:null,hintSteps:0,replay:false,prediction:null,trace:null,tool:'wire'});
    save();
    updateHouse(focus);
    return;
  }
  if (action === 'diagnose') {
    state.house.diagnoses[state.house.ticket] = value;
    save();
    updateHouse(focus);
    return;
  }
  if (action === 'trace-start') {
    const lamp = displayedHouse().parts.find(part => part.id === houseUI.selected && part.type === 'lamp') || displayedHouse().parts.find(part => part.type === 'lamp');
    if (!lamp) return;
    houseUI.trace = {lamp:lamp.id,index:0};
    updateHouse('trace-lamp');
    return;
  }
  if (action === 'trace-step' && houseUI.trace) {
    const max = activeTrace(displayedHouse()).steps.length-1;
    houseUI.trace.index = Math.max(0,Math.min(max,houseUI.trace.index+id));
    updateHouse(houseUI.trace.index && houseUI.trace.index < max ? focus : 'house-trace-panel');
    return;
  }
  if (action === 'trace-close') {
    houseUI.trace = null;
    updateHouse('[data-work="trace-start"]');
    return;
  }
  if (action === 'jump-board') {
    const plan = document.getElementById('house-board');
    const guide = activeHallGuide();
    const target = guide && hallGuideStep(guide,board) === 0 ? document.querySelector('[data-work="add"][data-value="lamp"]') : plan;
    target?.focus({preventScroll:true});
    plan?.scrollIntoView({block:'start'});
    return;
  }
  const guide = activeHallGuide();
  if (mode === 'hall' && !guide && action === 'guide-start') return hallGuideAction(action,value,board);
  if (guide) {
    const step = hallGuideStep(guide,board);
    if (action === 'guide-skip' || (step === 5 && action === 'guide-finish') ||
        (step === 3 && action === 'guide-guess' && Object.hasOwn(lampLabels,value))) {
      return hallGuideAction(action,value,board,guide);
    }
    if (action === 'flip' && step < 5) {
      if (step < 4) return hallGuideMistake('part-'+id);
      const lamp = board.parts.find(part => part.type === 'lamp');
      guide.hints = 0;
      editHouse(current => {
        current.parts.find(part => part.id === id).closed = true;
        if (!guide.board && guide.guess !== predictionLevel(solveHouse(current),lamp.id)) flagCircuitReview('closed-loop');
      },'',false);
      showHallGuide('[data-work="guide-finish"]');
      return;
    }
    if (!['pin','select'].includes(action) && !(step === 0 && ['add','place'].includes(action))) return;
  }
  if (action === 'wire-colors') {
    state.house.wireColors = value === 'voltage' ? 'voltage' : 'wire';
    save();
    updateHouse(focus);
    return;
  }
  if (houseUI.replay && !['mode','test','hint','replay'].includes(action)) return;
  if (isMeterLevel(mode) && ['add','move','place','remove','unlink','example','undo','redo','wire','test','hint','predict-start','trace-start'].includes(action)) return;
  if (action === 'wire-focus') {
    const index = value === '' || value === undefined ? null : Number(value);
    const wire = index === null ? null : board.wires[index];
    houseUI.wireFocus = !wire || houseUI.wireFocus === index ? null : index;
    houseUI.first = null;
    updateHouse(origin === 'plan' ? (houseUI.wireFocus === null ? '' : 'house-wire-focus') :
      houseUI.wireFocus === null && value === '' ? 'house-board' : focus);
    if (houseUI.wireFocus !== null) {
      const names = wire.map(pin => document.getElementById('pin-'+pin)?.getAttribute('aria-label') || pin).join(' – ');
      houseAnnounce(`Wire ${index+1}: ${names}`,`${index+1}. vezeték: ${names}`);
    }
    return;
  }
  if (action === 'predict-start') {
    const switches = board.parts.filter(isSwitchPart);
    const chosen = switches.find(part => part.id === houseUI.selected) || switches[0];
    if (!chosen) return;
    houseUI.prediction = {id:chosen.id,guesses:{},result:null};
    updateHouse('house-predict-switch');
    return;
  }
  if (action === 'predict-close') {
    houseUI.prediction = null;
    updateHouse('[data-work="predict-start"]');
    return;
  }
  if (action === 'predict-run' || (action === 'flip' && houseUI.prediction?.id === id && !houseUI.prediction.result)) {
    const session = houseUI.prediction;
    if (!session || session.result || !board.on || board.parts.some(part => part.type === 'lamp' && !session.guesses[part.id])) {
      updateHouse('house-prediction');
      return;
    }
    const before = solveHouse(displayedHouse()), part = board.parts.find(item => item.id === session.id);
    const from = part.closed;
    editHouse(() => { part.closed = !from; },'',false);
    session.result = {from,before,after:solveHouse(displayedHouse())};
    if (board.parts.some(lamp => lamp.type === 'lamp' && predictionLevel(session.result.after,lamp.id) !== session.guesses[lamp.id])) {
      flagCircuitReview(session.result.after.fault ? 'overcurrent' : ['hall','study'].includes(mode) ? 'closed-loop' : 'topology');
      save();
    }
    houseUI.prediction = session;
    updateHouse('house-prediction-result');
    return;
  }
  if (action === 'pin') return selectHousePin(value);
  if (action === 'place') {
    if (houseUI.add) placeHousePart('add',houseUI.add,id);
    else if (houseUI.move !== null) placeHousePart('move',houseUI.move,id);
    return;
  }
  if (action === 'power') {
    const prediction = houseUI.prediction?.result ? null : houseUI.prediction;
    editHouse(current => { current.on = !current.on; },'',false);
    houseUI.prediction = prediction;
    updateHouse(value === 'prediction' ? 'house-predict-switch' : focus);
    return;
  }
  if (action === 'flip') {
    const part = board.parts.find(item => item.id === id);
    houseUI.selected = id;
    editHouse(() => {
      part.closed = !part.closed;
      delete part.tripped;
    },'part-'+id);
    return;
  }
  if (action === 'test') {
    houseUI.trace = null;
    houseUI.check = assessLevel(board,mode);
    houseUI.hintSteps = 0;
    if (mode === 'two-lamp' && (houseUI.check.kind === 'behavior' ||
        (houseUI.check.kind === 'pass' && !state.evidence[twoLampReview.id]))) {
      state.house.practice[twoLampReview.id] = true;
    }
    if (['short','behavior'].includes(houseUI.check.kind)) {
      flagCircuitReview(houseUI.check.kind === 'short' ? 'overcurrent' : ['hall','study','fault'].includes(mode) ? 'closed-loop' : 'topology');
      save();
    }
    houseUI.replay = Boolean(houseUI.check.trial);
    if (houseUI.check.kind === 'pass') {
      state.house.solved[houseBoardKey()] = true;
      if (houseEfficiency(board,mode)) state.house.efficient[mode] = true;
      if (mode === 'detective' && detectiveCases.every((_,i) => state.house.solved['detective-'+i])) state.house.solved.detective = true;
      save();
    }
    updateHouse('house-test-report');
    document.getElementById('house-test-report')?.scrollIntoView({block:'nearest'});
    return;
  } else if (action === 'replay') {
    if (houseUI.check?.trial) houseUI.replay = !houseUI.replay;
    houseUI.trace = null;
    updateHouse(houseUI.replay || value === 'board' ? 'house-board' : focus);
    if (houseUI.replay || value === 'board') houseAction('jump-board','');
    return;
  } else if (action === 'hint') {
    houseUI.hintSteps = Math.min(houseUI.hintSteps+1,houseHints(mode,houseUI.check).length);
    updateHouse(houseUI.hintSteps < houseHints(mode,houseUI.check).length ? '#house-test-report [data-work="hint"]' : 'house-test-report');
    return;
  } else if (action === 'select') {
    houseUI.selected = id;
  } else if (action === 'undo' || action === 'redo') {
    const key = houseBoardKey();
    const [from,to] = action === 'undo' ? [houseHistory,houseFuture] : [houseFuture,houseHistory];
    const restored = from[key]?.pop();
    if (!restored) return;
    (to[key] ||= []).push(JSON.stringify(board));
    state.house.boards[key] = JSON.parse(restored);
    clearHouseSelection();
    Object.assign(houseUI,{selected:0,check:null,replay:false,prediction:null,trace:null,hintSteps:0,trips:[]});
    save();
    updateHouse(from[key].length ? focus : `[data-work="${action === 'undo' ? 'redo' : 'undo'}"]`);
    houseAnnounce(action === 'undo' ? 'Undone.' : 'Redone.',action === 'undo' ? 'Visszavonva.' : 'Újra elvégezve.');
    return;
  } else if (action === 'remove') {
    clearHouseSelection();
    houseUI.selected = 0;
    if (houseUI.disconnectedLamp === id) houseUI.disconnectedLamp = null;
    editHouse(current => {
      current.parts = current.parts.filter(part => part.id !== id);
      current.wires = current.wires.filter(wire => wire.every(pin => !pin.startsWith(id+':')));
    },'[data-work="undo"]');
    return;
  } else if (action === 'unlink') {
    const fromPlan = houseUI.wireFocus === id && !document.activeElement?.closest('#house-wire-list');
    if (!fromPlan) houseUI.showWires = true;
    editHouse(current => current.wires.splice(id,1),fromPlan ? 'house-board' : '#house-wire-list summary');
    houseAnnounce('Wire removed.','Vezeték bontva.');
    return;
  } else if (action === 'example') {
    const example = houseStarter('example');
    clearHouseSelection();
    editHouse(current => Object.assign(current,example),'[data-work="undo"]');
    return;
  } else {
    const wasAdding = houseUI.add === value;
    const wasMoving = houseUI.move === id;
    clearHouseSelection();
    if (action === 'add' && !wasAdding) houseUI.add = value;
    if (action === 'move' && !wasMoving) houseUI.move = id;
    if (action === 'wire' || action === 'meter') houseUI.tool = action;
    if (action === 'add' || action === 'move') houseUI.tool = 'wire';
    if (houseUI.add || houseUI.move !== null) {
      houseAnnounce('Choose an empty spot on the floor plan.','Válassz egy üres helyet az alaprajzon.');
      updateHouse('.house-slot');
      return;
    }
  }
  updateHouse(focus);
}
function houseDropSlot(clientX,clientY) {
  const rect = document.getElementById('house-plan').getBoundingClientRect();
  const x = (clientX-rect.left)/rect.width*100;
  const y = (clientY-rect.top)/rect.height*100;
  if (x < 0 || x > 100 || y < 0 || y > 100) return null;
  const room = (y >= 50 ? 2 : 0) + (x >= 50 ? 1 : 0);
  const occupied = new Set(currentHouse().parts.map(part => part.slot));
  let best = Infinity, nearest = null;
  housePoints.forEach((point,i) => {
    if (houseRoom(i) !== room || occupied.has(i)) return;
    const distance = Math.hypot((point.x-x)*rect.width,(point.y-y)*rect.height);
    if (distance < best) { best = distance; nearest = i; }
  });
  return nearest;
}
function houseDropPin(x,y,from,allowNear) {
  const target = document.elementFromPoint(x,y);
  const pin = target?.closest('.house-pin');
  if (pin) return pin === from ? null : pin;
  if (!allowNear || !target?.closest('#house-plan')) return null;
  let nearest = null, distance = 22;
  for (const candidate of document.querySelectorAll('#house-plan .house-pin')) {
    if (candidate === from) continue;
    const box = candidate.getBoundingClientRect();
    const cx = box.left+box.width/2, cy = box.top+box.height/2;
    const gap = Math.hypot(x-cx,y-cy);
    if (gap < distance && document.elementFromPoint(cx,cy)?.closest('.house-pin') === candidate) {
      nearest = candidate;
      distance = gap;
    }
  }
  return nearest;
}
function houseDragSlot(x,y) {
  return document.elementFromPoint(x,y)?.closest('#house-plan') ? houseDropSlot(x,y) : null;
}
function paintHouseDrag(drag) {
  const {x,y} = drag;
  const {width:ghostWidth} = drag.ghost.getBoundingClientRect();
  const labelX = Math.max(4,Math.min(x+12,window.innerWidth-ghostWidth-4));
  drag.ghost.style.transform = `translate(${labelX}px,${Math.max(4,y-42)}px)`;
  let highlight;
  if (drag.wire) {
    const box = drag.control.getBoundingClientRect();
    const left = box.left+box.width/2, top = box.top+box.height/2;
    const dx = x-left, dy = y-top;
    drag.wire.style.left = left+'px';
    drag.wire.style.top = top+'px';
    drag.wire.style.width = Math.hypot(dx,dy)+'px';
    drag.wire.style.transform = `rotate(${Math.atan2(dy,dx)}rad)`;
    highlight = houseDropPin(x,y,drag.control,drag.touch);
  } else {
    const slot = houseDragSlot(x,y);
    highlight = slot === null ? null : document.querySelector(`[data-work="place"][data-value="${slot}"]`);
  }
  if (highlight !== drag.highlight) {
    drag.highlight?.classList.remove('drop-target');
    drag.highlight = highlight;
    highlight?.classList.add('drop-target');
  }
}
function scrollDuringHouseDrag(drag) {
  if (houseDrag !== drag) return;
  const edge = 56;
  const bottom = (window.visualViewport?.height || window.innerHeight)-edge;
  const distance = drag.y > bottom ? drag.y-bottom : drag.y < edge ? drag.y-edge : 0;
  if (distance) {
    const before = window.scrollY;
    window.scrollBy(0,Math.sign(distance)*Math.min(14,Math.ceil(Math.abs(distance)/4)));
    if (before !== window.scrollY) paintHouseDrag(drag);
  }
  drag.frame = requestAnimationFrame(() => scrollDuringHouseDrag(drag));
}
let houseDrag = null;
let houseSuppressClick = false;
document.addEventListener('pointerdown',event => {
  if (!event.isPrimary || event.button !== 0) return;
  houseSuppressClick = false;
  if (state.page !== 'house' || houseUI.replay) return;
  const control = event.target.closest('[data-work]');
  if (!control || !['add','move','pin','probe'].includes(control.dataset.work)) return;
  const touch = event.pointerType === 'touch';
  if (touch && control.dataset.work === 'add' && !event.target.closest('.house-part-handle')) return;
  houseDrag = {control,id:event.pointerId,x:event.clientX,y:event.clientY,touch,active:false};
});
document.addEventListener('pointermove',event => {
  const drag = houseDrag;
  if (!drag || drag.id !== event.pointerId) return;
  if (!drag.active && Math.hypot(event.clientX-drag.x,event.clientY-drag.y) < 7) return;
  drag.x = event.clientX;
  drag.y = event.clientY;
  if (!drag.active) {
    drag.active = true;
    if (event.isTrusted) drag.control.setPointerCapture?.(event.pointerId);
    drag.ghost = document.createElement('div');
    drag.ghost.className = 'house-ghost';
    const {work,value} = drag.control.dataset;
    drag.ghost.textContent = work === 'probe' ? (value === 'black' ? say('Black probe','Fekete mérőcsúcs') : say('Red probe','Piros mérőcsúcs')) :
      work === 'pin' ? say('Terminal','Csatlakozási pont') :
      work === 'add' ? tr(houseParts[value].name) : say('Move part','Alkatrész mozgatása');
    document.body.appendChild(drag.ghost);
    const plan = document.getElementById('house-plan');
    plan.classList.add('has-drag');
    if (work === 'probe') {
      drag.wire = document.createElement('div');
      drag.wire.className = 'house-drag-wire house-drag-lead lead-'+value;
      document.body.appendChild(drag.wire);
    } else if (work === 'pin') {
      drag.wire = document.createElement('div');
      drag.wire.className = 'house-drag-wire';
      if (state.house.wireColors !== 'voltage') drag.wire.style.background = nextWireColor(currentHouse().wires);
      document.body.appendChild(drag.wire);
    } else plan.classList.add('show-slots');
    if (drag.touch) drag.frame = requestAnimationFrame(() => scrollDuringHouseDrag(drag));
  }
  paintHouseDrag(drag);
});
function stopHouseDrag() {
  const drag = houseDrag;
  if (!drag) return;
  houseDrag = null;
  if (drag.frame !== undefined) cancelAnimationFrame(drag.frame);
  drag.ghost?.remove();
  drag.wire?.remove();
  drag.highlight?.classList.remove('drop-target');
  const plan = document.getElementById('house-plan');
  plan?.classList.remove('has-drag');
  plan?.classList.toggle('show-slots',Boolean(houseUI.add || houseUI.move !== null));
}
document.addEventListener('pointercancel',event => {
  if (houseDrag?.id === event.pointerId) stopHouseDrag();
});
document.addEventListener('lostpointercapture',event => {
  if (houseDrag?.id === event.pointerId && event.target === houseDrag.control) stopHouseDrag();
});
document.addEventListener('pointerup',event => {
  const drag = houseDrag;
  if (!drag || drag.id !== event.pointerId) return;
  const {work,value} = drag.control.dataset;
  stopHouseDrag();
  if (!drag.active) return;
  houseSuppressClick = true;
  if (work === 'probe') {
    const pin = houseDropPin(event.clientX,event.clientY,drag.control,true);
    if (pin) placeProbe(value === 'black' ? 'black' : 'red',pin.dataset.value);
  } else if (work === 'pin') {
    const pin = houseDropPin(event.clientX,event.clientY,drag.control,drag.touch);
    if (pin) {
      clearHouseSelection();
      if (houseUI.tool === 'meter') houseUI.probes = [value];
      else houseUI.first = value;
      selectHousePin(pin.dataset.value);
    }
  } else {
    const slot = houseDragSlot(event.clientX,event.clientY);
    if (slot !== null) placeHousePart(work,value,slot);
  }
});
document.addEventListener('click',event => {
  if (houseSuppressClick && event.detail > 0) {
    houseSuppressClick = false;
    event.stopImmediatePropagation();
    event.preventDefault();
    return;
  }
  if (state.page !== 'house') return;
  const control = event.target.closest('[data-work]');
  // A tap just beside a terminal counts as a tap on it, so terminals have a 44 px target on phones.
  const near = !control && !houseUI.replay && event.target.closest('#house-plan') ? houseDropPin(event.clientX,event.clientY,null,true) : null;
  if (control) houseAction(control.dataset.work,control.dataset.value);
  else if (near) houseAction('pin',near.dataset.value);
  else if (event.target.closest('#house-plan') && !houseUI.replay && !activeHallGuide()) {
    const hit = houseWireAt(event.clientX,event.clientY);
    if (hit !== null) houseAction('wire-focus',String(hit),'plan');
    else if (houseUI.wireFocus !== null) houseAction('wire-focus','','plan');
  }
},true);
document.addEventListener('toggle',event => {
  if (event.target.id === 'house-wire-list' && event.target.isConnected) houseUI.showWires = event.target.open;
},true);
document.addEventListener('change',event => {
  const {houseInput,value} = event.target.dataset;
  if (state.page !== 'house' || !houseInput) return;
  if (houseInput === 'disconnect' && !houseUI.replay) {
    houseUI.disconnectedLamp = event.target.value ? Number(event.target.value) : null;
    Object.assign(houseUI,{prediction:null,trace:null});
    updateHouse(event.target.id);
    return;
  }
  if (houseInput === 'trace' && houseUI.trace) {
    houseUI.trace = {lamp:Number(event.target.value),index:0};
    updateHouse(event.target.id);
    return;
  }
  if (!houseUI.prediction) return;
  if (houseInput === 'switch') {
    houseUI.prediction.id = Number(event.target.value);
    houseUI.prediction.guesses = {};
  } else houseUI.prediction.guesses[value] = event.target.value;
  updateHouse(event.target.id);
});
document.addEventListener('keydown',event => {
  if (state.page !== 'house') return;
  if ((event.ctrlKey || event.metaKey) && !event.altKey && event.key.toLowerCase() === 'z' && !event.target.closest('input, select, textarea')) {
    if (activeHallGuide() || houseUI.replay) return;
    event.preventDefault();
    return houseAction(event.shiftKey ? 'redo' : 'undo','');
  }
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'y' && !event.target.closest('input, select, textarea')) {
    if (activeHallGuide() || houseUI.replay) return;
    event.preventDefault();
    return houseAction('redo','');
  }
  if (event.key !== 'Escape') return;
  if (houseUI.replay) return houseAction('replay','');
  if (houseUI.wireFocus !== null) return houseAction('wire-focus','');
  if (!houseDrag && !houseUI.add && houseUI.move === null && !houseUI.first && !houseUI.probes.length && !houseUI.blackPin && !houseUI.probeNext) return;
  stopHouseDrag();
  clearHouseSelection();
  updateHouse('[data-work="wire"]');
});

export { connectWorkshopView, observeHouse };
