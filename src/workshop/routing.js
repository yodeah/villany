// Wire colors and routes for the floor plan. Everything here is pure so it can be tested without a browser.

const wirePalette = ['#2563c9','#e06c00','#2f9e44','#c2187d','#7048e8','#0c8599','#8d5a2b','#d6336c','#5c940d','#495057','#1e3a8a','#b8860b'];
const voltageColors = {fault:'#ab4c38', none:'#87918a', positive:'#9c601c', negative:'#336b74'};

function wireKey([a,b]) {
  return a < b ? a+'|'+b : b+'|'+a;
}
function hash(text) {
  let value = 0;
  for (const char of text) value = (value*31 + char.charCodeAt(0)) >>> 0;
  return value;
}

// Each wire keeps the color its endpoints hash to unless an earlier wire already took it.
// Removing a wire therefore rarely changes the colors of the others.
function assignWireColors(wires) {
  const counts = new Map(wirePalette.map(color => [color,0]));
  return wires.map(wire => {
    const preferred = hash(wireKey(wire)) % wirePalette.length;
    const least = Math.min(...counts.values());
    let color = wirePalette[preferred];
    for (let step = 0; step < wirePalette.length; step++) {
      const candidate = wirePalette[(preferred+step) % wirePalette.length];
      if (counts.get(candidate) === least) { color = candidate; break; }
    }
    counts.set(color,counts.get(color)+1);
    return color;
  });
}
function nextWireColor(wires) {
  const used = new Set(assignWireColors(wires));
  return wirePalette.find(color => !used.has(color)) || wirePalette[wires.length % wirePalette.length];
}

function wireColorsFor(board,result,scheme) {
  if (scheme !== 'voltage') return assignWireColors(board.wires);
  return board.wires.map(([a]) => {
    const potential = result.pins.get(a);
    return result.fault ? voltageColors.fault : potential === undefined || !board.on ? voltageColors.none :
      potential > 0.001 ? voltageColors.positive : voltageColors.negative;
  });
}

class Heap {
  constructor() { this.items = []; }
  get size() { return this.items.length; }
  push(item) {
    const items = this.items;
    items.push(item);
    for (let i = items.length-1; i > 0;) {
      const parent = (i-1) >> 1;
      if (items[parent][0] <= items[i][0]) break;
      [items[parent],items[i]] = [items[i],items[parent]];
      i = parent;
    }
  }
  pop() {
    const items = this.items, top = items[0], last = items.pop();
    if (items.length) {
      items[0] = last;
      for (let i = 0;;) {
        const left = 2*i+1, right = left+1;
        let smallest = i;
        if (left < items.length && items[left][0] < items[smallest][0]) smallest = left;
        if (right < items.length && items[right][0] < items[smallest][0]) smallest = right;
        if (smallest === i) break;
        [items[smallest],items[i]] = [items[i],items[smallest]];
        i = smallest;
      }
    }
    return top;
  }
}

const moves = [[1,0],[0,1],[-1,0],[0,-1]];
const costs = {step:1, turn:3, overlap:40, corner:12, cross:2, soft:5};

function directionOf(dx,dy) {
  return moves.findIndex(([x,y]) => x === Math.sign(dx) && y === Math.sign(dy));
}
function simplify(points) {
  const result = [];
  for (const point of points) {
    const last = result.at(-1);
    if (last && Math.abs(last[0]-point[0]) < 0.01 && Math.abs(last[1]-point[1]) < 0.01) continue;
    const before = result.at(-2);
    if (before && last && ((Math.abs(before[0]-last[0]) < 0.01 && Math.abs(last[0]-point[0]) < 0.01) ||
        (Math.abs(before[1]-last[1]) < 0.01 && Math.abs(last[1]-point[1]) < 0.01))) result[result.length-1] = point;
    else result.push(point);
  }
  return result;
}

// Routes each wire along a grid with right-angle turns. Parts are obstacles, labels are discouraged,
// and a cell already used by a wire in the same direction costs much more, so wires run side by side
// instead of on top of each other. A wire that cannot be routed falls back to a simple three-segment path.
function routeWires({width,height,cell = 8,obstacles = [],soft = [],wires}) {
  const cols = Math.max(1,Math.ceil(width/cell)), rows = Math.max(1,Math.ceil(height/cell));
  const center = index => [(index % cols)*cell + cell/2,Math.floor(index/cols)*cell + cell/2];
  const cellOf = (x,y) => Math.min(rows-1,Math.max(0,Math.floor(y/cell)))*cols + Math.min(cols-1,Math.max(0,Math.floor(x/cell)));
  const mark = rects => {
    const grid = new Uint8Array(cols*rows);
    for (let i = 0; i < grid.length; i++) {
      const [x,y] = center(i);
      if (rects.some(rect => x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom)) grid[i] = 1;
    }
    return grid;
  };
  const blocked = mark(obstacles), discouraged = mark(soft);
  const used = [new Uint16Array(cols*rows),new Uint16Array(cols*rows)];
  const stub = cell*1.25;

  return wires.map(({a,b}) => {
    const start = cellOf(a.x+a.dx*stub,a.y+a.dy*stub), end = cellOf(b.x+b.dx*stub,b.y+b.dy*stub);
    const startDir = directionOf(a.dx,a.dy);
    const best = new Float64Array(cols*rows*4).fill(Infinity);
    const previous = new Int32Array(cols*rows*4).fill(-1);
    const heap = new Heap();
    const [ex,ey] = [end % cols,Math.floor(end/cols)];
    const estimate = index => Math.abs(index % cols - ex) + Math.abs(Math.floor(index/cols) - ey);
    const first = start*4 + Math.max(0,startDir);
    best[first] = 0;
    heap.push([estimate(start),0,first]);
    let goal = -1;
    while (heap.size) {
      const [,cost,stateIndex] = heap.pop();
      if (cost > best[stateIndex]) continue;
      const here = stateIndex >> 2, dir = stateIndex & 3;
      if (here === end) { goal = stateIndex; break; }
      const hx = here % cols, hy = Math.floor(here/cols);
      for (let next = 0; next < 4; next++) {
        if (next === (dir+2) % 4) continue;
        const nx = hx+moves[next][0], ny = hy+moves[next][1];
        if (nx < 0 || ny < 0 || nx >= cols || ny >= rows) continue;
        const there = ny*cols+nx;
        if (blocked[there] && there !== end && there !== start) continue;
        const axis = next % 2;
        let step = costs.step + (discouraged[there] ? costs.soft : 0);
        if (used[axis][there]) step += costs.overlap;
        if (used[1-axis][there]) step += costs.cross;
        if (next !== dir) step += costs.turn + (used[0][here] || used[1][here] ? costs.corner : 0);
        const total = cost+step, target = there*4+next;
        if (total < best[target]) {
          best[target] = total;
          previous[target] = stateIndex;
          heap.push([total+estimate(there),total,target]);
        }
      }
    }
    if (goal < 0) {
      const middle = (a.x+b.x)/2;
      return simplify([[a.x,a.y],[middle,a.y],[middle,b.y],[b.x,b.y]]);
    }
    const cells = [];
    for (let stateIndex = goal; stateIndex >= 0; stateIndex = previous[stateIndex]) cells.unshift(stateIndex >> 2);
    for (let i = 1; i < cells.length; i++) {
      const axis = Math.abs(cells[i]-cells[i-1]) === 1 ? 0 : 1;
      used[axis][cells[i]]++;
      used[axis][cells[i-1]]++;
    }
    if (cells.length === 1) used[0][cells[0]]++;
    const points = cells.map(center);
    // Keep the first and last runs level with their terminals so wires meet the pins straight on.
    const align = (pin,list) => {
      const horizontal = pin.dy === 0;
      const key = horizontal ? 1 : 0;
      const value = list[0][key];
      for (const point of list) {
        if (point[key] !== value) break;
        point[key] = horizontal ? pin.y : pin.x;
      }
    };
    align(a,points);
    align(b,points.slice().reverse());
    // A terminal that sits off a grid line joins its run with a right angle instead of a slant.
    const joined = [[a.x,a.y],...points,[b.x,b.y]].flatMap((point,i,list) => {
      const next = list[i+1];
      if (!next || Math.abs(point[0]-next[0]) < 0.01 || Math.abs(point[1]-next[1]) < 0.01) return [point];
      return i === 0 && a.dy !== 0 ? [point,[point[0],next[1]]] : [point,[next[0],point[1]]];
    });
    return simplify(joined);
  });
}

function pointAlong(points,fraction) {
  const lengths = points.slice(1).map((point,i) => Math.hypot(point[0]-points[i][0],point[1]-points[i][1]));
  let remaining = lengths.reduce((sum,length) => sum+length,0)*fraction;
  for (let i = 0; i < lengths.length; i++) {
    if (remaining <= lengths[i]) {
      const t = lengths[i] ? remaining/lengths[i] : 0;
      return [points[i][0]+(points[i+1][0]-points[i][0])*t,points[i][1]+(points[i+1][1]-points[i][1])*t];
    }
    remaining -= lengths[i];
  }
  return points.at(-1);
}
function distanceToRoute(points,x,y) {
  let best = Infinity;
  for (let i = 1; i < points.length; i++) {
    const [ax,ay] = points[i-1], [bx,by] = points[i];
    const length = (bx-ax)**2 + (by-ay)**2;
    const t = length ? Math.max(0,Math.min(1,((x-ax)*(bx-ax)+(y-ay)*(by-ay))/length)) : 0;
    best = Math.min(best,Math.hypot(x-(ax+t*(bx-ax)),y-(ay+t*(by-ay))));
  }
  return best;
}
function nearestWire(routes,x,y,reach = 12) {
  let best = reach, index = null;
  routes.forEach((points,i) => {
    const distance = distanceToRoute(points,x,y);
    if (distance < best) { best = distance; index = i; }
  });
  return index;
}

export { assignWireColors, distanceToRoute, nearestWire, nextWireColor, pointAlong, routeWires, voltageColors, wireColorsFor, wireKey, wirePalette };
