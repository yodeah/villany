import { pair } from '../data.js';

const houseParts = {
  source:{name:pair('Supply','Tápegység'),sign:'6 V',pins:2},
  switch:{name:pair('Switch','Kapcsoló'),sign:'⏻',pins:2},
  lamp:{name:pair('Lamp','Lámpa'),sign:'✦',pins:2,ohms:12},
  fan:{name:pair('Fan','Ventilátor'),sign:'✣',pins:2,ohms:24},
  junction:{name:pair('Junction','Elágazás'),sign:'●',pins:1},
  changeover:{name:pair('Two-way switch','Váltókapcsoló'),short:pair('2-way','Váltó'),sign:'⇄',pins:3},
  // Terminals 1 and 2 on one side, 3 and 4 on the other. Straight joins 1–3 and 2–4; crossed joins 1–4 and 2–3.
  intermediate:{name:pair('Intermediate switch','Keresztkapcsoló'),short:pair('Inter.','Kereszt'),sign:'✕',pins:4},
  breaker:{name:pair('Circuit breaker','Kismegszakító'),short:pair('MCB','Kismegsz.'),sign:'⏏',pins:2},
  rcd:{name:pair('RCD (30 mA)','FI relé (30 mA)'),short:pair('RCD','FI relé'),sign:'⏚',pins:2}
};
// Model thresholds: a breaker trips above 1.25 A (two lamps and a fan run, three lamps don't); an RCD trips when
// more than 30 mA leaks to earth. A leaking part has 24 Ω between its line terminal and earth.
const breakerAmps = 1.25, rcdAmps = 0.03, leakOhms = 24;
const isProtection = part => part.type === 'breaker' || part.type === 'rcd';
const isSwitchPart = part => part.type === 'switch' || part.type === 'changeover' || part.type === 'intermediate' || isProtection(part);
// The terminal pairs an intermediate switch joins in its current position.
const intermediatePairs = part => part.closed ? [[0,3],[1,2]] : [[0,2],[1,3]];
const hasFault = (board,kind,id) => Boolean(board.faults?.[kind]?.includes(id));
const brokenPart = (board,id) => hasFault(board,'parts',id);
const brokenWire = (board,index) => Boolean(board.faults?.wires?.includes(index));
// Pairs of terminals joined by a conductor: unbroken wires, closed switches and the selected way of a two-way switch.
function conductorPairs(board) {
  const pairs = board.wires.filter((_,i) => !brokenWire(board,i)).map(([a,b]) => [a,b]);
  for (const part of board.parts) {
    if (brokenPart(board,part.id)) continue;
    if ((part.type === 'switch' || isProtection(part)) && part.closed) pairs.push([houseTerm(part.id,0),houseTerm(part.id,1)]);
    if (hasFault(board,'shorted',part.id)) pairs.push([houseTerm(part.id,0),houseTerm(part.id,1)]);
    if (part.type === 'changeover') pairs.push([houseTerm(part.id,0),houseTerm(part.id,part.closed ? 2 : 1)]);
    if (part.type === 'intermediate') for (const [a,b] of intermediatePairs(part)) pairs.push([houseTerm(part.id,a),houseTerm(part.id,b)]);
  }
  return pairs;
}
function terminalGroups(board) {
  const parents = new Map(board.parts.flatMap(part => Array.from({length:houseParts[part.type].pins},(_,i) => {
    const pin = houseTerm(part.id,i);
    return [pin,pin];
  })));
  function root(pin) {
    if (!parents.has(pin)) parents.set(pin,pin);
    if (parents.get(pin) !== pin) parents.set(pin,root(parents.get(pin)));
    return parents.get(pin);
  }
  for (const [a,b] of conductorPairs(board)) parents.set(root(a),root(b));
  return {parents,root};
}
function boardLoads(board,root) {
  return board.parts.filter(part => houseParts[part.type].ohms && part.id !== board.disconnectedLamp && !brokenPart(board,part.id) &&
    !hasFault(board,'shorted',part.id)).map(part => ({
    id:part.id, a:root(houseTerm(part.id,0)), b:root(houseTerm(part.id,1)), ohms:houseParts[part.type].ohms
  }));
}
// Node voltages for fixed nodes joined by resistors. Groups with no path to a fixed node have no defined voltage.
function nodeVoltages(fixed,loads) {
  const voltage = new Map(fixed);
  const anchored = new Set(fixed.keys());
  const neighbors = new Map();
  for (const {a,b} of loads) {
    if (!neighbors.has(a)) neighbors.set(a,[]);
    if (!neighbors.has(b)) neighbors.set(b,[]);
    neighbors.get(a).push(b);
    neighbors.get(b).push(a);
  }
  for (const node of anchored) for (const next of neighbors.get(node) || []) anchored.add(next);
  const unknown = [...anchored].filter(node => !voltage.has(node));
  const indices = new Map(unknown.map((node,i) => [node,i]));
  const size = unknown.length;
  const matrix = unknown.map(() => Array(size+1).fill(0));
  for (const {a,b,ohms} of loads) {
    if (a === b || !anchored.has(a)) continue;
    for (const [node,other] of [[a,b],[b,a]]) {
      if (!indices.has(node)) continue;
      const row = matrix[indices.get(node)];
      row[indices.get(node)] += 1/ohms;
      if (indices.has(other)) row[indices.get(other)] -= 1/ohms;
      else row[size] += voltage.get(other)/ohms;
    }
  }
  // Connected resistive networks with a fixed reference yield a positive diagonal.
  for (let i=0;i<size;i++) {
    for (let j=i+1;j<size;j++) {
      const factor = matrix[j][i]/matrix[i][i];
      for (let k=i;k<=size;k++) matrix[j][k] -= factor*matrix[i][k];
    }
  }
  for (let i=size-1;i>=0;i--) {
    let value = matrix[i][size];
    for (let j=i+1;j<size;j++) value -= matrix[i][j]*voltage.get(unknown[j]);
    voltage.set(unknown[i],value/matrix[i][i]);
  }
  return voltage;
}
const houseRooms = [
  pair('Hall','Előszoba'),pair('Living room','Nappali'),pair('Kitchen','Konyha'),pair('Study','Dolgozószoba')
];

const houseRoom = slot => (slot >= 8 ? 2 : 0) + (slot % 4 >= 2 ? 1 : 0);
const houseTerm = (id,pin) => id + ':' + pin;
function houseStarter(mode) {
  const board = {on:true, next:1, parts:[{id:0,type:'source',slot:0}], wires:[]};
  if (mode === 'hall' || mode === 'study') {
    board.parts.push({id:1,type:'switch',slot:mode === 'hall' ? 1 : 10,closed:false});
    if (mode === 'hall') board.wires.push(['0:0','1:0']);
    board.next = 2;
  } else if (mode === 'two-lamp') {
    board.parts.push({id:1,type:'switch',slot:2,closed:false},{id:2,type:'lamp',slot:4},{id:3,type:'lamp',slot:7});
    board.wires.push(['0:0','1:0']);
    board.next = 4;
  } else if (mode === 'fault' || mode === 'example') {
    board.parts.push({id:1,type:'switch',slot:2,closed:true},{id:2,type:'lamp',slot:7},
      {id:3,type:'switch',slot:8,closed:true},{id:4,type:'lamp',slot:13});
    board.wires.push(['0:0','1:0'],['1:1','2:0'],['0:0','3:0'],['3:1','4:0'],['4:1','0:1']);
    if (mode === 'example') board.wires.push(['2:1','0:1']);
    board.next = 5;
  }
  return board;
}
function solveHouse(board) {
  // Ideal wires and closed switches share a node. Each load is a fixed resistor.
  const {parents,root} = terminalGroups(board);
  const positive = root('0:0'), negative = root('0:1');
  const fault = board.on && positive === negative;
  const loads = boardLoads(board,root);
  const voltage = nodeVoltages(new Map([[positive,board.on && !fault ? 6 : 0],[negative,0]]),loads);
  const power = new Map();
  let amps = 0;
  for (const {id,a,b,ohms} of loads) {
    const difference = voltage.has(a) && voltage.has(b) ? voltage.get(a)-voltage.get(b) : 0;
    power.set(id,difference*difference/ohms);
    if (a === positive) amps += difference/ohms;
    if (b === positive) amps -= difference/ohms;
  }
  const pins = new Map([...parents.keys()].map(pin => [pin,voltage.get(root(pin))]));
  return {fault,pins,power,amps:Math.max(0,amps)};
}
// Resistance between two terminals with the supply off. The supply itself is treated as an open circuit.
function measureResistance(board,red,black) {
  const {root} = terminalGroups(board);
  const a = root(red), b = root(black);
  if (a === b) return 0;
  const loads = boardLoads(board,root);
  const voltage = nodeVoltages(new Map([[a,1],[b,0]]),loads);
  let amps = 0;
  for (const load of loads) {
    if (load.a === load.b) continue;
    if (load.a === a && voltage.has(load.b)) amps += (1-voltage.get(load.b))/load.ohms;
    if (load.b === a && voltage.has(load.a)) amps += (1-voltage.get(load.a))/load.ohms;
  }
  return amps > 1e-9 ? 1/amps : Infinity;
}
// A multimeter reading for two probes. Resistance needs the supply off, as with a real meter.
function readMeter(board,probes,mode) {
  if (mode === 'ins') return readInsulation(board,probes);
  if (probes.length !== 2) return null;
  if (mode === 'ohm') return board.on ? {mode,live:true} : {mode,ohms:measureResistance(board,probes[0],probes[1])};
  return {mode:'volt',volts:readHouseMeter(solveHouse(board),probes)};
}
// Insulation test from one terminal to earth, with the supply off and the neutral links lifted at the board,
// so each circuit is tested on its own. A healthy circuit reads OL.
function measureInsulation(board,pin) {
  const lifted = {...board,wires:board.wires.map(([a,b],i) => [a === '0:1' ? 'N'+i : a,b === '0:1' ? 'N'+i : b])};
  const probe = pin === '0:1' ? 'N-probe' : pin;
  const {root} = terminalGroups(lifted);
  const loads = [...boardLoads(lifted,root),
    ...(board.faults?.leaks || []).map(id => ({id,a:root(houseTerm(id,0)),b:'EARTH',ohms:leakOhms}))];
  const start = root(probe);
  const voltage = nodeVoltages(new Map([[start,1],['EARTH',0]]),loads);
  let amps = 0;
  for (const load of loads) {
    if (load.a === load.b) continue;
    if (load.a === start && voltage.has(load.b)) amps += (1-voltage.get(load.b))/load.ohms;
    if (load.b === start && voltage.has(load.a)) amps += (1-voltage.get(load.a))/load.ohms;
  }
  return amps > 1e-9 ? 1/amps : Infinity;
}
function readInsulation(board,probes) {
  if (probes.length !== 1) return null;
  return board.on ? {mode:'ins',live:true} : {mode:'ins',ohms:measureInsulation(board,probes[0])};
}

// Protection ---------------------------------------------------------------------------------------

const supplyAmps = board => solveHouse(board).amps;
function leakAmps(board) {
  const leaks = board.faults?.leaks || [];
  if (!board.on || !leaks.length) return 0;
  const result = solveHouse(board);
  if (result.fault) return 0;
  return leaks.reduce((sum,id) => sum + (result.pins.get(houseTerm(id,0)) || 0)/leakOhms,0);
}
const opened = (board,id) => withHouseSwitches(board,new Map([[id,false]]));
// The protective device that would trip now, or null. Breakers clear shorts and overloads; the RCD clears earth leaks.
function findTrip(board) {
  if (!board.on) return null;
  const devices = board.parts.filter(part => isProtection(part) && part.closed && !brokenPart(board,part.id));
  const shorted = trial => { const {root} = terminalGroups(trial); return root('0:0') === root('0:1'); };
  if (shorted(board)) {
    for (const type of ['breaker','rcd']) {
      const device = devices.find(part => part.type === type && !shorted(opened(board,part.id)));
      if (device) return {id:device.id,reason:'short'};
    }
    return null;
  }
  if (leakAmps(board) > rcdAmps) {
    const rcd = devices.find(part => part.type === 'rcd' && leakAmps(opened(board,part.id)) <= rcdAmps);
    if (rcd) return {id:rcd.id,reason:'leak'};
  }
  const total = supplyAmps(board);
  for (const breaker of devices.filter(part => part.type === 'breaker')) {
    if (total - supplyAmps(opened(board,breaker.id)) > breakerAmps + 1e-9) return {id:breaker.id,reason:'overload'};
  }
  return null;
}
// Trips devices until the circuit is stable. Changes the board and returns what tripped.
function settleProtection(board) {
  const trips = [];
  for (let trip = findTrip(board); trip && trips.length < 8; trip = findTrip(board)) {
    const part = board.parts.find(item => item.id === trip.id);
    part.closed = false;
    part.tripped = true;
    trips.push(trip);
  }
  return trips;
}
// Terminals that could be live: reachable from supply + through any conductor or load, with every ordinary switch
// treated as closed. Paths may not pass through the supply's − terminal, so switching off a circuit's breaker isolates it.
function liveTerminals(board) {
  if (!board.on) return new Set();
  const edges = new Map();
  const link = (a,b) => {
    if (!edges.has(a)) edges.set(a,[]);
    if (!edges.has(b)) edges.set(b,[]);
    edges.get(a).push(b);
    edges.get(b).push(a);
  };
  board.wires.forEach(([a,b],i) => { if (!brokenWire(board,i)) link(a,b); });
  for (const part of board.parts) {
    const pins = Array.from({length:houseParts[part.type].pins},(_,i) => houseTerm(part.id,i));
    if (part.type === 'source') continue;
    if (isProtection(part)) { if (part.closed) link(pins[0],pins[1]); continue; }
    if (part.type === 'switch' && brokenPart(board,part.id)) continue;
    for (let i=1;i<pins.length;i++) link(pins[0],pins[i]);
  }
  const live = new Set(['0:0']);
  for (const pin of live) {
    if (pin === '0:1') continue;
    for (const next of edges.get(pin) || []) live.add(next);
  }
  live.delete('0:1');
  return live;
}

function lampLevel(watts) {
  return watts >= 2.99 ? 'bright' : watts >= 0.0001 ? 'dim' : 'off';
}
// Full output for any load means the full 6 V across it.
function loadLevel(type,watts) {
  const full = 36/(houseParts[type]?.ohms || 12);
  return watts >= full*0.995 ? 'bright' : watts >= 0.0001 ? 'dim' : 'off';
}
const lampLabels = {
  off:pair('Off','Ki'),dim:pair('Dim','Halvány'),bright:pair('Full brightness','Teljes fényerő')
};
function withHouseSwitches(board,positions,on = board.on) {
  return {...board,on,parts:board.parts.map(part => positions.has(part.id) ? {...part,closed:positions.get(part.id)} : part)};
}
function assessHouse(board,mode) {
  if (mode === 'two-lamp') return assessTwoLampHouse(board);
  const rooms = houseTargetRooms(mode);
  const placement = rooms.map(room => {
    const parts = board.parts.filter(part => houseRoom(part.slot) === room);
    return {room,lamps:parts.filter(part => part.type === 'lamp'),switches:parts.filter(part => part.type === 'switch')};
  });
  const missing = placement.filter(row => row.lamps.length !== 1 || row.switches.length !== 1);
  if (missing.length) return {kind:'placement',missing};
  for (let mask=0;mask<(1<<placement.length);mask++) {
    const positions = new Map(placement.map(({switches},i) => [switches[0].id,Boolean(mask & (1<<i))]));
    const trial = withHouseSwitches(board,positions,true);
    const result = solveHouse(trial);
    const lamps = placement.map(({lamps,switches,room}) => {
      const expected = positions.get(switches[0].id) ? 'bright' : 'off';
      const watts = result.power.get(lamps[0].id);
      return {id:lamps[0].id,room,expected,actual:lampLevel(watts),watts};
    });
    if (result.fault || lamps.some(lamp => lamp.expected !== lamp.actual)) {
      return {kind:result.fault ? 'short' : 'behavior',positions,lamps,trial};
    }
  }
  return {kind:'pass',tests:1<<placement.length};
}
function assessTwoLampHouse(board) {
  const lamps = board.parts.filter(part => part.type === 'lamp');
  const switches = board.parts.filter(part => part.type === 'switch');
  if (lamps.length !== 2 || switches.length !== 1) return {kind:'placement',counts:{lamps:lamps.length,switches:switches.length}};
  const cases = [[false,null],[true,lamps[0].id],[true,lamps[1].id],[true,null]];
  for (const [closed,disconnectedLamp] of cases) {
    const positions = new Map([[switches[0].id,closed]]);
    const trial = {...withHouseSwitches(board,positions,true),disconnectedLamp};
    const result = solveHouse(trial);
    const readings = lamps.map(part => ({
      id:part.id,room:houseRoom(part.slot),expected:closed && part.id !== disconnectedLamp ? 'bright' : 'off',
      actual:predictionLevel(result,part.id),watts:result.power.get(part.id) || 0
    }));
    if (result.fault || readings.some(lamp => lamp.expected !== lamp.actual)) {
      return {kind:result.fault ? 'short' : 'behavior',positions,lamps:readings,trial};
    }
  }
  return {kind:'pass',tests:cases.length};
}
const predictionLevel = (result,id) => lampLevel(result.power.get(id) || 0);

function readHouseMeter(result,[red,black]) {
  const a = result.pins.get(red), b = result.pins.get(black);
  return a === undefined || b === undefined || result.fault ? null : a-b;
}

function houseTargetRooms(mode) {
  if (mode === 'hall' || mode === 'bypass') return [0];
  if (mode === 'study') return [3];
  return [1,2];
}
function houseEfficiency(board,mode) {
  const count = houseTargetRooms(mode).length;
  return ['hall','rooms','study'].includes(mode) && board.parts.length === 2*count+1 && board.wires.length <= 3*count;
}

// Directed steps along unbroken wires, closed switches and shorted parts, for tracing a path between terminals.
function conductorRails(board) {
  const rails = board.wires.flatMap(([from,to],wire) => brokenWire(board,wire) ? [] : [{from,to,wire},{from:to,to:from,wire}]);
  for (const part of board.parts.filter(part => isSwitchPart(part) && !brokenPart(board,part.id))) {
    if (part.type === 'intermediate') {
      for (const [a,b] of intermediatePairs(part)) rails.push({from:houseTerm(part.id,a),to:houseTerm(part.id,b)},{from:houseTerm(part.id,b),to:houseTerm(part.id,a)});
      continue;
    }
    if (part.type !== 'changeover' && !part.closed) continue;
    const from = houseTerm(part.id,0), to = houseTerm(part.id,part.type === 'changeover' && part.closed ? 2 : 1);
    rails.push({from,to},{from:to,to:from});
  }
  for (const part of board.parts.filter(part => hasFault(board,'shorted',part.id))) {
    rails.push({from:houseTerm(part.id,0),to:houseTerm(part.id,1)},{from:houseTerm(part.id,1),to:houseTerm(part.id,0)});
  }
  return rails;
}
// Shortest route from start to end over the given steps, or null.
function route(edges,start,end) {
  const visited = new Map([[start,null]]);
  for (const node of visited.keys()) {
    if (node === end) break;
    for (const edge of edges) if (edge.from === node && !visited.has(edge.to)) visited.set(edge.to,edge);
  }
  if (!visited.has(end)) return null;
  const steps = [];
  for (let edge=visited.get(end);edge;edge=visited.get(edge.from)) steps.unshift(edge);
  return steps;
}
// Indexes of the wires on one path that joins + to − without a load, or [] when there is no short circuit.
function shortWires(board) {
  if (!solveHouse(board).fault) return [];
  return [...new Set((route(conductorRails(board),'0:0','0:1') || []).map(step => step.wire).filter(wire => wire !== undefined))];
}
function traceCircuit(board,lampId) {
  if (board.disconnectedLamp === lampId) return {kind:'disconnected',steps:[]};
  const result = solveHouse(board);
  const a = houseTerm(lampId,0), b = houseTerm(lampId,1);
  const rails = conductorRails(board);
  if (!board.on) return {kind:'power',steps:[]};
  if (result.fault) return {kind:'short',steps:route(rails,'0:0','0:1') || []};
  if (predictionLevel(result,lampId) !== 'off') {
    const flows = rails.slice();
    for (const part of board.parts.filter(part => houseParts[part.type].ohms && part.id !== lampId && part.id !== board.disconnectedLamp && !brokenPart(board,part.id))) {
      const start = houseTerm(part.id,0), end = houseTerm(part.id,1);
      const difference = result.pins.get(start)-result.pins.get(end);
      if (Math.abs(difference) > 0.000001) flows.push(difference > 0 ? {from:start,to:end} : {from:end,to:start});
    }
    const [high,low] = result.pins.get(a) > result.pins.get(b) ? [a,b] : [b,a];
    const feed = route(flows,'0:0',high), back = route(flows,low,'0:1');
    return {kind:'complete',steps:feed && back ? [...feed,{from:high,to:low},...back] : []};
  }
  for (const part of board.parts.filter(part => (part.type === 'switch' || isProtection(part)) && !part.closed)) {
    const first = houseTerm(part.id,0), second = houseTerm(part.id,1);
    for (const [from,to] of [[first,second],[second,first]]) {
      for (const terminal of ['0:0','0:1']) {
        const feed = route(rails,terminal,from);
        if (feed && (route(rails,to,a) || route(rails,to,b))) return {kind:'open',steps:[...feed,{from,to,gap:true}]};
      }
    }
  }
  const routes = ['0:0','0:1'].flatMap(source => [a,b].map(pin => route(rails,source,pin))).filter(Boolean);
  return {kind:'dark',steps:routes.sort((left,right) => right.length-left.length)[0] || []};
}

// Checks a board loaded from saved progress. Returns a usable board, dropping wires that point at missing
// terminals, or null when the parts themselves can't be trusted. Boards with faults keep their wire numbering,
// so any bad wire there drops the whole board.
function cleanBoard(board) {
  if (!board || typeof board !== 'object' || !Array.isArray(board.parts) || !Array.isArray(board.wires)) return null;
  const ids = new Set(), slots = new Set();
  for (const part of board.parts) {
    if (!part || !Object.hasOwn(houseParts,part.type) || !Number.isInteger(part.id) || part.id < 0 || ids.has(part.id)) return null;
    if (!Number.isInteger(part.slot) || part.slot < 0 || part.slot > 15 || slots.has(part.slot)) return null;
    ids.add(part.id);
    slots.add(part.slot);
  }
  if (board.parts.filter(part => part.type === 'source').length !== 1) return null;
  const pinOk = pin => {
    if (typeof pin !== 'string' || !/^\d+:\d+$/.test(pin)) return false;
    const [id,index] = pin.split(':').map(Number);
    const part = board.parts.find(item => item.id === id);
    return Boolean(part) && index < houseParts[part.type].pins;
  };
  const wires = board.wires.filter(wire => Array.isArray(wire) && wire.length === 2 && wire[0] !== wire[1] && wire.every(pinOk));
  if (wires.length !== board.wires.length && board.faults) return null;
  const next = Math.max(Number.isInteger(board.next) ? board.next : 0,...board.parts.map(part => part.id+1));
  return {...board,on:board.on !== false,next,wires};
}
export { intermediatePairs, assessHouse, cleanBoard, shortWires, breakerAmps, findTrip, isProtection, leakAmps, liveTerminals, measureInsulation, readInsulation, settleProtection, brokenPart, brokenWire, houseEfficiency, houseParts, isSwitchPart, loadLevel, measureResistance, readMeter, houseRoom, houseRooms, houseStarter, houseTargetRooms, houseTerm, lampLabels, lampLevel, predictionLevel, readHouseMeter, solveHouse, traceCircuit, withHouseSwitches };
