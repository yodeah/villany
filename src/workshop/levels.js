import { pair } from '../data.js';
import { assessHouse, houseParts, houseRoom, houseStarter, isSwitchPart, loadLevel, solveHouse, withHouseSwitches } from './circuit.js';

// Workshop levels grouped by difficulty. Mode ids double as keys for saved boards and solved flags.
const levelGroups = [
  {id:'beginner',name:pair('Beginner','Kezdő'),modes:['hall','study','kitchen-fan','two-lamp']},
  {id:'intermediate',name:pair('Intermediate','Haladó'),modes:['rooms','bypass','dim-repair','lamp-fan','fault','detective']},
  {id:'pro',name:pair('Pro','Profi'),modes:['staircase','corridor','master']},
  {id:'meter',name:pair('Multimeter lab','Multiméter-labor'),modes:['meter-basics','meter-drops','meter-ohms','hunt-lamp','hunt-wire','hunt-switch']},
  {id:'proplus',name:pair('Pro++ · House calls','Pro++ · Kiszállások'),modes:['consumer-unit','call-switch','call-short','call-leak','call-neutral','call-storm']},
  {id:'more',name:pair('More','Egyebek'),modes:['sandbox','compare','jobs']}
];
const levelModeIds = levelGroups.flatMap(group => group.modes);
const meterTiers = {'meter-basics':'beginner','meter-drops':'beginner','meter-ohms':'intermediate','hunt-lamp':'intermediate','hunt-wire':'pro','hunt-switch':'pro'};
const tierNames = Object.fromEntries(levelGroups.slice(0,3).map(group => [group.id,group.name]));

function nextLevel(mode) {
  const order = levelGroups.filter(group => group.id !== 'more').flatMap(group => group.modes);
  const index = order.indexOf(mode);
  return index >= 0 && index < order.length-1 ? order[index+1] : null;
}

// Boards -------------------------------------------------------------------------------------------

function hallWorking() {
  return {on:true,next:3,parts:[{id:0,type:'source',slot:0},{id:1,type:'switch',slot:1,closed:false},{id:2,type:'lamp',slot:4}],
    wires:[['0:0','1:0'],['1:1','2:0'],['2:1','0:1']]};
}
function roomsWorking(faults) {
  return {...houseStarter('example'),faults};
}
// A flat with a consumer unit in the hall: an RCD feeding a lighting breaker and a kitchen breaker.
// Lighting: living room (switch 4, lamp 5) and study (switch 10, lamp 11). Kitchen: lamp (switch 6, lamp 7)
// and fan (switch 8, fan 9), whose neutrals share wire 14 back to the board.
const circuitLabels = {lights:pair('Lighting','Világítás'),kitchen:pair('Kitchen','Konyha')};
function callHouse({closed = [],tripped = [],faults} = {}) {
  const parts = [{id:0,type:'source',slot:0},{id:1,type:'rcd',slot:1},{id:2,type:'breaker',slot:4,circuit:'lights'},
    {id:3,type:'breaker',slot:5,circuit:'kitchen'},{id:4,type:'switch',slot:2},{id:5,type:'lamp',slot:7},
    {id:6,type:'switch',slot:8},{id:7,type:'lamp',slot:12},{id:8,type:'switch',slot:9},{id:9,type:'fan',slot:13},
    {id:10,type:'switch',slot:10},{id:11,type:'lamp',slot:15}].map(part => {
    if (part.type === 'rcd' || part.type === 'breaker') return {...part,closed:!tripped.includes(part.id),...(tripped.includes(part.id) ? {tripped:true} : {})};
    return part.type === 'switch' ? {...part,closed:closed.includes(part.id)} : part;
  });
  return {on:true,next:12,parts,faults,wires:[['0:0','1:0'],['1:1','2:0'],['1:1','3:0'],['2:1','4:0'],['4:1','5:0'],['5:1','0:1'],
    ['2:1','10:0'],['10:1','11:0'],['11:1','0:1'],['3:1','6:0'],['6:1','7:0'],['3:1','8:0'],['8:1','9:0'],['7:1','9:1'],['9:1','0:1']]};
}
const starters = {
  'consumer-unit':() => ({on:true,next:8,parts:[{id:0,type:'source',slot:0},{id:4,type:'switch',slot:2,closed:false},{id:5,type:'lamp',slot:6},
    {id:6,type:'switch',slot:8,closed:false},{id:7,type:'lamp',slot:12}],wires:[['4:1','5:0'],['5:1','0:1'],['6:1','7:0'],['7:1','0:1']]}),
  'call-switch':() => callHouse({closed:[4,10],faults:{parts:[10]}}),
  'call-short':() => callHouse({closed:[8],tripped:[3],faults:{shorted:[9]}}),
  'call-leak':() => callHouse({closed:[6],tripped:[1],faults:{leaks:[7]}}),
  'call-neutral':() => callHouse({closed:[6,8],faults:{wires:[14]}}),
  'call-storm':() => callHouse({closed:[4,10],tripped:[1],faults:{leaks:[5],parts:[11]}}),
  'kitchen-fan':() => houseStarter('rooms'),
  bypass:() => ({...hallWorking(),wires:[['0:0','1:0'],['1:1','2:0'],['2:1','0:1'],['0:0','2:0']]}),
  'dim-repair':() => ({...houseStarter('example'),wires:[['0:0','1:0'],['1:1','2:0'],['2:1','3:0'],['3:1','4:0'],['4:1','0:1']]}),
  'lamp-fan':() => houseStarter('rooms'),
  staircase:() => ({on:true,next:3,parts:[{id:0,type:'source',slot:0},{id:1,type:'changeover',slot:5,closed:false},{id:2,type:'changeover',slot:3,closed:false}],wires:[]}),
  corridor:() => ({on:true,next:4,parts:[{id:0,type:'source',slot:0},{id:1,type:'changeover',slot:5,closed:false},
    {id:2,type:'intermediate',slot:3,closed:false},{id:3,type:'changeover',slot:9,closed:false}],wires:[]}),
  master:() => houseStarter('rooms'),
  'meter-basics':hallWorking,
  'meter-drops':hallWorking,
  'meter-ohms':hallWorking,
  'hunt-lamp':() => roomsWorking({parts:[2]}),
  'hunt-wire':() => roomsWorking({wires:[4]}),
  'hunt-switch':() => roomsWorking({parts:[3]})
};
function levelStarter(mode) {
  return starters[mode] ? starters[mode]() : houseStarter(mode);
}

// Design tests -------------------------------------------------------------------------------------

const roomLevels = {bypass:[0],'dim-repair':[1,2]};
const specs = {
  'kitchen-fan':{parts:[{role:'s',type:'switch',room:2},{role:'fan',type:'fan',room:2}],rules:[s => ({fan:s.s})]},
  'lamp-fan':{parts:[{role:'a',type:'switch',room:2},{role:'b',type:'switch',room:2},{role:'lamp',type:'lamp',room:2},{role:'fan',type:'fan',room:2}],
    rules:[s => ({lamp:s.a,fan:s.b})]},
  staircase:{parts:[{role:'a',type:'changeover',room:0},{role:'b',type:'changeover',room:1},{role:'lamp',type:'lamp',room:0}],
    rules:[s => ({lamp:s.a !== s.b}),s => ({lamp:s.a === s.b})]},
  // Every switch flips the lamp, so the lamp follows the parity of the three switches.
  corridor:{parts:[{role:'a',type:'changeover',room:0},{role:'x',type:'intermediate',room:1},{role:'b',type:'changeover',room:2},{role:'lamp',type:'lamp',room:0}],
    rules:[s => ({lamp:(s.a !== s.b) !== s.x}),s => ({lamp:(s.a === s.b) !== s.x})]},
  master:{parts:[{role:'m',type:'switch',room:0},{role:'a',type:'switch',room:2},{role:'b',type:'switch',room:2},{role:'lamp',type:'lamp',room:2},{role:'fan',type:'fan',room:2}],
    rules:[s => ({lamp:s.m && s.a,fan:s.m && s.b})]},
  'consumer-unit':{parts:[{role:'r',type:'rcd',room:0},{role:'a',type:'breaker',room:0},{role:'b',type:'breaker',room:0},
    {role:'s1',type:'switch',room:1},{role:'l1',type:'lamp',room:1},{role:'s2',type:'switch',room:2},{role:'l2',type:'lamp',room:2}],
    rules:[s => ({l1:s.r && s.a && s.s1,l2:s.r && s.b && s.s2})]}
};

function permutations(list) {
  if (list.length < 2) return [list];
  return list.flatMap((item,i) => permutations([...list.slice(0,i),...list.slice(i+1)]).map(rest => [item,...rest]));
}

// Tests every switch setting. Roles are matched to parts in every possible way, so it doesn't matter
// which of two kitchen switches drives the lamp, or which way round a two-way switch was wired.
function assessSpec(board,spec) {
  const groups = new Map();
  for (const role of spec.parts) {
    const key = role.type+'@'+role.room;
    if (!groups.has(key)) groups.set(key,{type:role.type,room:role.room,roles:[]});
    groups.get(key).roles.push(role);
  }
  const rows = new Map();
  for (const {type,room,roles} of groups.values()) {
    const have = board.parts.filter(part => part.type === type && houseRoom(part.slot) === room).length;
    if (!rows.has(room)) rows.set(room,{room,items:[],ok:true});
    rows.get(room).items.push({type,have,need:roles.length});
    if (have !== roles.length) rows.get(room).ok = false;
  }
  if ([...rows.values()].some(row => !row.ok)) return {kind:'placement',rows:[...rows.values()]};

  let assignments = [{}];
  for (const {type,room,roles} of groups.values()) {
    const parts = board.parts.filter(part => part.type === type && houseRoom(part.slot) === room);
    assignments = assignments.flatMap(assigned => permutations(parts).map(order =>
      ({...assigned,...Object.fromEntries(roles.map((role,i) => [role.role,order[i]]))})));
  }
  const switchRoles = spec.parts.filter(role => isSwitchPart({type:role.type}));
  const loadRoles = spec.parts.filter(role => houseParts[role.type].ohms);
  const switchParts = [...new Set(switchRoles.map(role => assignments[0][role.role].id))];
  const combos = Array.from({length:1 << switchParts.length},(_,mask) => {
    const positions = new Map(switchParts.map((id,i) => [id,Boolean(mask & (1 << i))]));
    const trial = withHouseSwitches(board,positions,true);
    return {positions,trial,result:solveHouse(trial)};
  });
  const shorted = combos.find(combo => combo.result.fault);
  const readings = (combo,assigned,rule) => {
    const expected = rule(Object.fromEntries(switchRoles.map(role => [role.role,combo.positions.get(assigned[role.role].id)])));
    return loadRoles.map(role => {
      const part = assigned[role.role], watts = combo.result.power.get(part.id) || 0;
      return {id:part.id,room:houseRoom(part.slot),type:part.type,expected:expected[role.role] ? 'bright' : 'off',actual:loadLevel(part.type,watts),watts};
    });
  };
  if (shorted) return {kind:'short',positions:shorted.positions,trial:shorted.trial,lamps:readings(shorted,assignments[0],spec.rules[0])};
  let best = null;
  for (const assigned of assignments) for (const rule of spec.rules) {
    let passed = 0, failure = null;
    for (const combo of combos) {
      const lamps = readings(combo,assigned,rule);
      if (lamps.some(lamp => lamp.expected !== lamp.actual)) { failure = {positions:combo.positions,trial:combo.trial,lamps}; break; }
      passed++;
    }
    if (!failure) return {kind:'pass',tests:combos.length};
    if (!best || passed > best.passed) best = {passed,failure};
  }
  return {kind:'behavior',...best.failure};
}

function assessLevel(board,mode) {
  if (specs[mode]) return assessSpec(board,specs[mode]);
  return assessHouse(board,mode);
}

// Text ---------------------------------------------------------------------------------------------

const levelModes = {
  'kitchen-fan':{
    name:pair('Kitchen fan','Konyhai ventilátor'),
    goal:pair('Place a fan and a switch in the kitchen. The switch should run the fan at full speed and stop it.','Helyezz ventilátort és kapcsolót a konyhába. A kapcsoló indítsa teljes fordulattal a ventilátort, illetve állítsa le.'),
    hint:pair('A fan is a load like a lamp. Build one loop from + through the kitchen switch and the fan, back to −.','A ventilátor ugyanúgy fogyasztó, mint a lámpa. Építs egy hurkot a + ponttól a konyhai kapcsolón és a ventilátoron át vissza a − pontig.')
  },
  bypass:{
    name:pair('The light that won’t turn off','A lámpa, ami nem kapcsol ki'),
    goal:pair('The hall lamp stays on even with its switch open. Find the wire that goes around the switch and fix the circuit so the switch turns the lamp fully on and off.','Az előszobai lámpa nyitott kapcsoló mellett is világít. Keresd meg a kapcsolót megkerülő vezetéket, és javítsd ki az áramkört, hogy a kapcsoló teljes fényerőre kapcsolja, illetve kikapcsolja a lámpát.'),
    hint:pair('Open the switch and trace the lamp. Any path from + to the lamp that skips the switch is a bypass. Remove it.','Nyisd ki a kapcsolót, és kövesd a lámpa áramútját. Minden olyan út, amely a kapcsolót kihagyva jut el a + ponttól a lámpáig, kerülőút. Bontsd azt.')
  },
  'dim-repair':{
    name:pair('Rewire the dim lamps','Kösd át a halvány lámpákat'),
    goal:pair('The living room and kitchen lamps share one series path, so both glow dimly and either switch turns both off. Rewire them so each switch fully controls only its own lamp.','A nappali és a konyha lámpája egyetlen soros ágon van, ezért mindkettő halványan világít, és bármelyik kapcsoló mindkettőt lekapcsolja. Kösd át őket, hogy minden kapcsoló csak a saját lámpáját kapcsolja teljes fényerővel.'),
    hint:pair('Each room needs its own loop from + through its switch and lamp back to −. Remove the wire that links the two rooms.','Minden helyiségnek saját hurok kell a + ponttól a kapcsolóján és lámpáján át vissza a − pontig. Bontsd a két helyiséget összekötő vezetéket.')
  },
  'lamp-fan':{
    name:pair('Kitchen lamp and fan','Konyhai lámpa és ventilátor'),
    goal:pair('Put a lamp, a fan and two switches in the kitchen. One switch controls only the lamp, the other only the fan, each at full power.','Tegyél a konyhába egy lámpát, egy ventilátort és két kapcsolót. Az egyik kapcsoló csak a lámpát, a másik csak a ventilátort kapcsolja, mindkettőt teljes teljesítménnyel.'),
    hint:pair('Make two separate loops from + to −: one through a switch and the lamp, the other through the second switch and the fan.','Készíts két külön hurkot a + és a − pont között: az egyiket kapcsolón és a lámpán át, a másikat a második kapcsolón és a ventilátoron át.')
  },
  staircase:{
    name:pair('Two-way hall light','Kétkapcsolós előszobai lámpa'),
    goal:pair('Light the hall from two places, like a staircase. Either two-way switch, in the hall or in the living room, must turn the hall lamp fully on or off, whatever the other switch is set to.','Az előszobai lámpát két helyről lehessen kapcsolni, mint egy lépcsőházban. Bármelyik váltókapcsoló, az előszobai és a nappali is, teljes fényerőre kapcsolja vagy kikapcsolja a lámpát, függetlenül a másik állásától.'),
    hint:pair('A two-way switch connects C to either L1 or L2. Wire supply + to C on one switch, join L1 to L1 and L2 to L2 between the two switches, then run C on the second switch through the lamp to −.','A váltókapcsoló a C pontot az L1 vagy az L2 ponthoz köti. Kösd a táp + pontját az egyik kapcsoló C pontjára, a két kapcsoló L1 pontjait és L2 pontjait kösd össze, végül a második kapcsoló C pontjától vezess a lámpán át a − pontig.')
  },
  corridor:{
    name:pair('Corridor light, three places','Folyosói lámpa három helyről'),
    goal:pair('Control the hall light from three doors: a two-way switch in the hall, an intermediate switch in the living room and a two-way switch in the kitchen. Any of the three must turn the hall lamp fully on or off, whatever the others are set to.','Az előszobai lámpát három ajtótól lehessen kapcsolni: az előszobai váltókapcsolóról, a nappali keresztkapcsolójáról és a konyhai váltókapcsolóról. Bármelyik a három közül teljes fényerőre kapcsolja vagy kikapcsolja a lámpát, függetlenül a többi állásától.'),
    hint:pair('Place a lamp in the hall. Wire + to C on the hall two-way switch. Run its L1 and L2 to terminals 1 and 2 of the intermediate switch, and terminals 3 and 4 to L1 and L2 of the kitchen switch. Then run C on the kitchen switch through the lamp to −. The intermediate switch swaps the two travellers.','Tegyél lámpát az előszobába. Kösd a + pontot az előszobai váltókapcsoló C pontjára. Annak L1 és L2 pontját vezesd a keresztkapcsoló 1-es és 2-es pontjára, a 3-as és 4-es pontot pedig a konyhai kapcsoló L1 és L2 pontjára. Végül a konyhai kapcsoló C pontjától vezess a lámpán át a − pontig. A keresztkapcsoló felcseréli a két átmenő vezetéket.')
  },
  master:{
    name:pair('Master switch','Főkapcsoló'),
    goal:pair('A master switch in the hall cuts power to the kitchen. In the kitchen, one switch controls the lamp and another the fan. Each load runs at full power only when the master switch and its own switch are both on.','Az előszobai főkapcsoló lekapcsolja a konyhát. A konyhában az egyik kapcsoló a lámpát, a másik a ventilátort vezérli. Mindkét fogyasztó csak akkor működik teljes teljesítménnyel, ha a főkapcsoló és a saját kapcsolója is be van kapcsolva.'),
    hint:pair('Run supply + through the hall switch. From its other terminal, wire to both kitchen switches. Each kitchen switch feeds its own load, and both loads return to −.','Vezesd a táp + pontját az előszobai kapcsolón át. Annak másik pontjáról köss vezetéket mindkét konyhai kapcsolóhoz. Mindkét konyhai kapcsoló a saját fogyasztóját táplálja, és mindkét fogyasztó a − ponthoz tér vissza.')
  },
  'consumer-unit':{
    name:pair('Wire the consumer unit','Az elosztó bekötése'),
    goal:pair('Fit the consumer unit in the hall: an RCD and two circuit breakers. Supply + feeds the RCD, the RCD feeds both breakers, one breaker feeds the living room and the other the kitchen. Each lamp should light only when the RCD, its own breaker and its switch are all on.','Szereld be az előszobai elosztót: egy FI relét és két kismegszakítót. A táp + pontja a FI relét táplálja, a FI relé mindkét kismegszakítót, az egyik kismegszakító a nappalit, a másik a konyhát. Mindegyik lámpa csak akkor világítson, ha a FI relé, a saját kismegszakítója és a kapcsolója is be van kapcsolva.'),
    hint:pair('Place the RCD and both breakers in the hall. Wire + to RCD A, RCD B to A on both breakers, then B on one breaker to the free terminal of the living room switch and B on the other to the kitchen switch.','Tedd az előszobába a FI relét és a két kismegszakítót. Kösd a + pontot a FI relé A pontjára, a FI relé B pontját mindkét kismegszakító A pontjára, majd az egyik kismegszakító B pontját a nappali kapcsoló szabad pontjára, a másikét a konyhai kapcsolóéra.')
  },
  'call-switch':{
    name:pair('Call 1: the dark study','1. kiszállás: a sötét dolgozószoba'),
    goal:pair('“The study light stopped working. I put in a new bulb, but nothing. The living room light works fine.” Investigate, make it safe, and fix it.','„A dolgozószobában nem világít a lámpa. Új izzót tettem bele, de semmi. A nappaliban rendben működik.” Vizsgáld meg, tedd biztonságossá, és javítsd meg.')
  },
  'call-short':{
    name:pair('Call 2: the fan that trips','2. kiszállás: a leoldó ventilátor'),
    goal:pair('“Every time we switch on the kitchen extractor fan, the kitchen breaker trips. The kitchen light works on its own.” Investigate and fix it.','„Valahányszor bekapcsoljuk a konyhai elszívó ventilátort, leold a konyhai kismegszakító. A konyhai lámpa magában működik.” Vizsgáld meg és javítsd meg.')
  },
  'call-leak':{
    name:pair('Call 3: the RCD that won’t stay on','3. kiszállás: a FI relé, ami nem marad bent'),
    goal:pair('“Since the kitchen ceiling got damp, the whole flat goes dark when we switch on the kitchen light. The FI relé is down again.” Investigate and fix it.','„Mióta beázott a konyha mennyezete, az egész lakás elsötétül, ha felkapcsoljuk a konyhai lámpát. A FI relé megint leoldott.” Vizsgáld meg és javítsd meg.')
  },
  'call-neutral':{
    name:pair('Call 4: the dead kitchen','4. kiszállás: a halott konyha'),
    goal:pair('“Nothing in the kitchen works, neither the light nor the fan. All the switches at the board are up.” Investigate and fix it.','„A konyhában semmi nem működik, se a lámpa, se a ventilátor. Az elosztóban minden kapcsoló fent van.” Vizsgáld meg és javítsd meg.')
  },
  'call-storm':{
    name:pair('Call 5: after the storm','5. kiszállás: vihar után'),
    goal:pair('“After the storm the FI relé trips when we switch on the living room light, and the study light is dead even when the power is on.” There may be more than one fault. Investigate and fix everything.','„A vihar óta leold a FI relé, ha felkapcsoljuk a nappali lámpát, és a dolgozószoba lámpája akkor sem világít, ha van áram.” Több hiba is lehet. Vizsgálj meg és javíts meg mindent.')
  },
  'meter-basics':{
    name:pair('Meter basics','A mérés alapjai'),
    goal:pair('Learn to read a multimeter. It shows the voltage at the red probe compared with the black probe.','Tanuld meg leolvasni a multimétert. A piros mérőcsúcs feszültségét mutatja a feketéhez képest.')
  },
  'meter-drops':{
    name:pair('Where does the voltage go?','Hol a feszültség?'),
    goal:pair('Compare the voltage across a switch and a lamp when the switch is open and when it is closed.','Hasonlítsd össze a kapcsolón és a lámpán mérhető feszültséget nyitott és zárt kapcsolóállásban.')
  },
  'meter-ohms':{
    name:pair('Resistance and continuity','Ellenállás és folytonosság'),
    goal:pair('Measure resistance safely. Find out what a lamp, a closed switch and an open switch read.','Mérj ellenállást biztonságosan. Nézd meg, mit mutat a lámpa, a zárt és a nyitott kapcsoló.')
  },
  'hunt-lamp':{
    name:pair('Hunt: the dark living room','Hibakeresés: a sötét nappali'),
    goal:pair('Service call: “The living room light won’t come on. The switch is on and the kitchen works.” Measure, then name the faulty part.','Hibabejelentés: „A nappali lámpa nem világít. A kapcsoló be van kapcsolva, a konyha működik.” Mérj, majd nevezd meg a hibás alkatrészt.')
  },
  'hunt-wire':{
    name:pair('Hunt: the hidden break','Hibakeresés: a rejtett szakadás'),
    goal:pair('Service call: “The kitchen light is dead. Everything looks connected.” One part or wire is faulty. Measure, then name it.','Hibabejelentés: „A konyhai lámpa nem működik. Minden bekötöttnek látszik.” Egy alkatrész vagy vezeték hibás. Mérj, majd nevezd meg.')
  },
  'hunt-switch':{
    name:pair('Hunt: the switch that lies','Hibakeresés: a megtévesztő kapcsoló'),
    goal:pair('Service call: “The kitchen light stopped working. The switch clicks, but nothing happens.” Measure, then name the faulty part or wire.','Hibabejelentés: „A konyhai lámpa nem működik. A kapcsoló kattan, de semmi nem történik.” Mérj, majd nevezd meg a hibás alkatrészt vagy vezetéket.')
  }
};

// Multimeter tasks and hunts ------------------------------------------------------------------------

const near = (value,target) => value !== null && value !== undefined && Math.abs(value-target) < 0.01;
const across = (m,a,b) => m.probes.length === 2 && m.probes.includes(a) && m.probes.includes(b) && a !== b;
const closed = (m,id) => Boolean(m.board.parts.find(part => part.id === id)?.closed);
const volts = m => m.reading?.mode === 'volt' ? m.reading.volts : null;
const ohms = m => m.reading?.mode === 'ohm' && !m.reading.live ? m.reading.ohms : null;

const meterLessons = {
  'meter-basics':{
    tasks:[
      {text:pair('Measure the supply: red probe on +, black probe on −.','Mérd meg a tápot: piros mérőcsúcs a + pontra, fekete a − pontra.'),
        check:m => m.probes[0] === '0:0' && m.probes[1] === '0:1' && near(volts(m),6)},
      {text:pair('Swap the probes: red on −, black on +. Watch the sign.','Cseréld fel a mérőcsúcsokat: piros a − pontra, fekete a + pontra. Figyeld az előjelet.'),
        check:m => m.probes[0] === '0:1' && m.probes[1] === '0:0' && near(volts(m),-6)},
      {text:pair('Close the hall switch, then measure across the lamp.','Zárd az előszobai kapcsolót, majd mérj a lámpa két pontja között.'),
        check:m => across(m,'2:0','2:1') && closed(m,1) && near(Math.abs(volts(m) ?? 99),6)}
    ],
    done:pair('The meter shows the red probe’s voltage compared with the black one, so swapping the probes flips the sign. A working lamp with its switch closed has the full 6 V across it.','A műszer a piros mérőcsúcs feszültségét mutatja a feketéhez képest, ezért a csúcsok cseréje megfordítja az előjelet. A működő lámpán zárt kapcsoló mellett a teljes 6 V mérhető.')
  },
  'meter-drops':{
    tasks:[
      {text:pair('Open the switch and measure across it.','Nyisd ki a kapcsolót, és mérj a két pontja között.'),
        check:m => across(m,'1:0','1:1') && !closed(m,1) && m.board.on && near(Math.abs(volts(m) ?? 99),6)},
      {text:pair('Leave it open and measure across the lamp.','Hagyd nyitva, és mérj a lámpa két pontja között.'),
        check:m => across(m,'2:0','2:1') && !closed(m,1) && m.board.on && near(volts(m),0)},
      {text:pair('Close the switch and measure across it again.','Zárd a kapcsolót, és mérj újra a két pontja között.'),
        check:m => across(m,'1:0','1:1') && closed(m,1) && m.board.on && near(volts(m),0)}
    ],
    done:pair('The supply voltage appears across the gap. An open switch has the full 6 V across it and the lamp gets none. A closed switch has almost no voltage across it, so the lamp gets all of it. Electricians use this to find an open switch, fuse or wire.','A tápfeszültség a megszakításon jelenik meg. A nyitott kapcsolón a teljes 6 V mérhető, a lámpán semmi. A zárt kapcsolón szinte nincs feszültség, így a lámpa kapja az egészet. A villanyszerelők így találják meg a nyitott kapcsolót, biztosítékot vagy vezetéket.')
  },
  'meter-ohms':{
    tasks:[
      {text:pair('Set the meter to Ω and touch the lamp’s terminals while the supply is on.','Állítsd a műszert Ω állásba, és érintsd a lámpa pontjait bekapcsolt táp mellett.'),
        check:m => m.reading?.mode === 'ohm' && m.reading.live},
      {text:pair('Turn the supply off and measure the lamp’s resistance.','Kapcsold ki a tápot, és mérd meg a lámpa ellenállását.'),
        check:m => across(m,'2:0','2:1') && near(ohms(m),12)},
      {text:pair('Close the switch and measure across it. A beep means continuity.','Zárd a kapcsolót, és mérj a két pontja között. A sípolás folytonosságot jelez.'),
        check:m => across(m,'1:0','1:1') && closed(m,1) && ohms(m) === 0},
      {text:pair('Open the switch and measure it again.','Nyisd ki a kapcsolót, és mérd meg újra.'),
        check:m => across(m,'1:0','1:1') && !closed(m,1) && ohms(m) === Infinity}
    ],
    done:pair('Measure resistance only with the power off. The meter drives its own small current: a lamp reads its resistance, a closed switch or a good wire reads 0 Ω and beeps, and an open switch or a broken wire reads OL, meaning an open circuit. In a bigger circuit the meter also measures through other paths, so open a switch to check a part on its own.','Ellenállást csak kikapcsolt tápnál mérj. A műszer saját kis áramot hajt át: a lámpa az ellenállását mutatja, a zárt kapcsoló vagy ép vezeték 0 Ω-ot mér és sípol, a nyitott kapcsoló vagy szakadt vezeték pedig OL-t, vagyis szakadást. Nagyobb áramkörben a műszer más áramutakon át is mér, ezért egy alkatrész önálló vizsgálatához nyiss ki egy kapcsolót.')
  }
};

const meterHunts = {
  'hunt-lamp':{answer:'part:2',
    hints:[pair('Close the living room switch and measure across the living room lamp.','Zárd a nappali kapcsolóját, és mérj a nappali lámpa két pontja között.'),
      pair('Full voltage across a dark lamp means the path reaches the lamp, but the lamp itself doesn’t conduct.','Ha a sötét lámpán teljes feszültség van, az áramút eljut a lámpáig, de maga a lámpa nem vezet.'),
      pair('Turn the supply off and open the living room switch so the meter sees only the lamp. A good lamp reads 12 Ω.','Kapcsold ki a tápot, és nyisd ki a nappali kapcsolóját, hogy a műszer csak a lámpát lássa. Egy ép lámpa 12 Ω-ot mutat.')],
    found:pair('Found it: the lamp’s filament is broken. It had the full 6 V across it but couldn’t conduct, and on its own it reads OL instead of 12 Ω. The lamp has been replaced.','Megvan: a lámpa izzószála elszakadt. A teljes 6 V jutott rá, mégsem vezetett, és önmagában 12 Ω helyett OL-t mutat. A lámpát kicseréltük.')},
  'hunt-wire':{answer:'wire:4',
    hints:[pair('Close the kitchen switch and measure across the kitchen lamp. Is the voltage there?','Zárd a konyhai kapcsolót, és mérj a konyhai lámpán. Van rajta feszültség?'),
      pair('Keep the black probe on supply − and move the red probe along the kitchen path, terminal by terminal.','Tartsd a fekete mérőcsúcsot a táp − pontján, és a pirossal haladj végig a konyhai áramút pontjain.'),
      pair('A good wire has 0 V between its ends. Look for a wire with the full 6 V across it. To confirm with Ω, turn the supply off and open the kitchen switch so other paths don’t count.','Egy ép vezeték két vége között 0 V van. Keress olyan vezetéket, amelyen a teljes 6 V mérhető. Ω állásban úgy erősítheted meg, ha kikapcsolod a tápot és kinyitod a konyhai kapcsolót, hogy más áramutak ne zavarjanak.')],
    found:pair('Found it: the kitchen lamp’s return wire is broken inside its insulation. The full 6 V appeared across the break, where a good wire has 0 V. The wire has been replaced.','Megvan: a konyhai lámpa visszatérő vezetéke a szigetelés alatt elszakadt. A teljes 6 V a szakadáson jelent meg, ahol egy ép vezetéken 0 V mérhető. A vezetéket kicseréltük.')},
  'hunt-switch':{answer:'part:3',
    hints:[pair('Measure across the kitchen lamp with its switch on.','Mérj a konyhai lámpán bekapcsolt kapcsoló mellett.'),
      pair('Now measure across the kitchen switch itself.','Most mérj magán a konyhai kapcsolón.'),
      pair('A closed switch should have almost 0 V across it. With the power off it should read 0 Ω. Any other value is the meter finding a path through the rest of the circuit.','Egy zárt kapcsolón közel 0 V mérhető. Kikapcsolt tápnál 0 Ω-ot kell mutatnia. Minden más érték azt jelenti, hogy a műszer az áramkör többi részén át talál utat.')],
    found:pair('Found it: the kitchen switch is set to On, but its contacts don’t touch. It had the full 6 V across it like an open switch, and with the power off it doesn’t read 0 Ω. The switch has been replaced.','Megvan: a konyhai kapcsoló bekapcsolt állásban van, de az érintkezői nem zárnak. Nyitott kapcsolóként a teljes 6 V mérhető rajta, kikapcsolt tápnál pedig nem mutat 0 Ω-ot. A kapcsolót kicseréltük.')}
};

// House calls ---------------------------------------------------------------------------------------

const safeWork = pair('Before replacing anything, switch off the breaker for that circuit at the board, or the RCD for everything. A light switch is not isolation: the wires behind it can still be live.','Mielőtt bármit kicserélsz, kapcsold le az elosztóban az adott áramkör kismegszakítóját, vagy mindenhez a FI relét. A villanykapcsoló nem leválasztás: mögötte a vezetékek még feszültség alatt lehetnek.');
const houseCalls = {
  'call-switch':{
    hints:[pair('Turn the study switch on and measure across the study lamp. Then measure across the switch itself.','Kapcsold be a dolgozószoba kapcsolóját, és mérj a lámpán. Aztán mérj magán a kapcsolón.'),
      pair('A closed switch should have about 0 V across it. The full 6 V across a switch that is on means its contacts don’t close.','Egy zárt kapcsolón közel 0 V mérhető. Ha a bekapcsolt kapcsolón a teljes 6 V van, az érintkezői nem zárnak.'),
      safeWork],
    done:pair('The study switch’s contacts had burnt out: it showed the full 6 V while switched on. You isolated the lighting circuit, replaced the switch and restored power.','A dolgozószoba kapcsolójának érintkezői kiégtek: bekapcsolva is a teljes 6 V volt rajta. Leválasztottad a világítási áramkört, kicserélted a kapcsolót, és visszakapcsoltad az áramot.')},
  'call-short':{
    hints:[pair('A breaker trips on a short circuit or an overload. Two loads on this breaker are well within its rating, so suspect a short.','A kismegszakító rövidzárlatra vagy túlterhelésre old le. Ezen a körön két fogyasztó bőven a névleges érték alatt van, ezért rövidzárlatra gyanakodj.'),
      pair('Leave the kitchen breaker off and switch the fan off. Turn the supply off, set Ω, and measure across the fan. A good fan reads 24 Ω.','Hagyd lekapcsolva a konyhai kismegszakítót, és kapcsold ki a ventilátort. Kapcsold ki a tápot, állítsd Ω-ra, és mérj a ventilátoron. Egy ép ventilátor 24 Ω-ot mutat.'),
      safeWork],
    done:pair('The fan’s motor winding had shorted: it read 0 Ω instead of 24 Ω, so switching it on joined line to neutral and the breaker tripped. You replaced the fan and reset the breaker.','A ventilátor motortekercse zárlatos lett: 24 Ω helyett 0 Ω-ot mutatott, ezért bekapcsoláskor összekötötte a fázist a nullával, és leoldott a kismegszakító. Kicserélted a ventilátort, és visszakapcsoltad a kismegszakítót.')},
  'call-leak':{
    hints:[pair('An RCD trips when current leaks to earth instead of returning along the neutral. Resetting it won’t help while the fault is there.','A FI relé akkor old le, ha áram szivárog a földbe ahelyett, hogy a nullavezetőn térne vissza. Amíg a hiba megvan, a visszakapcsolás nem segít.'),
      pair('Turn the supply off and use the multimeter’s insulation test. Touch terminals one at a time. Healthy wiring reads OL to earth.','Kapcsold ki a tápot, és használd a műszer szigetelésmérését. Egyenként érintsd a pontokat. Az ép vezetékezés OL-t mutat a föld felé.'),
      pair('The lowest reading is closest to the fault. Open switches to split the circuit and narrow it down.','A legkisebb érték van a legközelebb a hibához. Nyiss ki kapcsolókat, hogy szétválaszd az áramkört és leszűkítsd a helyet.')],
    done:pair('Water in the kitchen lamp’s fitting let current leak to earth. The insulation test read 24 Ω at the lamp where healthy wiring reads OL. You replaced the fitting, and the RCD now stays on.','A beázás miatt a konyhai lámpatestben a víz a föld felé vezette az áramot. A szigetelésmérés a lámpánál 24 Ω-ot mutatott, ahol ép vezetékezésnél OL a helyes érték. Kicserélted a lámpatestet, és a FI relé most bent marad.')},
  'call-neutral':{
    hints:[pair('Both kitchen loads share one neutral back to the board. When two things fail together, look at what they share.','A két konyhai fogyasztó egy közös nullavezetőn tér vissza az elosztóba. Ha két dolog egyszerre romlik el, nézd meg, mi a közös bennük.'),
      pair('Keep the black probe on supply − and measure the kitchen lamp’s and fan’s return terminals. A good neutral reads about 0 V.','Tartsd a fekete mérőcsúcsot a táp − pontján, és mérd meg a konyhai lámpa és ventilátor visszatérő pontját. Ép nullavezetőn közel 0 V mérhető.'),
      pair('A broken neutral lets the line voltage through the loads, so the neutral reads a full 6 V. That is why a broken neutral is dangerous. Isolate the kitchen and repair the wire.','Szakadt nullánál a fázisfeszültség a fogyasztókon át megjelenik a nullán, ezért az a teljes 6 V-ot mutatja. Ezért veszélyes a nullaszakadás. Válaszd le a konyhát, és javítsd meg a vezetéket.')],
    done:pair('The shared kitchen neutral had come loose at the board. With it broken, the neutral wire carried the full 6 V through the loads, which is why a broken neutral is dangerous to touch. You isolated the kitchen and remade the connection.','A közös konyhai nullavezető kilazult az elosztóban. Szakadt állapotban a nullavezetőn a fogyasztókon át a teljes 6 V megjelent, ezért veszélyes megérinteni a szakadt nullát. Leválasztottad a konyhát, és újra bekötötted a vezetéket.')},
  'call-storm':{
    hints:[pair('Treat the two complaints separately. Which one trips the RCD, and which one is just dead?','Kezeld külön a két panaszt. Melyik oldja le a FI relét, és melyik egyszerűen nem működik?'),
      pair('With the supply off, an insulation test finds the leak. An Ω test across a lamp, with its switch open, shows if it is broken.','Kikapcsolt tápnál a szigetelésmérés megtalálja a szivárgást. A lámpán, nyitott kapcsoló mellett végzett Ω-mérés megmutatja, ha szakadt.'),
      safeWork],
    done:pair('Two faults: water in the living room lamp leaked to earth and tripped the RCD, and a surge had burnt out the study lamp. You found each with the right test, replaced both safely, and left the flat with power on.','Két hiba volt: a nappali lámpában a víz a föld felé szivárgott és leoldotta a FI relét, a dolgozószoba lámpája pedig a túlfeszültségtől kiégett. Mindkettőt a megfelelő méréssel találtad meg, biztonságosan kicserélted, és bekapcsolt árammal hagytad ott a lakást.')}
};
// Every repair a house call needs, as 'part:<id>' or 'wire:<index>'.
function faultKeys(faults = {}) {
  const parts = ['parts','leaks','shorted'].flatMap(kind => faults[kind] || []).map(id => 'part:'+id);
  return [...new Set([...parts,...(faults.wires || []).map(i => 'wire:'+i)])];
}
function repairFault(board,key) {
  const [kind,raw] = key.split(':'), id = Number(raw);
  if (!board.faults) return false;
  const lists = kind === 'wire' ? ['wires'] : ['parts','leaks','shorted'];
  let fixed = false;
  for (const list of lists) {
    if (board.faults[list]?.includes(id)) {
      board.faults[list] = board.faults[list].filter(item => item !== id);
      fixed = true;
    }
  }
  if (!faultKeys(board.faults).length) delete board.faults;
  return fixed;
}
// A call is finished once every fault is repaired and the customer has power back.
const callFinished = board => !faultKeys(board.faults).length && board.on &&
  board.parts.every(part => !(part.type === 'rcd' || part.type === 'breaker') || part.closed);

const isMeterLevel = mode => Boolean(meterLessons[mode] || meterHunts[mode] || houseCalls[mode]);
const hasInsulationTester = mode => mode === 'sandbox' || Boolean(houseCalls[mode]) || mode === 'consumer-unit';
const levelParts = mode => Object.keys(houseParts).filter(type => type !== 'source' &&
  (type !== 'changeover' || ['staircase','corridor','sandbox'].includes(mode)) &&
  (type !== 'intermediate' || ['corridor','sandbox'].includes(mode)) &&
  (!['breaker','rcd'].includes(type) || ['consumer-unit','sandbox'].includes(mode)));

export { callFinished, circuitLabels, faultKeys, hasInsulationTester, houseCalls, repairFault, assessLevel, assessSpec, isMeterLevel, levelGroups, levelModeIds, levelModes, levelParts, levelStarter, meterHunts, meterLessons, meterTiers, nextLevel, specs, tierNames };
