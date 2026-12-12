import { pair } from '../data.js';
import { assessHouse, houseParts, houseRoom, houseStarter, isSwitchPart, loadLevel, solveHouse, withHouseSwitches } from './circuit.js';

// Workshop levels grouped by difficulty. Mode ids double as keys for saved boards and solved flags.
const levelGroups = [
  {id:'beginner',name:pair('Beginner','Kezdő'),modes:['hall','study','kitchen-fan','two-lamp']},
  {id:'intermediate',name:pair('Intermediate','Haladó'),modes:['rooms','bypass','dim-repair','lamp-fan','fault','detective']},
  {id:'pro',name:pair('Pro','Profi'),modes:['staircase','master']},
  {id:'meter',name:pair('Multimeter lab','Multiméter-labor'),modes:['meter-basics','meter-drops','meter-ohms','hunt-lamp','hunt-wire','hunt-switch']},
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
const starters = {
  'kitchen-fan':() => houseStarter('rooms'),
  bypass:() => ({...hallWorking(),wires:[['0:0','1:0'],['1:1','2:0'],['2:1','0:1'],['0:0','2:0']]}),
  'dim-repair':() => ({...houseStarter('example'),wires:[['0:0','1:0'],['1:1','2:0'],['2:1','3:0'],['3:1','4:0'],['4:1','0:1']]}),
  'lamp-fan':() => houseStarter('rooms'),
  staircase:() => ({on:true,next:3,parts:[{id:0,type:'source',slot:0},{id:1,type:'changeover',slot:5,closed:false},{id:2,type:'changeover',slot:3,closed:false}],wires:[]}),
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
  master:{parts:[{role:'m',type:'switch',room:0},{role:'a',type:'switch',room:2},{role:'b',type:'switch',room:2},{role:'lamp',type:'lamp',room:2},{role:'fan',type:'fan',room:2}],
    rules:[s => ({lamp:s.m && s.a,fan:s.m && s.b})]}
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
  master:{
    name:pair('Master switch','Főkapcsoló'),
    goal:pair('A master switch in the hall cuts power to the kitchen. In the kitchen, one switch controls the lamp and another the fan. Each load runs at full power only when the master switch and its own switch are both on.','Az előszobai főkapcsoló lekapcsolja a konyhát. A konyhában az egyik kapcsoló a lámpát, a másik a ventilátort vezérli. Mindkét fogyasztó csak akkor működik teljes teljesítménnyel, ha a főkapcsoló és a saját kapcsolója is be van kapcsolva.'),
    hint:pair('Run supply + through the hall switch. From its other terminal, wire to both kitchen switches. Each kitchen switch feeds its own load, and both loads return to −.','Vezesd a táp + pontját az előszobai kapcsolón át. Annak másik pontjáról köss vezetéket mindkét konyhai kapcsolóhoz. Mindkét konyhai kapcsoló a saját fogyasztóját táplálja, és mindkét fogyasztó a − ponthoz tér vissza.')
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

const isMeterLevel = mode => Boolean(meterLessons[mode] || meterHunts[mode]);
const levelParts = mode => ['staircase','sandbox'].includes(mode) ? Object.keys(houseParts).filter(type => type !== 'source') :
  Object.keys(houseParts).filter(type => type !== 'source' && type !== 'changeover');

export { assessLevel, assessSpec, isMeterLevel, levelGroups, levelModeIds, levelModes, levelParts, levelStarter, meterHunts, meterLessons, meterTiers, nextLevel, specs, tierNames };
