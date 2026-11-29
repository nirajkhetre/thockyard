// The switch library. Board switches are parts from the Forge (plus the odd nudge);
// playful ones are tuned instruments that follow where your finger is on the board.

export const FAMILIES = [
  { id: 'signature', name: 'Signature' },
  { id: 'linear', name: 'Linear' },
  { id: 'tactile', name: 'Tactile' },
  { id: 'clicky', name: 'Clicky' },
  { id: 'silent', name: 'Silent' },
  { id: 'vintage', name: 'Vintage' },
  { id: 'playful', name: 'Just for fun' },
];

const sw = (id, name, family, color, blurb, parts, tweak) => ({ id, name, family, color, blurb, kind: 'switch', parts: { ...parts, color }, tweak });
const inst = (id, name, color, blurb, def) => ({ id, name, family: 'playful', color, blurb, kind: 'note', inst: def });

export const SWITCHES = [
  // Signature: the boards people build on purpose
  sw('butterscotch', 'Butterscotch', 'signature', '#f2e6cf', 'Lubed POM on FR4, gasket mounted. Creamy, round, tidy.',
    { type: 'linear', stem: 'pom', housing: 'nylon', plate: 'fr4', mount: 'gasket', case: 'alu', caps: 'pbt', profile: 'cherry', spring: 0.45, lube: 0.9, foam: 0.7 }),
  sw('deep-cocoa', 'Deep Cocoa', 'signature', '#6b4a3a', 'Nylon stems in a wooden case under tall SA caps. Pure thock.',
    { type: 'linear', stem: 'nylon', housing: 'nylon', plate: 'pc', mount: 'gasket', case: 'wood', caps: 'pbt', profile: 'sa', spring: 0.55, lube: 0.9, foam: 0.5 }),
  sw('marble-run', 'Marble Run', 'signature', '#f5f5f0', 'LY stems on aluminium. Every key lands like a marble on stone.',
    { type: 'linear', stem: 'ly', housing: 'pc', plate: 'alu', mount: 'top', case: 'alu', caps: 'pbt', profile: 'cherry', spring: 0.5, lube: 0.8, foam: 0.6 }),
  sw('ink-brass', 'Ink & Brass', 'signature', '#1d1d1d', 'A brass plate with ABS caps. Dense, sharp, expensive.',
    { type: 'linear', stem: 'pom', housing: 'nylon', plate: 'brass', mount: 'top', case: 'alu', caps: 'abs', profile: 'cherry', spring: 0.5, lube: 0.85, foam: 0.8 }),
  sw('cloud-nine', 'Cloud Nine', 'signature', '#dfe8ff', 'UPE on a POM plate, case full of foam. Like typing on a pillow.',
    { type: 'linear', stem: 'upe', housing: 'pom', plate: 'pom', mount: 'gasket', case: 'plastic', caps: 'pbt', profile: 'cherry', spring: 0.4, lube: 1, foam: 1 }),
  sw('tidepool', 'Tidepool', 'signature', '#3fb6c9', 'LY in an acrylic case with XDA caps. Poppy and a little glassy.',
    { type: 'linear', stem: 'ly', housing: 'pc', plate: 'pc', mount: 'gasket', case: 'acrylic', caps: 'pbt', profile: 'xda', spring: 0.45, lube: 0.8, foam: 0.4 }),
  sw('granite', 'Granite', 'signature', '#6f7378', 'Heavy nylon on carbon fibre. Punchy and low.',
    { type: 'linear', stem: 'nylon', housing: 'nylon', plate: 'carbon', mount: 'top', case: 'alu', caps: 'pbt', profile: 'cherry', spring: 0.85, lube: 0.85, foam: 0.7 }),
  sw('velour', 'Velour', 'signature', '#8c4a5e', 'POM everything, resin caps, a walnut case. Soft and warm.',
    { type: 'linear', stem: 'pom', housing: 'pom', plate: 'pom', mount: 'gasket', case: 'wood', caps: 'resin', profile: 'cherry', spring: 0.4, lube: 0.95, foam: 0.6 }),

  // Linear
  sw('office-red', 'Office Red', 'linear', '#e8443a', 'Stock linears in a plastic office board. Scratchy, pingy, honest.',
    { type: 'linear', stem: 'pom', housing: 'nylon', plate: 'alu', mount: 'tray', case: 'plastic', caps: 'abs', profile: 'cherry', spring: 0.4, lube: 0.05, foam: 0 }),
  sw('silver-bullet', 'Silver Bullet', 'linear', '#c8ccd2', 'Light and fast, with a short travel and a bright finish.',
    { type: 'linear', stem: 'pc', housing: 'pc', plate: 'alu', mount: 'top', case: 'alu', caps: 'abs', profile: 'cherry', spring: 0.2, lube: 0.6, foam: 0.5 }, { travel: 3.2 }),
  sw('honey-glide', 'Honey Glide', 'linear', '#f5c542', 'Factory lubed and smooth, aluminium all round.',
    { type: 'linear', stem: 'pom', housing: 'pc', plate: 'alu', mount: 'gasket', case: 'alu', caps: 'pbt', profile: 'cherry', spring: 0.45, lube: 1, foam: 0.6 }),
  sw('black-ink', 'Black Ink', 'linear', '#2a2a2a', 'A heavy spring and nylon housing. Low and serious.',
    { type: 'linear', stem: 'nylon', housing: 'nylon', plate: 'fr4', mount: 'top', case: 'alu', caps: 'pbt', profile: 'cherry', spring: 0.9, lube: 0.8, foam: 0.6 }),
  sw('lava-lamp', 'Lava Lamp', 'linear', '#ff7a1a', 'LY in a PC plate under SA caps. Round, poppy, tall.',
    { type: 'linear', stem: 'ly', housing: 'pc', plate: 'pc', mount: 'gasket', case: 'acrylic', caps: 'pbt', profile: 'sa', spring: 0.5, lube: 0.8, foam: 0.3 }),
  sw('pine', 'Pine', 'linear', '#4e7a52', 'Plateless and foamed. Short, muted, close.',
    { type: 'linear', stem: 'pom', housing: 'nylon', plate: 'none', mount: 'gasket', case: 'wood', caps: 'pbt', profile: 'cherry', spring: 0.5, lube: 0.9, foam: 0.9 }),

  // Tactile
  sw('brown-bag', 'Brown Bag', 'tactile', '#8a5a3c', 'Stock tactiles, unlubed, in a plastic tray board.',
    { type: 'tactile', stem: 'pom', housing: 'nylon', plate: 'alu', mount: 'tray', case: 'plastic', caps: 'abs', profile: 'cherry', spring: 0.4, lube: 0.1, foam: 0.1 }),
  sw('hilltop', 'Hilltop', 'tactile', '#b98be8', 'A sharp, early bump with a crisp PC top.',
    { type: 'tactile', stem: 'pom', housing: 'pc', plate: 'alu', mount: 'top', case: 'alu', caps: 'pbt', profile: 'cherry', spring: 0.6, lube: 0.6, foam: 0.6 }, { bump: 0.75 }),
  sw('lavender-bump', 'Lavender Bump', 'tactile', '#c7b2f0', 'Rounded bump, LY stem, gasket bounce.',
    { type: 'tactile', stem: 'ly', housing: 'nylon', plate: 'fr4', mount: 'gasket', case: 'alu', caps: 'pbt', profile: 'cherry', spring: 0.5, lube: 0.75, foam: 0.6 }),
  sw('paper-crane', 'Paper Crane', 'tactile', '#f0ece2', 'A quiet tactile on POM. You feel it more than hear it.',
    { type: 'tactile', stem: 'upe', housing: 'pom', plate: 'pom', mount: 'gasket', case: 'wood', caps: 'pbt', profile: 'cherry', spring: 0.45, lube: 0.9, foam: 0.9 }, { bump: 0.3 }),
  sw('kettle-drum', 'Kettle Drum', 'tactile', '#a33b2b', 'Heavy tactile, brass plate, SA caps. Loud and round.',
    { type: 'tactile', stem: 'nylon', housing: 'nylon', plate: 'brass', mount: 'top', case: 'alu', caps: 'pbt', profile: 'sa', spring: 0.75, lube: 0.7, foam: 0.4 }),

  // Clicky
  sw('bluebird', 'Bluebird', 'clicky', '#2f6fdf', 'The classic blue: a click on the way down and on the way up.',
    { type: 'clicky', stem: 'pc', housing: 'nylon', plate: 'alu', mount: 'tray', case: 'plastic', caps: 'abs', profile: 'cherry', spring: 0.5, lube: 0.2, foam: 0 }),
  sw('jade-box', 'Jade Box', 'clicky', '#3fae7a', 'A click bar instead of a jacket. Thicker, lower, crisper.',
    { type: 'clicky', stem: 'pom', housing: 'pc', plate: 'alu', mount: 'top', case: 'alu', caps: 'pbt', profile: 'cherry', spring: 0.6, lube: 0.5, foam: 0.5 }, { clickF: 3500, clickDec: 7, click: 1.15 }),
  sw('navy-bar', 'Navy Bar', 'clicky', '#1f3a68', 'A heavy click bar and a heavy spring. Announces itself.',
    { type: 'clicky', stem: 'nylon', housing: 'pc', plate: 'brass', mount: 'top', case: 'alu', caps: 'pbt', profile: 'cherry', spring: 0.95, lube: 0.5, foam: 0.5 }, { clickF: 3200, clickDec: 8, click: 1.3 }),
  sw('telegram', 'Telegram', 'clicky', '#e8e8e8', 'Clicky switches under ceramic caps. Every key is a small bell.',
    { type: 'clicky', stem: 'pc', housing: 'pc', plate: 'alu', mount: 'top', case: 'alu', caps: 'ceramic', profile: 'cherry', spring: 0.45, lube: 0.4, foam: 0.5 }),

  // Silent
  sw('library', 'Library', 'silent', '#7cc4a4', 'A silent linear, fully foamed. For shared rooms.',
    { type: 'silent', stem: 'upe', housing: 'pom', plate: 'pom', mount: 'gasket', case: 'plastic', caps: 'pbt', profile: 'cherry', spring: 0.45, lube: 1, foam: 1 }),
  sw('whisper', 'Whisper', 'silent', '#b7c4cc', 'A silent tactile. A soft bump, almost no top-out.',
    { type: 'silent', stem: 'pom', housing: 'pom', plate: 'fr4', mount: 'gasket', case: 'alu', caps: 'pbt', profile: 'cherry', spring: 0.5, lube: 0.9, foam: 0.9 }, { bump: 0.25 }),

  // Vintage
  sw('buckle', 'Buckle Ninety', 'vintage', '#d9d2c3', 'A buckling spring in a steel-backed case. Clack, ping, echo.',
    { type: 'clicky', stem: 'pc', housing: 'pc', plate: 'alu', mount: 'tray', case: 'plastic', caps: 'pbt', profile: 'cherry', spring: 0.9, lube: 0, foam: 0 },
    { clickF: 2600, clickDec: 9, click: 1.25, ping: { f: 2350, amp: 0.2, dec: 260 }, hollow: { f: 260, amp: 0.55, dec: 95 } }),
  sw('beam-hall', 'Beam Hall', 'vintage', '#5d6b7a', 'A heavy capacitive giant from the terminal era. Deep with a metal shimmer.',
    { type: 'tactile', stem: 'nylon', housing: 'pc', plate: 'brass', mount: 'tray', case: 'alu', caps: 'pbt', profile: 'sa', spring: 0.95, lube: 0.3, foam: 0 },
    { ping: { f: 3100, amp: 0.12, dec: 340 }, ring: { f: 1650, amp: 0.1, dec: 160 } }),
  sw('rubber-moon', 'Rubber Moon', 'vintage', '#e9e4d8', 'A rubber dome over a cup spring. Rounded, short, a soft thock.',
    { type: 'tactile', stem: 'upe', housing: 'nylon', plate: 'none', mount: 'gasket', case: 'plastic', caps: 'pbt', profile: 'cherry', spring: 0.55, lube: 1, foam: 0.5 },
    { thump: { amp: 0.9, f: 135 }, bump: 0.35, rel: { amp: 0.55, bright: 0.95 } }),
  sw('typewriter', 'Typewriter', 'vintage', '#3a3a3a', 'Type slugs hitting a platen. Return rings the bell.',
    { type: 'linear', stem: 'pc', housing: 'pc', plate: 'brass', mount: 'tray', case: 'alu', caps: 'metal', profile: 'sa', spring: 0.9, lube: 0.3, foam: 0 },
    { travel: 9, bell: true, thump: { amp: 0.7, f: 140, dec: 30 }, hollow: { f: 210, amp: 0.5, dec: 110 }, rel: { amp: 0.28, bright: 0.9 } }),
  sw('glass-keys', 'Glass Keys', 'vintage', '#bfe6ef', 'Ceramic caps on PC. Clinks like a full cupboard.',
    { type: 'linear', stem: 'pom', housing: 'nylon', plate: 'pc', mount: 'gasket', case: 'acrylic', caps: 'ceramic', profile: 'cherry', spring: 0.45, lube: 0.8, foam: 0.5 }),
  sw('tin-can', 'Tin Can', 'vintage', '#9aa3ab', 'Metal caps on an aluminium plate. It rings and it knows it.',
    { type: 'linear', stem: 'pc', housing: 'pc', plate: 'alu', mount: 'top', case: 'alu', caps: 'metal', profile: 'cherry', spring: 0.5, lube: 0.4, foam: 0.2 }),

  // Playful: tuned, left keys low and right keys high
  inst('marimba', 'Marimba', '#c9863b', 'Rosewood bars. Your typing plays a tune.', {
    partials: [[1, 1, 380], [3.93, 0.32, 90], [9.24, 0.08, 40]], mallet: { f: 2200, amp: 0.25, dur: 1.5 } }),
  inst('kalimba', 'Kalimba', '#7cc4a4', 'Steel tines on a wooden box.', {
    partials: [[1, 1, 700], [5.95, 0.18, 120], [2.01, 0.05, 300]], mallet: { f: 3500, amp: 0.18, dur: 0.8 } }),
  inst('celesta', 'Celesta', '#bfe6ef', 'Little bells under felt hammers.', {
    partials: [[1, 1, 600], [2.0, 0.35, 350], [3.0, 0.12, 200], [4.16, 0.08, 120]], mallet: { f: 5000, amp: 0.12, dur: 0.6 } }),
  inst('felt-piano', 'Felt Piano', '#8c6b5a', 'An upright with a strip of felt over the strings.', {
    partials: [[1, 1, 900], [2.001, 0.45, 620], [3.003, 0.2, 400], [4.006, 0.1, 280], [5.01, 0.05, 200]], mallet: { f: 900, q: 0.5, amp: 0.3, dur: 3 }, lp: 3200, attack: 1.2 }),
  inst('woodblock', 'Woodblock', '#b0703a', 'A hollow block, tuned.', {
    f0: 880, partials: [[1, 1, 55], [2.62, 0.4, 28], [4.7, 0.1, 15]], mallet: { f: 3000, amp: 0.35, dur: 0.7 } }),
  inst('steel-pan', 'Steel Pan', '#f5c542', 'A tuned oil drum, sunny side up.', {
    partials: [[1, 1, 520], [2, 0.55, 380], [3, 0.22, 240], [1.5, 0.06, 300]], mallet: { f: 1800, amp: 0.15, dur: 1 } }),
  inst('pixel', 'Pixel', '#ff8fb1', 'Square waves from a cartridge.', {
    blip: { wave: 'square', f0: 1, f1: 1, dur: 45, decay: 30, step: true, amp: 0.5 } }),
  inst('bubble', 'Bubble', '#6ec3ff', 'Each key blows one bubble.', {
    blip: { wave: 'sine', f0: 0.55, f1: 1.5, dur: 32, decay: 18, curve: true, amp: 0.9 } }),
  inst('raindrop', 'Raindrop', '#3fb6c9', 'Drops into a still pond.', {
    blip: { wave: 'sine', f0: 1.9, f1: 0.95, dur: 26, decay: 22, curve: true, amp: 0.85, noise: 0.05 } }),
  inst('raygun', 'Raygun', '#b98be8', 'Pew. Every key.', {
    blip: { wave: 'tri', f0: 3.2, f1: 0.45, dur: 110, decay: 30, amp: 0.7 } }),
];

export const SWITCH_MAP = new Map(SWITCHES.map((s) => [s.id, s]));
export const DEFAULT_SWITCH = 'butterscotch';

// Instruments the Score layer can play over any switch.
export const SCORE_INSTRUMENTS = ['marimba', 'kalimba', 'celesta', 'felt-piano', 'steel-pan'];

export function findSwitch(id, forged = [], packs = []) {
  return SWITCH_MAP.get(id) || forged.find((f) => f.id === id) || packs.find((p) => p.id === id) || SWITCH_MAP.get(DEFAULT_SWITCH);
}
