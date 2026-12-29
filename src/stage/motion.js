// Springs. Everything that moves on the stage is a Body heading for a pose; views only say where things belong.
export const POSE = { x: 0, y: 1, z: 2, rx: 3, ry: 4, rz: 5, s: 6 };
const STEP = 1 / 240;

export class Body {
  constructor(pose = [0, 0, 0, 0, 0, 0, 1]) {
    this.cur = Float64Array.from(pose);
    this.vel = new Float64Array(pose.length);
    this.to = Float64Array.from(pose);
    this.next = null;
    this.wait = 0;
    this.k = 70;
    this.c = 15;
    this.lift = 1; // how much quicker it moves up than across, which bends the path into an arc
    this.still = true;
  }
  /** Head for a pose after `wait` seconds. k is stiffness, z is damping (1 = no overshoot). */
  aim(pose, { wait = 0, k = 70, z = 0.86, lift = 1 } = {}) {
    this.next = pose;
    this.wait = wait;
    this.nk = k; this.nz = z; this.nl = lift;
    this.still = false;
    if (wait <= 0) this.#start();
  }
  #start() {
    this.to.set(this.next);
    this.next = null;
    this.k = this.nk;
    this.c = 2 * this.nz * Math.sqrt(this.nk);
    this.lift = this.nl;
  }
  /** Be there now. */
  put(pose) { this.cur.set(pose); this.to.set(pose); this.vel.fill(0); this.next = null; this.wait = 0; this.still = true; }
  step(dt) {
    if (this.next && (this.wait -= dt) <= 0) this.#start();
    if (this.still) return false;
    const { cur, vel, to } = this;
    let e = 0;
    for (let i = 0; i < cur.length; i++) {
      const f = i === 1 ? this.lift : 1;
      const k = this.k * f, c = this.c * Math.sqrt(f);
      let x = cur[i], v = vel[i];
      for (let t = dt; t > 1e-6; t -= STEP) {
        const h = Math.min(STEP, t);
        v += (k * (to[i] - x) - c * v) * h;
        x += v * h;
      }
      cur[i] = x; vel[i] = v;
      e += Math.abs(to[i] - x) + Math.abs(v) * 0.05;
    }
    if (e < 1.5e-3 && !this.next) { cur.set(to); vel.fill(0); this.still = true; }
    return true;
  }
}

/** One springy number. */
export class Num {
  constructor(v = 0, k = 90, z = 0.9) { this.v = v; this.to = v; this.d = 0; this.k = k; this.c = 2 * z * Math.sqrt(k); }
  step(dt) {
    if (this.v === this.to && this.d === 0) return false;
    for (let t = dt; t > 1e-6; t -= STEP) { const h = Math.min(STEP, t); this.d += (this.k * (this.to - this.v) - this.c * this.d) * h; this.v += this.d * h; }
    if (Math.abs(this.to - this.v) + Math.abs(this.d) * 0.03 < 2e-4) { this.v = this.to; this.d = 0; }
    return true;
  }
}
