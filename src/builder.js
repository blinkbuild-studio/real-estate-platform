import * as THREE from 'three';
// Collects geometry two ways: flat architectural quads (light-mapped) and detailed meshes (light stored per vertex).
export const TEX = 1024;
export class Builder {
  constructor(density = 19) { this.q = []; this.m = {}; this.lights = []; this.foot = []; this.occ = []; this.grp = ''; this.den = density; this.mat4 = new THREE.Matrix4(); }
  // origin o, edges u and v (arrays); normal = u × v
  quad(mat, o, u, v, uv = 0) { this.q.push({ mat, o, u, v, uv }); }
  // axis-aligned box from min/max; faces string from 'xXyYzZ'
  box(mat, x0, y0, z0, x1, y1, z1, faces = 'xXyYzZ', over = {}) {
    const w = x1 - x0, h = y1 - y0, d = z1 - z0, g = f => over[f] || mat;
    if (faces.includes('x')) this.quad(g('x'), [x0, y0, z0], [0, 0, d], [0, h, 0]);
    if (faces.includes('X')) this.quad(g('X'), [x1, y0, z1], [0, 0, -d], [0, h, 0]);
    if (faces.includes('Z')) this.quad(g('Z'), [x0, y0, z1], [w, 0, 0], [0, h, 0]);
    if (faces.includes('z')) this.quad(g('z'), [x1, y0, z0], [-w, 0, 0], [0, h, 0]);
    if (faces.includes('Y')) this.quad(g('Y'), [x0, y1, z1], [w, 0, 0], [0, 0, -d]);
    if (faces.includes('y')) this.quad(g('y'), [x0, y0, z0], [w, 0, 0], [0, 0, d]);
  }
  mesh(mat, geo, m4, inset = 0) {
    const a = this.m[mat + this.grp] ||= { p: [], n: [], u: [], i: [], s: [] }, P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, S = geo.attributes.smp || P, base = a.p.length / 3; (a.pc ||= []).push(base, P.count);
    const v = new THREE.Vector3(), n = new THREE.Vector3(), nm = new THREE.Matrix3().getNormalMatrix(m4);
    for (let k = 0; k < P.count; k++) {
      v.fromBufferAttribute(P, k).applyMatrix4(m4); a.p.push(v.x, v.y, v.z); n.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); a.n.push(n.x, n.y, n.z);
      a.u.push(U ? U.getX(k) : 0, U ? U.getY(k) : 0); v.fromBufferAttribute(S, k).applyMatrix4(m4); a.s.push(v.x + n.x * .02, v.y + n.y * .02, v.z + n.z * .02);
    }
    if (geo.index) for (const k of geo.index.array) a.i.push(base + k); else for (let k = 0; k < P.count; k++) a.i.push(base + k);
  }
  pack() { // shelf-pack one light-map chart per quad
    const L = (v) => Math.hypot(...v), it = this.q.map((q, i) => ({ q, i, w: Math.max(2, Math.ceil(L(q.u) * this.den)) + 2, h: Math.max(2, Math.ceil(L(q.v) * this.den)) + 2 }));
    for (const c of it) if (c.h > c.w && c.h > 60) { c.rot = 1; [c.w, c.h] = [c.h, c.w]; } it.sort((a, b) => b.h - a.h || b.w - a.w || a.i - b.i);
    let x = 0, y = 0, sh = 0; for (const c of it) { if (x + c.w > TEX) { x = 0; y += sh; sh = 0; } c.x = x; c.y = y; x += c.w; sh = Math.max(sh, c.h); c.q.c = c; }
    this.H = y + sh; this.TH = Math.ceil(this.H / 64) * 64; return this;
  }
  samples() { // world position + normal for every light-map texel, then every mesh vertex
    const out = [], at = [];
    for (const q of this.q) {
      const { x, y, w, h, rot } = q.c, n = cross(q.u, q.v), l = Math.hypot(...n); for (let k = 0; k < 3; k++) n[k] /= l;
      for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
        let a = (i - .5) / (w - 2), b = (j - .5) / (h - 2); if (rot) [a, b] = [b, a]; a = Math.min(.985, Math.max(.015, a)); b = Math.min(.985, Math.max(.015, b));
        out.push(...[0, 1, 2].map(k => q.o[k] + q.u[k] * a + q.v[k] * b + n[k] * .008), ...n); at.push((y + j) * TEX + x + i);
      }
    }
    const nt = at.length; for (const k in this.m) { const a = this.m[k]; for (let i = 0; i < a.p.length; i += 3) out.push(a.s[i], a.s[i + 1], a.s[i + 2], a.n[i], a.n[i + 1], a.n[i + 2]); }
    return { out: Float32Array.from(out), at, nt };
  }
  quadGeos(MATS) {
    const g = {}; for (const q of this.q) {
      const a = g[q.mat] ||= { p: [], n: [], u: [], l: [], i: [] }, n = cross(q.u, q.v), l = Math.hypot(...n), b = a.p.length / 3, s = MATS[q.mat].s || 1, { x, y, w, h, rot } = q.c, lu = Math.hypot(...q.u), lv = Math.hypot(...q.v);
      for (const [s1, t1] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const p = [0, 1, 2].map(k => q.o[k] + q.u[k] * s1 + q.v[k] * t1); a.p.push(...p); a.n.push(n[0] / l, n[1] / l, n[2] / l);
        const ay = Math.abs(n[1]) / l > .5; q.uv === 1 ? a.u.push(s1, t1) : ay ? a.u.push(p[0] / s, -p[2] / s) : a.u.push((Math.abs(n[0]) / l > .5 ? p[2] : p[0]) / s, p[1] / s);
        const [i, j] = rot ? [t1, s1] : [s1, t1]; a.l.push((x + 1 + i * (w - 2)) / TEX, (y + 1 + j * (h - 2)) / this.TH);
      } a.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    } return Object.fromEntries(Object.entries(g).map(([k, a]) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(a.u, 2)); o.setAttribute('uv1', new THREE.Float32BufferAttribute(a.l, 2)); o.setIndex(a.i); return [k, o]; }));
  }
  meshGeos(bake) { // bake: Uint8Array rgba per vertex (day, open, night, -)
    let off = 0; return Object.fromEntries(Object.entries(this.m).map(([k, a]) => { const o = new THREE.BufferGeometry(), n = a.p.length / 3; o.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3)); o.setAttribute('uv', new THREE.Float32BufferAttribute(a.u, 2)); o.setAttribute('bk', new THREE.BufferAttribute(bake ? bake.subarray(off * 4, (off + n) * 4) : new Uint8Array(n * 4).fill(150), 4, true)); off += n; o.setIndex(a.i); return [k, o]; }));
  }
  tris(ALB, MATS, skip = {}) { // triangles + albedo for the ray tracer
    const out = [], col = k => { k = k.split('@')[0]; const c = new THREE.Color(ALB[k] || MATS[k].c); return [c.r, c.g, c.b]; };
    for (const q of this.q) { if (skip[q.mat]) continue; const c = col(q.mat), a = q.o, b = a.map((v, k) => v + q.u[k]), d = a.map((v, k) => v + q.v[k]), e = b.map((v, k) => v + q.v[k]); out.push(...a, ...b, ...e, ...c, ...a, ...e, ...d, ...c); }
    for (const k in this.m) { if (skip[k.split('@')[0]]) continue; const c = col(k), { p, i } = this.m[k]; for (let t = 0; t < i.length; t += 3) out.push(...[0, 1, 2].flatMap(q => [p[i[t + q] * 3], p[i[t + q] * 3 + 1], p[i[t + q] * 3 + 2]]), ...c); }
    return out;
  }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const cache = {};
// box with softly rounded edges, 44 triangles, centred on x/z and sitting on y=0
export function cbox(w, h, d, r = .015, uvs = 1) {
  const key = [w, h, d, r, uvs].map(v => +v.toFixed(3)).join(); if (cache[key]) return cache[key];
  r = Math.min(r, w * .45, h * .45, d * .45); const H = [w / 2, h / 2, d / 2], p = [], n = [], u = [], s = [], ix = [], id = {};
  const V = (sg, ax) => { const k = sg.join() + ax; if (k in id) return id[k]; const q = sg.map((g, i) => g * (H[i] - (i === ax ? 0 : r))), c = sg.map((g, i) => g * Math.max(0, H[i] - (i === ax ? 0 : Math.min(H[i] * .5, .05)))); p.push(q[0], q[1] + H[1], q[2]); s.push(c[0], c[1] + H[1], c[2]); n.push(...[0, 1, 2].map(i => i === ax ? sg[ax] : 0)); u.push(ax === 0 ? q[2] / uvs : q[0] / uvs, ax === 1 ? q[2] / uvs : (q[1] + H[1]) / uvs); return id[k] = p.length / 3 - 1; };
  const tri = (a, b, c) => { const g = i => [p[i * 3], p[i * 3 + 1] - H[1], p[i * 3 + 2]], A = g(a), B = g(b), C = g(c), N = cross(B.map((v, i) => v - A[i]), C.map((v, i) => v - A[i])), m = [0, 1, 2].map(i => A[i] + B[i] + C[i]); N[0] * m[0] + N[1] * m[1] + N[2] * m[2] > 0 ? ix.push(a, b, c) : ix.push(a, c, b); };
  const S = [-1, 1];
  for (let ax = 0; ax < 3; ax++) for (const g of S) { const o = [0, 1, 2].filter(i => i !== ax), c = S.flatMap(a => S.map(b => { const q = []; q[ax] = g; q[o[0]] = a; q[o[1]] = b; return V(q, ax); })); tri(c[0], c[1], c[3]); tri(c[0], c[3], c[2]); }
  for (let ax = 0; ax < 3; ax++) { const [a, b] = [0, 1, 2].filter(i => i !== ax); for (const ga of S) for (const gb of S) { const q = g => { const t = []; t[ax] = g; t[a] = ga; t[b] = gb; return t; }; tri(V(q(-1), a), V(q(1), a), V(q(1), b)); tri(V(q(-1), a), V(q(1), b), V(q(-1), b)); } }
  for (const a of S) for (const b of S) for (const c of S) tri(V([a, b, c], 0), V([a, b, c], 1), V([a, b, c], 2));
  const g = new THREE.BufferGeometry(); for (const [k, v, z] of [['position', p, 3], ['normal', n, 3], ['uv', u, 2], ['smp', s, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, z)); g.setIndex(ix); return cache[key] = g;
}
export const cyl = (r0, r1, h, s = 14) => cache['c' + [r0, r1, h, s]] ||= new THREE.CylinderGeometry(r0, r1, h, s, 1).translate(0, h / 2, 0);
export const grid = (w, d, nx, nz) => cache['g' + [w, d, nx, nz]] ||= new THREE.PlaneGeometry(w, d, nx, nz).rotateX(-Math.PI / 2);
