// Tiny mesh container: int16 positions, int8 normals, float32 uv, uint16/32 index.
import * as THREE from 'three';
export function readPack(buf) {
  const dv = new DataView(buf), n = dv.getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  const base = 4 + n + ((4 - ((4 + n) % 4)) % 4), out = {};
  for (const m of head) {
    const g = new THREE.BufferGeometry(), q = new Int16Array(buf, base + m.p, m.v * 4), pos = new Float32Array(m.v * 3);
    for (let i = 0; i < m.v; i++) for (let k = 0; k < 3; k++) pos[i * 3 + k] = q[i * 4 + k] / 32767 * m.s + m.o[k];
    const nn = new Int8Array(buf, base + m.n, m.v * 4), nor = new Float32Array(m.v * 3);
    for (let i = 0; i < m.v; i++) for (let k = 0; k < 3; k++) nor[i * 3 + k] = nn[i * 4 + k] / 127;
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(buf, base + m.u, m.v * 2).slice(), 2));
    g.setIndex(new THREE.BufferAttribute(new Uint32Array(buf, base + m.i, m.t).slice(), 1));
    out[m.name] = g;
  }
  return out;
}
export function writePack(meshes) {
  const head = [], parts = []; let off = 0;
  const push = a => { const b = new Uint8Array(a.buffer, a.byteOffset, a.byteLength), o = off; parts.push([o, b]); off += b.length + ((4 - b.length % 4) % 4); return o; };
  for (const [name, g] of Object.entries(meshes)) {
    g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()), z = g.boundingBox.getSize(new THREE.Vector3()), s = Math.max(z.x, z.y, z.z) / 2 || 1, v = g.attributes.position.count;
    const p = new Int16Array(v * 4), n = new Int8Array(v * 4), u = new Float32Array(v * 2), P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    for (let i = 0; i < v; i++) { p.set([(P.getX(i) - c.x) / s * 32767, (P.getY(i) - c.y) / s * 32767, (P.getZ(i) - c.z) / s * 32767], i * 4); n.set([N.getX(i) * 127, N.getY(i) * 127, N.getZ(i) * 127], i * 4); if (U) u.set([U.getX(i), U.getY(i)], i * 2); }
    const idx = g.index ? new Uint32Array(g.index.array) : Uint32Array.from({ length: v }, (_, i) => i);
    head.push({ name, v, t: idx.length, s, o: [c.x, c.y, c.z], p: push(p), n: push(n), u: push(u), i: push(idx) });
  }
  let h = new TextEncoder().encode(JSON.stringify(head)); const base = 4 + h.length + ((4 - ((4 + h.length) % 4)) % 4), out = new Uint8Array(base + off);
  new DataView(out.buffer).setUint32(0, h.length, true); out.set(h, 4); for (const [o, b] of parts) out.set(b, base + o); return out;
}
