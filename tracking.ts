// Coordinates and distances in analysis pixels. Use circular hue distance for saturated markers.
export type Pt = { x: number; y: number };
function hue(r: number, g: number, b: number) {
  const hi = Math.max(r, g, b),
    lo = Math.min(r, g, b),
    d = hi - lo;
  if (d < 38 || d < hi * 0.32 || hi < 65) return -1;
  return (
    ((hi === r ? (g - b) / d : hi === g ? 2 + (b - r) / d : 4 + (r - g) / d) +
      6) %
    6
  );
}
export function pick(frame: ImageData, p: Pt) {
  const i = (Math.floor(p.y) * frame.width + Math.floor(p.x)) * 4,
    a = frame.data;
  return hue(a[i], a[i + 1], a[i + 2]);
}
export type Calibration = { center: Pt; marker: Pt; hue: number };
const tau = 2 * Math.PI;
export class Tracker {
  events: number[] = [];
  issues: number[] = [];
  frames = 0;
  last?: { a: number; t: number };
  net = 0;
  direction = 0;
  trail: Pt[] = [];
  lost = false;
  cal: Calibration;
  constructor(cal: Calibration) {
    this.cal = cal;
  }
  process(frame: ImageData, t: number) {
    const { center: c, marker: m, hue: h } = this.cal;
    const R = Math.hypot(m.x - c.x, m.y - c.y);
    const { width: w, height: b, data: d } = frame;
    const tiles = new Float32Array(72 * 3);
    const radius = R * 1.28,
      inner = (R * 0.72) ** 2,
      outer = radius * radius;
    this.frames++;
    // Vote for the dominant contiguous hue cluster in the crank's annulus.
    for (
      let y = Math.max(0, Math.floor(c.y - radius));
      y < Math.min(b, c.y + radius);
      y++
    ) {
      const dy = y - c.y;
      for (
        let x = Math.max(0, Math.floor(c.x - radius));
        x < Math.min(w, c.x + radius);
        x++
      ) {
        const dx = x - c.x,
          dist = dx * dx + dy * dy;
        if (dist < inner || dist > outer) continue;
        const k = (y * w + x) * 4,
          v = hue(d[k], d[k + 1], d[k + 2]);
        if (v < 0 || Math.min(Math.abs(h - v), 6 - Math.abs(h - v)) > 0.34)
          continue;
        const j = ((Math.floor((Math.atan2(dy, dx) * 72) / tau) + 72) % 72) * 3;
        tiles[j]++;
        tiles[j + 1] += x;
        tiles[j + 2] += y;
      }
    }
    let score = 0,
      pt: Pt | undefined,
      angle = 0;
    for (let j = 0; j < 72; j++) {
      let n = 0,
        x = 0,
        y = 0;
      for (let k = j - 2; k <= j + 2; k++) {
        const i = ((k + 72) % 72) * 3;
        n += tiles[i];
        x += tiles[i + 1];
        y += tiles[i + 2];
      }
      if (n < 8) continue;
      const a = Math.atan2(y / n - c.y, x / n - c.x);
      const delta = this.last ? a - this.last.a : 0;
      const weight = n / (1 + 2 * (1 - Math.cos(delta)));
      if (weight > score) {
        pt = { x: x / n, y: y / n };
        score = weight;
        angle = a;
      }
    }
    const prev = this.last,
      dt = prev ? t - prev.t : 0;
    const diff = prev ? angle - prev.a : 0;
    const da = Math.atan2(Math.sin(diff), Math.cos(diff));
    const bad =
      !pt || dt > 0.145 || Math.abs(da) > Math.min(2.95, 0.25 + dt * 32);
    if (bad) {
      if (!this.lost) this.issues.push(t);
      this.lost = true;
      if (dt > 0.145) {
        this.net = 0;
        this.last = undefined;
        this.trail = [];
      }
      if (!pt || this.last) return;
    }
    this.lost = false;
    this.trail = [...this.trail.slice(-19), pt!];
    if (this.last && dt > 0) {
      this.net += da;
      if (!this.direction && Math.abs(this.net) > 1.4)
        this.direction = Math.sign(this.net);
      const phase = this.net * this.direction;
      // Crossing times interpolated between frames. Tolerance for subpixel centroid noise.
      if (phase >= tau - Math.min(0.018, 1 / R) && da * this.direction > 0) {
        this.events.push(
          t - Math.max(0, (phase - tau) / (da * this.direction)) * dt,
        );
        this.net -= this.direction * tau;
      }
    }
    this.last = { a: angle, t };
  }
}
