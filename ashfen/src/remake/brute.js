/* what is painted on the face of a brute, and on nobody else's: see drawn.js, whose tools these are.
   Days of stubble, a snout with its nostrils to the front, and bad teeth.

   Millimetres, as there. */

import { seeded } from "./ornament.js";

const { abs, max, min, PI, pow } = Math;
const mix = (a, b, t) => a + (b - a) * t;

/* the beard he shaves off every few days: a flat shade over the jaw with a clear edge to it, and short strokes in that.
   up: its upper edge on his left side, from under the lip out over the cheek to where his hair comes down before the ear. low: its lower edge, back from
   there to the point of the chin. lip: [half as wide, from, to], what grows over the mouth.
   The shade goes on to the edge of the picture and so all round under the ear. No stroke may do that, or it would be drawn out into a long line */
export function stubble({ g, px, mm, path, along }, { colour, up, low, lip: [wide, foot, high], n = 1700 }) {
  const rnd = seeded(8), over = (x) => high - 0.1 * abs(x) - 5.6 * pow(abs(x) / wide, 5) - 3 * Math.exp(-pow(x / 4, 2)), under = (x) => foot - pow(abs(x) / wide, 3) * 4, rows = Array.from({ length: 2 * wide + 1 }, (_, i) => i - wide);
  const half = [...along(up), [81, up.at(-1)[1]], [81, low[0][1]], ...along(low)], jaw = [...half, ...half.toReversed().map(([x, y]) => [-x, y])], lip = [...rows.map((x) => [x, over(x)]), ...rows.toReversed().map((x) => [x, under(x)])];
  g.fillStyle = colour; g.strokeStyle = "#1d1318"; g.lineCap = "round";
  for (const shape of [jaw, lip]) {
    g.save(); path(shape); g.globalAlpha = 0.32; g.fill(); g.clip(); g.globalAlpha = 0.62;
    const xs = shape.map((p) => p[0]), ys = shape.map((p) => p[1]), [x0, x1, y0, y1] = [max(-73, min(...xs)), min(73, max(...xs)), min(...ys), max(...ys)];
    for (let i = 0, k = n * (x1 - x0) * (y1 - y0) / 16000; i < k; i++) {
      const x = mix(x0, x1, rnd()), y = mix(y0, y1, rnd()), k = pow(1 - (x / 80) ** 2, 0.7), [a, b] = px(x, y);      // round at the side the picture is drawn out in breadth, so there they are finer
      if (abs(x) > 54 + 15 * rnd() || y > 44 + 26 * rnd()) continue;      // and there are fewer the further up and back it goes
      g.lineWidth = 0.46 * k * mm; g.beginPath(); g.moveTo(a, b); g.lineTo(a + (rnd() - 0.5 + x * 0.014) * k * mm, b + mm * (1.2 + rnd() * 1.1)); g.stroke();
    }
    g.restore();
  }
}

/* his nose from below: a broad flat end, two black holes in it, and the wings curled round them. w: half as wide as it is, y(h): where on it a height is */
export function snout({ g, px, mm, flat, stroke }, { shade, dark, line }, w, y) {
  flat([[-w * 0.94, y(47), 1], [-w * 0.5, y(51.4)], [0, y(52.4)], [w * 0.5, y(51.4)], [w * 0.94, y(47), 1], [w * 0.5, y(42.6)], [0, y(41.6)], [-w * 0.5, y(42.6)]], shade);
  for (const s of [1, -1]) {
    g.fillStyle = dark; g.beginPath(); g.ellipse(...px(s * w * 0.46, y(47.2)), w * 0.25 * mm, 2.5 * mm, s * 0.3, 0, 7); g.fill();
    stroke([[s * w * 0.66, y(62), 0.1], [s * w * 0.98, y(56.6), 0.85], [s * w * 1.04, y(49.6), 1.1], [s * w * 0.86, y(44), 0.8], [s * w * 0.62, y(43.4), 0.1]], line, 0.95);
  }
}

/* a mouth with bad teeth in it. top(x), foot(x): the edges of the opening, C: how far out its corners are.
   upper, lower: the teeth, [from, to, how long], the first two in parts of C and the last in millimetres. Where there is none, it is dark.
   tusks: those that stand up over the lower lip, [where, half as wide, how high], tongue: how much of it shows, in parts of the opening */
export function maw({ g, px, mm, flat, stroke }, { line }, top, foot, C, { upper = [], lower = [], tusks = [], tongue = 0 }) {
  const bone = "#e6d6ae", worn = "#b39a68", x = (k) => k * C, high = top(0) - foot(0);
  g.beginPath(); for (let i = -C; i <= C; i += 0.5) g.lineTo(...px(i, top(i))); for (let i = C; i >= -C; i -= 0.5) g.lineTo(...px(i, foot(i))); g.closePath();
  g.fillStyle = "#25090b"; g.fill(); g.save(); g.clip();
  if (tongue) for (const [k, c, o] of [[1, "#8f3434", 0], [0.55, "#c25f55", -0.12]]) { g.fillStyle = c; g.beginPath(); g.ellipse(...px(o * C, foot(0) - 0.4), C * 0.62 * k * mm, high * tongue * k * mm, 0, 0, PI * 2); g.fill(); }
  const row = (list, edge, way) => { for (const [a, b, l] of list) {
    const [p, q] = [x(a), x(b)], m = (p + q) / 2, e = way * 1.2, at = (t, k) => { const X = mix(p, q, t); return [X, edge(X) + e - way * (l + 1.2) * k]; };
    flat([[...at(0, 0), 1], [...at(1, 0), 1], [...at(0.96, 0.82)], [...at(0.8, 1)], [...at(0.2, 0.98)], [...at(0.04, 0.8)]], bone);
    flat([[...at(0, 0), 1], [...at(1, 0), 1], [...at(1, 0.42), 1], [m, at(0.5, 0.52)[1]], [...at(0, 0.42), 1]], worn);
    stroke([[...at(1, 0.1), 0.3], [...at(0.99, 0.6), 0.5], [...at(0.94, 0.9), 0.2]], line, 0.9);
  } };
  row(lower, foot, -1); row(upper, top, 1);
  g.restore();
  for (const [k, w, h] of tusks) {
    const X = x(k), y = foot(X) - 1.6, lean = 0.9 * Math.sign(k);
    flat([[X - w, y, 1], [X - w * 0.82, y + h * 0.5], [X + lean, y + h, 1], [X + w * 0.86, y + h * 0.48], [X + w, y, 1], [X, y - 0.8]], bone);
    flat([[X + w * 0.1, y - 0.6, 1], [X + w * 0.3 + lean * 0.3, y + h * 0.5], [X + lean, y + h, 1], [X + w * 0.86, y + h * 0.48], [X + w, y, 1]], worn);
    stroke([[X - w, y, 0.5], [X - w * 0.84, y + h * 0.5, 0.6], [X + lean, y + h, 0.35], [X + w * 0.88, y + h * 0.48, 0.6], [X + w, y, 0.5]], line);
  }
  // and the lips round it, as heavy as he is
  stroke([-1.04, -0.7, -0.3, 0, 0.3, 0.7, 1.04].map((k) => [x(k), top(min(C, max(-C, x(k)))) + (abs(k) > 1 ? 0.6 : 0.2), [0.3, 0.95, 0.75, 0.6, 0.75, 0.95, 0.3][Math.round((k + 1.04) / 2.08 * 6)]]), line);
}
