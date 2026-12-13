import { pair } from '../data.js';

// Small installation plans for the plan-reading game. Coordinates are in a 320 × 220 drawing.
// Item types: lamp, socket, switch (one-way), twoway (two-way switch), board (distribution board).
const planTypes = ['socket','lamp','switch','twoway'];
const plans = [
  {id:'flat',title:pair('One-bedroom flat','Egyszobás lakás'),
    rooms:[[0,0,180,130,pair('Living room','Nappali')],[180,0,140,130,pair('Bedroom','Hálószoba')],[0,130,120,90,pair('Hall','Előszoba')],[120,130,200,90,pair('Kitchen','Konyha')]],
    items:[['board',20,160],['lamp',60,200],['switch',100,150],
      ['lamp',90,65],['twoway',14,40],['twoway',166,110],['socket',20,110],['socket',40,12],['socket',150,24],
      ['lamp',250,65],['switch',196,110],['socket',300,40],['socket',250,118],
      ['lamp',220,175],['switch',136,150],['socket',300,170],['socket',200,208],['socket',280,208]],
    // Cable runs with their core counts, drawn as ticks across the line.
    runs:[[[14,40],[166,110],3],[[20,160],[90,65],3]]},
  {id:'house',title:pair('Ground floor of a house','Családi ház földszintje'),
    rooms:[[0,0,200,120,pair('Living and dining','Nappali-étkező')],[200,0,120,120,pair('Kitchen','Konyha')],[0,120,140,100,pair('Hall','Előszoba')],
      [140,120,80,100,pair('Bathroom','Fürdőszoba')],[220,120,100,100,pair('Utility','Kamra')]],
    items:[['board',20,150],['lamp',60,60],['lamp',140,60],['twoway',14,100],['twoway',186,20],
      ['socket',14,40],['socket',70,108],['socket',130,108],['socket',40,12],
      ['lamp',260,60],['switch',214,100],['socket',300,30],['socket',300,80],['socket',240,108],['socket',215,12],
      ['lamp',70,185],['switch',120,140],
      ['lamp',180,170],['switch',150,192],['socket',200,205],
      ['lamp',270,170],['switch',234,140],['socket',300,200],['socket',250,205]],
    runs:[[[14,100],[186,20],3],[[20,150],[60,60],3],[[60,60],[140,60],3]]}
];

// What the bill of materials should say for a plan.
function planCounts(plan) {
  const counts = Object.fromEntries(planTypes.map(type => [type,plan.items.filter(([kind]) => kind === type).length]));
  const twoWay = plan.runs.find(([a,b]) => [a,b].every(([x,y]) => plan.items.some(([kind,ix,iy]) => kind === 'twoway' && ix === x && iy === y)));
  counts.cores = twoWay ? twoWay[2] : 0;
  return counts;
}

export { planCounts, planTypes, plans };
