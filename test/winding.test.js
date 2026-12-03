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
const mo = src.match(/function corridorOutline[\s\S]*?\n    }\n(?=    function addCorridorToPath)/);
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
console.log('winding ok');
