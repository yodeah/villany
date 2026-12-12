import assert from 'node:assert/strict';
import { test } from 'node:test';
import { houseStarter, solveHouse } from '../src/workshop/circuit.js';
import { assignWireColors, nearestWire, routeWires, voltageColors, wireColorsFor, wirePalette } from '../src/workshop/routing.js';

const wires = houseStarter('example').wires;

test('every wire gets its own color while the palette lasts', () => {
  const many = Array.from({length:wirePalette.length},(_,i) => ['0:0',(i+1)+':0']);
  assert.equal(new Set(assignWireColors(many)).size,wirePalette.length);
  assert.equal(new Set(assignWireColors(wires)).size,wires.length);
});

test('colors follow the wire, not its position, so removing one rarely recolors the rest', () => {
  const before = assignWireColors(wires);
  const after = assignWireColors(wires.slice(1));
  const kept = after.filter((color,i) => color === before[i+1]).length;
  assert.ok(kept >= after.length-1,`${kept} of ${after.length} kept their color`);
  assert.deepEqual(assignWireColors([['2:1','0:1']]),assignWireColors([['0:1','2:1']]));
});

test('the voltage scheme colors wires by the side of the supply they are on', () => {
  const board = houseStarter('example');
  const colors = wireColorsFor(board,solveHouse(board),'voltage');
  assert.equal(colors[0],voltageColors.positive);
  assert.equal(colors[4],voltageColors.negative);
  const off = {...board,on:false};
  assert.ok(wireColorsFor(off,solveHouse(off),'voltage').every(color => color === voltageColors.none));
});

const box = {left:90,top:40,right:150,bottom:80};
const segments = route => route.slice(1).map((point,i) => [route[i],point]);
const crossesBox = (route,rect) => segments(route).some(([[ax,ay],[bx,by]]) => {
  for (let t = 0; t <= 1; t += 0.02) {
    const x = ax+(bx-ax)*t, y = ay+(by-ay)*t;
    if (x > rect.left && x < rect.right && y > rect.top && y < rect.bottom) return true;
  }
  return false;
});

test('routes run at right angles from terminal to terminal and go around parts', () => {
  const [route] = routeWires({width:240,height:120,cell:8,obstacles:[box],
    wires:[{a:{x:20,y:60,dx:1,dy:0},b:{x:220,y:60,dx:-1,dy:0}}]});
  assert.deepEqual(route[0],[20,60]);
  assert.deepEqual(route.at(-1),[220,60]);
  for (const [[ax,ay],[bx,by]] of segments(route)) assert.ok(ax === bx || ay === by,'segment is straight');
  assert.equal(crossesBox(route,box),false);
});

test('two wires between the same columns take separate lanes', () => {
  const routes = routeWires({width:240,height:160,cell:8,wires:[
    {a:{x:20,y:40,dx:1,dy:0},b:{x:220,y:120,dx:-1,dy:0}},
    {a:{x:20,y:56,dx:1,dy:0},b:{x:220,y:136,dx:-1,dy:0}}
  ]});
  const vertical = route => segments(route).filter(([[ax],[bx]]) => ax === bx).map(([[x]]) => x);
  const shared = vertical(routes[0]).filter(x => vertical(routes[1]).includes(x));
  assert.deepEqual(shared,[]);
});

test('a tap picks the nearest wire within reach', () => {
  const routes = [[[0,0],[100,0]],[[0,20],[100,20]]];
  assert.equal(nearestWire(routes,50,3),0);
  assert.equal(nearestWire(routes,50,16),1);
  assert.equal(nearestWire(routes,50,60),null);
});
