// The stage: one keyboard, taken apart and put together in front of you.
// Every screen is the same parts in another arrangement, so changing screens is one long move, never a cut.
import * as THREE from 'three';
import { BOARD, MODS } from '../shared/keys.js';
import { colorway } from '../shared/colorways.js';
import { Body, Num } from './motion.js';
import { coarse, capGeometry, topHousing, bottomHousing, stem as stemGeometry, pins, caseGeometry, cableGeometry, CASE, block } from './geo.js';
import { surface, capMaterial, plateMaterial, floorMaterial, studio, windowLight, legendTexture, glow, RIPPLES } from './materials.js';
import { createHero } from './hero.js';
import { createWeather } from './weather.js';

const PITCH = 0.085;
const REST = [0, 1.275, 0, PITCH, 0, 0, 1];
const ENV_UP = 1.08; // what the studio's light alone gives a surface facing up (measured)
const MAX = 132; // switches the library can show at once
const ACCENTS = new Set([1, 28]);
const roleOf = (code) => (ACCENTS.has(code) ? 'accent' : MODS.has(code) || code === 14 || code > 3600 ? 'mod' : 'cap');
const rnd = (i, k = 1) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export async function createStage(canvas, on = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true });
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const scene = new THREE.Scene();
  scene.environment = studio(renderer);
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 260);

  // ---- light
  const sunTex = windowLight();
  const sun = new THREE.SpotLight('#fff3e2', 3.1, 0, 0.36, 0, 0);
  sun.position.set(-26, 54, -30);
  sun.map = sunTex.tex;
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.radius = 4.5;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  sun.shadow.camera.near = 30;
  sun.shadow.camera.far = 110;
  scene.add(sun, sun.target);
  const bounce = new THREE.HemisphereLight('#ffffff', '#ffffff', 0.9);
  const fill = new THREE.DirectionalLight('#fff6ea', 0.85); // from behind the camera, so fronts never go muddy
  fill.position.set(12, 11, 30);
  scene.add(bounce, fill);

  // ---- the set
  const floorU = {
    uBoard: { value: new THREE.Vector4(0, 0, 0, 1) }, uThing: { value: new THREE.Vector4(0, 0, 0.5, 0) },
    uRing: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 99, 0)) },
    uTint: { value: new THREE.Color() }, uRoom: { value: new THREE.Color() }, uRef: { value: 1 }, uCaustic: { value: 0 }, uTime: { value: 0 }, uWet: { value: 0 }, uDrops: { value: 0 }, uSand: { value: 0 },
  };
  const floorMat = floorMaterial(floorU);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(160, 160).rotateX(-Math.PI / 2), floorMat);
  floor.receiveShadow = true;
  floor.renderOrder = -1;
  scene.add(floor);

  // ---- the board
  const board = new THREE.Group();
  scene.add(board);
  const boardBody = new Body(REST);
  const caseMat = surface({ roughness: 0.42, metalness: 0.12 });
  const caseMesh = new THREE.Mesh(caseGeometry(PITCH), caseMat);
  const plate = new THREE.Mesh(new THREE.PlaneGeometry(CASE.hw * 2 - 0.6, CASE.hd * 2 - 0.6, 1, 1).rotateX(-Math.PI / 2), plateMaterial());
  plate.geometry.setAttribute('ao', new THREE.Float32BufferAttribute([1, 1, 1, 1], 1));
  plate.position.y = CASE.plate;
  const { cable, metal } = cableGeometry(PITCH);
  const cableMat = surface({ roughness: 0.5, metalness: 0 });
  const metalMat = surface({ roughness: 0.22, metalness: 1, color: '#d9d9dc' });
  const body = new THREE.Group();
  body.add(caseMesh, plate, new THREE.Mesh(cable, cableMat), new THREE.Mesh(metal, metalMat));
  body.traverse((o) => { if (o.isMesh) { o.castShadow = o !== plate; o.receiveShadow = true; } });
  board.add(body);
  const bodyBody = new Body([0, 0, 0, 0, 0, 0, 1]);

  // ---- keycaps
  await document.fonts?.load('600 40px "Mona Sans Variable"').catch(() => {});
  const legends = legendTexture(BOARD, '"Mona Sans Variable", "Segoe UI", sans-serif');
  const geos = new Map();
  const capGeo = (w, r) => { const k = `${w}:${r}`; if (!geos.has(k)) geos.set(k, capGeometry(w, r)); return geos.get(k); };
  const caps = [];
  const byCode = new Map();
  BOARD.forEach((row, r) => {
    let x = -8;
    for (const [code, label, w = 1] of row) {
      const home = [x + w / 2, r - 2];
      const m = new THREE.Mesh(capGeo(w, r), capMaterial(legends, home));
      m.castShadow = m.receiveShadow = true;
      m.matrixAutoUpdate = false;
      const cap = {
        i: caps.length, code, label, w, r, x: home[0], z: home[1], role: roleOf(code), mesh: m, h: 0.42,
        body: new Body([home[0], 0, home[1], 0, 0, 0, 1]), press: new Num(0, 1500, 0.62), flip: null,
        far: Math.hypot(home[0], home[1] * 1.6), color: new THREE.Color(), ink: new THREE.Color(), lit: new Num(0, 60, 1),
      };
      m.userData.cap = cap;
      caps.push(cap);
      byCode.set(code, cap);
      board.add(m);
      x += w;
    }
  });
  const post = new THREE.InstancedMesh(block(0.476, 0.476, 0, 1, 0.05, 0.004, 1), surface({ roughness: 0.62 }), caps.length);
  post.castShadow = post.receiveShadow = true;
  post.frustumCulled = false;
  board.add(post);

  // ---- switches: under the caps, and in the library
  const inst = (geo, mat) => { const m = new THREE.InstancedMesh(geo, mat, MAX); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.setColorAt(0, new THREE.Color('#fff')); board.add(m); return m; };
  const geoTop = topHousing(), geoStem = stemGeometry(), geoBot = bottomHousing();
  const [minTop, minStem, minBot] = coarse(() => [topHousing(), stemGeometry(), bottomHousing()]);
  const tops = inst(minTop, surface({ roughness: 0.46 }));
  const clear = inst(minTop, surface({ roughness: 0.12, transparent: true, opacity: 0.4, depthWrite: false }, { physical: true }));
  const stems = inst(minStem, surface({ roughness: 0.36 }));
  const bots = inst(minBot, surface({ roughness: 0.5 }));
  clear.renderOrder = 3;
  clear.castShadow = false;
  const switches = Array.from({ length: MAX }, (_, i) => {
    const c = caps[i];
    return {
      i, body: new Body(c ? [c.x, CASE.plate, c.z, 0, 0, 0, 1] : [0, -6, 0, 0, 0, 0, 0]), press: new Num(0, 1300, 0.6), lift: new Num(0, 120, 0.7),
      item: null, own: new Num(0, 60, 1), color: new THREE.Color('#fff'), tcolor: new THREE.Color('#fff'), hide: false,
    };
  });
  let library = [];

  const hero = createHero({ geoTop, geoStem, geoBot, capGeo, legends, calm });
  scene.add(hero.group);
  const weather = createWeather({ scene, floorU, sun, bounce, fill });

  // ---- state
  let view = 'board';
  let fin = colorway('butter');
  let opts = {};
  let current = { color: '#f2e6cf', housing: 'nylon' };
  const cam = new Body([0, 0, 0, 0, 1, 24, 13, 0, 0]);
  const nod = { x: new Num(0, 260, 0.42), z: new Num(0, 260, 0.42), y: new Num(0, 320, 0.4) };
  const look = { x: new Num(0, 30, 1), y: new Num(0, 30, 1) };
  const pointer = new THREE.Vector2(9, 9);
  const held = new Set();
  const waves = [];
  let hover = null, pickedDown = null;
  let time = 0, awake = 2, ripAt = 0, ringAt = 0, focused = true, flow = 0, disposed = false, sunDrawn = -1;
  const roomNow = new THREE.Color(), roomTo = new THREE.Color();
  let last = 0, raf = 0, nap = 0, rest = 0, running = false;
  const wake = (s = 1.2) => {
    awake = Math.max(awake, s); rest = 0;
    if (running && !raf) { clearTimeout(nap); last = performance.now(); raf = requestAnimationFrame(loop); }
  };

  const lum = (c) => c.r * 0.3 + c.g * 0.59 + c.b * 0.11;
  /** The light on an open patch of floor, so the set can show exactly the finish's colour. */
  const openLight = () => scene.environmentIntensity * ENV_UP + (bounce.intensity * lum(bounce.color) + sun.intensity * lum(sun.color) * 0.807 * (1 - weather.shade() * 0.6) + fill.intensity * 0.322) / Math.PI;

  // ---------------------------------------------------------------- finishes

  function paintBody() {
    caseMat.color.set(fin.case);
    cableMat.color.set(fin.cable);
    plate.material.color.set(fin.case).multiplyScalar(fin.dark ? 0.35 : 0.5);
    glow.uLed.value.set(fin.led);
    post.material.color.set(fin.mod);
    hero.finish(fin);
  }
  const roleColor = (cap) => [fin[cap.role], cap.role === 'accent' ? fin.accLegend : cap.role === 'mod' ? fin.modLegend : fin.legend];

  function setFinish(id, { instant = false, from = null } = {}) {
    fin = colorway(id);
    roomTo.set(weather.room(fin) || fin.room);
    const at = from || { x: 0, z: 0 };
    caps.forEach((c) => {
      const [a, b] = roleColor(c);
      if (instant || calm) { c.color.set(a); c.ink.set(b); c.mesh.material.color.copy(c.color); c.mesh.material.userData.u.uInk.value.copy(c.ink); c.flip = null; if (instant) c.flip = null; } else {
        const d = Math.hypot(c.x - at.x, (c.z - at.z) * 1.5);
        c.flip = { t: -d * 0.045 - rnd(c.i) * 0.05, dur: 0.86, dir: c.x < at.x ? -1 : 1, color: new THREE.Color(a), ink: new THREE.Color(b), c0: c.mesh.material.color.clone(), i0: c.mesh.material.userData.u.uInk.value.clone(), high: 1.15 + rnd(c.i, 2) * 0.5 };
      }
    });
    paintBody();
    if (instant) roomNow.copy(roomTo);
    wake(3);
  }

  // ---------------------------------------------------------------- where everything belongs

  const homeCap = (c, o = {}) => c.body.aim([c.x, 0, c.z, 0, 0, 0, 1], { k: 78, z: 0.82, ...o });
  const homeSwitch = (s, o = {}) => { const c = caps[s.i]; s.body.aim(c ? [c.x, CASE.plate, c.z, 0, 0, 0, 1] : [s.body.cur[0], -6, s.body.cur[2], 0, 0, 0, 0], { k: 70, z: 0.95, ...o }); };
  let capsHome = true, boardUp = true;

  /** The whole keyboard, assembled, standing on the set. */
  function assemble(pose = REST, first = false) {
    const sunk = !boardUp;
    if (sunk && capsHome) { boardBody.put([pose[0], -4.6, pose[2], pose[3], pose[4], pose[5], 1]); }
    if (!capsHome) { if (sunk) boardBody.put([pose[0], -2.2, pose[2], pose[3], pose[4], pose[5], 1]); boardBody.aim(pose, { k: 46, z: 1 }); bodyBody.aim([0, 0, 0, 0, 0, 0, 1], { k: 40, z: 0.95 }); } else { bodyBody.put([0, 0, 0, 0, 0, 0, 1]); boardBody.aim(pose, { k: 40, z: 0.92 }); }
    caps.forEach((c) => { if (first) c.body.put([c.x, 0, c.z, 0, 0, 0, 1]); else homeCap(c, capsHome ? {} : { wait: 0.24 + c.far * 0.045 + rnd(c.i) * 0.08, k: 62, z: 0.78, lift: 1.25 }); });
    switches.forEach((s) => { s.own.to = 0; s.lift.to = 0; if (capsHome || first) { homeSwitch(s); if (caps[s.i]) s.body.put([caps[s.i].x, CASE.plate, caps[s.i].z, 0, 0, 0, 1]); } else homeSwitch(s, { wait: rnd(s.i, 5) * 0.12 }); });
    capsHome = true; boardUp = true;
  }
  /** The board goes down through the floor in one piece. */
  function sink() {
    if (boardUp) boardBody.aim([boardBody.to[0], -5.2, boardBody.to[2], boardBody.to[3], boardBody.to[4], 0, 1], { k: 34, z: 1 });
    switches.forEach((s) => { s.lift.to = 0; });
    boardUp = false;
  }

  let grid = [];
  /** The caps leave and the switches underneath line up, each in its own colour. */
  function layLibrary(ids, fresh) {
    const n = ids.length;
    const aspect = Math.max(1.1, camera.aspect * 1.25);
    const cols = Math.max(1, Math.min(n, Math.ceil(Math.sqrt(n * aspect * 1.5))));
    const rows = Math.ceil(n / cols);
    const gap = 1.24;
    grid = ids;
    const spot = new Map(ids.map((id, i) => {
      const r = Math.floor(i / cols), inRow = r === rows - 1 ? n - r * cols : cols;
      return [id, [(i % cols - (inRow - 1) / 2) * gap, (r - (rows - 1) / 2) * gap]];
    }));
    switches.forEach((s, i) => {
      const at = s.item && spot.get(s.item.id);
      const wait = fresh ? 0.16 + (at ? Math.hypot(at[0], at[1]) * 0.035 : 0) : (at ? Math.hypot(at[0], at[1]) * 0.018 : 0);
      s.own.to = s.item ? 1 : 0;
      if (at) s.body.aim([at[0], 0.29, at[1], 0, 0, 0, 1], { wait, k: 52, z: 0.85, lift: 1.5 });
      else s.body.aim([s.body.cur[0], -1.1, s.body.cur[2], 0, 0, 0, 1], { wait: fresh ? 0.05 : 0, k: 60, z: 1 });
    });
    // The words above need the top third, so the rows sit below it.
    return { w: Math.max(8.4, cols * gap + 1.4), h: Math.max(5.5, rows * gap * 1.72 + 1.2) };
  }

  /** Far enough right to clear a list 520 px wide, on any window. */
  const beside = () => 0.38 + Math.max(0, 2 * (535 / (canvas.clientWidth || 1220) - 0.437));
  const VIEWS = {
    board: () => {
      assemble();
      return [0.25, 0.6, -0.1, -0.2, 0.92, 21.6, 14.4, 0.02, -0.11];
    },
    switches: (fresh) => {
      if (!boardUp && capsHome) { boardBody.put([0, 0, 0, 0, 0, 0, 1]); caps.forEach((c) => c.body.put([c.x * 2.2, 17, c.z * 2 + 3, 0, 0, 0, 1])); bodyBody.put([0, -5, 0, 0, 0, 0, 1]); switches.forEach((s) => s.body.put([caps[s.i]?.x || 0, -1.4, caps[s.i]?.z || 0, 0, 0, 0, 1])); }
      boardBody.aim([0, 0, 0, 0, 0, 0, 1], { k: 40, z: 1 });
      bodyBody.aim([0, -5, 0, 0, 0, 0, 1], { wait: 0.18, k: 26, z: 1 });
      if (capsHome && boardUp) caps.forEach((c) => c.body.aim([c.x * 2.1 + (rnd(c.i) - 0.5) * 4, 15 + rnd(c.i, 3) * 4, c.z * 2.2 + 5, (rnd(c.i, 4) - 0.5) * 5, (rnd(c.i, 5) - 0.5) * 3, (rnd(c.i, 6) - 0.5) * 5, 1], { wait: c.far * 0.03 + rnd(c.i) * 0.05, k: 15, z: 1, lift: 1.3 }));
      capsHome = false; boardUp = true;
      const f = layLibrary(opts.ids || library.map((x) => x.id), fresh);
      return [0, 0.2, 0, 0, 0.8, f.w, f.h, 0, -0.2];
    },
    forge: () => { sink(); return hero.view(opts); },
    tone: () => { sink(); return hero.toneView(); },
    weather: () => {
      assemble([0, 1.275, 0, PITCH, 0.0, 0, 1]);
      return [0, 0.5, -0.6, 0.42, 0.56, 24, 15.5, 0, -0.03];
    },
    more: () => {
      assemble();
      return [0.4, 0.35, -2.2, Math.PI - 0.62, 0.5, 26, 17, 0.3, -0.02];
    },
    score: () => {
      assemble();
      return [0, 0.5, 0, 0.0, 0.8, 22.5, 15, 0, -0.06];
    },
    rules: () => {
      assemble();
      return [0, 0.35, -0.4, -0.72, 0.62, 34, 20, beside(), 0.0];
    },
    settings: () => {
      assemble();
      return [0.6, 0.4, -0.2, 0.6, 0.66, 34, 20, beside(), 0.0];
    },
    stats: () => layStats(),
  };

  // ---- the caps as a chart
  let chart = { mode: 'keys' };
  const ones = caps.filter((c) => c.w === 1);
  function layStats() {
    const { mode = 'keys', heat = {}, bars = [] } = opts;
    if (mode === 'keys') {
      assemble([0, 1.275, 0, PITCH, 0, 0, 1]);
      caps.forEach((c) => { const h = heat[c.code] || 0; c.body.aim([c.x, h * 2.5, c.z, 0, 0, 0, 1], { wait: 0.1 + c.far * 0.03, k: 40, z: 0.72 }); });
      return [0, 1.0, 0, -0.5, 0.7, 25, 17, 0, -0.06];
    }
    if (!boardUp) { boardBody.put([0, 0, 0, 0, 0, 0, 1]); bodyBody.put([0, -5, 0, 0, 0, 0, 1]); }
    boardBody.aim([0, 0, 0, 0, 0, 0, 1], { k: 40, z: 1 });
    bodyBody.aim([0, -5, 0, 0, 0, 0, 1], { k: 26, z: 1 });
    capsHome = false; boardUp = true;
    const n = bars.length, sum = bars.reduce((a, b) => a + b, 0);
    // Share the caps out so each one stands for the same number of presses.
    const exact = bars.map((b) => (sum ? (b / sum) * ones.length : 0));
    const count = exact.map(Math.floor);
    let left = sum ? ones.length - count.reduce((a, b) => a + b, 0) : 0;
    exact.map((e, i) => [e - count[i], i]).sort((a, b) => b[0] - a[0]).forEach(([, i]) => { if (left > 0 && bars[i] > 0) { count[i]++; left--; } });
    const gap = n > 14 ? 1.05 : 1.34;
    const slots = [];
    count.forEach((k, i) => { for (let j = 0; j < k; j++) slots.push([(i - (n - 1) / 2) * gap, j * 0.46, i, j]); });
    const free = new Set(ones);
    for (const [x, y, i, j] of slots) {
      let best = null, bd = 1e9;
      for (const c of free) { const d = Math.abs(c.x - (x / (n * gap)) * 15) + Math.abs(c.z) * 0.1 + rnd(c.i, 9); if (d < bd) { bd = d; best = c; } }
      free.delete(best);
      best.body.aim([x, y, 0, 0, 0, 0, 1], { wait: i * 0.018 + j * 0.055 + 0.05, k: 46, z: 0.8, lift: 1.6 });
    }
    // Everything else lies down out of sight.
    caps.forEach((c) => { if (c.w !== 1 || free.has(c)) c.body.aim([c.x, -2, c.z, 0, 0, 0, 1], { wait: rnd(c.i) * 0.1, k: 40, z: 1 }); });
    switches.forEach((s) => s.body.aim([s.body.cur[0], -2, s.body.cur[2], 0, 0, 0, 1], { k: 50, z: 1 }));
    chart = { mode, n, gap };
    const tall = Math.max(4, ...count) * 0.46 + 0.6;
    return [0, tall * 0.42, 0, 0.0, 0.2, Math.max(n * gap + 3, 17), Math.max(7.5, tall + 4.6), 0, -0.02];
  }

  /** The first thing you see: the board rises and its caps rain into place. Opening on another screen skips it. */
  function intro(first) {
    if (calm || !['board', 'more', 'score', 'rules', 'settings', 'weather'].includes(first)) return;
    boardBody.put([0, -1.6, 0, PITCH, 0.5, 0, 1]);
    caps.forEach((c) => c.body.put([c.x * 1.5 + (rnd(c.i) - 0.5) * 5, 10 + rnd(c.i, 3) * 5, c.z * 2 + 3, (rnd(c.i, 4) - 0.5) * 5, (rnd(c.i, 5) - 0.5) * 3, (rnd(c.i, 6) - 0.5) * 5, 1]));
    capsHome = false; boardUp = true;
  }

  /** A view, nudged or zoomed for a page that puts its words elsewhere (the website). */
  const framed = (p) => { const [x = 0, y = 0] = opts.move || [], z = opts.zoom || 1; return [...p.slice(0, 5), p[5] / z, p[6] / z, p[7] + x, p[8] + y]; };

  function go(next, o = {}) {
    const fresh = next !== view;
    const prev = view;
    view = next; opts = o;
    hover = null;
    if (prev === 'switches' && next === 'forge') { const s = switches.find((x) => x.item?.id === o.id); if (s) { hero.from(worldOf(s)); s.hide = true; } }
    if (prev === 'board' && next === 'tone') { const c = byCode.get(20); hero.from(capWorld(c), 'tone'); }
    if (next !== 'forge') switches.forEach((s) => { s.hide = false; });
    hero.mode(next === 'forge' ? 'forge' : next === 'tone' ? 'tone' : null, o);
    weather.mode(next === 'weather' ? o.kind : null);
    roomTo.set(weather.room(fin) || fin.room);
    cam.aim(framed((VIEWS[next] || VIEWS.board)(fresh)), { k: fresh ? 24 : 34, z: 1 });
    wake(2);
  }

  const tmpV = new THREE.Vector3(), tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3(), tmpC = new THREE.Color(), tmpC2 = new THREE.Color();
  const worldOf = (s) => { const p = s.body.cur; return new THREE.Vector3(p[0], p[1], p[2]).applyMatrix4(board.matrixWorld); };
  const capWorld = (c) => new THREE.Vector3(c.body.cur[0], c.body.cur[1], c.body.cur[2]).applyMatrix4(board.matrixWorld);

  // ---------------------------------------------------------------- playing it

  function key(code, down, strength = 1) {
    wake(1.6);
    if (down) held.add(code); else held.delete(code);
    const c = byCode.get(code) || (code === 57 ? null : byCode.get(20));
    if (c && byCode.has(code)) {
      c.press.to = down ? 1 : 0;
      if (down) c.press.d += 26;
    }
    if (down) {
      const at = c || { x: 0, z: 0 };
      const r = glow.uRip.value[ripAt++ % RIPPLES];
      r.set(at.x, at.z, 0, (0.75 + flow * 0.5) * strength);
      nod.x.d += (at.z * 0.012 + 0.006) * 1; nod.z.d -= at.x * 0.0032; nod.y.d -= 0.14;
    }
    if (view === 'switches' && !down) switches.forEach((s) => { if (s.i !== pickedDown?.i) s.press.to = 0; });
    if (view === 'forge' || view === 'tone') { hero.press(down); if (down) ring(hero.at.x, hero.at.z, view === 'tone' ? 0.16 : 0.09); }
  }
  /** A ring of light running across the set. */
  function ring(x, z, power = 0.1) { floorU.uRing.value[ringAt++ % 6].set(x, z, 0, power); wake(2.4); }
  /** A note: the board moves like water, starting at the key that played it. */
  function wave(code, power = 1) {
    const c = byCode.get(code) || caps[34];
    waves.push({ x: c.x, z: c.z, t: 0, p: power });
    if (waves.length > 9) waves.shift();
    wake(3);
  }
  /** The whole board rolls once, from the middle out: a new switch has gone in. */
  function roll() {
    if (view !== 'board') return;
    caps.forEach((c) => { setTimeout(() => { if (held.has(c.code)) return; c.press.to = 1; c.press.d += 10; wake(1); setTimeout(() => { if (!held.has(c.code)) c.press.to = 0; }, 85); }, calm ? 0 : c.far * 42 + rnd(c.i) * 30); });
  }

  // ---------------------------------------------------------------- pointing at it

  const ray = new THREE.Raycaster();
  function hit(e) {
    const r = canvas.getBoundingClientRect();
    pointer.set(((e.clientX - r.left) / r.width) * 2 - 1, -(((e.clientY - r.top) / r.height) * 2 - 1));
    ray.setFromCamera(pointer, camera);
    if (view === 'switches') {
      let best = null, bd = 0.62;
      const o = ray.ray.origin.clone(), d = ray.ray.direction;
      const t = (0.25 - o.y) / d.y;
      const p = o.addScaledVector(d, t);
      for (const s of switches) { if (!s.item || s.body.to[1] < -0.5) continue; const q = Math.max(Math.abs(s.body.cur[0] - p.x), Math.abs(s.body.cur[2] - p.z)); if (q < bd) { bd = q; best = s; } }
      return best && { s: best };
    }
    if (view === 'forge' || view === 'tone') return hero.hit(ray) ? { hero: true } : null;
    const h = ray.intersectObjects(caps.map((c) => c.mesh), false)[0];
    return h ? { cap: h.object.userData.cap } : null;
  }
  canvas.addEventListener('pointermove', (e) => {
    const r = canvas.getBoundingClientRect();
    look.x.to = ((e.clientX - r.left) / r.width) * 2 - 1;
    look.y.to = ((e.clientY - r.top) / r.height) * 2 - 1;
    wake(1);
    const h = hit(e);
    const s = h?.s || null;
    if (s !== hover) { hover = s; on.hover?.(s ? s.item.id : null); }
    canvas.style.cursor = h ? 'pointer' : 'default';
  });
  canvas.addEventListener('pointerleave', () => { look.x.to = look.y.to = 0; if (hover) { hover = null; on.hover?.(null); } wake(1); });
  let downOn = null;
  canvas.addEventListener('pointerdown', (e) => {
    document.activeElement?.blur?.();
    const h = hit(e);
    if (!h) return;
    canvas.setPointerCapture(e.pointerId);
    downOn = h;
    if (h.s) { pickedDown = h.s; pressSwitch(h.s, true); on.pick?.(h.s.item.id, true, e.shiftKey); }
    else if (h.cap) { key(h.cap.code, true); on.cap?.(h.cap.code, true); }
    else if (h.hero) { key(-1, true); on.hero?.(true, e.shiftKey); }
  });
  const up = (e) => {
    const h = downOn; downOn = null;
    if (!h) return;
    if (h.s) { pressSwitch(h.s, false); pickedDown = null; on.pick?.(h.s.item.id, false, e.shiftKey); }
    else if (h.cap) { key(h.cap.code, false); on.cap?.(h.cap.code, false); }
    else if (h.hero) { key(-1, false); on.hero?.(false, e.shiftKey); }
  };
  canvas.addEventListener('pointerup', up);
  canvas.addEventListener('pointercancel', up);
  function pressSwitch(s, down) { s.press.to = down ? 1 : 0; if (down) { s.press.d += 20; const w = worldOf(s); ring(w.x, w.z, 0.1); } wake(1.5); }

  // ---------------------------------------------------------------- the library's contents

  let marked = { selected: null, used: null };
  function setLibrary(list) {
    library = list;
    switches.forEach((s, i) => {
      const it = list[i] || null;
      s.item = it;
      if (it) { s.tcolor.set(it.color); s.body.cur[6] = s.body.cur[6] || 1; s.body.to[6] = 1; }
    });
    wake();
  }
  function mark(selected, used) { marked = { selected, used }; wake(1); }
  function setCurrent(c) { current = c; hero.current(c); wake(2); }

  // ---------------------------------------------------------------- every frame

  const poseMatrix = (p, m, y = 0, rx = 0) => m.compose(tmpV.set(p[0], p[1] + y, p[2]), tmpQ.setFromEuler(tmpE.set(p[3] + rx, p[4], p[5])), tmpS.setScalar(Math.max(0.0001, p[6])));

  function update(dt) {
    time += dt;
    let busy = false;
    const live = (b) => { if (b) busy = true; };
    live(boardBody.step(dt)); live(bodyBody.step(dt));
    for (const n of [nod.x, nod.y, nod.z, look.x, look.y]) live(n.step(dt));
    const bp = boardBody.cur, still = view === 'weather' ? weather.sway(time) : null;
    board.position.set(bp[0], bp[1] + nod.y.v + (still?.y || 0), bp[2]);
    board.rotation.set(bp[3] + nod.x.v + (still?.rx || 0), bp[4], bp[5] + nod.z.v + (still?.rz || 0));
    board.updateMatrixWorld();
    const qp = bodyBody.cur;
    body.position.set(qp[0], qp[1], qp[2]);
    body.visible = qp[1] > -4.7 && bp[1] > -4.5;

    for (let i = waves.length - 1; i >= 0; i--) { waves[i].t += dt; if (waves[i].t > 2.6) waves.splice(i, 1); else busy = true; }
    for (const r of glow.uRip.value) if (r.z < 1.6) { r.z += dt; busy = true; }
    for (const r of floorU.uRing.value) if (r.z < 5) { r.z += dt; busy = true; }
    const base = view === 'board' || view === 'weather' || view === 'score' ? 0.05 + flow * 0.2 : 0.04;
    glow.uBase.value += (base - glow.uBase.value) * Math.min(1, dt * 3);

    // caps
    let postN = 0;
    for (const c of caps) {
      const b = c.body;
      live(b.step(dt)); live(c.press.step(dt)); live(c.lit.step(dt));
      let y = -Math.min(1.12, Math.max(-0.12, c.press.v)) * 0.2, rx = 0, lit = 0;
      for (const w of waves) {
        const d = Math.hypot(c.x - w.x, c.z - w.z), q = d - w.t * 9;
        const a = Math.exp(-q * q * 0.32) * Math.exp(-w.t * 1.7) * Math.min(1, w.t * 9) * w.p;
        y += a * 0.62; lit += a;
      }
      const f = c.flip;
      if (f) {
        busy = true;
        f.t += dt;
        const t = Math.min(1, Math.max(0, f.t / f.dur));
        y += 4 * t * (1 - t) * f.high;
        rx = -ease(t) * Math.PI * 2;
        const m = Math.min(1, Math.max(0, (t - 0.3) / 0.3));
        c.mesh.material.color.copy(f.c0).lerp(f.color, m);
        c.mesh.material.userData.u.uInk.value.copy(f.i0).lerp(f.ink, m);
        if (t >= 1) { c.flip = null; c.press.d += 9; const r = glow.uRip.value[ripAt++ % RIPPLES]; if (c.i % 6 === 0) r.set(c.x, c.z, 0, 0.35); }
      }
      const m = c.mesh;
      m.visible = b.cur[1] < 13.5 && b.cur[1] > -1.9;
      if (m.visible) {
        // Landing on its switch a cap gives a little, but never goes through it.
        if (capsHome && view !== 'stats' && b.cur[1] < 0) y += Math.max(-0.12, b.cur[1] * 0.5) - b.cur[1];
        poseMatrix(b.cur, m.matrix, y, rx);
        m.matrixWorldNeedsUpdate = true;
        const open = Math.min(1, Math.max(0, (b.cur[1] + Math.max(0, y)) * 1.1 + (view === 'stats' && opts.mode !== 'keys' ? 0.35 : 0)));
        m.material.userData.u.uOpen.value = open * 0.8;
        m.material.userData.u.uLit.value = Math.min(1, lit * 0.9 + c.lit.v);
      }
      if (view === 'stats' && b.cur[1] > 0.02 && capsHome && c.w) {
        tmpM.compose(tmpV.set(b.cur[0], CASE.plate, b.cur[2]), tmpQ.identity(), tmpS.set((c.w - 0.12) / 0.952, b.cur[1] - CASE.plate + y, 0.9));
        post.setMatrixAt(postN, tmpM);
        post.setColorAt(postN++, tmpC.set('#ffffff'));
      }
    }
    post.count = postN;
    post.visible = postN > 0;
    if (postN) { post.instanceMatrix.needsUpdate = true; if (post.instanceColor) post.instanceColor.needsUpdate = true; }

    // switches
    const showAll = view === 'switches' || !capsHome || caps[0].body.cur[1] > 0.3 || !caps.every((c) => c.body.still);
    let nTop = 0, nClear = 0, n = 0;
    for (const s of switches) {
      live(s.body.step(dt)); live(s.press.step(dt)); live(s.lift.step(dt)); live(s.own.step(dt));
      const sel = view === 'switches' && s.item && (s === hover || s.item.id === marked.selected);
      s.lift.to = sel ? (s.item.id === marked.selected ? 0.34 : 0.16) : 0;
      if (s.lift.to !== s.lift.v) busy = true;
      const p = s.body.cur;
      const off = s.hide || p[6] < 0.01 || (!s.item && s.i >= caps.length) || p[1] < -1.05 && view === 'switches';
      if (off || !(showAll || busy)) continue;
      poseMatrix(p, tmpM, s.lift.v);
      const own = s.own.v;
      const housing = own > 0.5 ? s.item?.housing : current.housing;
      const see = housing === 'pc';
      (see ? clear : tops).setMatrixAt(see ? nClear : nTop, tmpM);
      bots.setMatrixAt(n, tmpM);
      poseMatrix(p, tmpM, s.lift.v - Math.min(1.1, Math.max(-0.1, s.press.v)) * 0.18);
      stems.setMatrixAt(n, tmpM);
      s.color.set(current.color);
      if (s.item) s.color.lerp(s.tcolor, own);
      stems.setColorAt(n, s.color);
      const [top, bot] = housings(s.color, housing);
      bots.setColorAt(n++, bot);
      if (see) clear.setColorAt(nClear++, top); else tops.setColorAt(nTop++, top);
    }
    for (const [m, count] of [[tops, nTop], [clear, nClear], [stems, n], [bots, n]]) { m.count = count; m.visible = count > 0; m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }

    live(hero.update(dt, time, { ring, look }));
    weather.update(dt, time, { fin });

    // the room
    const d = Math.abs(roomNow.r - roomTo.r) + Math.abs(roomNow.g - roomTo.g) + Math.abs(roomNow.b - roomTo.b);
    if (d > 0.002) { roomNow.lerp(roomTo, 1 - Math.exp(-dt * 4.2)); busy = true; } else roomNow.copy(roomTo);
    floorU.uRoom.value.copy(roomNow).multiplyScalar(weather.lift());
    floorU.uRef.value = openLight();
    renderer.setClearColor(roomNow);
    bounce.color.copy(roomNow).lerp(tmpC.set('#fff'), 0.4);
    bounce.groundColor.copy(roomNow);
    floorU.uTint.value.copy(tmpC.set('#fff')).lerp(roomNow, 0.35);
    const up = Math.max(0, 1 - Math.max(0, bp[1] - 1.27) * 0.6);
    floorU.uBoard.value.set(bp[0], bp[2], bp[4], body.visible && bp[1] > -1 && qp[1] > -1.2 ? up * Math.max(0, 1 + 4 * Math.min(0, bp[1] + qp[1])) : 0);
    floorU.uThing.value.copy(hero.shadow);
    floorU.uTime.value = time;

    // camera
    live(cam.step(dt));
    place();
    return busy;
  }

  /** A switch wears its stem's colour: a pale top, a deeper bottom. */
  const hsl = { h: 0, s: 0, l: 0 };
  function housings(color, housing) {
    color.getHSL(hsl, THREE.SRGBColorSpace);
    const night = hsl.l < 0.28, s = Math.min(0.78, hsl.s * 0.8);
    if (housing === 'pc') tmpC.setHSL(hsl.h, s * 0.6, 0.93, THREE.SRGBColorSpace);
    else tmpC.setHSL(hsl.h, s * (housing === 'nylon' ? 0.85 : 0.6), night ? 0.24 : housing === 'nylon' ? 0.8 : 0.88, THREE.SRGBColorSpace);
    tmpC2.setHSL(hsl.h, s * 0.9, night ? 0.13 : Math.max(0.42, Math.min(0.78, hsl.l * 0.62 + 0.2)), THREE.SRGBColorSpace);
    return [tmpC, tmpC2];
  }

  function place() {
    const [tx, ty, tz, az, el, w, h, sx, sy] = cam.cur;
    const a = az + (calm ? 0 : look.x.v * 0.045), e = el - (calm ? 0 : look.y.v * 0.03);
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    const dist = Math.max(w / (2 * tan * camera.aspect), h / (2 * tan));
    camera.position.set(tx + Math.sin(a) * Math.cos(e) * dist, ty + Math.sin(e) * dist, tz + Math.cos(a) * Math.cos(e) * dist);
    camera.up.set(0, 1, 0);
    camera.lookAt(tx, ty, tz);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[8] -= sx;
    camera.projectionMatrix.elements[9] -= sy;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.updateMatrixWorld();
  }

  function draw() {
    const light = weather.shade();
    if (Math.abs(time - sunDrawn) > 1 / 32 || sunDrawn < 0 || sunDrawn > time) { sunTex.draw(calm ? 0 : time, light); sunDrawn = time; }
    renderer.shadowMap.needsUpdate = rest === 0 || weather.on();
    renderer.render(scene, camera);
  }

  // ---- loop: full speed while something moves, slower for the light alone, asleep when nobody looks
  let slow = 0, frames = 0, quality = 1;
  function loop(t) {
    raf = 0;
    if (disposed || !running) return;
    const dt = Math.max(0.001, Math.min(0.05, (t - last) / 1000));
    last = t;
    const busy = update(dt);
    if (busy) awake = Math.max(awake, 0.25); else awake -= dt;
    if (awake <= 0) rest += dt;
    draw();
    on.frame?.();
    // Only a machine that really struggles gets a softer picture.
    if (busy && dt < 0.05) { frames++; if (dt > 0.036) slow++; if (frames >= 90) { if (slow > 60 && quality > 0.55) { quality *= 0.8; size(); } frames = slow = 0; } }
    if (raf) return;
    if (awake > 0) raf = requestAnimationFrame(loop);
    else if (focused && !calm && (weather.on() || rest < 12)) nap = setTimeout(() => { raf = requestAnimationFrame(loop); }, weather.on() ? 10 : 28);
  }

  function size() {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1) * quality);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (view === 'switches') cam.aim(framed(VIEWS.switches(false)), { k: 60, z: 1 });
    if (view === 'rules' || view === 'settings') { cam.to[7] = beside(); cam.still = false; }
    wake(0.5);
  }
  new ResizeObserver(size).observe(canvas);
  size();
  setFinish('butter', { instant: true });
  assemble(REST, true);

  const api = {
    go, intro, key, wave, roll, ring, setFinish, setLibrary, setCurrent, mark, wake,
    get view() { return view; },
    start() { running = true; wake(2); },
    stop() { running = false; cancelAnimationFrame(raf); clearTimeout(nap); raf = 0; },
    /** Draws exactly `dt` later: for films and checks. */
    tick(dt = 1 / 60) { update(dt); draw(); on.frame?.(); },
    snap() { for (let i = 0; i < 700; i++) update(1 / 60); draw(); on.frame?.(); },
    setFocus(f) { focused = f; if (f) wake(1.5); },
    setFlow(f) { flow = f; wake(0.4); },
    weather: (kind, level) => { weather.mode(view === 'weather' ? kind : null); weather.level(level); roomTo.set(weather.room(fin) || fin.room); wake(2); },
    forge: hero.set, tone: hero.setTone, part: (k) => { opts.part = k; cam.aim(framed(hero.view(opts)), { k: 30, z: 1 }); hero.focus(k); wake(3); },
    /** Where a point of the set is on screen, in CSS pixels. */
    project(x, y, z) { tmpV.set(x, y, z).project(camera); return [(tmpV.x * 0.5 + 0.5) * canvas.clientWidth, (-tmpV.y * 0.5 + 0.5) * canvas.clientHeight]; },
    spotOf(id) { const s = switches.find((q) => q.item?.id === id); return s ? worldOf(s) : null; },
    get chart() { return chart; },
    hero,
    debug: { scene, sun, bounce, renderer, camera, floorU },
    get stats() { return { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, quality }; },
    dispose() { disposed = true; api.stop(); renderer.dispose(); },
  };
  // Shaders are slow to build the first time. The board's own come first; the rest are made one by one once its caps
  // have landed, so neither the opening nor the first visit to a screen stutters.
  place();
  await Promise.all([floor, body, caps[0].mesh, tops].map((o) => renderer.compileAsync(o, camera, scene)));
  setTimeout(async () => {
    const kinds = new Map();
    scene.traverse((o) => { if (o.material) kinds.set(o.userData.cap ? 'cap' : o.material.uuid, o); });
    // Clear plastic is drawn over a second picture of the room, and that picture needs shaders of its own.
    const other = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    for (const target of [null, other]) for (const o of kinds.values()) {
      if (disposed) return;
      renderer.setRenderTarget(target);
      renderer.compile(o, camera, scene);
      renderer.setRenderTarget(null);
      await new Promise((r) => setTimeout(r, 60));
    }
    other.dispose();
  }, 1900);
  return api;
}
