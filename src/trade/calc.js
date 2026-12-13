import { number, say } from '../state.js';

// Plain calculations behind the trade labs and games, kept free of React so they can be tested.
function shuffle(list,random = Math.random) {
  const copy = [...list];
  for (let i = copy.length-1; i > 0; i--) {
    const j = Math.floor(random()*(i+1));
    [copy[i],copy[j]] = [copy[j],copy[i]];
  }
  return copy;
}

// Reads "2,9" or "2.9" as a number.
function parseNumber(text) {
  const value = Number(String(text).trim().replace(',','.').replace(/\s/g,''));
  return String(text).trim() === '' ? NaN : value;
}

function answered(response) {
  return response !== undefined && response !== null && String(response).trim() !== '';
}

// A choice question takes the chosen option index; a numeric one takes the typed text.
function isCorrect(item,response) {
  if (!answered(response)) return false;
  if (item.numeric) {
    const value = parseNumber(response);
    return Number.isFinite(value) && Math.abs(value-item.numeric.answer) <= (item.numeric.tolerance || 0) + 1e-9;
  }
  return response === item.answer;
}

// Simplified star-delta run-up: in star the motor approaches full speed with a 1.5 s time constant,
// and counts as up to speed at 90%.
const runUp = seconds => 1 - Math.exp(-seconds/1.5);

// RCD tests for a general-purpose (non-delayed) RCD: at ½ × IΔn it must not trip, at 1 × IΔn it must trip
// within 300 ms and at 5 × IΔn within 40 ms. Simulated devices: a threshold as a fraction of IΔn and trip times.
const rcdLimits = {0.5:null,1:300,5:40};
const rcdDevices = {
  good:{threshold:0.75,times:{1:24,5:12}},
  slow:{threshold:0.8,times:{1:340,5:32}},
  touchy:{threshold:0.45,times:{0.5:20,1:18,5:10}},
  stuck:{threshold:Infinity,times:{}}
};
// Trip time in ms, or null when it does not trip within the test.
function rcdTrip(device,multiple) {
  const spec = rcdDevices[device];
  return multiple < spec.threshold ? null : spec.times[multiple] ?? null;
}
function rcdPass(multiple,ms) {
  const limit = rcdLimits[multiple];
  return limit === null ? ms === null : ms !== null && ms <= limit;
}

// Apparent, real and reactive power for a sinusoidal load. Three-phase uses the line voltage and line current:
// S = √3 × U × I. Simplified: assumes sine waves, so the power factor equals cos φ.
function powerTriangle(volts,amps,phiDegrees,threePhase = false) {
  const s = (threePhase ? Math.sqrt(3) : 1)*volts*amps;
  const phi = phiDegrees*Math.PI/180;
  return {s,p:s*Math.cos(phi),q:s*Math.sin(phi),pf:Math.cos(phi)};
}

const sections = [1.5,2.5,4,6,10];
const capacity = {1.5:19.5,2.5:27,4:36,6:46,10:63};
function dropFor(amps,metres,area) {
  return 2*metres*amps*0.0178/area;
}
const curveRange = {B:[3,5],C:[5,10],D:[10,20]};
function breakerZone(multiple,curve) {
  const [low,high] = curveRange[curve];
  if (multiple < 1.13) return 'none';
  if (multiple < 1.45) return 'slow';
  if (multiple < low) return 'thermal';
  if (multiple < high) return 'grey';
  return 'instant';
}
function pick(list,random) { return list[Math.floor(random()*list.length)]; }
function choices(right,wrong,format) {
  const unique = [...new Set([right,...wrong.filter(value => value !== right && value > 0)])].slice(0,3);
  while (unique.length < 3) unique.push(right*(unique.length+1));
  return {answer:format(right),options:shuffle(unique.map(format))};
}
// Builds one drill question. Wrong answers are the usual slips: multiplying instead of dividing, and so on.
function drillQuestion(random = Math.random) {
  const kind = Math.floor(random()*7);
  const fmt = unit => value => number(value,value < 10 && value % 1 ? 2 : 0)+' '+unit;
  if (kind === 0) {
    const r = pick([2,4,6,8,12,24],random), i = pick([0.5,1,2,3],random), v = r*i;
    return {prompt:say(`${number(v)} V across ${r} Ω. Current?`,`${number(v)} V, ${r} Ω. Áram?`),...choices(i,[v*r,r/v,i*2],fmt('A'))};
  }
  if (kind === 1) {
    const v = pick([12,24,230],random), i = pick([2,4,5,10],random);
    return {prompt:say(`${v} V and ${i} A. Power?`,`${v} V és ${i} A. Teljesítmény?`),...choices(v*i,[v/i,v+i,v*i/2],fmt('W'))};
  }
  if (kind === 2) {
    const i = pick([2,3,5,10,15],random), p = 230*i;
    return {prompt:say(`A ${number(p)} W heater on 230 V. Current?`,`${number(p)} W-os fűtés 230 V-on. Áram?`),...choices(i,[i*2,Math.round(p/100),i+5],fmt('A'))};
  }
  if (kind === 3) {
    const w = pick([500,1000,2000,2500],random), h = pick([2,3,4],random);
    return {prompt:say(`${number(w)} W for ${h} hours. Energy?`,`${number(w)} W ${h} órán át. Energia?`),...choices(w/1000*h,[w*h,w/1000,w/1000+h],fmt('kWh'))};
  }
  if (kind === 4) {
    const a = pick([4,6,10,12],random), b = pick([2,6,8,12],random);
    return {prompt:say(`${a} Ω and ${b} Ω in series. Total?`,`${a} Ω és ${b} Ω sorosan. Eredő?`),...choices(a+b,[a*b,Math.abs(a-b),a*b/(a+b)],fmt('Ω'))};
  }
  if (kind === 5) {
    const r = pick([4,6,10,12,24],random);
    return {prompt:say(`Two ${r} Ω in parallel. Total?`,`Két ${r} Ω párhuzamosan. Eredő?`),...choices(r/2,[r*2,r,r/4],fmt('Ω'))};
  }
  const rated = pick([6,10,16,20],random), curve = pick(['B','C'],random), m = curve === 'B' ? 5 : 10;
  return {prompt:say(`Guaranteed instant trip for ${curve}${rated}?`,`${curve}${rated} garantált azonnali kioldása?`),...choices(rated*m,[rated*3,rated*(curve === 'B' ? 10 : 5),rated*20],fmt('A'))};
}
export { powerTriangle, rcdDevices, rcdLimits, rcdPass, rcdTrip, runUp, answered, isCorrect, parseNumber, breakerZone, capacity, choices, curveRange, drillQuestion, dropFor, sections, shuffle };
