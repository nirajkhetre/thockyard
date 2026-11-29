// The only bridge between pages and the main process. Pages get named channels, nothing else.
const { contextBridge, ipcRenderer } = require('electron');

const SEND = new Set(['set', 'audition', 'warm', 'preview', 'win', 'hush', 'open', 'devices', 'chord', 'note']);
const INVOKE = new Set(['state', 'forge:save', 'forge:delete', 'pack:import', 'pack:export', 'pack:remove', 'stats', 'stats:reset', 'permission']);
const ON = new Set(['settings', 'status', 'live', 'key', 'chord', 'note', 'go', 'cfg', 'switch', 'k', 'm', 'w', 'toast', 'aud', 'warm']);

contextBridge.exposeInMainWorld('thock', {
  platform: process.platform,
  send: (ch, data) => { if (SEND.has(ch)) ipcRenderer.send(ch, data); },
  invoke: (ch, data) => (INVOKE.has(ch) ? ipcRenderer.invoke(ch, data) : Promise.reject(new Error('unknown channel'))),
  on: (ch, fn) => {
    if (!ON.has(ch)) return () => {};
    const h = (_e, d) => fn(d);
    ipcRenderer.on(ch, h);
    return () => ipcRenderer.removeListener(ch, h);
  },
});
