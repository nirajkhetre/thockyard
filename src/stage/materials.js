// Light and surfaces.
import * as THREE from 'three';

// Softer shadows: three's five samples become fourteen, turned a different way in every pixel.
THREE.ShaderChunk.shadowmap_pars_fragment = THREE.ShaderChunk.shadowmap_pars_fragment.replace(
  /shadow = \(\s*(?:texture\( shadowMap, vec3\( shadowCoord\.xy \+ vogelDiskSample\( \d, 5, phi \) \* radius, shadowCoord\.z \) \) \+?\s*)+\) \* 0\.2;/,
  'shadow = 0.0; for ( int i = 0; i < 14; i ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( i, 14, phi ) * radius, shadowCoord.z ) ); shadow /= 14.0;',
);

export const RIPPLES = 14;
/** Shared by everything the light under the keys touches. */
export const glow = {
  uRip: { value: Array.from({ length: RIPPLES }, () => new THREE.Vector4(0, 0, 99, 0)) },
  uLed: { value: new THREE.Color('#ff8a1f') },
  uBase: { value: 0 },
};
const GLOW = /* glsl */`
uniform vec4 uRip[${RIPPLES}];
uniform vec3 uLed;
uniform float uBase;
float underlight( vec2 p ) {
  float g = uBase;
  for ( int i = 0; i < ${RIPPLES}; i ++ ) {
    vec4 r = uRip[ i ];
    if ( r.z > 1.6 ) continue;
    float d = distance( p, r.xy );
    float w = 0.55 + r.z * 1.5;
    float ring = exp( - pow( ( d - r.z * 8.5 ) / w, 2.0 ) );
    float spot = exp( - d * d * 1.1 ) * exp( - r.z * 5.0 );
    g += r.w * ( ring * exp( - r.z * 3.1 ) * 0.9 + spot * 1.6 );
  }
  return g;
}`;

/** A standard or physical material that understands the `ao` baked into every part. */
export function surface(opts = {}, { physical = false, extra = null, uniforms = {} } = {}) {
  const m = physical ? new THREE.MeshPhysicalMaterial(opts) : new THREE.MeshStandardMaterial(opts);
  m.userData.u = { uOpen: { value: 0 }, ...uniforms };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, m.userData.u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\nattribute float ao;\nvarying float vAo;\nvarying vec3 vAt;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvAo = ao;\nvAt = position;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying float vAo;\nvarying vec3 vAt;\nuniform float uOpen;\n${extra?.head || ''}`)
      .replace('#include <color_fragment>', `#include <color_fragment>\n${extra?.color || ''}`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>\n${extra?.rough || ''}`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${extra?.normal || ''}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${extra?.glow || ''}`)
      .replace('#include <aomap_fragment>', `
        float shut = mix( vAo, 1.0, uOpen );
        reflectedLight.indirectDiffuse *= shut;
        reflectedLight.indirectSpecular *= shut * shut;
        reflectedLight.directDiffuse *= mix( 1.0, shut, 0.45 );
        reflectedLight.directSpecular *= shut;`);
  };
  m.customProgramCacheKey = () => `thock:${physical}:${extra?.key || ''}`;
  return m;
}

/** A keycap: its colour, its legend (one picture for the whole board) and the light that leaks up its sides. */
export function capMaterial(legends, at) {
  return surface({ roughness: 0.62, metalness: 0 }, {
    uniforms: { ...glow, uAt: { value: new THREE.Vector2(...at) }, uInk: { value: new THREE.Color() }, uLegends: { value: legends }, uLit: { value: 0 } },
    extra: {
      key: 'cap',
      head: `${GLOW}\nuniform vec2 uAt;\nuniform vec3 uInk;\nuniform sampler2D uLegends;\nuniform float uLit;`,
      color: `
        vec2 board = uAt + vAt.xz;
        float mark = vAt.y > 0.2 ? texture2D( uLegends, vec2( board.x / 16.0 + 0.5, board.y / 5.0 + 0.5 ) ).r : 0.0;
        mark *= step( 0.3, vAo );
        diffuseColor.rgb = mix( diffuseColor.rgb, uInk, mark );`,
      glow: `
        float up = underlight( board );
        float low = 1.0 - smoothstep( 0.0, 0.34, vAt.y );
        totalEmissiveRadiance += uLed * ( up * low * 0.85 + uLit * ( 0.10 + mark * 0.9 ) );`,
    },
  });
}

/** The plate under the caps, where the light lives. */
export function plateMaterial() {
  return surface({ roughness: 0.55, metalness: 0.1 }, {
    uniforms: { ...glow },
    extra: { key: 'plate', head: GLOW, glow: 'totalEmissiveRadiance += uLed * underlight( vAt.xz ) * 1.5;' },
  });
}

/** The set: one colour, the light on it, a soft dark where things nearly touch it, and rings of sound. */
export function floorMaterial(u) {
  const m = new THREE.MeshLambertMaterial({ toneMapped: false });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = ( modelMatrix * vec4( position, 1.0 ) ).xyz;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vAt;
        uniform vec4 uBoard;   // x, z, turn, how close to the floor (0..1)
        uniform vec4 uThing;   // x, z, radius, how close
        uniform vec4 uRing[ 6 ]; // x, z, age, strength
        uniform vec3 uTint, uRoom;
        uniform float uRef; // how much light falls on an open patch of the set
        uniform float uCaustic, uTime, uWet, uDrops, uSand;
        float box( vec2 p, vec2 b, float r ) { vec2 q = abs( p ) - b + r; return length( max( q, 0.0 ) ) + min( max( q.x, q.y ), 0.0 ) - r; }
        vec2 h2( vec2 p ) { p = vec2( dot( p, vec2( 127.1, 311.7 ) ), dot( p, vec2( 269.5, 183.3 ) ) ); return fract( sin( p ) * 43758.5453 ); }
        // Water light: how far each point is from the nearest of some drifting points, twice, keeping the darker one.
        float cells( vec2 p, float t ) { vec2 c = floor( p ), f = fract( p ); float d = 9.0;
          for ( int y = -1; y <= 1; y ++ ) for ( int x = -1; x <= 1; x ++ ) { vec2 g = vec2( x, y ), o = h2( c + g ); o = 0.5 + 0.44 * sin( t + 6.2831 * o ); vec2 q = g + o - f; d = min( d, dot( q, q ) ); }
          return sqrt( d ); }
        float caustic( vec2 p, float t ) {
          vec2 w = p + 0.16 * vec2( sin( p.y * 2.3 + t ), cos( p.x * 2.1 - t * 0.8 ) );
          float v = min( cells( w * 0.9, t ), cells( mat2( 0.8, 0.6, -0.6, 0.8 ) * w * 1.15 + 3.7, t * 1.13 + 2.0 ) );
          return pow( clamp( v * 1.45, 0.0, 1.0 ), 4.5 );
        }
        float drops( vec2 p, float t, float amount ) {
          float s = 0.0;
          for ( int k = 0; k < 2; k ++ ) {
            vec2 g = p * ( 0.4 + float( k ) * 0.17 ) + float( k ) * 7.3; vec2 c = floor( g ); vec2 rnd = h2( c + float( k ) );
            float beat = t * ( 0.5 + rnd.x * 0.45 ) + rnd.y, age = fract( beat ); vec2 o = h2( c + floor( beat ) );
            float d = length( fract( g ) - 0.3 - o * 0.4 ), w = age * 0.29, thin = 0.007 + age * 0.009;
            s += step( o.x * 0.6 + rnd.y * 0.4, amount ) * ( exp( - pow( ( d - w ) / thin, 2.0 ) ) + 0.55 * exp( - pow( ( d - w * 0.62 ) / thin, 2.0 ) ) ) * pow( 1.0 - age, 1.7 );
          }
          return s;
        }
        // Brown noise: sand on a sounding plate, gathering where the plate stands still.
        float sand( vec2 p, float t ) {
          vec2 q = p * 0.135; float a = 2.5 + 0.5 * sin( t * 0.11 ), b = 4.5 + 0.7 * cos( t * 0.083 );
          float z = cos( a * q.x * 3.1416 ) * cos( b * q.y * 3.1416 ) - cos( b * q.x * 3.1416 ) * cos( a * q.y * 3.1416 );
          vec2 grain = floor( p * 21.0 ); vec2 r = h2( grain );
          float in1 = exp( - z * z * 26.0 ) * 0.92 + 0.035;
          return step( r.x, in1 ) * smoothstep( 0.55, 0.2, length( fract( p * 21.0 ) - 0.5 ) ) * ( 0.55 + 0.45 * r.y );
        }`)
      .replace('#include <aomap_fragment>', `
        vec2 p = vAt.xz - uBoard.xy; float cs = cos( uBoard.z ), sn = sin( uBoard.z ); p = vec2( cs * p.x - sn * p.y, sn * p.x + cs * p.y );
        float near = box( p, vec2( 8.3, 2.8 ), 0.4 );
        float dark = uBoard.w * ( 0.62 * exp( - max( near + 0.1, 0.0 ) * 1.5 ) + 0.16 * exp( - max( near, 0.0 ) * 0.34 ) );
        float t2 = distance( vAt.xz, uThing.xy ) / uThing.z; t2 *= t2;
        dark = max( dark, uThing.w * ( 0.42 * exp( - t2 * 0.7 ) + 0.16 * exp( - t2 * 0.16 ) ) );
        reflectedLight.indirectDiffuse *= 1.0 - dark; reflectedLight.directDiffuse *= 1.0 - dark * 0.55;`)
      .replace('#include <opaque_fragment>', `
        float rings = 0.0;
        for ( int i = 0; i < 6; i ++ ) { vec4 r = uRing[ i ]; if ( r.z > 5.0 ) continue; float d = distance( vAt.xz, r.xy ); float w = 0.09 + r.z * 0.10;
          rings += r.w * exp( - pow( ( d - r.z * 5.2 ) / w, 2.0 ) ) * exp( - r.z * 1.2 ); }
        // The room is exactly its own colour where the light is even; shade only makes it deeper, never grey.
        float lum = dot( outgoingLight, vec3( 0.3, 0.59, 0.11 ) ), k = lum / uRef, away = smoothstep( 11.0, 21.0, length( vAt.xz ) );
        k = k > 1.0 ? 1.0 + 0.09 * ( 1.0 - exp( - ( k - 1.0 ) * 7.0 ) ) : k;
        k = mix( k, 1.0, away );
        vec3 hue = mix( vec3( 1.0 ), outgoingLight / max( lum, 1e-3 ), 0.45 * ( 1.0 - away ) );
        outgoingLight = pow( uRoom, vec3( 1.0 + 0.42 * clamp( 1.0 - k, 0.0, 1.0 ) ) ) * k * hue;
        outgoingLight *= 1.0 + rings;
        outgoingLight += uTint * ( uCaustic > 0.0 ? uCaustic * caustic( vAt.xz * 0.36, uTime * 0.8 ) * mix( 0.35, 1.0, clamp( k, 0.0, 1.0 ) ) : 0.0 );
        outgoingLight += uTint * ( uSand > 0.0 ? uSand * sand( vAt.xz, uTime ) * clamp( k, 0.0, 1.0 ) : 0.0 );
        outgoingLight += uTint * ( uDrops > 0.0 ? uWet * drops( vAt.xz, uTime, uDrops ) : 0.0 );
        #include <opaque_fragment>`);
  };
  return m;
}

/** A photographer's room to reflect: a big soft light above, a strip to the left, a dim one to the right. */
export function studio(renderer) {
  const s = new THREE.Scene();
  const wall = new THREE.Mesh(new THREE.SphereGeometry(40, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide,
    vertexShader: 'varying vec3 p; void main() { p = normalize( position ); gl_Position = projectionMatrix * modelViewMatrix * vec4( position, 1.0 ); }',
    fragmentShader: 'varying vec3 p; void main() { float h = p.y * 0.5 + 0.5; gl_FragColor = vec4( vec3( mix( 0.30, 0.78, smoothstep( 0.15, 1.0, h ) ) ), 1.0 ); }',
  }));
  s.add(wall);
  const panel = (w, h, power, pos) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(power, power, power), side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m);
  };
  panel(16, 9, 5.5, [-3, 17, -9]);
  panel(4, 15, 4.2, [-19, 7, 4]);
  panel(3, 12, 2.2, [19, 8, -2]);
  panel(18, 2.2, 1.6, [0, 6, 20]);
  const pm = new THREE.PMREMGenerator(renderer);
  const t = pm.fromScene(s, 0.02).texture;
  pm.dispose();
  return t;
}

/** Sun through a window with a plant in it. Drawn once, then the leaves are swayed on a small canvas. */
export function windowLight() {
  const S = 512;
  const c = document.createElement('canvas');
  c.width = c.height = S;
  const g = c.getContext('2d');
  const make = (w, h, draw, blur) => { const k = document.createElement('canvas'); k.width = w; k.height = h; const x = k.getContext('2d'); x.filter = `blur(${blur}px)`; draw(x); return k; };
  const panes = make(S, S, (x) => {
    x.fillStyle = '#fff';
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) x.fillRect(70 + i * 128, 64 + j * 132, 114, 118);
  }, 7);
  const leaf = (x, len, wide) => { x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(len * 0.35, -wide, len, 0); x.quadraticCurveTo(len * 0.35, wide, 0, 0); x.fill(); };
  const frond = (size, n, blur) => make(size, size, (x) => {
    x.fillStyle = '#000'; x.strokeStyle = '#000'; x.lineWidth = 4;
    x.translate(size * 0.08, size * 0.5);
    x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(size * 0.45, -size * 0.1, size * 0.85, size * 0.02); x.stroke();
    for (let i = 0; i < n; i++) for (const s of [-1, 1]) {
      const t = 0.12 + (i / n) * 0.82;
      x.save(); x.translate(size * 0.85 * t, -size * 0.1 * Math.sin(t * Math.PI)); x.rotate(s * (1.05 - t * 0.55)); leaf(x, size * 0.34 * (1 - t * 0.55), size * 0.035); x.restore();
    }
  }, blur);
  const plants = [
    { img: frond(330, 9, 5), x: 20, y: 440, a: -0.75, s: 1.15, f: 0.33 },
    { img: frond(300, 8, 7), x: 0, y: 250, a: -0.25, s: 1.0, f: 0.27 },
    { img: frond(280, 8, 6), x: 500, y: 60, a: 2.5, s: 1.1, f: 0.38 },
  ];
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.NoColorSpace;
  tex.generateMipmaps = false;
  tex.minFilter = THREE.LinearFilter;
  return {
    tex,
    /** depth: how dark the shade is, 0..1 */
    draw(t, depth = 0.4) {
      const base = Math.round(255 * (1 - depth));
      g.globalAlpha = 1;
      g.fillStyle = `rgb(${base},${base},${base})`;
      g.fillRect(0, 0, S, S);
      g.globalCompositeOperation = 'lighter';
      g.globalAlpha = depth;
      g.drawImage(panes, 0, 0);
      g.globalCompositeOperation = 'source-over';
      g.globalAlpha = depth * 0.95;
      for (const p of plants) {
        g.save(); g.translate(p.x, p.y); g.rotate(p.a + Math.sin(t * p.f * 2 + p.x) * 0.045 + Math.sin(t * p.f * 5.1 + p.y) * 0.014); g.scale(p.s, p.s);
        g.drawImage(p.img, -p.img.width * 0.08, -p.img.height * 0.5); g.restore();
      }
      g.globalAlpha = 1;
      tex.needsUpdate = true;
    },
  };
}

/** All legends in one picture, laid out like the board seen from above. */
export function legendTexture(board, font, max = 4096) {
  const U = max / 16;
  const c = document.createElement('canvas');
  c.width = max; c.height = U * 5;
  const g = c.getContext('2d');
  g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  board.forEach((row, r) => {
    let x = 0;
    for (const [code, label, w = 1] of row) {
      if (label) {
        const arrow = /[←↑→↓]/.test(label);
        const word = label.length > 1;
        g.font = `${word ? 560 : 600} ${Math.round(U * (word ? 0.148 : arrow ? 0.27 : 0.27))}px ${font}`;
        g.letterSpacing = word ? '0px' : '0px';
        g.textAlign = 'left';
        g.fillText(label, (x + 0.225) * U, (r + (word ? 0.36 : 0.37)) * U);
      }
      if (code === 33 || code === 36) g.fillRect((x + 0.41) * U, (r + 0.735) * U, U * 0.18, U * 0.028); // the homing bars
      x += w;
    }
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.NoColorSpace;
  t.flipY = false;
  t.anisotropy = 8;
  return t;
}
