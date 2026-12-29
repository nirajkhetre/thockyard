// Everything on the stage is made here, in code: keycaps, the switch and its parts, the case, the cable.
// One unit is one key width (19.05 mm). y is up, +z is towards whoever is typing.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

/** Points around a rounded rectangle. Every ring has the same count, so rings can be joined. */
let DETAIL = 6;
/** Builds with coarser corners, for things drawn many times and small. */
export const coarse = (make, n = 2) => { DETAIL = n; try { return make(); } finally { DETAIL = 6; } };
function ring(hw, hd, r, y, { n = DETAIL, cx = 0, cz = 0, along = 0 } = {}) {
  const pts = [];
  r = Math.max(0.0005, Math.min(r, hw, hd));
  for (const [sx, sz, from] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    for (let i = 0; i <= n; i++) {
      const a = (from + i / n) * Math.PI / 2;
      pts.push([cx + sx * (hw - r) + Math.cos(a) * r, y, cz + sz * (hd - r) + Math.sin(a) * r]);
    }
  }
  if (!along) return pts;
  // Points along the straight sides too: a dished top needs them, or it breaks into four flat fans.
  return pts.flatMap((p, i) => {
    if ((i + 1) % (n + 1)) return [p];
    const q = pts[(i + 1) % pts.length];
    return [p, ...Array.from({ length: along }, (_, k) => { const t = (k + 1) / (along + 1); return [lerp(p[0], q[0], t), y, lerp(p[2], q[2], t)]; })];
  });
}

/** Rings along a rounded edge. from/to are [inset, y] and the arc bulges towards `via`. */
const arc = (a, via, b, steps = 5) => Array.from({ length: steps + 1 }, (_, i) => {
  const t = i / steps;
  const q = (k) => (1 - t) ** 2 * a[k] + 2 * t * (1 - t) * via[k] + t * t * b[k];
  return [q(0), q(1)];
});

/** Joins rings into one smooth surface. `fill` closes the last ring towards the middle. */
function band(rings, { fill = false, flip = false, warp = null } = {}) {
  const pos = [], idx = [];
  const m = rings[0].length;
  let rows = rings;
  if (fill) {
    const last = rings[rings.length - 1];
    const c = last.reduce((s, p) => [s[0] + p[0] / m, s[1] + p[1] / m, s[2] + p[2] / m], [0, 0, 0]);
    rows = [...rings, ...[0.86, 0.66, 0.44, 0.22, 0.001].map((k) => last.map((p) => [lerp(c[0], p[0], k), p[1], lerp(c[2], p[2], k)]))];
  }
  rows.forEach((r, ri) => r.forEach((p) => pos.push(...(warp ? warp(p, ri / (rings.length - 1)) : p))));
  for (let r = 0; r < rows.length - 1; r++) for (let i = 0; i < m; i++) {
    const a = r * m + i, b = r * m + ((i + 1) % m), c = a + m, d = b + m;
    if (flip) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Same attributes everywhere so parts can be merged: position, normal and `ao` (1 = open to the light). */
function shade(g, ao = 1) {
  const n = g.attributes.position.count;
  const a = new Float32Array(n);
  for (let i = 0; i < n; i++) a[i] = typeof ao === 'function' ? ao(g.attributes.position.getX(i), g.attributes.position.getY(i), g.attributes.position.getZ(i)) : ao;
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  g.setAttribute('ao', new THREE.BufferAttribute(a, 1));
  return g.index ? g.toNonIndexed() : g;
}
const join = (...parts) => mergeGeometries(parts.map((p) => (p.attributes.ao && !p.index ? p : shade(p))));

/** A box with soft edges. */
export function block(hw, hd, y0, y1, r = 0.02, e = 0.012, ao = 1) {
  e = Math.min(e, hw, hd, (y1 - y0) / 2);
  const R = ([i, y]) => ring(hw - i, hd - i, Math.max(0.002, r - i), y);
  return shade(join(
    shade(band([...arc([e, y0], [0, y0], [0, y0 + e], 3), ...arc([0, y1 - e], [0, y1], [e, y1], 4)].map(R), { fill: true }), ao),
    shade(band([R([e, y0])], { fill: true, flip: true }), ao),
  ), ao);
}
const tube = (r, y0, y1, seg = 28, ao = 1) => shade(new THREE.CylinderGeometry(r, r, y1 - y0, seg).translate(0, (y0 + y1) / 2, 0), ao);

// ---------------------------------------------------------------- keycaps

// Sculpted rows: [height, tilt of the top]. Row 0 leans towards you, the space row leans away.
const SCULPT = {
  cherry: [[0.5, -0.17], [0.44, -0.1], [0.4, -0.02], [0.405, 0.07], [0.405, 0.1]],
  xda: Array(5).fill([0.46, 0]),
  sa: [[0.8, -0.16], [0.74, -0.08], [0.72, 0], [0.74, 0.1], [0.72, 0.1]],
  soft: Array(5).fill([0.62, 0]),
};
const TOP = { cherry: [0.158, 0.105, -0.035], xda: [0.1, 0.1, 0], sa: [0.165, 0.15, -0.01], soft: [0.125, 0.115, -0.01] }; // how far the top steps in: sides, front and back, shift

/** One keycap, `w` units wide. The base sits at y = 0; it is hollow underneath, with its stem. */
export function capGeometry(w = 1, row = 2, profile = 'cherry') {
  const [h, tilt] = (SCULPT[profile] || SCULPT.cherry)[row];
  const [ix, iz, shift] = TOP[profile] || TOP.cherry;
  const bw = w / 2 - 0.024, bd = 0.476;
  const space = w > 3;
  const soft = profile === 'soft'; // the big one in Tone: rounder everywhere
  const dish = space ? -0.022 : soft ? 0.075 : profile === 'sa' ? 0.05 : 0.036;
  const tw = bw - ix, td = bd - iz;
  const e = soft ? 0.13 : 0.045, N = soft ? 14 : 7;
  const side = [];
  for (let i = 0; i <= 7; i++) {
    const t = i / 7;
    side.push([Math.pow(t, 0.92) * (1 - e / h), 0]);
  }
  const at = (t, inset = 0, y = t * h) => ring(lerp(bw, tw, t) - inset, lerp(bd, td, t) - inset, lerp(soft ? 0.15 : 0.05, soft ? 0.25 : profile === 'xda' ? 0.17 : 0.125, t) - inset * 0.35, y, { cz: shift * t, n: N, along: space ? 9 : w > 1.4 ? 6 : 4 });
  const rings = side.map(([t]) => at(t));
  const t1 = 1 - e / h;
  for (const [ins, y] of arc([0, h - e], [0.004, h - 0.002], [e * 0.95, h], soft ? 12 : 6).slice(1)) rings.push(at(lerp(t1, 1, (y - h + e) / e), ins, y));
  const warp = (p) => {
    const t = smooth(Math.min(1, Math.max(0, p[1] / h)));
    const u = Math.min(1, Math.abs(p[0]) / tw), v = Math.min(1, Math.abs(p[2] - shift) / td);
    const scoop = soft ? dish * (1 - u * u) * (1 - v * v) : space ? dish * (1 - v * v) : profile === 'cherry' ? dish * (1 - u * u) : dish * (1 - Math.max(u, v) ** 2);
    return [p[0], p[1] + t * (-tilt * p[2] - scoop), p[2]];
  };
  const outer = shade(band(rings, { fill: true, warp }), (x, y) => lerp(0.4, 1, smooth(Math.min(1, Math.max(0, y / (h * 0.86))))));
  const inB = 0.07;
  const inner = shade(band([ring(bw, bd, soft ? 0.15 : 0.05, 0, { n: N }), ring(bw - inB * 0.6, bd - inB * 0.6, soft ? 0.13 : 0.04, 0, { n: N })], { flip: false }), 0.5);
  const cave = shade(band([ring(bw - inB * 0.6, bd - inB * 0.6, soft ? 0.13 : 0.04, 0, { n: N }), ring(tw - 0.02, td - 0.02, 0.05, h - 0.2, { cz: shift, n: N })], { fill: true }), (x, y) => lerp(0.42, 0.2, y / h));
  for (const g of [inner, cave]) turn(g);
  const parts = [outer, inner, cave, tube(0.14, 0.02, h - 0.16, 22, 0.4)];
  if (w >= 2) for (const s of [-1, 1]) parts.push(tube(0.12, 0.02, h - 0.16, 18, 0.4).translate(s * (space ? w * 0.4 : 0.62), 0, 0));
  return join(...parts);
}

/** Turns a surface inside out. */
function turn(g) {
  const p = g.attributes.position.array, n = g.attributes.normal.array;
  for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) {
    [p[i + 3 + k], p[i + 6 + k]] = [p[i + 6 + k], p[i + 3 + k]];
    [n[i + 3 + k], n[i + 6 + k]] = [n[i + 6 + k], n[i + 3 + k]];
  }
  for (let i = 0; i < n.length; i++) n[i] *= -1;
  return g;
}

// ---------------------------------------------------------------- the switch. y = 0 is the top of the plate.

export function topHousing() {
  const R = ([i, y], hw = 0.409, hd = 0.409, r = 0.05) => ring(hw - i, hd - i, Math.max(0.01, r - i * 0.3), y);
  const slope = [[0.024, 0.062], [0.05, 0.12], [0.078, 0.19], [0.104, 0.262]];
  const shell = join(
    shade(band([[0.012, 0.0], [0.002, 0.006], [0, 0.02], [0, 0.044], [0.004, 0.055], [0.014, 0.058]].map((v) => R(v))), (x, y) => lerp(0.5, 0.95, y / 0.06)),
    shade(band([[0.014, 0.058], [0.024, 0.062]].map((v) => R(v))), 0.8),
    shade(band([...slope, ...arc([0.112, 0.285], [0.122, 0.325], [0.152, 0.33], 6)].map((v) => R(v, 0.409, 0.409, 0.08))), (x, y) => lerp(0.72, 1, y / 0.33)),
    // the flat top, down to the opening for the stem
    shade(band([R([0.152, 0.33], 0.409, 0.409, 0.08), ring(0.2, 0.158, 0.03, 0.332)]), 1),
    shade(band([ring(0.2, 0.158, 0.03, 0.332), ring(0.192, 0.15, 0.026, 0.322), ring(0.19, 0.148, 0.026, 0.12)]), (x, y) => lerp(0.12, 0.8, (y - 0.12) / 0.21)),
  );
  const g = [shell];
  // the four corner ribs, the clips on the sides and the window for the light
  for (const s of [-1, 1]) g.push(block(0.016, 0.085, -0.05, 0.05, 0.012, 0.006, 0.7).translate(s * 0.412, 0, 0));
  g.push(block(0.115, 0.03, 0.3, 0.338, 0.012, 0.006, 0.95).translate(0, 0, 0.212));
  return join(...g);
}

export function stem() {
  const body = join(
    block(0.176, 0.134, -0.13, 0.17, 0.02, 0.016, 0.85),
    block(0.1, 0.06, -0.24, -0.12, 0.02, 0.01, 0.6),
  );
  const cross = join(block(0.108, 0.031, 0.165, 0.365, 0.008, 0.007, 1), block(0.033, 0.108, 0.165, 0.365, 0.008, 0.007, 1));
  const legs = join(...[-1, 1].map((s) => block(0.03, 0.022, -0.26, -0.1, 0.008, 0.006, 0.7).translate(s * 0.12, 0, 0.12)));
  return join(body, cross, legs).translate(0, 0.17, 0);
}

export function bottomHousing() {
  const R = (i, y, r = 0.045) => ring(0.409 - i, 0.409 - i, r, y);
  const tub = join(
    shade(band([R(0.004, 0), R(0, -0.01), R(0, -0.045), R(0.008, -0.055), R(0.042, -0.058)]).scale(1, 1, 1), 0.85),
    shade(band([R(0.042, -0.058, 0.03), R(0.046, -0.2, 0.03), R(0.06, -0.262, 0.03), R(0.085, -0.274, 0.03)], { fill: true }), (x, y) => lerp(0.7, 0.9, (y + 0.27) / 0.22)),
  );
  turn(tub); // these run downwards, so they come out inside out
  const wall = join(
    shade(band([R(0.004, 0), R(0.05, 0.001)]), 0.8),
    shade(band([R(0.05, 0, 0.03), R(0.052, 0.11, 0.03), R(0.06, 0.122, 0.028), R(0.082, 0.122, 0.024), R(0.09, 0.112, 0.022), R(0.092, -0.2, 0.02)], { fill: true }), (x, y) => lerp(0.3, 1, smooth(Math.min(1, Math.max(0, (y + 0.2) / 0.32))))),
  );
  const pole = shade(new THREE.LatheGeometry([[0.052, -0.2], [0.052, 0.05], [0.058, 0.062], [0.072, 0.062], [0.078, 0.05], [0.082, -0.2]].map(([x, y]) => new THREE.Vector2(x, y)).reverse(), 28), 0.75);
  return join(tub, wall, pole, tube(0.105, -0.44, -0.27, 28, 0.8), ...[-1, 1].map((s) => tube(0.045, -0.4, -0.27, 16, 0.75).translate(s * 0.267, 0, 0)));
}

export const pins = () => join(
  block(0.03, 0.008, -0.45, -0.26, 0.004, 0.004).translate(-0.2, 0, -0.133),
  block(0.03, 0.008, -0.45, -0.26, 0.004, 0.004).translate(0.133, 0, -0.24),
  block(0.05, 0.007, -0.16, 0.13, 0.004, 0.004).translate(0, 0, 0.268),
);

/** The coil, from y = 0 to y = 1 (scale it), wire kept round by the caller choosing `wire`. */
export function spring(height = 0.42, turns = 9, wire = 0.013, r = 0.086) {
  class Helix extends THREE.Curve {
    getPoint(t, v = new THREE.Vector3()) {
      const flat = 0.09; // closed coils at both ends
      const y = t < flat ? 0 : t > 1 - flat ? 1 : smooth((t - flat) / (1 - 2 * flat)) * 0.25 + ((t - flat) / (1 - 2 * flat)) * 0.75;
      const a = t * turns * Math.PI * 2;
      return v.set(Math.cos(a) * r, y * height, Math.sin(a) * r);
    }
  }
  return shade(new THREE.TubeGeometry(new Helix(), turns * 26, wire, 8), 1);
}

// ---------------------------------------------------------------- the board

const PORT = 1.2; // where the cable leaves the board
export const CASE = { hw: 8.36, hd: 2.86, top: 0.13, plate: -0.37, bottom: -1.02 };

/** The board leans towards you, so its underside is a wedge that sits flat on the set. */
const wedge = (g, pitch) => {
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y < -0.3) p.setY(i, y + (p.getZ(i) - CASE.hd) * pitch * smooth(Math.min(1, (-0.3 - y) / 0.62))); }
  return g;
};

export function caseGeometry(pitch = 0) {
  const { hw, hd, top, plate, bottom } = CASE;
  const R = ([i, y], r = 0.36) => ring(hw - i, hd - i, Math.max(0.05, r - i * 0.8), y, { n: 12 });
  const e = 0.055;
  const outside = shade(join(
    shade(band([[0.42, bottom], ...arc([0.36, bottom], [0.2, bottom + 0.01], [0.13, bottom + 0.16], 5), [0.03, -0.42], [0.004, -0.3], [0, -0.2], ...arc([0, top - e], [0, top], [e, top], 7)].map((v) => R(v))), 1),
    shade(band([R([e, top]), ring(8.05 + e, 2.55 + e, 0.13, top, { n: 12 })]), 1),
  ), (x, y) => lerp(0.4, 1, smooth(Math.min(1, (y - bottom) / 0.7))));
  const inside = shade(band([ring(8.05 + e, 2.55 + e, 0.13, top, { n: 12 }), ...arc([-e, top], [0, top], [0, top - e], 5).map(([i, y]) => ring(8.05 - i, 2.55 - i, 0.1, y, { n: 12 })), ring(8.05, 2.55, 0.1, plate, { n: 12 })]), (x, y) => lerp(0.15, 0.95, smooth((y - plate) / (top - plate))));
  const under = shade(turn(shade(band([ring(hw - 0.42, hd - 0.42, 0.1, bottom, { n: 12 })], { fill: true }))), 0.4);
  // the socket for the cable
  const port = block(0.34, 0.16, -0.6, -0.24, 0.08, 0.03, 0.8).translate(PORT, 0, -hd - 0.02);
  return wedge(join(outside, inside, under, port), pitch);
}

/** The coiled cable: straight out of the board, a connector, the coil, then away. */
export function cableGeometry(pitch = 0) {
  const ground = (z) => -1.275 + z * pitch; // the set, seen from the leaning board
  const ctrl = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.5);
  const X = PORT;
  const start = ctrl([[X, -0.42, -2.9], [X, -0.46, -3.5], [X + 0.03, ground(-4.1) + 0.55, -4.1]]);
  const spine = ctrl([[X + 0.05, ground(-5) + 0.49, -5], [X + 0.7, ground(-6.6) + 0.49, -6.6], [X + 3.1, ground(-7.5) + 0.49, -7.5], [X + 5.9, ground(-7.1) + 0.49, -7.1], [X + 7.7, ground(-6.5) + 0.49, -6.5]]);
  const end = ctrl([[X + 7.66, ground(-6.5) + 0.49, -6.51], [X + 8.3, ground(-6.4) + 0.4, -6.38], [X + 9.2, ground(-6.5) + 0.1, -6.5], [X + 12, ground(-8.2) + 0.085, -8.2], [X + 15, ground(-13) + 0.085, -13], [X + 17, ground(-20) + 0.085, -20]]);
  const TURNS = 40, r = 0.4;
  class Coil extends THREE.Curve {
    getPoint(t, v = new THREE.Vector3()) {
      const p = spine.getPointAt(t), d = spine.getTangentAt(t);
      const side = new THREE.Vector3(0, 1, 0).cross(d).normalize();
      const a = t * TURNS * Math.PI * 2 - Math.PI / 2;
      const k = r * Math.min(1, t * 22, (1 - t) * 22 + 0.02);
      return v.copy(p).addScaledVector(side, Math.cos(a) * k).setY(p.y + Math.sin(a) * k);
    }
  }
  const wire = 0.082;
  const y = ground(-4.5) + 0.53;
  return {
    cable: join(
      new THREE.TubeGeometry(start, 24, wire, 10),
      new THREE.TubeGeometry(new Coil(), TURNS * 22, wire, 9),
      new THREE.TubeGeometry(end, 60, wire, 10),
    ),
    metal: join(
      shade(new THREE.CylinderGeometry(0.2, 0.2, 0.62, 32).rotateX(Math.PI / 2).translate(X + 0.04, y, -4.45)),
      shade(new THREE.CylinderGeometry(0.235, 0.235, 0.26, 32).rotateX(Math.PI / 2).translate(X + 0.04, y, -4.35)),
      shade(new THREE.CylinderGeometry(0.16, 0.2, 0.3, 32).rotateX(Math.PI / 2).translate(X + 0.04, y, -4.86)),
      shade(new THREE.CylinderGeometry(0.15, 0.15, 0.3, 24).rotateX(Math.PI / 2).translate(X, -0.42, -3)),
    ),
  };
}

// ---------------------------------------------------------------- the slices under a switch in the Forge

/** A slab with a square hole in it (the plate). */
export function slab(half, y0, y1, hole = 0, r = 0.12, e = 0.012) {
  const o = ([i, y]) => ring(half - i, half - i, r, y, { n: 8 });
  if (!hole) return block(half, half, y0, y1, r, e);
  const h = (y) => ring(hole, hole, 0.02, y, { n: 8 });
  return join(
    shade(band([...arc([e, y0], [0, y0], [0, y0 + e], 3), ...arc([0, y1 - e], [0, y1], [e, y1], 3)].map(o))),
    shade(band([o([e, y1]), h(y1), h(y0)])),
    shade(turn(shade(band([o([e, y0]), h(y0)])))),
  );
}

/** The case slice: an open tray, so you can see what it is made of. */
export function tray(half, y0, y1, wall = 0.11) {
  const o = (i, y, r = 0.16) => ring(half - i, half - i, Math.max(0.02, r - i * 0.6), y, { n: 8 });
  const e = 0.03;
  return join(
    shade(band([...arc([0.1, y0], [0.02, y0], [0, y0 + 0.1], 5), ...arc([0, y1 - e], [0, y1], [e, y1], 5)].map(([i, y]) => o(i, y))), (x, y) => lerp(0.7, 1, (y - y0) / (y1 - y0))),
    shade(band([o(e, y1), o(wall, y1), o(wall + 0.005, y1 - 0.02), o(wall + 0.01, y0 + 0.1)], { fill: true }), (x, y) => lerp(0.35, 1, (y - y0) / (y1 - y0))),
    shade(turn(shade(band([o(0.1, y0)], { fill: true }))), 0.5),
  );
}

export { shade, join };
