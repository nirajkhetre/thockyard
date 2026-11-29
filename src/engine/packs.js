// Mechvibes sound packs. Hundreds exist; any of them plays in thockyard as-is.
// config.json: { name, key_define_type: "single" | "multi", sound, defines: { "<code>": [startMs, durMs] | "file.wav" } }
// Keys may also have "<code>-up" entries for release sounds.

export async function loadPack(ctx, spec) {
  const { config: cfg, files } = spec.data;
  const decoded = new Map();
  const decode = async (name) => {
    if (!name) return null;
    if (decoded.has(name)) return decoded.get(name);
    const bytes = files[name] || files[Object.keys(files).find((f) => f.toLowerCase() === String(name).toLowerCase())];
    if (!bytes) return null;
    const ab = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
    const buf = await ctx.decodeAudioData(ab).catch(() => null);
    decoded.set(name, buf);
    return buf;
  };

  const slice = (whole, [start, dur]) => {
    const sr = whole.sampleRate;
    const s = Math.max(0, Math.round((start / 1000) * sr));
    const n = Math.max(1, Math.min(whole.length - s, Math.round((dur / 1000) * sr)));
    const out = ctx.createBuffer(whole.numberOfChannels, n, sr);
    for (let c = 0; c < whole.numberOfChannels; c++) out.copyToChannel(whole.getChannelData(c).subarray(s, s + n), c);
    return out;
  };

  const map = new Map();
  const put = (code, up, buf) => {
    if (!buf || !Number.isFinite(code)) return;
    const e = map.get(code) || { down: null, up: null };
    e[up ? 'up' : 'down'] = buf;
    map.set(code, e);
  };

  const single = cfg.key_define_type !== 'multi';
  const whole = single ? await decode(cfg.sound) : null;
  for (const [k, v] of Object.entries(cfg.defines || {})) {
    if (v == null) continue;
    const up = /-up$/i.test(k);
    const code = parseInt(k, 10);
    if (single && Array.isArray(v) && whole) put(code, up, slice(whole, v));
    else if (!single && typeof v === 'string') put(code, up, await decode(v));
  }
  for (const [code, e] of map) if (!e.down) map.delete(code);
  const fallback = map.get(30) || map.get(57) || map.values().next().value || { down: null, up: null };
  return { map, fallback };
}

/** Pack config for a forged switch, written by the main process next to its WAV files. */
export function packConfig(id, name, codes, fileFor) {
  const defines = {};
  for (const code of codes) {
    defines[code] = fileFor(code, false);
    defines[`${code}-up`] = fileFor(code, true);
  }
  return { id, name, key_define_type: 'multi', includes_numpad: true, sound: '', defines };
}
