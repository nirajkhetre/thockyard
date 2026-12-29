// What each weather does to the room. Kept apart from the 3D so the words know their colours before it loads.
export const ROOMS = {
  rain: { room: '#566a77', sun: '#cfe2ee', power: 1.35, shade: 0.55 },
  ocean: { room: '#1f8296', sun: '#eafcff', power: 2.5, shade: 0.2 },
  fire: { room: '#3a1a12', sun: '#ffb070', power: 0.7, shade: 0.7 },
  night: { room: '#141c38', sun: '#a9c0ff', power: 1.5, shade: 0.72 },
  vinyl: { room: '#a84a30', sun: '#ffe3c4', power: 2.6, shade: 0.45 },
  brown: { room: '#6e4c38', sun: '#ffe9d2', power: 1.9, shade: 0.35 },
};
/** The colours of words and controls while a weather is on. */
export const weatherInk = (kind) => (ROOMS[kind] ? { room: ROOMS[kind].room, ink: '#ffffff', soft: '#ffffffd9', raise: '#ffffff33', dark: true } : null);
