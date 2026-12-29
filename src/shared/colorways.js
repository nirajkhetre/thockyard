// Finishes. The room takes the colour of the board, so a finish sets everything at once:
// the set, the case, the keycaps, the ink of the words and the light under the keys.

const fin = (id, name, c) => ({ id, name, ...c, vars: { '--led': c.led, '--led-glow': c.led + '73' } });

export const COLORWAYS = [
  fin('butter', 'Butter', {
    room: '#f0d28a', case: '#f3d68f', cap: '#fff7e2', mod: '#ecc169', accent: '#e2552d', legend: '#4a3a16', modLegend: '#4a3408', accLegend: '#fff3ea',
    ink: '#251b07', soft: '#6b5420', raise: '#fff8e6', cable: '#e2552d', led: '#ff8a1f',
  }),
  fin('blush', 'Blush', {
    room: '#f1c1ba', case: '#f5cbc4', cap: '#fff5f2', mod: '#e59a90', accent: '#b3213f', legend: '#5a2a2c', modLegend: '#4d1519', accLegend: '#ffeef0',
    ink: '#33100f', soft: '#824845', raise: '#fff6f4', cable: '#b3213f', led: '#ff4d6d',
  }),
  fin('lilac', 'Lilac', {
    room: '#cfc2ea', case: '#d8cdf0', cap: '#f8f4ff', mod: '#ab96dc', accent: '#4a2bb0', legend: '#3a2c66', modLegend: '#22134c', accLegend: '#efe9ff',
    ink: '#1f1538', soft: '#5b4d85', raise: '#faf7ff', cable: '#4a2bb0', led: '#8b5cff',
  }),
  fin('silver', 'Glacier', {
    room: '#bdd4e3', case: '#cbdfeb', cap: '#f6fafc', mod: '#8fb5cf', accent: '#1d5fd6', legend: '#28445a', modLegend: '#0e2a40', accLegend: '#eaf2ff',
    ink: '#0d1e2b', soft: '#416076', raise: '#f8fcff', cable: '#1d5fd6', led: '#2f9bff',
  }),
  fin('moss', 'Matcha', {
    room: '#bcc797', case: '#c8d2a5', cap: '#f7f6e4', mod: '#8fa05f', accent: '#2f5130', legend: '#36401f', modLegend: '#1d2810', accLegend: '#eff5e2',
    ink: '#1a210d', soft: '#4f5b30', raise: '#fafbec', cable: '#2f5130', led: '#5fbf4a',
  }),
  fin('ewhite', 'Chalk', {
    room: '#e3e2de', case: '#eeedea', cap: '#fdfcfa', mod: '#c6c4be', accent: '#ff5a26', legend: '#3b3a37', modLegend: '#2b2a27', accLegend: '#fff2ec',
    ink: '#181817', soft: '#62605b', raise: '#ffffff', cable: '#ff5a26', led: '#ff6a2a',
  }),
  fin('navy', 'Midnight', {
    room: '#1b2646', case: '#26345f', cap: '#3a4b86', mod: '#25325c', accent: '#e6b44c', legend: '#e8edff', modLegend: '#aebbe6', accLegend: '#2a1f06',
    ink: '#eff2fc', soft: '#a3afd2', raise: '#34447a', cable: '#e6b44c', led: '#ffc247', dark: true,
  }),
  fin('graphite', 'Onyx', {
    room: '#18191c', case: '#26282c', cap: '#36383d', mod: '#232529', accent: '#ff7a2f', legend: '#f1efe9', modLegend: '#b4b5b9', accLegend: '#2a1002',
    ink: '#f3f2ef', soft: '#a2a3a8', raise: '#37393e', cable: '#ff7a2f', led: '#ff7a2f', dark: true,
  }),
];

export const colorway = (id) => COLORWAYS.find((c) => c.id === id) || COLORWAYS[0];

/** Colours the words and controls. `over` lets a weather darken the room without touching the finish. */
export function applyColorway(id, over = null, el = document.documentElement) {
  const c = { ...colorway(id), ...over };
  for (const k of ['room', 'ink', 'soft', 'raise', 'accent', 'led']) el.style.setProperty(`--${k}`, c[k]);
  el.dataset.dark = c.dark ? 'yes' : 'no';
  return c;
}
