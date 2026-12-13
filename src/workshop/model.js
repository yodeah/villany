import { pair } from '../data.js';
import { save, say, state } from '../state.js';
import { houseStarter, traceCircuit } from './circuit.js';
import { isMeterLevel, levelModes, levelStarter } from './levels.js';

const houseModes = {
  hall:{
    name:pair('Hall light','Előszobai lámpa'),
    goal:pair('Place a lamp in the hall. Make the hall switch turn it fully on and off.','Helyezz lámpát az előszobába. Érd el, hogy az előszobai kapcsoló teljes fényerővel felkapcsolja, majd lekapcsolja.'),
    hint:pair('One wire is already in place. Connect the switch’s free terminal to either lamp terminal, then connect the other lamp terminal to the − terminal on the supply. Flip the switch to try it.','Egy vezeték már a helyén van. Kösd a kapcsoló szabad pontját a lámpa egyik pontjához, majd a másik lámpapontot a tápegység − pontjához. Próbáld ki a kapcsolót.')
  },
  'two-lamp':{
    name:pair('Two lamps, one switch','Két lámpa, egy kapcsoló'),
    goal:pair('Wire both lamps to the same switch. It should turn both fully on and off. When you disconnect either lamp, the other should still shine at full brightness with the switch on.','Kösd mindkét lámpát ugyanahhoz a kapcsolóhoz. A kapcsoló kapcsolja mindkettőt teljes fényerőre, illetve ki. Ha lekötöd az egyik lámpát, a másik bekapcsolt kapcsoló mellett továbbra is teljes fényerővel világítson.'),
    hint:pair('Run a wire from the free switch terminal to one terminal on each lamp. Connect the other terminal of each lamp to supply −.','Köss vezetéket a kapcsoló szabad pontjától mindkét lámpa egyik pontjára. Mindkét lámpa másik pontját kösd a táp − pontjára.')
  },
  rooms:{
    name:pair('Independent rooms','Független helyiségek'),
    goal:pair('Give the living room and kitchen one lamp and one switch each. Each switch should turn only its own light fully on and off.','Helyezz egy-egy lámpát és kapcsolót a nappaliba és a konyhába. Minden kapcsoló csak a saját helyiségének lámpáját kapcsolja teljes fényerőre, illetve ki.'),
    hint:pair('Make two separate paths from + to −, each through its own switch and lamp. A junction gives several wires a common connection point.','Készíts két külön utat a + és a − pont között, mindegyiket a saját kapcsolóján és lámpáján át. Az elágazás több vezetéknek ad közös csatlakozási pontot.')
  },
  fault:{
    name:pair('Find the fault','Hibakeresés'),
    goal:pair('The kitchen light works, but the living room stays dark. Locate the missing connection and restore independent control.','A konyhai lámpa működik, de a nappaliban sötét van. Keresd meg a hiányzó összeköttetést, és állítsd helyre a független vezérlést.'),
    hint:pair('Trace each path from supply + through its switch and lamp, back to supply −. Compare the two paths and look for a terminal whose wire is missing.','Kövesd mindkét utat a tápegység + pontjától a kapcsolón és a lámpán át a − pontig. Hasonlítsd össze az utakat, és keress olyan pontot, amelyről hiányzik a vezeték.')
  },
  detective:{name:pair('Circuit detective','Áramköri nyomozó'),
    goal:pair('Use the report and the circuit to track down the fault.','A bejelentés és az áramkör alapján keresd meg a hibát.'),
    hint:pair('Compare the two paths and see how the kitchen switch changes the supply current.','Hasonlítsd össze a két áramutat, és nézd meg, hogyan változtatja a konyhai kapcsoló a táp áramát.')},
  jobs:{name:pair('Job board','Munkatábla')},
  study:{name:pair('Study light','Dolgozószobai lámpa'),
    goal:pair('Place one lamp and one switch in the study. Use the switch to turn the lamp fully on and off.','Helyezz egy lámpát és egy kapcsolót a dolgozószobába. A kapcsoló kapcsolja a lámpát teljes fényerőre, illetve ki.'),
    hint:pair('Build one loop from + through the study switch and lamp, then back to −.','Építs egy hurkot a + ponttól a dolgozószobai kapcsolón és lámpán át vissza a − ponthoz.')},
  compare:{name:pair('Compare circuits','Áramkörök összevetése')},
  sandbox:{
    name:pair('Free build','Szabad építés'),
    goal:pair('Build your own circuit. Try two lamps in series, a fan on a separate branch, or a junction that feeds several rooms.','Építs saját áramkört. Próbálj ki két soros lámpát, egy külön ágon futó ventilátort vagy egy több helyiséget tápláló elágazást.')
  }
};

Object.assign(houseModes,levelModes);

const houseUI = {tool:'wire',add:null,move:null,first:null,probes:[],blackPin:null,probeNext:null,selected:0,check:null,hintSteps:0,replay:false,prediction:null,trace:null,showWires:false,disconnectedLamp:null,wireFocus:null,meterMode:'volt',huntHints:0,callNote:null,trips:[],rcdTested:null};
const houseHistory = {};
const houseFuture = {};
const hallGuideSteps = [
  pair('Place a lamp in the hall.','Helyezz lámpát az előszobába.'),
  pair('Add a wire to one lamp terminal. The supply + is already wired to the switch.','Köss vezetéket a lámpa egyik pontjára. A táp + pontja már össze van kötve a kapcsolóval.'),
  pair('Add the second wire to complete the path through the lamp.','Kösd be a második vezetéket, hogy teljes legyen a lámpán át vezető út.'),
  pair('What will the lamp do when you close the switch?','Mit csinál a lámpa, ha zárod a kapcsolót?'),
  pair('Flip the switch on the floor plan to check your prediction.','Váltsd át a kapcsolót az alaprajzon, és ellenőrizd a jóslatodat.'),
  pair('The closed switch completes the loop from + through the lamp to −. When the switch opens, the loop breaks and the lamp goes out.','A zárt kapcsoló teljessé teszi a hurkot a + ponttól a lámpán át a − pontig. Ha a kapcsoló nyit, a hurok megszakad, és a lámpa kialszik.')
];
function activeHallGuide() {
  const guide = state.house.hallGuide;
  return state.house.mode === 'hall' && guide?.status === 'active' ? guide : null;
}
function hallGuideStep(guide,board) {
  if (board.parts.length === 2) return 0;
  if (board.wires.length < 3) return board.wires.length;
  if (!guide.guess) return 3;
  return board.parts.find(part => part.id === 1).closed ? 5 : 4;
}
function hallGuideHints(step,board) {
  return [
    [pair('Use the lamp from the parts tray.','A tálcáról a lámpát válaszd.'),
      pair('Drop it on an empty spot in the upper-left room, marked Hall.','Tedd egy üres helyre a bal felső, Előszoba feliratú helyiségben.')],
    [pair('Start at a lamp terminal. Look for an unused terminal on the switch or supply.','Indulj a lámpa egyik pontjától. Keress szabad pontot a kapcsolón vagy a tápon.'),
      pair('Connect either lamp terminal to switch B or supply −.','Kösd a lámpa bármelyik pontját a kapcsoló B pontjára vagy a táp − pontjára.')],
    [pair('Use the other lamp terminal. Where does the path still have a gap?','A lámpa másik pontját használd. Hol hiányzik még egy összeköttetés?'),
      board.wires.some(wire => wire.includes('1:1')) ?
        pair('Connect the free lamp terminal to supply −.','Kösd a lámpa szabad pontját a táp − pontjára.') :
        pair('Connect the free lamp terminal to switch B.','Kösd a lámpa szabad pontját a kapcsoló B pontjára.')],
    [pair('Imagine a path from + to − with the switch closed. Does it go through the lamp?','Képzeld el a + és − közötti utat zárt kapcsolóval. Áthalad a lámpán?')],
    [pair('Press the middle of the switch, where it says Off.','Nyomd meg a kapcsoló közepét, ahol a Ki felirat látható.')],
    []
  ][step];
}

const housePoints = Array.from({length:16},(_,slot) => ({x:[13,37,63,87][slot%4],y:[22,39,70,87][Math.floor(slot/4)]}));

const detectiveCases = [
  {title:pair('The dark living room','A sötét nappali'),story:pair('The kitchen light works. The living room stays dark even with its switch closed.','A konyhai lámpa működik. A nappali zárt kapcsoló mellett is sötét.'),fault:'open'},
  {title:pair('Two dim lamps','Két halvány lámpa'),story:pair('Both lamps glow dimly. Opening either switch turns both off.','Mindkét lámpa halványan világít. Bármelyik kapcsoló nyitásakor mindkettő kialszik.'),fault:'series'},
  {title:pair('Supply cuts out','A tápegység lekapcsol'),story:pair('The living room works until the kitchen switch closes. Then the virtual supply cuts out.','A nappali addig működik, amíg a konyhai kapcsoló zárása miatt a virtuális tápegység le nem kapcsol.'),fault:'short'}
];
const faultLabels = {
  open:pair('Open return path','Megszakadt visszatérő út'),
  series:pair('Two loads share one series path','Két fogyasztó közös soros ágon'),
  short:pair('A switch connects + to − without a load','Egy kapcsoló fogyasztó nélkül köti össze a + és − pontot')
};
export function detectiveBoard(index) {
  const board = houseStarter(index === 0 ? 'fault' : 'example');
  if (index === 1) board.wires = [['0:0','1:0'],['1:1','2:0'],['2:1','3:0'],['3:1','4:0'],['4:1','0:1']];
  if (index === 2) {
    board.parts.find(part => part.id === 3).closed = false;
    board.wires.push(['3:1','0:1']);
  }
  return board;
}
function houseBoardKey() {
  const mode = state.house.mode;
  return mode === 'detective' ? 'detective-'+state.house.ticket : mode;
}

function currentHouse() {
  return activeHallGuide()?.board || (state.house.boards[houseBoardKey()] ||= state.house.mode === 'detective'
    ? detectiveBoard(state.house.ticket) : levelStarter(state.house.mode));
}

function displayedHouse() {
  if (houseUI.replay) return houseUI.check.trial;
  const board = currentHouse();
  return state.house.mode === 'two-lamp' && board.parts.some(part => part.id === houseUI.disconnectedLamp)
    ? {...board,disconnectedLamp:houseUI.disconnectedLamp} : board;
}

function prepareHouse() {
  if (isMeterLevel(state.house.mode)) houseUI.tool = 'meter';
  if (state.house.mode === 'hall' && !state.house.hallGuide && !state.house.boards.hall && !state.house.solved.hall) {
    state.house.hallGuide = {status:'active',hints:0};
    currentHouse();
    save();
  }
}

const houseTitle = () => say('House circuit workshop','Házáramkör-műhely');

function houseHints(mode,check) {
  const kind = check?.kind;
  if (mode === 'two-lamp' && kind !== 'short') return [
    kind === 'placement' ? pair('Use two lamps and one shared switch. You can move them anywhere on the floor plan.','Használj két lámpát és egy közös kapcsolót. Bárhová áthelyezheted őket az alaprajzon.') :
      pair('With one lamp disconnected, trace a path from supply + through the closed switch and the other lamp, then back to −. Where does it stop?','Az egyik lámpa lekötése után kövesd az utat a táp + pontjától a zárt kapcsolón és a másik lámpán át vissza a − pontig. Hol szakad meg?'),
    pair('After the shared switch, each lamp needs its own path back to the supply.','A közös kapcsoló után mindkét lámpának saját úton kell visszacsatlakoznia a táphoz.'),
    houseModes[mode].hint
  ];
  const clues = kind === 'placement' ? [
    pair('Look for the outlined rooms in the floor plan.','Keresd a kiemelt helyiségeket az alaprajzon.'),
    pair('Use the counts in the result. Add a missing part or move an extra one to another room.','Nézd meg a darabszámokat. Adj hozzá egy hiányzó alkatrészt, vagy mozgasd máshová a fölöslegeset.')
  ] : kind === 'short' ? [
    pair('Look at which switches are closed in the failed test.','Nézd meg, mely kapcsolók zártak a sikertelen próbában.'),
    pair('Follow wires and closed switches beginning at supply +. See whether you can reach − without passing through a load.','Kövesd a vezetékeket és zárt kapcsolókat a + ponttól. Megvizsgálhatod, elérhető-e a − pont fogyasztó érintése nélkül.'),
    pair('Exit the replay and open Connections. Remove the wire that creates the unwanted bypass, then test again.','Lépj ki a visszajátszásból, és nyisd meg a Vezetékeket. Bontsd a nem kívánt kerülőutat létrehozó vezetéket, majd tesztelj újra.')
  ] : [
    check ? pair('Compare the expected and observed behavior of the highlighted lamp.','Hasonlítsd össze a kiemelt lámpa várt és tényleges működését.') :
      pair('Start with one lamp and one switch. Identify which two supply terminals your path needs to reach.','Kezdd egy lámpával és egy kapcsolóval. Keresd meg, melyik két táppontot kell elérnie az áramútnak.'),
    check?.lamps?.some(lamp => lamp.expected === 'off' && lamp.actual !== 'off') ?
      pair('A lamp is still lit with its own switch open. Look for an alternate path around that switch.','A lámpa nyitott saját kapcsoló mellett is világít. Keress olyan áramutat, amely megkerüli a kapcsolót.') :
      pair('With its switch closed, trace from supply + to the lamp and back to supply −. Check for a gap or another load in the same path.','Zárt kapcsoló mellett kövesd az utat a + ponttól a lámpához és vissza a − ponthoz. Keress megszakítást vagy másik fogyasztót ugyanazon az úton.'),
    houseModes[mode].hint
  ];
  return clues.filter(Boolean);
}
function activeTrace(board) {
  if (!houseUI.trace) return null;
  const {lamp,index} = houseUI.trace;
  const result = traceCircuit(board,lamp);
  return {...result,step:result.steps[index]};
}
export { activeHallGuide, activeTrace, currentHouse, detectiveCases, displayedHouse, faultLabels, hallGuideHints, hallGuideStep, hallGuideSteps, houseBoardKey, houseHints, houseFuture, houseHistory, houseModes, housePoints, houseTitle, houseUI, prepareHouse };

// The meter's red and black leads. probes holds [red, black] once both touch the circuit; a black lead
// placed before the red one waits in blackPin. In the insulation test the black lead stays on earth.
export function probePins() {
  return {red:houseUI.probes[0] || null,black:houseUI.probes[1] || houseUI.blackPin || null};
}
