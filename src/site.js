import * as THREE from 'three';
import { Builder, cbox, cyl } from './builder.js';
import { placer, pbox } from './floor.js';
import { FT, M, FH, FLOORS, SLAB } from './plan.js';
export const Y0 = 3.15, TOP = Y0 + FLOORS * FH, LOT = [-11.6, -16.2, 12.2, 19];
const inSlab = (x, z) => SLAB.some(([a, b, c, d]) => x > a && x < c && z > b && z < d);
export function outline() { // outer edges of the slab: [x0,z0,x1,z1,nx,nz] in metres
  const o = []; for (const [a, b, c, d] of SLAB) for (const [h, k, s, e, n] of [[1, b, a, c, -1], [1, d, a, c, 1], [0, a, b, d, -1], [0, c, b, d, 1]]) {
    const cuts = [s, e]; for (const r of SLAB) for (const v of h ? [r[0], r[2]] : [r[1], r[3]]) if (v > s && v < e) cuts.push(v); cuts.sort((p, q) => p - q);
    for (let i = 0; i + 1 < cuts.length; i++) { const m = (cuts[i] + cuts[i + 1]) / 2; if (cuts[i + 1] - cuts[i] < .01 || (h ? inSlab(m, k + n * .2) : inSlab(k + n * .2, m))) continue; o.push(h ? [...M(cuts[i], k), ...M(cuts[i + 1], k), 0, n] : [...M(k, cuts[i]), ...M(k, cuts[i + 1]), n, 0]); } }
  return o; }
const loft = (st, seg = 14, pw = .5) => { const p = [], u = [], ix = []; st.forEach(([z, b, t, w]) => { for (let i = 0; i <= seg; i++) { const a = i / seg * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = v => Math.sign(v) * Math.abs(v) ** pw; p.push(q(c) * w, (b + t) / 2 + q(s) * (t - b) / 2, z); u.push(i / seg, z); } });
  const n = seg + 1; for (let j = 0; j + 1 < st.length; j++) for (let i = 0; i < seg; i++) { const a = j * n + i, b = a + 1, c = a + n, d = c + 1; ix.push(a, b, c, b, d, c); } for (const [j, f] of [[0, 1], [st.length - 1, 0]]) for (let i = 1; i < seg - 1; i++) f ? ix.push(j * n, j * n + i + 1, j * n + i) : ix.push(j * n, j * n + i, j * n + i + 1);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
let CG; const carGeo = () => CG ||= {
  body: loft([[-1.98, .34, .6, .6], [-1.93, .25, .7, .76], [-1.7, .22, .78, .82], [-1.2, .2, .87, .85], [-.6, .2, .93, .86], [.4, .2, .95, .86], [1.3, .2, .97, .85], [1.75, .22, .97, .82], [1.95, .3, .93, .75], [2, .4, .82, .66]], 20, .42),
  glass: loft([[-1.05, .8, .9, .72], [-.42, .8, 1.38, .66], [.2, .8, 1.46, .66], [.95, .8, 1.44, .65], [1.5, .8, 1.3, .64], [1.85, .8, .95, .68]], 18, .38),
  roof: loft([[-.36, 1.36, 1.42, .55], [-.2, 1.38, 1.47, .6], [.4, 1.38, 1.51, .62], [1, 1.38, 1.49, .61], [1.45, 1.3, 1.36, .56]], 16, .5), wheel: new THREE.CylinderGeometry(.31, .31, .2, 22).rotateZ(Math.PI / 2), rim: new THREE.CylinderGeometry(.19, .19, .21, 14).rotateZ(Math.PI / 2) };
export function car(P, x, z, deg, col) { const g = carGeo(), o = P(x, z, deg); o.add(col, g.body).add('screen', g.glass).add(col, g.roof); for (const a of [-1, 1]) { for (const b of [-1.25, 1.27]) o.add('black', g.wheel, a * .76, .31, b).add('steel', g.rim, a * .77, .31, b); o.add('white', cbox(.3, .1, .06, .02), a * .52, .6, -1.93).add('terra', cbox(.2, .16, .06, .02), a * .56, .74, 1.95).add('black', cbox(.12, .09, .1, .03), a * .86, .92, -.55); } o.add('metal', cbox(1.1, .16, .05, .02), 0, .36, -1.95).add('white', cbox(.42, .1, .02, .004), 0, .4, -1.98).add('white', cbox(.42, .1, .02, .004), 0, .52, 2); o.block(1.8, 4.1); return o; }
export function scooter(P, x, z, deg, col) { const w = new THREE.TorusGeometry(.2, .055, 8, 20).rotateY(Math.PI / 2); P(x, z, deg).add('black', w, 0, .25, -.62).add('black', w, 0, .25, .55).add('steel', new THREE.CylinderGeometry(.1, .1, .06, 14).rotateZ(Math.PI / 2), 0, .25, .55).add(col, cbox(.34, .34, .75, .1), 0, .36, .42).add('black', cbox(.28, .1, .72, .04), 0, .7, .4).add(col, cbox(.4, .62, .1, .05), 0, .3, -.4, 0, 14).add(col, cbox(.34, .06, .5, .02), 0, .28, -.1).add('metal', cyl(.02, .02, .75, 8), 0, .3, -.6, 0, 18).add('black', cbox(.62, .04, .04, .015), 0, 1, -.38).add(col, cbox(.2, .16, .14, .05), 0, .9, -.42).block(.5, 1.5); }

export function buildSite(props) {
  const B = new Builder(9), R = new Builder(9), P = placer(B), Q = (x, z, d = 0, y = TOP) => placer(R)(x, z, d, y), [x0, z0, x1, z1] = LOT;
  // paving, planting beds and compound wall
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) { const w = (x1 - x0) / 2, d = (z1 - z0) / 3; B.quad('paver', [x0 + i * w, .02, z0 + (j + 1) * d], [w, 0, 0], [0, 0, -d]); }
  const bed = (a, b, c, d) => { B.box('stone', a, .02, b, c, .32, d); B.quad('grass', [a + .1, .33, d - .1], [c - a - .2, 0, 0], [0, 0, b - d + .2]); B.foot.push([a, b, c, d]); };
  const beds = [[x0 + .25, 14.6, -3.6, 18.6], [x0 + .25, -15.8, x0 + 1.5, 12], [10.6, -3, 11.9, 12.4], [-6, -15.9, 8, -14.7]]; beds.forEach(b => bed(...b));
  const wall = (a, b, c, d, h) => { B.box('ext', a, 0, b, c, h, d, 'xXzZ'); B.box('stone', a - .04, h, b - .04, c + .04, h + .08, d + .04); B.foot.push([a, b, c, d]); };
  wall(x0 - .15, z0 - .15, x0, z1, 1.7); wall(x1, z0 - .15, x1 + .15, z1, 1.7); wall(x0, z0 - .15, x1, z0, 1.7);
  const front = (a, b, m) => { B.box(m, a, 0, z1 - .12, b, m === 'stone' ? 1.45 : 1.15, z1 + .12); B.foot.push([a, z1 - .12, b, z1 + .12]); };
  front(x0 - .15, x0 + .9, 'stone'); front(x0 + .9, -4.2, 'ext'); front(-4.2, -3.3, 'stone'); front(1.2, 2.1, 'stone'); front(5.6, 6.5, 'stone'); front(6.5, x1 - .75, 'ext'); front(x1 - .75, x1 + .15, 'stone');
  for (const x of [-11.2, -3.75, 1.65, 6.05, 11.8]) P(x, z1 + .12).add('black', cbox(.1, .2, .08, .01), 0, .85, .04).add('light', cbox(.07, .006, .06, .002), 0, 1.055, .04).light(0, .8, .2, .22).light(0, 1.1, .2, .12);
  // sliding gates of timber slats (parked open)
  for (const [a, b] of [[-3.3, -2.5], [2.1, 2.7]]) { for (let i = 0; i < 6; i++) P((a + b) / 2, z1 - .28, 0, .14 + i * .19).add('walnut', cbox(b - a, .15, .03, .004)); for (const x of [a, b]) P(x, z1 - .28).add('metal', cbox(.05, 1.3, .06, .004)); }
  // stilt columns, slab over parking
  const col = (fx, fz) => { const [x, z] = M(fx, fz); B.box('stone', x - .18, .02, z - .26, x + .18, Y0 - .3, z + .26, 'xXzZ'); B.foot.push([x - .18, z - .26, x + .18, z + .26]); };
  for (const x of [1, 13.7, 24.4, 32.2]) for (const z of [1.2, 11, 21.6, 32.2, 42.4]) if (z < 42 || x < 30) col(x, z); for (const x of [1, 13.7, 24.4]) for (const z of [53, 63.3, 73, 87]) col(x, z); col(34.6, 87); col(44.7, 87); col(53.6, 67); col(52, 78); col(50, 87);
  for (const s of SLAB) { const [a, b] = M(s[0], s[1]), [c, d] = M(s[2], s[3]); B.quad('ceil', [a, Y0 - .3, b], [c - a, 0, 0], [0, 0, d - b]); }
  for (const [a, b, c, d, nx, nz] of outline()) { const h = .3, y = Y0 - h; nx ? B.quad('ext', nx > 0 ? [a, y, Math.max(b, d)] : [a, y, Math.min(b, d)], [0, 0, (nx > 0 ? -1 : 1) * Math.abs(d - b)], [0, h, 0]) : B.quad('ext', nz > 0 ? [Math.min(a, c), y, b] : [Math.max(a, c), y, b], [(nz > 0 ? 1 : -1) * Math.abs(c - a), 0, 0], [0, h, 0]); }
  // entrance lobby and lift core
  const box = (m, a, b, c, d, f = 'xXzZ') => { const [p, q] = M(a, b), [r, s] = M(c, d); B.box(m, p, .02, q, r, Y0 - .3, s, f); B.foot.push([p, q, r, s]); };
  box('paint', 41.8, 42.4, 53.2, 55.5); box('clad', 44.7, 55.5, 53, 76); box('paint', 34.2, 55.5, 34.8, 76);
  { const [a, z] = M(34.8, 76), [b] = M(44.7, 76), w = b - a, o = P((a + b) / 2, z), h = Y0 - .32; B.glass = [{ m: o.m.clone(), w, h, flat: 0 }]; for (let i = 0; i <= 4; i++) o.add('brass', cbox(.05, h, .08, .004), -w / 2 + i * w / 4, .02); o.add('brass', cbox(w, .05, .08, .004), 0, 2.2).add('brass', cbox(.03, .7, .03, .006), -.08, .9, .06).add('brass', cbox(.03, .7, .03, .006), .08, .9, .06); B.foot.push([a, z - .1, b, z + .1]);
    P(...M(39.8, 60)).add('walnut', cbox(1.7, 1.05, .5, .01), 0, .02).add('granite', cbox(1.8, .04, .6, .008), 0, 1.07); for (const zz of [60, 66, 72]) B.lights.push([M(39.8, 0)[0], 2.6, M(0, zz)[1], 1.1, 1, .82, .6]);
    B.quad('tile', [a, .035, z], [w, 0, 0], [0, 0, M(0, 55.5)[1] - z]); }
  for (const [x, z] of [[7, 6], [7, 27], [7, 48], [7, 68], [7, 82], [19, 6], [19, 27], [19, 48], [19, 68], [19, 82], [29, 16], [29, 62], [30, 82], [40, 82], [48, 80], [30, 36]]) { const [a, b] = M(x, z); P(a, b).add('light', cbox(1, .03, .08, .005), 0, Y0 - .34); B.lights.push([a, Y0 - .5, b, .8, 1, .86, .68]); }
  // vehicles, planting
  car(P, ...M(7, 82), 180, 'white'); car(P, ...M(19, 80), 180, 'steel'); car(P, ...M(7, 62), 180, 'navy'); car(P, ...M(19, 58), 0, 'white'); car(P, ...M(7, 30), 180, 'terra'); car(P, ...M(18.6, 32), 0, 'steel'); car(P, ...M(7, 10), 180, 'white'); car(P, ...M(28.6, 12), 0, 'metal');
  [['black', 27.6], ['blue', 29.6], ['terra', 31.6], ['steel', 33.4]].forEach(([c, x], i) => scooter(P, ...M(x, 80), 176 + i * 3, c));
  const trees = [['treeA', -7, 16.6, 0, 1], ['treeB', -10.9, 8, 1, .85], ['treeB', -10.9, -2, 2.2, .9], ['treeA', -10.8, -11, 4, .9], ['treeB', 11.3, 8, 3, .8], ['treeA', 11.3, 1, 5, .72], ['treeB', 1, -15.3, 1.4, .8]];
  const shrubs = []; const rn = (() => { let s = 5; return () => (s = s * 16807 % 2147483647) / 2147483647; })();
  for (const [a, b, c, d] of beds) { const n = Math.round((c - a) * (d - b) * .55 + (c - a + d - b) * .35); for (let i = 0; i < n; i++) shrubs.push([a + .35 + rn() * Math.max(.05, c - a - .7), b + .35 + rn() * Math.max(.05, d - b - .7), rn() * 6, .45 + rn() * .45]); }
  // terrace
  for (const s of SLAB) { const [a, b] = M(s[0], s[1]), [c, d] = M(s[2], s[3]); R.quad('terrace', [a, TOP + .01, d], [c - a, 0, 0], [0, 0, b - d]); }
  for (const [a, b, c, d, nx, nz] of outline()) { const t = .13, [p, q, r, s] = nx ? [a - (nx > 0 ? t : 0), Math.min(b, d), a + (nx > 0 ? 0 : t), Math.max(b, d)] : [Math.min(a, c), b - (nz > 0 ? t : 0), Math.max(a, c), b + (nz > 0 ? 0 : t)]; R.box('ext', p, TOP, q, r, TOP + 1.05, s, 'xXzZ'); R.box('stone', p - .03, TOP + 1.05, q - .03, r + .03, TOP + 1.11, s + .03); }
  { const [a, b] = M(42, 42.6), [c, d] = M(53, 55.3); R.box('ext', a, TOP, b, c, TOP + 2.7, d, 'xXzZ'); R.box('extDark', a - .25, TOP + 2.7, b - .25, c + .25, TOP + 2.85, d + .25); Q((a + c) / 2 - 1, d + .01).add('door', cbox(.95, 2.1, .05, .005)); }
  for (let i = 0; i < 10; i++) { const [a, b] = M(4 + (i % 5) * 5.2, 26 + (i > 4 ? 5.4 : 0)); Q(a, b).add('conc', cbox(1.2, .4, 1.2, .01)).add('white', cyl(.52, .52, 1.05, 24), 0, .4).add('white', cyl(.2, .5, .16, 24), 0, 1.45).add('steel', cyl(.2, .2, .06, 18), 0, 1.6); }
  const occ = []; for (const s of SLAB) { const [a, b] = M(s[0], s[1]), [c, d] = M(s[2], s[3]), t = new Builder(1); t.box('ext', a, Y0, b, c, TOP - .02, d, 'xXzZ'); occ.push(...t.tris({ ext: '#d8cdb9' }, {})); }
  return { B, R, occ, trees, shrubs };
}
