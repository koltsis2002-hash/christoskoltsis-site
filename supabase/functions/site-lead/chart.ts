import { RATE, type Sav, SPREADS, TAX, planOf, project } from "./apotamieusi.ts";

// The rising curve of the savings for the email. Email apps do not show SVG, so the lines are drawn here as a small PNG
// (no libraries) and attached inline as "cid:poreia"; the amounts and the years around it are normal text in the email.
export const CID = "poreia", ROW = 36, PAD = 7;

const step = (max: number) => {
  const p = Math.pow(10, Math.floor(Math.log10(max / 5)));
  return ([1, 2, 2.5, 5, 10].find((f) => Math.ceil(max / (f * p)) <= 5) ?? 10) * p;
};

export function plot(s: Sav) {
  const m = planOf(s), run = (r: number) => project(m, s.years, s.age, s.freq, s.esc, r);
  const lo = run(RATE - SPREADS[1]), mid = run(RATE), hi = run(RATE + SPREADS[1]);
  const st = step(Math.max(hi[s.years].value, mid[s.years].paid)), n = Math.ceil(Math.max(hi[s.years].value, mid[s.years].paid) / st);
  return { lo, mid, hi, step: st, rows: n, height: n * ROW + PAD * 2 };
}

const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
function chunk(type: string, data: Uint8Array) {
  const out = new Uint8Array(data.length + 12), v = new DataView(out.buffer);
  v.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  let c = 0xffffffff;
  for (let i = 4; i < data.length + 8; i++) c = crcTable[(c ^ out[i]) & 255] ^ (c >>> 8);
  v.setUint32(data.length + 8, (c ^ 0xffffffff) >>> 0);
  return out;
}

export async function chartPng(s: Sav, business = false): Promise<string> {
  const p = plot(s), Z = 2, W = 460 * Z, H = p.height * Z, max = p.step * p.rows;
  const X = (y: number) => 3 + (W - 8) * y / s.years, Y = (v: number) => (PAD + p.rows * ROW * (1 - v / max)) * Z;
  const px = new Float32Array(W * H * 3).fill(255);
  const mix = (i: number, c: number[], a: number) => { for (let k = 0; k < 3; k++) px[i * 3 + k] += (c[k] - px[i * 3 + k]) * a; };
  type Pt = [number, number];
  // Coverage from the distance to the line; `dash` is [on, off] measured along the line
  const line = (pts: Pt[], c: number[], width: number, dash?: [number, number]) => {
    const cov = new Float32Array(W * H), r = width / 2;
    let run = 0;
    for (let k = 1; k < pts.length; k++) {
      const [x0, y0] = pts[k - 1], [x1, y1] = pts[k], dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy) || 1;
      for (let y = Math.max(0, Math.floor(Math.min(y0, y1) - r - 1)); y <= Math.min(H - 1, Math.ceil(Math.max(y0, y1) + r + 1)); y++) {
        for (let x = Math.max(0, Math.floor(Math.min(x0, x1) - r - 1)); x <= Math.min(W - 1, Math.ceil(Math.max(x0, x1) + r + 1)); x++) {
          const t = Math.min(1, Math.max(0, ((x - x0) * dx + (y - y0) * dy) / (len * len)));
          if (dash && (run + t * len) % (dash[0] + dash[1]) > dash[0]) continue;
          const a = Math.min(1, r + 0.5 - Math.hypot(x - x0 - t * dx, y - y0 - t * dy));
          if (a > cov[y * W + x]) cov[y * W + x] = a;
        }
      }
      run += len;
    }
    for (let i = 0; i < cov.length; i++) if (cov[i] > 0) mix(i, c, cov[i]);
  };
  const pts = (f: (y: number) => number): Pt[] => p.mid.map((r) => [X(r.y), Y(f(r.y))]);
  for (let g = 0; g <= p.rows; g++) line([[0, Y(g * p.step)], [W, Y(g * p.step)]], [222, 222, 222], 2);
  const at = (a: Pt[], x: number) => { let k = 1; while (k < a.length - 1 && a[k][0] < x) k++; const [x0, y0] = a[k - 1], [x1, y1] = a[k]; return y0 + (y1 - y0) * (x - x0) / (x1 - x0); };
  const top = pts((y) => p.hi[y].value), low = pts((y) => p.lo[y].value);
  for (let x = Math.ceil(X(0)); x <= X(s.years); x++) {
    const a = at(top, x), b = at(low, x);
    for (let y = Math.floor(a); y <= Math.ceil(b); y++) mix(y * W + x, [249, 220, 200], 0.9 * Math.max(0, Math.min(1, y + 1 - a, b - y + 1)));
  }
  line(top, [229, 100, 16], 2.4, [8, 8]);
  line(low, [229, 100, 16], 2.4, [8, 8]);
  line(pts((y) => p.mid[y].paid), [120, 124, 134], 4, [14, 10]);
  if (business) line(pts((y) => p.mid[y].paid * (1 - TAX)), [120, 124, 134], 4, [4, 9]);
  line(pts((y) => p.mid[y].value), [196, 83, 10], 7);

  const raw = new Uint8Array((W * 3 + 1) * H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W * 3; x++) raw[y * (W * 3 + 1) + 1 + x] = Math.round(px[y * W * 3 + x]);
  const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream("deflate"))).arrayBuffer());
  const head = new Uint8Array(13), hv = new DataView(head.buffer);
  hv.setUint32(0, W); hv.setUint32(4, H); head[8] = 8; head[9] = 2;
  let bin = "";
  for (const part of [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", head), chunk("IDAT", z), chunk("IEND", new Uint8Array(0))]) for (const b of part) bin += String.fromCharCode(b);
  return btoa(bin);
}
