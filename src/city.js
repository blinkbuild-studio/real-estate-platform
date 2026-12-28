import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { LOT, car } from './site.js';
import { Builder } from './builder.js';
import { placer } from './floor.js';
import { MATS } from './mats.js';
// Illustrative low-rise neighbourhood. Not a survey of the real street.
export const LANE = [LOT[3] + .4, LOT[3] + 7], ROAD = [36, 47];
export function buildCity() {
  let s = 11; const rn = () => (s = s * 16807 % 2147483647) / 2147483647, pick = a => a[Math.floor(rn() * a.length)];
  const F = { p: [], n: [], u: [], c: [], i: [] }, R = { p: [], n: [], u: [], c: [], i: [] }, C = new THREE.Color(), spots = [];
  const quad = (g, a, b, c, d, n, uv, col, lo = 1) => { const k = g.p.length / 3; g.p.push(...a, ...b, ...c, ...d); for (let i = 0; i < 4; i++) g.n.push(...n); g.u.push(...uv); C.set(col); g.c.push(...[lo, lo, 1, 1].flatMap(m => [C.r * m, C.g * m, C.b * m])); g.i.push(k, k + 1, k + 2, k, k + 2, k + 3); };
  const box = (g, x0, z0, x1, z1, y0, y1, col, cell, lo = 1, top = 0) => { const U = (w) => { const h = (y1 - y0), a = Math.floor(rn() * 4) / 4, b = Math.floor(rn() * 4) / 4, n = Math.max(1, Math.round(w / 3.3)) / 4, f = Math.max(1, Math.round(h / 3.1)) / 4; return cell ? [a, b, a + n, b, a + n, b + f, a, b + f] : [0, 0, 1, 0, 1, 1, 0, 1]; };
    quad(g, [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], [0, 0, 1], U(x1 - x0), col, lo); quad(g, [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], [0, 0, -1], U(x1 - x0), col, lo); quad(g, [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [1, 0, 0], U(z1 - z0), col, lo); quad(g, [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], [-1, 0, 0], U(z1 - z0), col, lo); if (top) quad(R, [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], [0, 1, 0], [0, 0, 1, 0, 1, 1, 0, 1], top); };
  const cols = ['#efe6d6', '#e8d9bf', '#dcd8cf', '#e6c9a8', '#cfd6d8', '#d9b99b', '#f2ede2', '#c9d0bf', '#e3b9a0', '#d6cbb8'];
  const near = [[-25, 8, 18, 4.6, 6, 2], [-22, -4.5, 12, 5.4, 5.2, 3], [-21, -17, 0, 5, 5.6, 2], [-6, -25, 0, 6, 5, 3], [7.5, -26, 0, 5.8, 6, 2], [24, 11.5, 0, 4.4, 5.4, 1], [24.5, -.5, 0, 4.8, 5, 2], [24, -13, 0, 4.6, 5.8, 1], [24, -26, 0, 5, 5.6, 3], [-20, 34.5, 0, 5.6, 5.4, 1], [-6.5, 35, 0, 5.2, 5.6, 1], [7, 34.2, 0, 5, 4.8, 1], [21, 35, 0, 6, 5.4, 1]];
  const house = (x, z, w, d, fl) => { const h = fl * 3.1, col = pick(cols), roof = pick(['#b9b0a1', '#a89f92', '#c4bba9']), x0 = x - w, x1 = x + w, z0 = z - d, z1 = z + d, t = .16; box(F, x0, z0, x1, z1, 0, h, col, 1, .66, roof); for (const q of [[x0, z0, x1, z0 + t], [x0, z1 - t, x1, z1], [x0, z0, x0 + t, z1], [x1 - t, z0, x1, z1]]) box(R, ...q, h, h + .85, col, 0, 1, col); box(R, x - 1.5, z0 + .3, x + 1.5, z0 + 3.2, h, h + 2.4, col, 0, 1, roof); for (let k = 0; k < 3; k++) { const a = x + (rn() - .5) * w * 1.5, b = z + (rn() - .3) * d * 1.2; box(R, a - .5, b - .5, a + .5, b + .5, h, h + 1.25, pick(['#26282c', '#f1f1ee', '#3b6ea5']), 0, 1, '#33363b'); } };
  for (const [x, z, , w, d, f] of near) house(x, z, w, d, f); for (const q of [[-15.2, 14], [-14.4, 2], [-13.6, -10], [15.6, -18], [18.6, 5.6], [18.4, -7], [-13, 27.6], [0, 27.8], [14, 27.6], [30.5, 16], [-32, 16.6]]) spots.push(q);
  for (let i = -13; i <= 13; i++) for (let j = -13; j <= 13; j++) {
    const x = i * 14.6 + (rn() - .5) * 2, z = j * 15 + (rn() - .5) * 2 + (j > 1 ? 4 : 0), w = 5 + rn() * 1.8, d = 5 + rn() * 1.9, x0 = x - w, x1 = x + w, z0 = z - d, z1 = z + d, dist = Math.hypot(x, z);
    if (x1 > -31 && x0 < 30 && z1 > -32.5 && z0 < 42) continue; if ((z1 > LANE[0] - 1 && z0 < LANE[1] + 1 && Math.abs(x) < 220) || (x1 > ROAD[0] - 1.5 && x0 < ROAD[1] + 1.5) || dist > 185) continue;
    if (rn() < (dist < 60 ? .16 : .1)) { spots.push([x, z], [x + 4, z - 3], [x - 4, z + 4]); continue; }
    const fl = dist < 34 ? 1 + Math.floor(rn() * 2) : dist < 70 ? 2 + Math.floor(rn() * 2.4) : 2 + Math.floor(rn() * 3.6), h = fl * 3.1, col = pick(cols), roof = pick(['#b9b0a1', '#a89f92', '#c4bba9', '#9c8f80']);
    box(F, x0, z0, x1, z1, 0, h, col, 1, .62, roof); const t = .18; for (const q of [[x0, z0, x1, z0 + t], [x0, z1 - t, x1, z1], [x0, z0, x0 + t, z1], [x1 - t, z0, x1, z1]]) box(R, ...q, h, h + .9, col, 0, 1, col);
    if (rn() < .7) { const a = x + (rn() - .5) * w, b = z + (rn() - .5) * d; box(R, a - 1.6, b - 1.6, a + 1.6, b + 1.6, h, h + 2.5, col, 0, 1, roof); } for (let k = 0; k < 2; k++) { const a = x + (rn() - .5) * w * 1.4, b = z + (rn() - .5) * d * 1.4; box(R, a - .5, b - .5, a + .5, b + .5, h, h + 1.3, pick(['#26282c', '#f1f1ee', '#3b6ea5']), 0, 1, '#33363b'); }
    if (rn() < .45) spots.push([x1 + 1.3, z + (rn() - .5) * d]);
  }
  for (let i = -9; i <= 9; i++) { if (Math.abs(i * 13) > 40) spots.push([i * 13, LANE[1] + 1.6]); spots.push([ROAD[0] - 1.8, i * 14], [ROAD[1] + 1.8, i * 14 + 6]); }
  const geo = a => { const g = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', a.p, 3], ['normal', a.n, 3], ['uv', a.u, 2], ['color', a.c, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); g.setIndex(a.i); return g; };
  return { facade: geo(F), roofs: geo(R), spots };
}
export const carMesh = col => { const b = new Builder(); car(placer(b), 0, 0, 0, col); const gs = Object.entries(b.m).map(([k, a]) => { const g = new THREE.BufferGeometry(), c = new THREE.Color(MATS[k].c), n = a.p.length / 3; g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(a.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n * 3 }, (_, i) => [c.r, c.g, c.b][i % 3]), 3)); g.setIndex(a.i); return g; }); return mergeGeometries(gs); };
