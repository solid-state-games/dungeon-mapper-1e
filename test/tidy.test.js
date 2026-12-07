// node test/tidy.test.js [--check] : extracts the DOM-free Tidy block from index.html and checks each fix. Exits 0 on pass.
const fs = require('fs'), assert = require('assert'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../index.html'), 'utf8');
const m = src.match(/\/\/ <TIDY>[\s\S]*?\/\/ <\/TIDY>/);
assert(m, 'TIDY block not found');
const Tidy = new Function(m[0] + '\nreturn Tidy;')();

// Feet in, px out (2 px per ft), as the exporter writes them.
const R = (x, y, w, h) => ({ type: 'rect', x: x * 2, y: y * 2, w: w * 2, h: h * 2 });
const C = (pts, w = 10) => ({ type: 'corridor', points: pts.map(([x, y]) => ({ x: x * 2, y: y * 2 })), w: w * 2, wDiag: w * 1.6 });
const D = (type, x, y) => ({ type, x: x * 2, y: y * 2, ...(type === 'door' ? { dir: 'h' } : {}) });
// run Tidy on a level the way the app does (remove old marks, add new ones); returns the elements and the result
const apply = els => { const r = Tidy.run(els), gone = new Set(r.remove); return { els: els.filter(e => !gone.has(e)).concat(r.add), r }; };
const snap = els => JSON.stringify(els);
const twice = els => { const a = apply(els); const s1 = snap(a.els); const b = apply(a.els); assert.strictEqual(snap(b.els), s1, 'second Tidy changed the map'); return a; };

// 1. a door put on a grid corner snaps to mid-wall of a 10 ft opening, bar across the way (vertical bar for east-west travel)
{
    const { els } = twice([R(0, 40, 30, 40), C([[30, 60], [70, 60]]), R(70, 40, 30, 40), D('door', 30, 50)]);
    const d = els.find(e => e.type === 'door');
    assert.deepStrictEqual([d.x, d.y, d.dir], [60, 120, 'v'], 'door snapped');
    assert(!els.some(e => e.type === 'contour'), 'no wall lines in a 10 ft opening');
    assert(!els.some(e => e.type === 'text'), 'no width label on a 10 ft passage');
}
// 2. a door where a 30 ft passage meets a room gets wall lines either side of its 10 ft leaf, and a width label
{
    const { els, r } = twice([R(0, 0, 40, 40), C([[40, 20], [100, 20]], 30), D('door', 40, 20)]);
    const walls = els.filter(e => e.type === 'contour').map(e => e.points.map(p => [p.x, p.y]).sort()).sort();
    assert.deepStrictEqual(walls, [[[80, 10], [80, 30]], [[80, 50], [80, 70]]], 'door wall lines');
    assert(els.filter(e => e.type === 'contour').every(e => e.door_wall && e.w === 4 && e.mode === 'straight'));
    const t = els.filter(e => e.type === 'text');
    assert(t.length === 1 && t[0].text === "30'" && t[0].width_label && t[0].style === 'note', 'width label');
    assert.strictEqual(r.counts.walls, 2);
}
// 3. a trap on a diagonal passage is centred and turned 45 degrees; a door mid-diagonal turns across it; a straight trap gets no turn
{
    const { els } = twice([C([[20, 20], [100, 100]]), D('trap_door', 50, 55), D('door', 60, 62), C([[20, 120], [100, 120]]), D('secret_trap', 50, 123)]);
    const t = els.find(e => e.type === 'trap_door'), d = els.find(e => e.type === 'door'), s = els.find(e => e.type === 'secret_trap');
    assert.deepStrictEqual([t.x, t.y, t.rotation], [105, 105, 0.7854], 'diagonal trap');
    assert.deepStrictEqual([d.rotation, d.dir], [2.3562, 'h'], 'mid-diagonal door');
    assert(Math.abs(d.x - d.y) < 0.02, 'door on the centre line');
    assert.deepStrictEqual([s.x, s.y, s.rotation], [100, 240, undefined], 'straight trap centred, no turn');
}
// 4. a diagonal that ends short of a wall ends in a square 5 ft stub into it; a dead end is left alone
{
    const a = R(0, 0, 30, 30), b = R(70, 40, 30, 30);
    const { els } = twice([a, C([[30, 15], [40, 15], [70, 45]]), b]);
    assert.deepStrictEqual(els[1].points.slice(-2), [{ x: 140, y: 90 }, { x: 150, y: 90 }], 'square stub');
    const dead = apply([R(0, 0, 30, 30), C([[30, 15], [40, 15], [60, 35]])]).els[1];
    assert.deepStrictEqual(dead.points.at(-1), { x: 120, y: 70 }, 'dead end unchanged');
    // a passage ending on a poly room runs on half its width, once
    const poly = { type: 'poly', points: [[70, 0], [130, 0], [130, 50], [70, 50]].map(([x, y]) => ({ x: x * 2, y: y * 2 })) };
    const o = twice([R(0, 0, 30, 30), C([[30, 25], [70, 25]]), { ...poly, points: [[80, 0], [110, 0], [130, 25], [110, 50], [80, 50], [70, 25]].map(([x, y]) => ({ x: x * 2, y: y * 2 })) }]);
    assert.deepStrictEqual(o.els[1].points.at(-1), { x: 150, y: 50 }, 'runs on into a poly');
}
// 5. flags, and nothing moved: door with no wall, rooms 10 ft apart or crowded, a room cutting a passage's side, off-grid room
{
    const flags = els => { const before = snap(els); const r = Tidy.run(els); assert.strictEqual(snap(els), before, 'flag-only rules must not move anything'); return r.flags.map(f => f.rule); };
    assert(flags([R(0, 0, 30, 30), D('door', 100, 100)]).includes('door'), 'door with no wall');
    assert(flags([R(0, 0, 25, 30)]).includes('grid'), 'off-grid room');
    assert(!flags([R(0, 0, 30, 30)]).includes('grid'));
    assert(flags([C([[0, 10], [60, 10]]), C([[0, 20], [60, 20]]), C([[0, 10], [0, 20]])]).includes('rock'), 'passages 0 ft of rock apart');
    assert(!flags([C([[0, 10], [60, 10]]), C([[0, 30], [60, 30]]), C([[0, 10], [0, 30]])]).includes('rock'), '10 ft of rock is fine');
    assert(flags([C([[0, 0], [90, 90]]), R(6, 50, 40, 40)]).includes('cut'), 'room clipping a diagonal passage');
    assert(!flags([C([[0, 0], [50, 50]]), R(40, 40, 40, 40)]).includes('cut'), 'passage ending in a room is a junction');
    assert(!flags([R(0, 40, 30, 40), C([[30, 60], [70, 60]]), R(70, 40, 30, 40), { ...D('door', 30, 60), dir: 'v' }]).length, 'clean map: no flags');
    assert(Tidy.FLAGS.length >= 4);
}
// 6. a real exported level, if present: Tidy twice is stable
const orc = path.join(__dirname, '../../../1E-LAIRED/vol3/orc-1/map_l1.json');
if (fs.existsSync(orc)) {
    const d = JSON.parse(fs.readFileSync(orc, 'utf8')), els = d.dungeon.levels[0].layers.flatMap(l => l.elements);
    const a = twice(els);
    console.log('orc-1 l1:', JSON.stringify(a.r.counts), 'flags', a.r.flags.length);
}
console.log('tidy tests ok');
