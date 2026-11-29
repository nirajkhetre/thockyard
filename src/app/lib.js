import { SWITCH_MAP, SWITCHES, DEFAULT_SWITCH } from '../engine/switches.js';
import { PARTS, DEFAULT_PARTS } from '../engine/parts.js';

/** Any switch id (built-in, forged, pack) as something the UI can show. */
export function resolve(id, s) {
  if (SWITCH_MAP.has(id)) return SWITCH_MAP.get(id);
  const f = s.forged.find((x) => x.id === id);
  if (f) return { id: f.id, name: f.name, family: 'forged', kind: 'switch', color: f.parts.color, parts: f.parts, blurb: 'Forged by you.' };
  const p = s.packs.find((x) => x.id === id);
  if (p) return { id: p.id, name: p.name, family: 'pack', kind: 'pack', color: '#c8c8c8', blurb: 'A Mechvibes sound pack.' };
  return SWITCH_MAP.get(DEFAULT_SWITCH);
}

export function allSwitches(s) {
  return [
    ...SWITCHES,
    ...s.forged.map((f) => resolve(f.id, s)),
    ...s.packs.map((p) => resolve(p.id, s)),
  ];
}

export const partName = (k, id) => PARTS[k]?.options.find((o) => o.id === id)?.name || id;

export function partChips(parts) {
  const p = { ...DEFAULT_PARTS, ...parts };
  return [['Stem', partName('stem', p.stem)], ['Housing', partName('housing', p.housing)], ['Plate', partName('plate', p.plate)], ['Mount', partName('mount', p.mount)], ['Case', partName('case', p.case)], ['Caps', `${partName('caps', p.caps)} ${partName('profile', p.profile)}`]];
}

export const grams = (spring) => `${Math.round(35 + spring * 45)} g`;
export const familyName = (f) => ({ signature: 'Signature', linear: 'Linear', tactile: 'Tactile', clicky: 'Clicky', silent: 'Silent', vintage: 'Vintage', playful: 'Just for fun', forged: 'Forged', pack: 'Pack' }[f] || f);
export const fmt = (n) => Math.round(n).toLocaleString('en-US');
