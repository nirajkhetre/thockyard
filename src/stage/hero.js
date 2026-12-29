// The one object you hold: a slice of a keyboard in the Forge, a single keycap in Tone.
import * as THREE from 'three';
import { Body, Num } from './motion.js';
import { surface } from './materials.js';
import { capGeometry, spring as springGeometry, pins, slab, tray, block, join } from './geo.js';

const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));

// Things you can tell apart by looking: wood grain, carbon weave, brushed metal, glass fibre, a fine cast texture.
const STUFF = {
  key: 'stuff',
  head: /* glsl */`
    uniform float uKind; uniform vec3 uSecond;
    float hh( vec3 p ) { return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 ); }
    float nn( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3.0 - 2.0 * f );
      return mix( mix( mix( hh( i ), hh( i + vec3( 1, 0, 0 ) ), f.x ), mix( hh( i + vec3( 0, 1, 0 ) ), hh( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
        mix( mix( hh( i + vec3( 0, 0, 1 ) ), hh( i + vec3( 1, 0, 1 ) ), f.x ), mix( hh( i + vec3( 0, 1, 1 ) ), hh( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }`,
  color: /* glsl */`
    float mk = 0.0;
    if ( uKind > 0.5 && uKind < 1.5 ) { vec3 q = vAt * vec3( 1.6, 9.0, 9.0 ); float r = nn( q * 0.5 ) * 5.0 + vAt.z * 9.0 + vAt.y * 13.0; mk = 0.34 * ( 0.5 + 0.5 * sin( r * 1.7 ) ) + 0.4 * nn( vAt * vec3( 3.0, 38.0, 38.0 ) ); }
    else if ( uKind > 1.5 && uKind < 2.5 ) { vec2 q = ( vAt.xz + vAt.y ) * 17.0; vec2 c = floor( q ); float w = mod( c.x + c.y, 4.0 ) < 2.0 ? sin( fract( q.x ) * 3.1416 ) : 0.35 * sin( fract( q.y ) * 3.1416 ); mk = w; }
    else if ( uKind > 2.5 && uKind < 3.5 ) { mk = nn( vec3( vAt.x * 1.4, vAt.y * 46.0, vAt.z * 46.0 ) ); }
    else if ( uKind > 3.5 && uKind < 4.5 ) { mk = 0.5 * nn( vec3( vAt.x * 60.0, vAt.y, vAt.z * 9.0 ) ) + 0.5 * nn( vec3( vAt.x * 9.0, vAt.y, vAt.z * 60.0 ) ); }
    else if ( uKind > 4.5 ) { mk = nn( vAt * 90.0 ); }
    diffuseColor.rgb = mix( diffuseColor.rgb, uSecond, mk );`,
  rough: 'if ( uKind > 2.5 && uKind < 3.5 ) roughnessFactor = clamp( roughnessFactor + ( mk - 0.5 ) * 0.22, 0.05, 1.0 ); if ( uKind > 1.5 && uKind < 2.5 ) roughnessFactor = mix( 0.55, 0.22, mk );',
};
const stuff = (o = {}) => surface(o, { physical: true, extra: STUFF, uniforms: { uKind: { value: 0 }, uSecond: { value: new THREE.Color() } } });
const glass = (o = {}) => surface({ transmission: 1, roughness: 0.08, thickness: 0.35, ior: 1.5, ...o }, { physical: true });

export function createHero({ geoTop, geoStem, geoBot, calm }) {
  const group = new THREE.Group();
  group.visible = false;
  const pose = new Body([0, 0, 0, 0, 0.5, 0, 1]);
  const at = new THREE.Vector3();
  const shadow = new THREE.Vector4(0, 0, 0.5, 0);
  let fin = null, mode = null, focus = 'type', isDown = false;
  let parts = { type: 'linear', stem: 'pom', housing: 'nylon', plate: 'fr4', mount: 'gasket', case: 'alu', caps: 'pbt', profile: 'cherry', spring: 0.45, lube: 0.8, foam: 0.6, color: '#f2e6cf' };

  // ---------------------------------------------------------------- the slice

  const slice = new THREE.Group();
  group.add(slice);
  const layers = {};
  /** Each layer can be solid or see-through; only one of the two is ever drawn. */
  const layer = (name, geo, y0, y1, k) => {
    const g = new THREE.Group();
    const solid = new THREE.Mesh(geo, stuff());
    const see = new THREE.Mesh(geo, glass());
    see.visible = false;
    solid.material.userData.u.uOpen.value = see.material.userData.u.uOpen.value = 0.55;
    solid.castShadow = solid.receiveShadow = see.castShadow = true;
    g.add(solid, see);
    slice.add(g);
    layers[name] = { name, g, solid, see, y0, y1, y: new Num(y0, k, 0.62), z: new Num(0, 70, 0.8), grow: new Num(0, 60, 0.9), h: 1 };
    return layers[name];
  };
  const HALF = 0.92;
  const capGeos = Object.fromEntries(['cherry', 'xda', 'sa'].map((p) => [p, capGeometry(1, 2, p)]));
  layer('cap', capGeos.cherry, 0.37, 2.36, 200);
  layer('top', geoTop, 0, 1.62, 185);
  layer('stem', geoStem, 0, 0.86, 170);
  layer('spring', springGeometry(0.42, 9, 0.014), -0.16, 0.34, 155);
  layer('bottom', geoBot, 0, 0.12, 140);
  layer('pins', pins(), 0, 0.12, 140);
  layer('plate', slab(HALF, -0.075, 0, 0.368), 0, -0.56, 130);
  layer('mount', new THREE.BufferGeometry(), 0, -0.72, 120);
  layer('foam', slab(HALF - 0.14, -0.2, 0, 0.4), -0.1, -0.98, 112);
  layer('case', tray(HALF + 0.16, -0.78, 0.14), 0, -1.32, 100);

  const four = (f) => join(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, z]) => f(x, z)));
  const mounts = {
    gasket: join(...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([x, z]) => block(x ? 0.045 : 0.34, z ? 0.045 : 0.34, -0.16, -0.075, 0.03, 0.025).translate(x * (HALF - 0.055), 0, z * (HALF - 0.055)))),
    top: four((x, z) => join(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 24).translate(0, -0.05, 0), new THREE.CylinderGeometry(0.035, 0.035, 0.26, 16).translate(0, -0.18, 0)).translate(x * 0.76, 0, z * 0.76)),
    tray: four((x, z) => join(new THREE.CylinderGeometry(0.06, 0.085, 0.3, 6).translate(0, -0.22, 0)).translate(x * 0.6, 0, z * 0.6)),
  };
  layers.mount.solid.geometry = layers.mount.see.geometry = mounts.gasket;

  const LOOKS = {
    stem: { pom: { roughness: 0.34 }, nylon: { roughness: 0.62, kind: 5, second: 0.93 }, pc: { see: 1, roughness: 0.1 }, ly: { roughness: 0.16, clearcoat: 1 }, upe: { roughness: 0.48, sheen: 0.7 } },
    housing: { nylon: { roughness: 0.58, kind: 5, second: 0.94 }, pom: { roughness: 0.32, white: 1 }, pc: { see: 1, roughness: 0.05, white: 1 } },
    plate: {
      brass: { color: '#d3a24a', second: '#f0cb7c', metalness: 1, roughness: 0.24, kind: 3 }, alu: { color: '#c3c7cd', second: '#e6e8eb', metalness: 1, roughness: 0.34, kind: 3 },
      fr4: { color: '#2c6b4b', second: '#3d8460', roughness: 0.42, kind: 4, clearcoat: 0.6 }, carbon: { color: '#16171a', second: '#5a5e66', roughness: 0.4, kind: 2, clearcoat: 1 },
      pc: { see: 1, color: '#f4fbff', roughness: 0.32 }, pom: { color: '#fbfaf6', roughness: 0.42 }, none: { gone: 1 },
    },
    mount: { gasket: { color: 'accent', roughness: 0.9 }, top: { color: '#e0b45a', metalness: 1, roughness: 0.25 }, tray: { color: '#d8b060', metalness: 1, roughness: 0.3 } },
    case: { alu: { color: 'case', roughness: 0.36, metalness: 0.35, kind: 5, second: 0.97 }, plastic: { color: 'cap', roughness: 0.28 }, wood: { color: '#a86c3f', second: '#5f3519', roughness: 0.46, kind: 1, clearcoat: 0.35 }, acrylic: { see: 1, color: '#ffffff', roughness: 0.16 } },
    caps: { pbt: { roughness: 0.72, kind: 5, second: 0.95 }, abs: { roughness: 0.2, clearcoat: 0.5 }, pom: { roughness: 0.4 }, resin: { see: 1, roughness: 0.12, tint: 1 }, ceramic: { white: 1, roughness: 0.08, clearcoat: 1 }, metal: { color: '#c9ccd2', second: '#eceef0', metalness: 1, roughness: 0.26, kind: 3 } },
  };
  function wear(name, look, base) {
    const l = layers[name];
    if (look.gone) { l.solid.visible = l.see.visible = false; return; }
    l.solid.visible = !look.see; l.see.visible = !!look.see;
    const m = look.see ? l.see.material : l.solid.material;
    const c = look.white ? '#fbfbf8' : look.color ? fin[look.color] || look.color : base;
    m.color.set(c);
    m.roughness = look.roughness ?? 0.4;
    if (look.see) { m.attenuationColor.set(look.tint ? fin.accent : name === 'case' ? '#dff3f2' : parts.color); m.attenuationDistance = look.tint ? 0.42 : name === 'case' ? 1.1 : 0.5; m.thickness = name === 'cap' ? 0.4 : 0.3; m.envMapIntensity = 1.9; m.roughness += 0.1; if (look.tint) m.color.set('#ffffff'); return; }
    m.metalness = look.metalness || 0;
    m.clearcoat = look.clearcoat || 0;
    m.clearcoatRoughness = 0.12;
    m.sheen = look.sheen || 0;
    m.userData.u.uKind.value = look.kind || 0;
    if (typeof look.second === 'number') m.userData.u.uSecond.value.set(c).multiplyScalar(look.second); else m.userData.u.uSecond.value.set(look.second || c);
  }
  function dressUp() {
    if (!fin) return;
    const c = new THREE.Color(parts.color), hsl = {};
    c.getHSL(hsl, THREE.SRGBColorSpace);
    const shell = new THREE.Color().setHSL(hsl.h, Math.min(0.42, hsl.s * 0.45), hsl.l < 0.3 ? 0.24 : 0.84, THREE.SRGBColorSpace);
    const under = shell.clone().multiplyScalar(0.72);
    wear('stem', { ...LOOKS.stem[parts.stem], ...(parts.lube > 0.5 ? { clearcoat: Math.max(LOOKS.stem[parts.stem].clearcoat || 0, (parts.lube - 0.5) * 2) } : {}) }, parts.color);
    wear('top', LOOKS.housing[parts.housing], shell);
    wear('bottom', LOOKS.housing[parts.housing === 'pc' ? 'pc' : parts.housing], under);
    if (parts.housing === 'pom') layers.bottom.solid.material.color.set('#e9e8e2');
    wear('spring', { color: '#d9dbe0', metalness: 1, roughness: 0.2 });
    wear('pins', { color: '#e2b25c', metalness: 1, roughness: 0.25 });
    wear('plate', LOOKS.plate[parts.plate]);
    wear('mount', LOOKS.mount[parts.mount]);
    wear('foam', { color: fin.dark ? '#6d7078' : '#53555b', second: '#3c3e44', roughness: 1, kind: 5 });
    wear('case', LOOKS.case[parts.case]);
    wear('cap', LOOKS.caps[parts.caps], fin.cap);
    layers.mount.solid.geometry = layers.mount.see.geometry = mounts[parts.mount];
    layers.cap.solid.geometry = layers.cap.see.geometry = capGeos[parts.profile];
    layers.foam.grow.to = 0.12 + parts.foam * 1.25;
    layers.spring.grow.to = 0.78 + parts.spring * 0.42;
  }
  const OF = { type: ['stem'], stem: ['stem'], housing: ['top', 'bottom'], plate: ['plate'], mount: ['mount'], case: ['case'], caps: ['cap'], profile: ['cap'], spring: ['spring'], lube: ['stem'], foam: ['foam'], color: ['stem'] };
  const ORDER = Object.keys(layers);

  // ---------------------------------------------------------------- the keycap in Tone

  const toneGroup = new THREE.Group();
  toneGroup.visible = false;
  group.add(toneGroup);
  const toneGeo = capGeometry(1, 2, 'soft');
  const toneMat = glass({ transmission: 0.001, roughness: 0.6, thickness: 0.6, ior: 1.46 });
  toneMat.userData.u.uOpen.value = 0.85;
  const toneCap = new THREE.Mesh(toneGeo, toneMat);
  toneCap.castShadow = true;
  toneGroup.add(toneCap);
  // Wool: the same keycap drawn in thin shells, each with fewer hairs than the one below.
  const SHELLS = 26;
  const wool = new THREE.InstancedMesh(toneGeo, surface({ roughness: 1 }, {
    uniforms: { uFuzz: { value: 0 }, uShells: { value: SHELLS } },
    extra: {
      key: 'wool', head: 'uniform float uFuzz; varying float vShell; float hw( vec3 p ) { return fract( sin( dot( p, vec3( 127.1, 311.7, 74.7 ) ) ) * 43758.5453 ); }',
      color: `vec3 cell = floor( vAt * 74.0 ); float r = hw( cell ); vec3 q = fract( vAt * 74.0 ) - 0.5;
        if ( vAt.y < 0.02 || uFuzz < 0.02 || r < vShell * 0.96 || length( q ) > 0.92 - vShell * 0.55 ) discard;
        diffuseColor.rgb *= 0.62 + 0.5 * vShell + 0.12 * ( hw( cell + 3.0 ) - 0.5 );`,
    },
  }), SHELLS);
  {
    const m = wool.material, before = m.onBeforeCompile;
    m.onBeforeCompile = (sh, r) => {
      before(sh, r);
      sh.uniforms.uFuzz = m.userData.u.uFuzz;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vShell;\nuniform float uFuzz;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vShell = float( gl_InstanceID ) / ${SHELLS.toFixed(1)}; vAt = position; vAo = mix( ao, 1.0, 0.5 );
          vec3 swirl = vec3( sin( position.y * 21.0 + position.z * 13.0 ), sin( position.x * 17.0 + position.z * 11.0 ), sin( position.x * 15.0 + position.y * 19.0 ) );
          transformed += normalize( normal + swirl * 0.35 * vShell ) * vShell * uFuzz * 0.085;`);
    };
    for (let i = 0; i < SHELLS; i++) wool.setMatrixAt(i, new THREE.Matrix4());
    wool.frustumCulled = false;
  }
  toneGroup.add(wool);
  const tone = { x: new Num(0, 70, 0.82), y: new Num(0, 70, 0.82), press: new Num(0, 520, 0.5), room: 0.15 };
  let nextRing = 0;

  const A = new THREE.Color(), B = new THREE.Color();
  function toneLook() {
    const x = clamp(tone.x.v, -1, 1), y = clamp(tone.y.v, -1, 1);
    const thock = Math.max(0, -x), clack = Math.max(0, x), felt = Math.max(0, -y);
    const clearness = clamp((clack - 0.12) / 0.75) * (1 - felt * 0.6);
    B.set(fin.dark ? fin.mod : fin.ink).lerp(A.set(fin.mod), fin.dark ? 0 : 0.16);
    A.set(fin.cap).lerp(B, clamp(thock * 1.08));
    toneMat.color.copy(A).lerp(B.set('#ffffff'), clearness);
    toneMat.transmission = Math.max(0.001, clearness);
    toneMat.roughness = clamp(0.62 - clack * 0.6 + thock * 0.12 + felt * 0.4, 0.03, 1);
    toneMat.attenuationColor.set(fin.accent).lerp(B.set('#ffffff'), 0.35);
    toneMat.attenuationDistance = 1.1;
    toneMat.clearcoat = clack * (1 - felt);
    wool.material.color.copy(A);
    wool.material.userData.u.uFuzz.value = clamp((felt - 0.06) * 1.1);
    wool.visible = felt > 0.07;
    toneCap.scale.set(1 + thock * 0.09, 1 + thock * 0.34 - clack * 0.1, 1 + thock * 0.09);
    wool.scale.copy(toneCap.scale);
  }

  // ---------------------------------------------------------------- what the stage calls

  const api = {
    group, at, shadow,
    finish(f) { fin = f; dressUp(); },
    current() { /* the Forge has its own parts */ },
    set(p) { parts = { ...parts, ...p }; dressUp(); },
    setTone(x, y, room) { tone.x.to = x; tone.y.to = y; tone.room = room; },
    focus(k) { focus = k || 'type'; },
    from(v, what) { pose.put([v.x, v.y, v.z, what ? 0.085 : 0, 0, 0, 1]); api.held = true; for (const l of Object.values(layers)) { l.y.v = l.y0; l.y.d = 0; } },
    mode(m, o = {}) {
      const was = mode;
      mode = m;
      if (m === 'forge') { focus = o.part || 'type'; if (o.parts) api.set(o.parts); if (was !== 'forge') { if (!api.held) pose.put([0, -3.4, 0, 0, -0.6, 0, 1]); pose.aim([0, 2.75, 0, 0.0, 0.62, 0, 1.14], { k: 26, z: 0.9 }); for (const l of Object.values(layers)) if (!api.held) { l.y.v = l.y0; l.y.d = 0; } } }
      else if (m === 'tone') { if (was !== 'tone') { if (!api.held) pose.put([0, -3, 0, 0, -1, 0, 3]); pose.aim([0, 1.5, 0, 0.16, -0.42, 0, 3.5], { k: 28, z: 0.82 }); } }
      else if (was) { pose.aim([pose.to[0], was === 'tone' ? -3.6 : -4.5, pose.to[2], 0, pose.to[4] + 0.5, 0, pose.to[6]], { k: 30, z: 1 }); }
      api.held = false;
      slice.visible = m === 'forge' || (!m && was === 'forge');
      toneGroup.visible = m === 'tone' || (!m && was === 'tone');
    },
    view(o = {}) {
      const l = layers[OF[o.part || focus]?.[0] || 'stem'];
      return [0, 3.05 + (l.y1 - 0.1) * 0.12, 0, 0, 0.36, 11.2, 8.0, o.shift ?? 0.24, 0.09];
    },
    toneView: () => [0, 1.55, 0, 0, 0.42, 15.5, 9.8, 0, 0.0],
    press(down) { isDown = down; if (down && mode === 'tone') tone.press.d += 9; },
    hit(ray) { return ray.intersectObjects(mode === 'tone' ? [toneCap] : Object.values(layers).filter((l) => l.solid.visible || l.see.visible).map((l) => (l.solid.visible ? l.solid : l.see)), false).length > 0; },
    /** Where a layer is, for its label. */
    spot(name) { const l = layers[OF[name]?.[0] || name]; return new THREE.Vector3(0, l.y.v + (l.name === 'case' ? -0.4 : 0.1), 0).applyMatrix4(slice.matrixWorld); },
    update(dt, time, { ring, look }) {
      let busy = pose.step(dt);
      const p = pose.cur;
      group.visible = mode !== null || p[1] > -3.4;
      if (!group.visible) { shadow.w = 0; return busy; }
      const idle = calm ? 0 : 1;
      if (mode === 'tone' || toneGroup.visible) {
        for (const n of [tone.x, tone.y, tone.press]) busy = n.step(dt) || busy;
        tone.press.to = isDown ? 1 : 0;
        const bob = Math.sin(time * 0.9) * 0.05 * idle;
        group.position.set(p[0] + (mode === 'tone' ? tone.x.v * 3.3 : 0), p[1] + (mode === 'tone' ? tone.y.v * 1.05 : 0) + bob - tone.press.v * 0.55, p[2]);
        group.rotation.set(p[3] + look.y.v * 0.05, p[4] + tone.x.v * 0.34 + look.x.v * 0.08 + Math.sin(time * 0.35) * 0.05 * idle, p[5] - tone.x.d * 0.012);
        group.scale.set(p[6] * (1 + tone.press.v * 0.03), p[6] * (1 - tone.press.v * 0.09), p[6] * (1 + tone.press.v * 0.03));
        toneLook();
        // An open room answers back: the more room, the more rings, long after the key.
        if (mode === 'tone' && tone.press.v > 0.4 && time > nextRing) { nextRing = time + 0.3; const n = Math.round(tone.room * 4 + Math.max(0, tone.y.v) * 2); for (let i = 1; i <= n; i++) setTimeout(() => ring(group.position.x, group.position.z, 0.12 * 0.72 ** i), i * 240); }
      } else {
        const on = mode === 'forge';
        const names = OF[focus] || ['stem'];
        const first = Math.min(...names.map((n) => ORDER.indexOf(n))), lastI = Math.max(...names.map((n) => ORDER.indexOf(n)));
        ORDER.forEach((n, i) => {
          const l = layers[n];
          const mine = names.includes(n) || (n === 'pins' && names.includes('bottom'));
          const gap = i < first ? 0.17 : i > lastI ? -0.17 : 0;
          const open = on && !isDown;
          l.y.to = open ? l.y1 + gap : l.y0 + (n === 'cap' || n === 'stem' ? -0.18 * (isDown ? 1 : 0) : 0);
          if (n === 'cap' && parts.plate === 'none') l.y.to -= 0;
          l.z.to = 0;
          busy = l.y.step(dt) || busy; busy = l.grow.step(dt) || busy;
          l.g.position.set(0, l.y.v, 0);
          const s = mine && open ? 1.0 : 1;
          if (n === 'foam') l.g.scale.set(s, Math.max(0.05, l.grow.v), s);
          else if (n === 'spring') { const room = Math.max(0.24, Math.min(1.5, (layers.stem.y.v - 0.06 - l.y.v) / 0.42)); l.g.scale.set(s, open ? Math.max(0.6, Math.min(room, l.grow.v * 1.15)) : Math.max(0.34, Math.min(room, 0.62)), s); } else l.g.scale.setScalar(s);
        });
        group.position.set(p[0], p[1] + Math.sin(time * 0.8) * 0.035 * idle, p[2]);
        group.rotation.set(p[3], p[4] + (on ? look.x.v * 0.28 + Math.sin(time * 0.3) * 0.16 * idle : 0), p[5]);
        group.scale.setScalar(p[6]);
      }
      group.updateMatrixWorld();
      at.copy(group.position);
      const high = group.position.y - (mode === 'tone' || toneGroup.visible ? 0.2 : 2.9);
      shadow.set(group.position.x, group.position.z, toneGroup.visible ? p[6] * 0.42 : 1.0, clamp(0.95 - Math.max(0, high) * 0.42) * (p[1] > -0.5 ? 1 : clamp(1 + (p[1] + 0.5) * 0.6)));
      return busy;
    },
  };
  return api;
}
