import * as THREE from 'three';
import { Builder, cbox, cyl, grid } from './builder.js';
import { FT, M, FH, CLEAR, WALLS, ROOMS, RAILS, SLAB, roomAt, FLATS } from './plan.js';
const D = Math.PI / 180, slim = {};
export const pbox = (w, h, d) => slim[[w, h, d]] ||= new THREE.BoxGeometry(w, h, d).translate(0, h / 2, 0);
const T = (x, y, z, ry = 0, rx = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), new THREE.Vector3(s, s, s));
export const placer = B => (x, z, deg = 0, y = 0) => { const m = T(x, y, z, deg * D); return { m,
  add(mat, g, x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, s = 1) { B.mesh(mat, g, m.clone().multiply(T(x, y, z, ry * D, rx * D, rz * D, s))); return this; },
  block(w, d, x = 0, z = 0) { const c = [[-w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [w / 2, -d / 2]].map(([a, b]) => new THREE.Vector3(x + a, 0, z + b).applyMatrix4(m)); B.foot.push([Math.min(...c.map(v => v.x)), Math.min(...c.map(v => v.z)), Math.max(...c.map(v => v.x)), Math.max(...c.map(v => v.z))]); return this; },
  light(x, y, z, p, c) { const v = new THREE.Vector3(x, y, z).applyMatrix4(m); B.lights.push([v.x, v.y, v.z, p, ...(c || [1, .8, .56])]); return this; } }; };
const cloth = (() => { const c = {}; return (w, l, h, seed, foot = 1) => c[[w, l, h, seed, foot]] ||= (() => { // softly rumpled duvet
  const g = new THREE.PlaneGeometry(1, 1, 22, 26).rotateX(-Math.PI / 2), p = g.attributes.position, u = g.attributes.uv; for (let i = 0; i < p.count; i++) { let x = p.getX(i) * 2, z = p.getZ(i) * 2; const n = Math.sin(x * 5 + seed + z * 3) * Math.sin(z * 7 - seed) * .5 + Math.sin(x * 11 + z * 9 + seed) * .25, e = Math.max(0, Math.abs(x) - .9) * 10, f = Math.max(0, z - .92) * 12.5 * foot, dr = Math.min(1, Math.max(e, f)); p.setXYZ(i, x * w / 2 * (1 + .012 * dr), h * (1 - dr * dr) + .012 + n * .013 * (1 - dr) + .05 * (1 - Math.abs(x)) * (1 - dr), z * l / 2); u.setXY(i, x * w * 2, z * l * 2); } g.computeVertexNormals(); return g; })(); })();
const pillow = (w, d, h) => slim['p' + [w, d, h]] ||= (() => { const g = new THREE.SphereGeometry(1, 16, 10), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const q = v => Math.sign(v) * Math.abs(v) ** .45; const x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, q(x) * w / 2, y * h / 2 * (1 - .25 * (Math.abs(q(x)) ** 6 + Math.abs(q(z)) ** 6) / 2) + h / 2, q(z) * d / 2); } g.computeVertexNormals(); return g; })();
const drape = (w, h) => slim['d' + [w, h]] ||= (() => { const g = new THREE.PlaneGeometry(w, h, Math.ceil(w * 34), 1).translate(0, h / 2, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 46) * .028 + Math.sin(p.getX(i) * 19) * .012); g.computeVertexNormals(); return g; })();
const wallMat = (r, right) => !r || r.type === 'shaft' ? 'ext' : r.type === 'balcony' ? (r.flat === 1 ? 'clad' : 'ext') : r.type === 'bath' ? 'btile' : 'paint';
const HEAD = { d: 2.1, e: 2.15, s: 2.25, w: 2.2, v: 2.2, l: 2.15 }, SILL = { w: .75, v: 1.55 };

export function buildFloor(props) {
  const B = new Builder(), L = new Builder(12), P = placer(B), G = []; B.glass = G;
  // ---- walls
  for (const w of WALLS) {
    const c = w.c, pt = (s, o) => w.h ? [s, c + o] : [c + o, s], t = w.t * FT / 2, oc = w.h ? M(0, c)[1] : M(c, 0)[0], S = s => w.h ? M(s, 0)[0] : M(0, s)[1];
    const ext = (s, d) => w.t < .5 || roomAt(...pt(s + d * .3, .5)) || roomAt(...pt(s + d * .3, -.5)) ? .2 : .36, A = w.a - ext(w.a, -1), Z = w.b + ext(w.b, 1);
    const cuts = new Set(); for (const { rect: q } of ROOMS) for (const v of w.h ? [q[0], q[2]] : [q[1], q[3]]) if (v > A && v < Z) cuts.add(v);
    const face = (a, b, y0, y1) => { if (b - a < .01) return; const cs = [a, ...[...cuts].filter(v => v > a + .05 && v < b - .05).sort((p, q) => p - q), b];
      for (let i = 0; i + 1 < cs.length; i++) for (const s of [-1, 1]) { const mat = wallMat(roomAt(...pt((cs[i] + cs[i + 1]) / 2, s * .5))), p0 = S(cs[i]), p1 = S(cs[i + 1]); w.h ? B.box(mat, p0, y0, oc - t, p1, y1, oc + t, s > 0 ? 'Z' : 'z') : B.box(mat, oc - t, y0, p0, oc + t, y1, p1, s > 0 ? 'X' : 'x'); } };
    const bx = (mat, a, b, y0, y1, f) => { const m = { l: w.h ? 'x' : 'z', r: w.h ? 'X' : 'Z', t: 'Y', b: 'y' }; w.h ? B.box(mat, S(a), y0, oc - t, S(b), y1, oc + t, [...f].map(k => m[k]).join('')) : B.box(mat, oc - t, y0, S(a), oc + t, y1, S(b), [...f].map(k => m[k]).join('')); };
    const foot = (a, b) => B.foot.push(w.h ? [S(a), oc - t, S(b), oc + t] : [oc - t, S(a), oc + t, S(b)]);
    let at = A; for (const [f, e, k] of [...w.op, [Z, Z]]) {
      face(at, f, 0, CLEAR); bx('ext', at, f, 0, CLEAR, (at === A ? 'l' : '') + (k ? '' : 'r')); foot(at, f); at = e; if (!k) break;
      const hd = HEAD[k], sl = SILL[k] || 0, W = (e - f) * FT, mid = (f + e) / 2, a = roomAt(...pt(mid, .6)), b = roomAt(...pt(mid, -.6)), pr = r => !r || r.type === 'shaft' ? 0 : { bed: 6, bath: 5, kitchen: 3, living: 4, hall: 3, balcony: 1, common: 1, stair: 1 }[r.type];
      face(f, e, hd, CLEAR); if (sl) face(f, e, 0, sl);
      const rv = 'paint'; bx(rv, f, e, hd, CLEAR, 'b'); if (sl) bx('granite', f, e, 0, sl, 't'); if (w.h) { B.quad(rv, [S(f), sl, oc + t], [0, 0, -2 * t], [0, hd - sl, 0]); B.quad(rv, [S(e), sl, oc - t], [0, 0, 2 * t], [0, hd - sl, 0]); } else { B.quad(rv, [oc - t, sl, S(f)], [2 * t, 0, 0], [0, hd - sl, 0]); B.quad(rv, [oc + t, sl, S(e)], [-2 * t, 0, 0], [0, hd - sl, 0]); }
      const side = pr(a) >= pr(b) ? 1 : -1, rin = side > 0 ? a : b, out = side > 0 ? b : a, [px, pz] = M(...pt(mid, 0)), rot = w.h ? (side > 0 ? 0 : 180) : (side > 0 ? 90 : -90), o = P(px, pz, rot); // local +z faces the room
      const h = hd - sl; if (k !== 'd') foot(f, k === 's' ? mid - .1 : e);
      if (k === 'w' || k === 'v' || k === 's') {
        const n = k === 'v' ? 1 : k === 's' ? 2 : Math.max(2, Math.round(W / .75)), fr = .045; o.add('metal', cbox(W, fr, .07, .004), 0, hd - fr, 0).add('metal', cbox(W, k === 's' ? .02 : fr, .07, .004), 0, sl, 0).add('metal', cbox(fr, h, .07, .004), -W / 2 + fr / 2, sl).add('metal', cbox(fr, h, .07, .004), W / 2 - fr / 2, sl);
        for (let i = 1; i < n; i++) o.add('metal', cbox(fr, h, .05, .004), -W / 2 + i * W / n, sl); if (k === 'w' && h > 1.3) o.add('metal', cbox(W, .035, .05, .004), 0, sl + .38);
        const flip = (w.h ? side < 0 : side > 0); if (k === 's') { const lo = flip ? 1 : -1; G.push({ m: o.m.clone().multiply(T(lo * W / 4, sl, .012)), w: W / 2, h, flat: rin.flat }); o.add('metal', cbox(.04, h, .04, .004), lo * .02, sl, .03); } else G.push({ m: o.m.clone().multiply(T(0, sl, 0)), w: W, h, flat: rin?.flat || 0 });
        if (rin && ['bed', 'living'].includes(rin.type) && k !== 'v') { const cw = Math.min(.5, W * .26), y = .03; for (const s of [-1, 1]) o.add('curtain', drape(+cw.toFixed(2), 2.36), s * (W / 2 - cw / 2 + .13), y, .2); o.add('brass', cyl(.012, .012, W + .5, 8), W / 2 + .25, 2.4, .2, 0, 0, 90); }
        if (!out && k !== 's') { o.add('ext', cbox(W + .3, .07, .5, .01), 0, hd + .06, -.36); }
      } else if (k === 'd') {
        const room = rin.rect, lo = w.h ? room[0] : room[1], hi = w.h ? room[2] : room[3], nearA = f - lo < hi - e, sgn = (w.h ? 1 : -1) * side * (nearA ? -1 : 1); // hinge beside the nearest wall
        o.add('door', cbox(.05, hd, .16, .004), -W / 2 + .025).add('door', cbox(.05, hd, .16, .004), W / 2 - .025).add('door', cbox(W, .05, .16, .004), 0, hd - .05);
        const q = o.m.clone().multiply(T(sgn * (W / 2 - .06), 0, .07, sgn > 0 ? 88 * D : -88 * D)), lf = P(0, 0); lf.m.copy(q); const lw = W - .11; lf.add('door', cbox(lw, hd - .07, .038, .004), -sgn * lw / 2, .01); for (const s of [-1, 1]) lf.add('steel', cyl(.011, .011, .12, 6), -sgn * (lw - .02), 1.02, s * .05, 0, 0, sgn * 90);
      } else if (k === 'e') o.add('walnut', cbox(W - .06, hd - .04, .05, .006)).add('walnut', cbox(.06, hd, .26, .004), -W / 2 + .03).add('walnut', cbox(.06, hd, .26, .004), W / 2 - .03).add('walnut', cbox(W, .06, .26, .004), 0, hd - .06).add('brass', cyl(.014, .014, .4, 8), W * .34, .9, .06).add('brass', cyl(.014, .014, .4, 8), W * .34, .9, -.06).add('brass', cbox(.22, .1, .01, .003), 0, 1.65, -.032);
      else o.add('steel', cbox(W, hd, .04, .004)).add('black', cbox(.012, hd, .05, .002)).add('black', cbox(.12, .24, .03, .004), -W / 2 - .2, 1.1, .11);
    }
    bx('cap', A, Z, 0, CLEAR, 't');
  }
  // ---- floors, ceilings, slab edge
  const FL = { living: 'tile', hall: 'tile', kitchen: 'tile', bed: 'wood', bath: 'bdark', balcony: 'deck', common: 'tile', stair: 'granite', shaft: 'cap' };
  for (const q of ROOMS) { const [a, b] = M(q.rect[0], q.rect[1]), [c, d] = M(q.rect[2], q.rect[3]); if (q.type !== 'stair') B.quad(FL[q.type], [a, 0, d], [c - a, 0, 0], [0, 0, b - d]); if (!['shaft', 'stair'].includes(q.type)) L.quad(q.type === 'balcony' ? 'soffit' : 'ceil', [a, CLEAR - .001, b], [c - a, 0, 0], [0, 0, d - b]); }
  for (const s of SLAB) { const [a, b] = M(s[0], s[1]), [c, d] = M(s[2], s[3]); L.box('ext', a, CLEAR, b, c, FH, d, 'xXzZ'); }
  // ---- balcony railings and trims
  for (const [x0, z0, x1, z1] of RAILS) {
    const [a, b] = M(x0, z0), [c, d] = M(x1, z1), len = Math.hypot(c - a, d - b), o = P((a + c) / 2, (b + d) / 2, x0 === x1 ? 90 : 0), common = x0 === 33; const n = Math.round(len / .115);
    B.foot.push([Math.min(a, c) - .06, Math.min(b, d) - .06, Math.max(a, c) + .06, Math.max(b, d) + .06]);
    if (common) { const [e, f] = [Math.min(a, c), Math.min(b, d)]; B.box('ext', e - (x0 === x1 ? .06 : 0), 0, f - (x0 === x1 ? 0 : .06), Math.max(a, c) + (x0 === x1 ? .06 : 0), .95, Math.max(b, d) + (x0 === x1 ? 0 : .06), 'xXzZ'); o.add('granite', cbox(len, .03, .18, .005), 0, .95); continue; }
    for (let i = 0; i <= n; i++) o.add('metal', pbox(.014, .9, .014), -len / 2 + i * len / n, .1); o.add('metal', cbox(len + .05, .045, .06, .008), 0, 1).add('metal', cbox(len, .03, .03, .004), 0, .1);
    o.add('walnut', cbox(len + .24, .13, .06, .006), 0, -.04, x0 === x1 && x0 < 1 ? -.13 : .13).add('extDark', cbox(len + .22, .13, .05, .006), 0, -.17, x0 === x1 && x0 < 1 ? -.12 : .12);
  }
  // ---- front elevation: fins, louvres and the corner screen
  const zf = M(0, 88.2)[1]; for (const x of [.1, 7.25, 13.7, 28.2, 34.6]) P(M(x, 0)[0], zf + .16).add('ext', cbox(x === .1 ? .2 : .16, FH, .5, .01));
  for (const [x0, x1, mat] of [[28.6, 34.2, 'extDark'], [8.9, 12.2, 'walnut']]) { const [a] = M(x0, 0), [b] = M(x1, 0); for (let i = 0; i < 26; i++) P((a + b) / 2, zf + .17, 0, .07 + i * .114).add(mat, pbox(b - a, .06, .05)); for (const x of [a, b]) P(x, zf + .15).add('extDark', cbox(.05, FH, .1, .004)); }
  { const [a] = M(44.9, 0), [b] = M(47.6, 0); for (let i = 0; i < 8; i++) P(a + i * (b - a) / 7, zf + .07).add('walnut', cbox(.045, CLEAR, .11, .005)); }
  // ---- lights
  const lamp = (x, z, p, y = CLEAR - .06) => { B.lights.push([x, y - .06, z, p, 1, .82, .6]); placer(L)(x, z).add('light', cyl(.09, .09, .035, 18), 0, CLEAR - .036); };
  for (const q of ROOMS) { if (['shaft', 'stair'].includes(q.type)) continue; const [a, b] = M(q.rect[0], q.rect[1]), [c, d] = M(q.rect[2], q.rect[3]), w = c - a, h = d - b, X = (a + c) / 2, Z = (b + d) / 2; if (q.type === 'balcony') { (w > h ? [.28, .72] : [.3, .7]).forEach(k => lamp(w > h ? a + w * k : X, w > h ? Z : b + h * k, .32)); } else if (w * h > 13) for (const i of [.22, .78]) for (const j of [.25, .75]) lamp(a + w * i, b + h * j, .62); else if (w * h > 7) for (const i of [.25, .75]) lamp(w > h ? a + w * i : X, w > h ? Z : b + h * i, .85); else lamp(X, Z, w * h > 3 ? .75 : .55); }
  // ---- furniture kit
  const P0 = P; const K = (P => ({
    bed(x, z, r, col = 'blue', w = 1.55, l = 1.95) { const o = P(...M(x, z), r).block(w + .1, l + .08, 0, l / 2 + .05), hb = col === 'blue' ? 'cream' : 'walnut';
      o.add(hb, cbox(w + 1.05, 1.05, .05, .012), 0, .1, .02); for (let i = 0; i < 6; i++) o.add('linen', cbox(w / 6 - .01, .5, .07, .03), -w / 2 + (i + .5) * w / 6, .55, .07);
      o.add('walnut', cbox(w + .06, .24, l, .015), 0, .06, l / 2 + .08).add('white', cbox(w, .2, l - .03, .05), 0, .29, l / 2 + .08).add('linen', cloth(w + .1, l * .74, .3, x), 0, .235, l * .63 + .12).add(col, cloth(w + .15, .52, .26, x, 0), 0, .295, l * .8 + .06);
      for (const s of [-1, 1]) { o.add('linen', pillow(.62, .4, .17), s * w * .245, .46, .34, 0, -14).add(col, pillow(.4, .3, .15), s * w * .2, .52, .52, s * 6, -28); const nx = s * (w / 2 + .29); o.add('walnut', cbox(.44, .38, .36, .01), nx, .1, .22).add('brass', cyl(.008, .008, .06, 6), nx, .28, .41, 0, 90).add('brass', cyl(.05, .06, .02, 12), nx, .48, .2).add('brass', cyl(.008, .008, .2, 6), nx, .5, .2).add('lamp', cyl(.075, .11, .17, 16), nx, .66, .2).block(.44, .36, nx, .22).light(nx, .9, .24, .16); }
      o.add('rug', cbox(w + .9, .015, 1.5, .005), 0, .001, l - .1).add('rug', grid(w + .88, 1.48, 14, 10), 0, .018, l - .1); return o; },
    ward(x, z, r, w = 1.75) { const o = P(...M(x, z), r).block(w, .56, 0, .28); o.add('cream', cbox(w, 2.3, .54, .006), 0, 0, .27); const n = Math.round(w / .5); for (let i = 0; i < n; i++) o.add(i % 3 === 1 ? 'walnut' : 'cream', cbox(w / n - .008, 2.2, .02, .004), -w / 2 + (i + .5) * w / n, .07, .55).add('brass', cbox(.012, .3, .02, .004), -w / 2 + (i + .5) * w / n + (i % 2 ? -1 : 1) * (w / n / 2 - .05), 1, .57); return o; },
    tv(x, z, r, w = 1.7) { const o = P(...M(x, z), r).block(w, .36, 0, .18); o.add('walnut', cbox(w, .34, .36, .008), 0, .16, .19).add('cream', cbox(w + .2, 1.55, .03, .004), 0, .85, .02); for (let i = 0; i < 7; i++) o.add('walnut', cbox(.03, 1.55, .03, .004), w / 2 + .02 - i * .055, .85, .045); o.add('screen', cbox(Math.min(1.25, w * .74), Math.min(.71, w * .42), .035, .006), -.14, 1.05, .07).add('pot', cyl(.05, .035, .2, 14), w * .36, .5, .2).add('gold', cbox(.24, .05, .17, .006), -w * .33, .5, .2, 12).add('white', cbox(.21, .04, .15, .006), -w * .33, .55, .2, -8); return o; },
    sofa(x, z, r, col = 'sofa', s = .98) { const o = P(...M(x, z), r).block(2.1, .85, 0, .45); o.add(col, props.sofa, .02, 0, .56, 0, 0, 0, s).add('black', props.sofaLeg, .02, 0, .56, 0, 0, 0, s).add('gold', pillow(.42, .4, .15), -.68, .44, .42, 14, -68).add('blue', pillow(.42, .4, .15), .7, .44, .42, -12, -68).add('linen', pillow(.38, .36, .14), .38, .43, .45, -6, -64); return o; },
    arm(x, z, r, col = 'blue') { return P(...M(x, z), r).block(.7, .6).add(col, props.chair, 0, 0, 0, 0, 0, 0, 1.12).add('walnut', props.chairLeg, 0, 0, 0, 0, 0, 0, 1.12); },
    table(x, z) { const o = P(...M(x, z)).block(.9, .55); o.add('walnut', cyl(.46, .46, .03, 32), 0, .36).add('walnut', cyl(.44, .3, .02, 32), 0, .34).add('brass', cyl(.05, .2, .33, 20), 0, .01).add('gold', cbox(.26, .03, .19, .005), .1, .39, .06, 20).add('white', cbox(.22, .025, .16, .005), .1, .42, .06, 8).add('ceramic', cyl(.05, .03, .06, 14), -.16, .39, -.08); return o; },
    rug(x, z, w, d, c = 'rug') { P(...M(x, z)).add(c, cbox(w, .014, d, .005), 0, .001).add(c, grid(w - .02, d - .02, 16, 16), 0, .017); },
    dine(x, z, r) { const o = P(...M(x, z), r).block(1.3, 1.4); o.add('walnut', cbox(1.25, .035, .78, .012), 0, .72).add('walnut', grid(1.22, .75, 10, 6), 0, .757); for (const a of [-1, 1]) for (const b of [-1, 1]) { o.add('walnut', cbox(.05, .72, .05, .008), a * .55, 0, b * .32); const c = P(0, 0); c.m.copy(o.m).multiply(T(a * .3, 0, b * .5, b > 0 ? 180 * D : 0)); c.add('sage', cbox(.42, .07, .4, .03), 0, .42, .02).add('sage', cbox(.42, .4, .05, .024), 0, .5, -.19, 0, -8); for (const e of [-1, 1]) for (const f of [-1, 1]) c.add('walnut', cbox(.03, .43, .03, .005), e * .17, 0, f * .16); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) o.add('ceramic', cyl(.115, .08, .014, 22), a * .3, .756, b * .23); o.add('pot', cyl(.05, .06, .16, 14), 0, .755).add('leaf', props.plantLeaf, 0, .76, 0, 40, 0, 0, .36);
      for (const s of [-1, 1]) placer(L)(o.m.elements[12] + (r ? 0 : s * .3), o.m.elements[14] + (r ? s * .3 : 0)).add('black', cyl(.004, .004, .75, 5), 0, CLEAR - .75).add('brass', cyl(.03, .12, .16, 18), 0, CLEAR - .9).add('light', cyl(.05, .05, .03, 12), 0, CLEAR - .915); B.lights.push([o.m.elements[12], CLEAR - 1, o.m.elements[14], .45, 1, .8, .56]); return o; },
    plant(x, z, s = 1, y = 0, pot = 'pot') { P(...M(x, z), x * 97, y).add(pot, props.plantPot, 0, 0, 0, 0, 0, 0, s * 1.05).add('soil', cyl(.17 * s, .17 * s, .01, 14), 0, .29 * s).add('leaf', props.plantLeaf, 0, 0, 0, 0, 0, 0, s * 1.25); if (y < .1) B.foot.push([...M(x - .5, z - .5), ...M(x + .5, z + .5)]); },
    art(x, z, r, a = 'art1', w = .8, h = .6) { P(...M(x, z), r).add('black', cbox(w + .05, h + .05, .025, .004), 0, 1.3, .015).add(a, slim['a' + w + h] ||= new THREE.PlaneGeometry(w, h).translate(0, h / 2, .03), 0, 1.325); },
    ac(x, z, r) { P(...M(x, z), r).add('white', cbox(.85, .28, .2, .04), 0, 2.4, .11).add('black', cbox(.75, .02, .02, .003), 0, 2.42, .2); },
    counter(x, z, r, w, it = {}) { const o = P(...M(x, z), r).block(w, .6, 0, .3); o.add('black', cbox(w, .1, .52, .003), 0, 0, .27).add('white', cbox(w, .74, .56, .003), 0, .1, .28).add('granite', cbox(w + .01, .035, .62, .006), 0, .84, .31).add('granite', grid(w - .01, .6, Math.ceil(w * 6), 5), 0, .8765, .31); const n = Math.max(1, Math.round(w / .5)); for (let i = 0; i < n; i++) o.add(it.col || 'sage', cbox(w / n - .008, .7, .02, .004), -w / 2 + (i + .5) * w / n, .12, .57).add('brass', cbox(.16, .012, .02, .003), -w / 2 + (i + .5) * w / n, .76, .59);
      if (it.up !== false) { o.add('white', cbox(w, .62, .32, .004), 0, 1.5, .16); for (let i = 0; i < n; i++) o.add('white', cbox(w / n - .008, .6, .02, .004), -w / 2 + (i + .5) * w / n, 1.51, .33); } o.add('btile', cbox(w, .62, .01, .002), 0, .875, .006);
      if (it.hob !== undefined) { o.add('screen', cbox(.58, .012, .42, .003), it.hob, .876, .32); for (const a of [-1, 1]) for (const b of [-1, 1]) o.add('metal', cyl(.06, .06, .02, 14), it.hob + a * .15, .888, .32 + b * .1); if (it.up === false) o.add('steel', cbox(.6, .5, .4, .01), it.hob, 1.6, .2); else o.add('steel', cbox(.6, .1, .42, .01), it.hob, 1.42, .21); }
      if (it.sink !== undefined) o.add('steel', cbox(.5, .012, .38, .004), it.sink, .872, .32).add('black', cbox(.42, .008, .3, .002), it.sink, .88, .32).add('steel', cyl(.012, .014, .26, 8), it.sink, .87, .08).add('steel', cyl(.01, .01, .18, 8), it.sink, 1.12, .08, 0, 90); return o; },
    fridge(x, z, r) { P(...M(x, z), r).block(.6, .62, 0, .31).add('steel', cbox(.6, 1.65, .6, .02), 0, .02, .31).add('black', cbox(.6, .012, .61, .002), 0, 1.12, .31).add('black', cbox(.02, .4, .03, .006), -.24, .65, .63).add('black', cbox(.02, .25, .03, .006), -.24, 1.2, .63); },
    wc(x, z, r) { P(...M(x, z), r).block(.38, .6, 0, .3).add('ceramic', cbox(.37, .34, .14, .03), 0, .42, .08).add('ceramic', slim.wc ||= new THREE.CylinderGeometry(.19, .13, .4, 22).scale(1, 1, 1.3).translate(0, .2, 0), 0, 0, .36).add('white', slim.wcl ||= new THREE.CylinderGeometry(.195, .195, .03, 22).scale(1, 1, 1.3).translate(0, .42, 0), 0, 0, .36); },
    basin(x, z, r, w = .5) { P(...M(x, z), r).block(w, .4, 0, .2).add('walnut', cbox(w, .42, .38, .008), 0, .36, .19).add('granite', cbox(w + .02, .03, .4, .005), 0, .78, .2).add('ceramic', cyl(.18, .13, .12, 24), 0, .81, .21).add('steel', cyl(.01, .012, .24, 8), 0, .81, .05).add('steel', cyl(.009, .009, .12, 8), 0, 1.04, .05, 0, 90).add('mirror', cbox(w, .7, .015, .004), 0, 1.2, .012); },
    shower(x, z, r) { P(...M(x, z), r).add('steel', cyl(.01, .01, 1.1, 8), 0, 1, .05).add('steel', cyl(.009, .009, .3, 8), 0, 2.08, .05, 0, 90).add('steel', cyl(.1, .1, .015, 20), 0, 2.06, .34).add('steel', cbox(.14, .05, .05, .01), 0, 1, .05); },
    sit(x, z, r) { const o = P(...M(x, z), r); o.block(.55, .55); for (const e of [-1, 1]) for (const f of [-1, 1]) o.add('walnut', cbox(.035, .38, .035, .005), e * .24, 0, f * .22); o.add('oak', cbox(.56, .04, .52, .01), 0, .36).add('linen', cbox(.5, .08, .46, .03), 0, .39, .02).add('oak', cbox(.56, .42, .04, .015), 0, .42, -.25, 0, -12).add('linen', pillow(.42, .36, .12), 0, .42, -.12, 0, -72); for (const e of [-1, 1]) o.add('oak', cbox(.04, .03, .5, .008), e * .27, .6, 0).add('oak', cbox(.035, .2, .035, .005), e * .27, .4, .2); },
    sconce(x, z, r) { P(...M(x, z), r).add('black', cbox(.09, .22, .09, .01), 0, 1.75, .05).add('light', cbox(.06, .006, .06, .002), 0, 1.972, .05).light(0, 2.05, .12, .1).light(0, 1.68, .12, .1); },
  }))((x, z, d, y) => { const r = roomAt(x / FT + 27.2, z / FT + 44.2); B.grp = r && ['balcony', 'common'].includes(r.type) ? '' : '@i'; return P0(x, z, d, y); });
  furnish(K); B.grp = ''; return { B, L };
}
function furnish(k) {
  // F-5
  k.bed(5.6, .75, 0, 'blue'); k.ward(11.75, 3.9, -90); k.tv(5.8, 10.7, 180, 1.4); k.ac(5.6, .72, 0); k.bed(27.6, .75, 0, 'sage'); k.ward(20.65, 4, 90); k.tv(28, 10.7, 180, 1.4);
  k.sofa(16.8, 21.25, 180); k.arm(12.8, 16.6, 90, 'blue'); k.rug(17, 17.4, 2.5, 1.6); k.table(17, 17.4); k.tv(18.35, 11.2, 0, 1.2); k.dine(28.2, 15.6, 0); k.art(28, 11.2, 0, 'art1'); k.plant(12.4, 20.4, .95); k.plant(24.2, 20.5, .9); k.art(22.8, 21.25, 180, 'art2', .7, .7);
  k.counter(4, 17.6, 90, 1.75, { up: false, sink: 0 }); k.counter(8.05, 21.25, 180, 1.2, { hob: 0 }); k.fridge(10.1, 21.2, 180); k.wc(14, .75, 0); k.basin(15.85, 5, -90, .42); k.shower(12.25, 3.5, 90); k.wc(18.2, 4.3, 0); k.basin(16.35, 7.8, 90, .42); k.shower(16.35, 9.6, 90); k.plant(2, 12, .8); k.plant(2, 20.6, .85); k.sit(1.9, 16.2, 90);
  // F-4
  k.bed(5, 22.05, 0, 'gold', 1.5); k.ward(3.5, 32, 180, 1.7); k.bed(24.2, 21.9, 0, 'blue'); k.ward(26, 32, 180, 1.7); k.art(10.4, 27, -90, 'art2', .6, .6); k.ac(24.2, 21.9, 0);
  k.sofa(24.2, 32.5, 0, 'blue'); k.arm(27.4, 37.6, -90, 'gold'); k.rug(23.6, 36.8, 2.3, 1.6, 'rug2'); k.table(23.4, 36.8); k.tv(22.2, 42.05, 180, 1.5); k.dine(14.6, 39.2, 0); k.plant(28, 33.4, .9); k.art(11.4, 39, 90, 'art1');
  k.counter(4, 38.6, 90, 1.75, { up: false, sink: 0 }); k.counter(8.05, 42.05, 180, 1.2, { hob: 0, col: 'cream' }); k.fridge(10.1, 42, 180); k.wc(12.7, 25.45, 0); k.basin(10.9, 30.6, 90, .42); k.shower(10.9, 28.2, 90); k.wc(16.9, 22, 0); k.basin(15.05, 26, 90, .42); k.shower(18.65, 24.6, -90); k.plant(2, 41.3, .85); k.sit(1.9, 36.4, 90);
  // F-3
  k.sofa(18, 42.8, 0); k.arm(13.6, 47, 90, 'gold'); k.arm(22.2, 47.6, -90, 'blue'); k.rug(18, 47.2, 3, 1.9); k.table(18, 47.2); k.tv(18.2, 52.75, 180, 1.6); k.plant(23.2, 43.6, 1); k.dine(7.4, 46.6, 90); k.art(9.3, 42.8, 0, 'art1', .9, .6); k.plant(4.9, 51.8, 1);
  k.counter(18.4, 59.05, 180, 2.35, { hob: 0, col: 'blue' }); k.counter(24.1, 55.1, -90, 1.1, { sink: 0, up: false, col: 'blue' }); k.fridge(23, 59.05, 180);
  k.bed(4.6, 63.05, 180, 'sage', 1.5); k.ward(9.85, 59.8, -90, 1.6); k.art(4.6, 53.3, 0, 'art2'); k.bed(4.6, 72.75, 180, 'gold', 1.5); k.ward(9.85, 69.8, -90, 1.5); k.art(4.6, 63.55, 0, 'art1');
  k.bed(6, 73.25, 0, 'blue', 1.7); k.ward(13.45, 79.8, -90, 1.9); k.ac(6, 73.25, 0); k.wc(11.9, 87.9, 180); k.basin(13.45, 85.4, -90, .42); k.shower(7.5, 86.6, 90); k.art(11.9, 63, 0, 'art2', .01, .01);
  k.plant(2, 43.6, .85); k.plant(2, 51.8, .9); k.sit(1.9, 47.6, 90); k.plant(1.5, 87, .85); k.sit(5.4, 86.8, -60); k.sconce(1, 84.15, 0);
  // F-2
  k.sofa(34.35, 57.8, -90, 'sage'); k.arm(29.6, 54.8, 0, 'gold'); k.rug(29.7, 58.4, 1.7, 2.3, 'rug2'); k.table(30, 58.6); k.plant(33.4, 53.9, .9); k.tv(24.65, 57, 90, 1.25); k.dine(30.6, 67.8, 0); k.art(34.35, 67.8, -90, 'art1', .9, .65);
  k.counter(18.25, 68, 90, 2.5, { hob: .3 }); k.counter(20.9, 63.55, 0, 1.1, { sink: .1, up: false }); k.fridge(23.2, 63.6, 0); k.wc(18.3, 61.3, 90); k.basin(20.7, 59.55, 0, .45); k.shower(22.6, 59.55, 0); k.wc(15.9, 66.55, 0); k.basin(13.95, 70.6, 90, .42); k.shower(17.8, 68.6, -90);
  k.bed(13.95, 78.3, 90, 'blue'); k.ward(24.1, 81.4, -90, 1.4); k.art(24.1, 76.6, -90, 'art2'); k.bed(34.35, 78.9, -90, 'gold', 1.5); k.ward(31.1, 73.25, 0, 1.75); k.art(24.6, 80.6, 90, 'art1');
  k.wc(33.2, 87.9, 180); k.basin(34.35, 85, -90, .4); k.shower(28.45, 86.6, 90); k.plant(14.7, 85.2, .85); k.plant(27.2, 87.1, .9); k.sit(18, 87, 160); k.sit(21.4, 87, 200); k.sconce(22.8, 84.15, 0);
  // F-1
  k.sofa(44.45, 59.6, -90, 'blue'); k.rug(39.8, 60, 1.9, 2.2); k.table(40, 60); k.arm(40.6, 56.8, 0, 'gold'); k.tv(34.85, 60.4, 90, 1.5); k.dine(38.6, 69.4, 0); k.art(34.85, 69.4, 90, 'art1', .9, .65); k.plant(43.6, 56.6, .9);
  k.bed(50.4, 55.95, 0, 'sage'); k.ward(50.6, 67.55, 180, 1.8); k.ac(50.4, 55.95, 0); k.wc(52.3, 71, -90); k.basin(48.8, 68.3, 0, .45); k.shower(50.6, 68.3, 0);
  k.counter(48.6, 78.35, 180, 2.2, { hob: 0 }); k.counter(52.35, 75, -90, .9, { sink: 0, up: false }); k.fridge(51.2, 72.5, 0); k.wc(50.2, 81, -90); k.basin(47, 79, 0, .42); k.shower(49, 83.1, 180);
  k.bed(34.85, 82.4, 90, 'blue'); k.ward(37.9, 76, 0, 1.75); k.art(44.45, 81.4, -90, 'art2', .6, .6); k.sit(48.4, 85.2, 20); k.sit(50, 87, -50); k.plant(46, 87.2, .95); k.sconce(46.4, 83.65, 0);
  // shared passage
  k.plant(41, 43.2, 1); k.plant(25.2, 52, .001); k.art(37.6, 53, 0, 'art1', .01, .01);
}
