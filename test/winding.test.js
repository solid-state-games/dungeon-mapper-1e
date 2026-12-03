// node test/winding.test.js : extracts windPolyPositive from index.html and checks it.
const fs = require('fs'), assert = require('assert');
const src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
const m = src.match(/function windPolyPositive[\s\S]*?\n    }\n/);
assert(m, 'windPolyPositive not found');
const wind = new Function(m[0] + 'return windPolyPositive;')();
const cw = [{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10}]; // positive shoelace, y down
const mk = p => ({ type: 'poly', points: p.map(q => ({...q})) });
let e = mk([...cw].reverse()); wind(e); assert.deepStrictEqual(e.points.slice().sort((a,b)=>a.x-b.x||a.y-b.y), cw.slice().sort((a,b)=>a.x-b.x||a.y-b.y));
let a = 0; for (let i = 0; i < 4; i++) { const q = e.points[(i+1)%4]; a += e.points[i].x*q.y - q.x*e.points[i].y; } assert(a > 0, 'anticlockwise -> clockwise');
e = mk(cw); wind(e); assert.deepStrictEqual(e.points, cw);
e = mk(cw.slice(0, 2)); wind(e); assert.deepStrictEqual(e.points, cw.slice(0, 2));


// corridorOutline: straight -> diagonal -> straight, STR 20, DIAG 20/sqrt2
const mo = src.match(/function corridorOutline[\s\S]*?\n    }\n(?=    \/\/ --- Cave shapes)/);
assert(mo, 'corridorOutline not found');
const outline = new Function(mo[0] + 'return corridorOutline;')();
const W = 20, WD = W / Math.SQRT2;
const L = [{x:0,y:0},{x:100,y:0},{x:160,y:60},{x:260,y:60}];
const o = outline(L, W, WD);
const area = p => { let s = 0; for (let i = 0; i < p.length; i++) { const q = p[(i+1)%p.length]; s += p[i].x*q.y - q.x*p[i].y; } return s; };
assert(area(o) > 0, 'outline clockwise (positive shoelace)');
assert.strictEqual(o.length, 8, 'one mitre point per joint per side + 4 ends');
// a wall point at the first joint lies on both the straight wall (|y|=10) and the diagonal wall (distance WD/2 from the diagonal line)
const dist = (p, a, b) => Math.abs((b.x-a.x)*(a.y-p.y) - (a.x-p.x)*(b.y-a.y)) / Math.hypot(b.x-a.x, b.y-a.y);
const hits = o.filter(p => Math.abs(Math.abs(p.y) - W/2) < 1e-9 && Math.abs(dist(p, L[1], L[2]) - WD/2) < 1e-9);
assert.strictEqual(hits.length, 2, 'both walls meet in a single point (one per side)');
// straight/diag horizontal span equal: diagonal walls pass through the same x offsets as straight width
assert(Math.abs(WD * Math.SQRT2 - W) < 1e-9);
assert.deepStrictEqual(outline([L[0]], W, WD), [], '<2 points: nothing');


// getProjectedPoint: diagonals land on exact 45 degrees, on the sub-grid
const mp = src.match(/function getProjectedPoint[\s\S]*?\n    }\n/);
const gp = new Function('const SUB_GRID = 10; function snap(v) { return Math.round(v / SUB_GRID) * SUB_GRID; }' + mp[0] + 'return getProjectedPoint;')();
const start = { x: 200, y: 200 };
for (let i = 0; i < 2000; i++) {
    const t = { x: Math.round(Math.random() * 600 - 100), y: Math.round(Math.random() * 600 - 100) };
    const p = gp(start, t, true), dx = p.x - start.x, dy = p.y - start.y;
    assert(dx % 10 === 0 && dy % 10 === 0, 'on sub-grid');
    assert(dx === 0 || dy === 0 || Math.abs(dx) === Math.abs(dy), 'axis or exact 45: ' + JSON.stringify([t, p]));
}
assert.deepStrictEqual(gp({x:400,y:200}, {x:480,y:330}, true), {x:510,y:310}); // equal dx, dy (QA case; x,y snapped separately gave 45-off)
// parseFt: decimals kept, junk falls back
const pf = new Function(src.match(/function parseFt[^\n]*/)[0] + 'return parseFt;')();
assert.strictEqual(pf('7.05', 10), 7.05); assert.strictEqual(pf('7.', 10), 7); assert.strictEqual(pf('', 10), 10); assert.strictEqual(pf('-3', 10), 10);
// ftToPx: rooms/lines stay integer (10.5 -> 10 ft = 20 px, on grid); corridors keep decimals
const fp = new Function('const CELL_SIZE = 20;' + src.match(/function parseFt[^\n]*/)[0] + src.match(/function ftToPx[\s\S]*?\n    }\n/)[0] + 'return ftToPx;')();
assert.strictEqual(fp('10.5', 10), 20); assert.strictEqual(fp('10.5', 10, true), 21);


// Cave shapes (seeded, deterministic, clockwise, inside their box / footprint)
const cb = src.slice(src.indexOf('function caveRng'), src.indexOf('function addCorridorToPath'));
const cave = new Function(cb + 'return { cavePolygon, caveTunnelOutline, caveRoomBox };')();
const A = cave.cavePolygon(100, 50, 200, 120, 42), B = cave.cavePolygon(100, 50, 200, 120, 42), C = cave.cavePolygon(100, 50, 200, 120, 43);
assert.deepStrictEqual(A, B, 'same seed, same outline'); assert.notDeepStrictEqual(A, C, 'new seed, new outline');
for (let sd = 1; sd <= 200; sd++) {
    const w = 40 + (sd * 7) % 300, h = 40 + (sd * 13) % 200, p = cave.cavePolygon(10, 20, w, h, sd);
    assert(p.length >= 3 && area(p) > 0, 'cave clockwise');
    assert(p.every(q => q.x >= 10 - 2.5 && q.x <= 10 + w + 2.5 && q.y >= 20 - 2.5 && q.y <= 20 + h + 2.5), 'cave inside its box (+snap)');
}
const tp = [{x:0,y:0},{x:200,y:0},{x:260,y:60},{x:400,y:60}], tw = 20, td = tw / Math.SQRT2;
const T = cave.caveTunnelOutline(tp, tw, td, 7);
assert.deepStrictEqual(T, cave.caveTunnelOutline(tp, tw, td, 7)); assert(area(T) > 0, 'tunnel clockwise');
const segDist = (p, a, b) => { const l2 = (b.x-a.x)**2 + (b.y-a.y)**2, t = Math.max(0, Math.min(1, ((p.x-a.x)*(b.x-a.x) + (p.y-a.y)*(b.y-a.y)) / l2)); return Math.hypot(p.x - a.x - t*(b.x-a.x), p.y - a.y - t*(b.y-a.y)); };
assert(T.every(p => Math.min(...[0,1,2].map(i => segDist(p, tp[i], tp[i+1]))) <= tw / 2 + 5), 'tunnel inside footprint (+snap)');
// a cave room is recognised until a point is edited; moving keeps it
const room = { type: 'poly', points: cave.cavePolygon(100, 50, 200, 120, 9), cave: { x: 100, y: 50, w: 200, h: 120, seed: 9 } };
assert.deepStrictEqual(cave.caveRoomBox(room), { x: 100, y: 50 });
room.points = room.points.map(q => ({ x: q.x + 30, y: q.y - 10 })); assert.deepStrictEqual(cave.caveRoomBox(room), { x: 130, y: 40 });
room.points[2].x += 5; assert.strictEqual(cave.caveRoomBox(room), null, 'point-edit drops cave');

// into_caves: end near a cave box (+20 px) runs to the box centre; far ends untouched
const ic = new Function(src.match(/function intoCaves[\s\S]*?\n    }\n/)[0] + 'return intoCaves;')();
const bx = [{ x: 100, y: 100, w: 200, h: 100 }];
assert.deepStrictEqual(ic([{x:300,y:150},{x:500,y:150}], bx), [{x:200,y:150},{x:300,y:150},{x:500,y:150}]);
assert.deepStrictEqual(ic([{x:400,y:400},{x:500,y:400}], bx), [{x:400,y:400},{x:500,y:400}]);

const cbx = new Function('getActiveLevel', 'caveRoomBox', src.match(/function caveBoxes[\s\S]*?\n    }\n/)[0] + 'return caveBoxes;')(() => ({ layers: [{ elements: [
    { type: 'poly', points: [{x:0,y:0},{x:50,y:0},{x:0,y:50}] }, { type: 'poly', points: cave.cavePolygon(100, 100, 200, 100, 3), cave: { ...bx[0], seed: 3 } }] }] }), cave.caveRoomBox);
assert.deepStrictEqual(cbx(), bx, 'plain poly gives no cave box, so corridors ending near it are left alone');

// move then join: a moved cave room's box follows its points, so a tunnel joins the NEW centre
const mv = { type: 'poly', points: cave.cavePolygon(100, 50, 200, 120, 9).map(q => ({ x: q.x + 300, y: q.y + 40 })), cave: { x: 100, y: 50, w: 200, h: 120, seed: 9 } };
const mb = new Function('getActiveLevel', 'caveRoomBox', src.match(/function caveBoxes[\s\S]*?\n    }\n/)[0] + 'return caveBoxes;')(() => ({ layers: [{ elements: [mv] }] }), cave.caveRoomBox)();
assert.deepStrictEqual(mb, [{ x: 400, y: 90, w: 200, h: 120 }]);
assert.deepStrictEqual(ic([{x:600,y:150},{x:800,y:150}], mb)[0], { x: 500, y: 150 }, 'joins the moved centre');
console.log('winding ok');
