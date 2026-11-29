// Case finishes. The app is a keyboard case on a dark desk mat: the finish sets the anodized
// metal, the keycaps and the colour of the LEDs. The desk itself never changes.

const fin = (id, name, v) => ({ id, name, vars: v });

export const COLORWAYS = [
  fin('graphite', 'Graphite', {
    '--case-a': '#3b3e44', '--case-b': '#2c2f34', '--ink': '#eceae5', '--sub': '#9c9ea3', '--well': '#1c1e22',
    '--led': '#ffb23e', '--led-glow': 'rgba(255,178,62,.45)', '--cap': '#e9e3d4', '--cap-ink': '#2a2824', '--mod': '#55585f', '--mod-ink': '#eceae5',
  }),
  fin('silver', 'Silver', {
    '--case-a': '#dcdee1', '--case-b': '#c3c6cb', '--ink': '#1d1f23', '--sub': '#5c6067', '--well': '#a7abb1',
    '--led': '#2f9bff', '--led-glow': 'rgba(47,155,255,.45)', '--cap': '#f5f5f3', '--cap-ink': '#22252a', '--mod': '#7b8189', '--mod-ink': '#ffffff',
  }),
  fin('ewhite', 'E-White', {
    '--case-a': '#f0ede6', '--case-b': '#ddd8cd', '--ink': '#23211d', '--sub': '#6b665c', '--well': '#c6c0b2',
    '--led': '#10c79a', '--led-glow': 'rgba(16,199,154,.45)', '--cap': '#fcfbf7', '--cap-ink': '#23211d', '--mod': '#302e2a', '--mod-ink': '#f0ede6',
  }),
  fin('navy', 'Navy & Brass', {
    '--case-a': '#27365b', '--case-b': '#1b2744', '--ink': '#e8edf7', '--sub': '#94a1be', '--well': '#111a2e',
    '--led': '#ffcf4a', '--led-glow': 'rgba(255,207,74,.45)', '--cap': '#ebe4d1', '--cap-ink': '#1b2744', '--mod': '#c89a3a', '--mod-ink': '#1b2744',
  }),
  fin('lilac', 'Lilac', {
    '--case-a': '#b9abda', '--case-b': '#9d8ec6', '--ink': '#1d172e', '--sub': '#463d61', '--well': '#7d6fa8',
    '--led': '#ff5fd2', '--led-glow': 'rgba(255,95,210,.45)', '--cap': '#f4effc', '--cap-ink': '#1d172e', '--mod': '#2c2445', '--mod-ink': '#f4effc',
  }),
  fin('moss', 'Moss', {
    '--case-a': '#5a6241', '--case-b': '#474e33', '--ink': '#f0f1e7', '--sub': '#b6baa1', '--well': '#30351f',
    '--led': '#ff8a3d', '--led-glow': 'rgba(255,138,61,.45)', '--cap': '#ede7d3', '--cap-ink': '#2b2e1f', '--mod': '#8d946e', '--mod-ink': '#1f2215',
  }),
];

export const colorway = (id) => COLORWAYS.find((c) => c.id === id) || COLORWAYS[0];

export function applyColorway(id, el = document.documentElement) {
  const c = colorway(id);
  for (const [k, v] of Object.entries(c.vars)) el.style.setProperty(k, v);
  return c;
}
