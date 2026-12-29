// Weather happens to the whole room: the light, the air, the ground. It follows how fast you type.
import * as THREE from 'three';
import { ROOMS } from '../shared/rooms.js';

const rnd = (i, k = 1) => { const x = Math.sin(i * 91.7 + k * 47.3) * 43758.5453; return x - Math.floor(x); };
const flat = (vs, fs, uniforms, more = {}) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, vertexShader: vs, fragmentShader: fs, uniforms, ...more });

export function createWeather({ scene, floorU, sun, bounce, fill }) {
  let kind = null, level = 0.3, now = 0.3, mix = 0, lightning = 0;
  const base = { color: sun.color.clone(), power: sun.intensity };
  const u = { t: { value: 0 }, amount: { value: 0 }, level: { value: 0 } };

  // Rain: long thin streaks, falling a little sideways.
  const N = 900;
  const streak = new THREE.InstancedBufferGeometry();
  streak.index = null;
  streak.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
  streak.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: N * 4 }, (_, i) => rnd(i, 3)), 4));
  streak.instanceCount = N;
  const rain = new THREE.Mesh(streak, flat(`
    attribute vec4 seed; uniform float t, amount; varying float a; varying float v;
    void main() {
      float fall = 26.0 + seed.w * 9.0; float y = 20.0 - mod( t * fall + seed.y * 40.0, 24.0 );
      vec3 p = vec3( ( seed.x - 0.5 ) * 46.0, max( y, 0.0 ), ( seed.z - 0.5 ) * 34.0 - 4.0 );
      vec4 m0 = modelViewMatrix * vec4( p, 1.0 ), m1 = modelViewMatrix * vec4( p + vec3( 0.10, 1.0, 0.03 ) * ( 0.9 + seed.w * 0.8 ), 1.0 );
      vec2 d = normalize( m1.xy - m0.xy ); vec4 m = mix( m0, m1, position.y ); m.xy += vec2( -d.y, d.x ) * position.x * 0.017;
      v = position.y; a = step( seed.x * 0.37 + seed.z * 0.63, amount ) * smoothstep( 0.0, 1.4, y );
      gl_Position = projectionMatrix * m;
    }`, 'varying float a; varying float v; void main() { gl_FragColor = vec4( vec3( 0.93, 0.98, 1.0 ), a * 0.5 * sin( v * 3.1416 ) ); }', u));
  rain.frustumCulled = false;

  // Embers and fireflies: one swarm, two characters.
  const M = 150;
  const speck = new THREE.InstancedBufferGeometry();
  speck.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
  speck.setAttribute('seed', new THREE.InstancedBufferAttribute(Float32Array.from({ length: M * 4 }, (_, i) => rnd(i, 7)), 4));
  speck.instanceCount = M;
  const swarmU = { ...u, wild: { value: 0 }, tint: { value: new THREE.Color() } };
  const swarm = new THREE.Mesh(speck, flat(`
    attribute vec4 seed; uniform float t, amount, wild; varying vec2 q; varying float a;
    void main() {
      q = position.xy; vec3 p; float s;
      if ( wild > 0.5 ) { // embers
        float life = fract( t * ( 0.10 + seed.w * 0.16 ) + seed.y ); p = vec3( ( seed.x - 0.5 ) * 24.0 + sin( t * 1.3 + seed.z * 20.0 ) * life * 1.6, life * 11.0 - 0.4, ( seed.z - 0.5 ) * 15.0 + cos( t * 1.1 + seed.x * 20.0 ) * life );
        a = sin( life * 3.1416 ) * ( 0.55 + 0.45 * sin( t * 14.0 + seed.x * 60.0 ) ) * step( seed.w, 0.18 + amount * 0.82 ); s = 0.028 + seed.x * 0.045;
      } else { // fireflies
        vec3 f = seed.xyz * 6.28; p = vec3( ( seed.x - 0.5 ) * 32.0 + sin( t * 0.32 + f.y ) * 2.2, 0.7 + seed.y * 5.4 + sin( t * 0.5 + f.x ) * 0.6, ( seed.z - 0.5 ) * 21.0 - 2.0 + cos( t * 0.27 + f.z ) * 2.0 );
        a = pow( 0.5 + 0.5 * sin( t * ( 0.7 + seed.w ) + f.x * 3.0 ), 4.0 ) * step( seed.w, 0.14 + amount * 0.5 ); s = 0.05 + seed.x * 0.04;
      }
      vec4 m = modelViewMatrix * vec4( p, 1.0 ); m.xy += position.xy * s * 5.0; gl_Position = projectionMatrix * m;
    }`, 'uniform vec3 tint; varying vec2 q; varying float a; void main() { float d = length( q ); float core = smoothstep( 0.22, 0.05, d ); float halo = pow( max( 0.0, 1.0 - d ), 3.0 ); gl_FragColor = vec4( mix( tint, vec3( 1.0 ), core * 0.6 ), a * ( core + halo * 0.4 ) ); }',
  swarmU, { blending: THREE.AdditiveBlending }));
  swarm.frustumCulled = false;

  // The record the board rests on.
  const disc = new THREE.Mesh(new THREE.CircleGeometry(9.6, 160).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#0d0d0f', roughness: 0.34, metalness: 0.1, transparent: true }));
  disc.material.onBeforeCompile = (sh) => {
    sh.uniforms.t = u.t;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; uniform float t;')
      .replace('#include <opaque_fragment>', `
        float r = length( vAt.xz ), an = atan( vAt.z, vAt.x );
        float groove = 0.5 + 0.5 * sin( r * 95.0 ); float band = smoothstep( 0.02, 0.0, abs( fract( r * 0.62 ) - 0.5 ) - 0.012 );
        float light = pow( abs( cos( an - 0.75 ) ), 42.0 ) + 0.55 * pow( abs( cos( an + 0.62 ) ), 60.0 );
        float wob = sin( an - t * 3.4 ) * 0.5 + 0.5;
        vec3 k = vec3( 0.018 ) + vec3( 1.0, 0.93, 0.86 ) * light * ( 0.10 + 0.16 * groove ) * ( 0.75 + 0.25 * wob ) * ( 1.0 - band * 0.7 );
        outgoingLight = mix( outgoingLight * 0.45 + k, k, 0.35 );
        #include <opaque_fragment>`);
  };
  disc.receiveShadow = true;
  disc.position.set(0.2, 0.02, -2.4);

  const fire = new THREE.PointLight('#ff8f3d', 0, 60, 1.1);
  fire.position.set(-13, 6, 11);
  for (const o of [rain, swarm, disc]) { o.visible = false; scene.add(o); }
  scene.add(fire);

  const flicker = (t) => 0.72 + 0.16 * Math.sin(t * 11.3) + 0.1 * Math.sin(t * 23.7 + 1.3) + 0.12 * Math.sin(t * 5.1 + 0.4);
  const C = new THREE.Color();
  return {
    mode(k) { if (k && k !== kind) mix = Math.min(mix, 0.25); kind = k || null; },
    level(v) { level = v; },
    room: (fin) => (kind ? ROOMS[kind].room : fin.room),
    shade: () => (kind ? ROOMS[kind].shade : 0.36),
    lift: () => (kind === 'fire' ? 0.8 + 0.35 * flicker(u.t.value) : 1),
    sway(t) { return kind === 'ocean' ? { y: Math.sin(t * 0.9) * 0.13 * (0.6 + now) + 0.32, rx: Math.sin(t * 0.72 + 1) * 0.02 * (0.7 + now), rz: Math.sin(t * 0.61) * 0.022 * (0.7 + now) } : kind === 'vinyl' ? { y: 0.16, rx: 0, rz: 0 } : null; },
    update(dt, t, { fin }) {
      now += (level - now) * Math.min(1, dt * 1.6);
      const w = ROOMS[kind];
      mix += ((kind ? 1 : 0) - mix) * Math.min(1, dt * 3);
      if (mix < 0.004) mix = 0;
      u.t.value = t; u.level.value = now;
      u.amount.value = Math.min(1, now * 1.1) * mix;
      const dark = fin.dark;
      C.set(w ? w.sun : dark ? '#dfe6ff' : base.color);
      sun.color.lerp(C, Math.min(1, dt * 3.5));
      const power = (w ? w.power : dark ? 3.0 : base.power) * (kind === 'fire' ? flicker(t) : 1);
      sun.intensity += (power - sun.intensity) * Math.min(1, dt * (kind === 'fire' ? 30 : 3.5));
      scene.environmentIntensity += ((w ? (kind === 'ocean' || kind === 'vinyl' ? 0.6 : kind === 'brown' ? 0.55 : kind === 'rain' ? 0.6 : 0.24) : dark ? 0.42 : 0.55) - scene.environmentIntensity) * Math.min(1, dt * 3.5);
      fill.color.copy(sun.color);
      fill.intensity += ((w ? w.power * 0.14 : dark ? 0.7 : 0.85) - fill.intensity) * Math.min(1, dt * 3.5);
      bounce.intensity += ((w && w.power < 2 ? 0.4 : 0.9) - bounce.intensity) * Math.min(1, dt * 3.5);
      rain.visible = kind === 'rain' && mix > 0.01;
      floorU.uDrops.value = kind === 'rain' ? 0.3 + now * 0.7 : 0;
      floorU.uWet.value = kind === 'rain' ? mix * 0.3 : 0;
      floorU.uSand.value = kind === 'brown' ? mix * (0.3 + now * 0.35) : 0;
      floorU.uCaustic.value = kind === 'ocean' ? mix * (0.26 + now * 0.42) : 0;
      swarm.visible = (kind === 'fire' || kind === 'night') && mix > 0.01;
      swarmU.wild.value = kind === 'fire' ? 1 : 0;
      swarmU.tint.value.set(kind === 'fire' ? '#ff8a3a' : '#e9ff9a');
      disc.visible = kind === 'vinyl' && mix > 0.01;
      disc.material.opacity = mix;
      disc.rotation.y = -t * 3.49 * 0.12;
      fire.intensity = kind === 'fire' ? mix * 78 * flicker(t + 0.13) * (0.7 + now * 0.6) : 0;
    },
    on: () => mix > 0,
  };
}
