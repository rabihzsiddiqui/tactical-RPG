/* what is painted behind a fight that is not seen from the south. The city
   and the burning mountain of remake/backdrop.js stand in the north, where the
   map has them. A fight along the other line is seen against the west or the
   east, and this is what lies there:

     west   the high range with snow on it, a fall coming down out of a cleft,
            and pines on the hills before it
     east   crags with the fire of the mountain on their one side, and an old
            bridge over the moor, broken in two places

   Both run out to nothing at their ends, so nothing of them shows in a view
   to the north. Nearer than these are the real trees of board.js. */

import * as THREE from "three";
import { canvas, seeded, texture } from "../../remake/ornament.js";

const { lerp, smoothstep } = THREE.MathUtils;
const W = 2048, H = 640;

/* a skyline from left to right: n points, falling away to both ends. jag: how
   sharp it is, far: how much lower the ends are */
function ridge(rnd, n, high, jag, peaks) {
  const bumps = peaks.map(([u, h, w]) => (x) => h * Math.max(0, 1 - Math.abs(x - u) / w) ** 1.25);
  return Array.from({ length: n + 1 }, (_, i) => {
    const u = i / n, end = smoothstep(Math.min(u, 1 - u), 0, 0.2);
    return [u * W, H - high * end * Math.max(...bumps.map((b) => b(u)), 0.25) - end * (rnd() - 0.5) * jag];
  });
}
const under = (x, line) => { x.beginPath(); x.moveTo(0, H); for (const p of line) x.lineTo(...p); x.lineTo(W, H); x.closePath(); };
const fade = (x, top, stops) => { const g = x.createLinearGradient(0, top, 0, H); stops.forEach(([at, c]) => g.addColorStop(at, c)); return g; };

/* a range of peaks. Each has its two sides, one in the light, and the edge
   between them comes down crooked. light: 1 if it comes from the right */
function peaks(x, rnd, line, { dark, lit, cap, light, deep }) {
  under(x, line); x.fillStyle = dark; x.fill();
  x.save(); under(x, line); x.clip();
  for (let i = 1; i < line.length - 1; i++) {
    const [px, py] = line[i];
    if (py > line[i - 1][1] || py > line[i + 1][1]) continue;           // not a peak
    const tall = H - py, run = tall * deep, wide = tall * 0.72;
    const spine = [[px, py]];
    for (let k = 1; k <= 7; k++) spine.push([px - light * (k * wide * 0.035) + (rnd() - 0.5) * wide * 0.16, py + (k / 7) * run]);
    const side = [...spine, [px + light * wide, py + run * 0.96]];
    x.fillStyle = lit; x.beginPath(); side.forEach((p, k) => (k ? x.lineTo(...p) : x.moveTo(...p))); x.closePath(); x.fill();
    if (!cap) continue;
    // snow, lying down the gullies in tongues
    for (const [way, tone] of [[-light, cap[1]], [light, cap[0]]]) {
      x.fillStyle = tone; x.beginPath(); x.moveTo(px, py - 4);
      const reach = run * (0.4 + rnd() * 0.2), n = 6;
      x.lineTo(px + way * reach * 0.95, py + reach * 0.95);
      for (let k = n; k >= 0; k--) { const u = k / n; x.lineTo(px + way * reach * 0.95 * u, py + reach * (0.62 + 0.3 * u) * (k % 2 ? 1.05 : 0.66)); }
      x.closePath(); x.fill();
    }
  }
  x.restore();
}

/* pines along a skyline, close together, the odd one well above the rest */
function pines(x, rnd, line, size, gap) {
  const at = (px) => { const i = Math.min(line.length - 2, Math.max(0, Math.floor((px / W) * (line.length - 1)))), [a, b] = [line[i], line[i + 1]]; return lerp(a[1], b[1], (px - a[0]) / (b[0] - a[0])); };
  for (let px = 0; px < W; px += gap * (0.5 + rnd())) {
    const end = smoothstep(Math.min(px, W - px), 40, 380), h = size * (0.55 + rnd() * 0.6 + (rnd() > 0.9 ? 0.45 : 0)) * end, foot = at(px) + 12, w = h * 0.36;
    if (h < 6) continue;
    x.beginPath(); x.moveTo(px, foot - h);
    for (let k = 1; k <= 5; k++) { const y = foot - h + (k / 5) * h; x.lineTo(px + (w / 2) * (k / 5) * (0.9 + rnd() * 0.3), y); if (k < 5) x.lineTo(px + (w / 2) * (k / 5) * 0.45, y - h * 0.02); }
    for (let k = 5; k >= 1; k--) { const y = foot - h + (k / 5) * h; if (k < 5) x.lineTo(px - (w / 2) * (k / 5) * 0.45, y - h * 0.02); x.lineTo(px - (w / 2) * (k / 5) * (0.9 + rnd() * 0.3), y); }
    x.closePath(); x.fill();
  }
}

/* mist lying along the foot of something, its top in long torn bands */
function mist(x, rnd, y, deep, colour) {
  for (let i = 0; i < 26; i++) {
    const cx = W * (0.14 + 0.72 * rnd()), cy = y + rnd() * deep, w = 160 + rnd() * 420, h = 8 + rnd() * 20;
    x.fillStyle = colour; x.beginPath(); x.ellipse(cx, cy, w, h, 0, 0, Math.PI * 2); x.fill();
  }
}

const range = () => texture(canvas(W, H, (x) => {
  const rnd = seeded(5);
  const back = ridge(rnd, 46, 470, 46, [[0.2, 0.8, 0.15], [0.36, 0.88, 0.12], [0.47, 1, 0.14], [0.6, 0.72, 0.13], [0.72, 0.92, 0.16], [0.86, 0.5, 0.2]]);
  peaks(x, rnd, back, { dark: fade(x, 150, [[0, "#1b2a38"], [0.45, "#20313e"], [0.75, "#334956"], [1, "#3a505c"]]), lit: fade(x, 150, [[0, "#3a5263"], [0.45, "#2f4655"], [0.75, "#374e5b"], [1, "#3a505c"]]), cap: ["#b4c8d3", "#5b7384"], light: 1, deep: 0.8 });
  // a fall, out of a cleft between two of them, and the spray where it lands
  const fx = W * 0.292, top = H - 300;
  x.fillStyle = "#14212c"; x.beginPath(); x.moveTo(fx - 30, top + 6); x.lineTo(fx - 8, top - 22); x.lineTo(fx + 26, top - 4); x.lineTo(fx + 44, top + 150); x.lineTo(fx - 50, top + 150); x.fill();
  for (const [w, c] of [[20, "rgba(120,152,170,0.4)"], [11, "#83a0b0"], [4, "#b6ccd6"]]) {
    const side = (k, s) => [fx + s * w * (0.3 + k * 0.07) + Math.sin(k * 2.1) * 2.5 - (k > 3 ? 6 : 0), top + k * 20];
    x.fillStyle = c; x.beginPath();
    for (let k = 0; k <= 7; k++) x.lineTo(...side(k, -1));
    for (let k = 7; k >= 0; k--) x.lineTo(...side(k, 1));
    x.fill();
  }
  mist(x, rnd, H - 190, 80, "rgba(96,124,140,0.16)");
}));

const forest = () => texture(canvas(W, H, (x) => {
  const rnd = seeded(23);
  for (const [line, size, gap, top, foot] of [
    [ridge(rnd, 60, 250, 18, [[0.2, 0.8, 0.3], [0.42, 0.62, 0.24], [0.66, 1, 0.24], [0.84, 0.75, 0.24]]), 52, 15, "#16252f", "#2a3d49"],
    [ridge(rnd, 50, 170, 20, [[0.25, 1, 0.3], [0.52, 0.7, 0.2], [0.75, 0.95, 0.3]]), 84, 21, "#0c1720", "#1a2933"],
  ]) {
    const y = Math.min(...line.map((p) => p[1]));
    x.fillStyle = top; pines(x, rnd, line, size, gap);
    under(x, line); x.fillStyle = fade(x, y, [[0, top], [0.35, top], [1, foot]]); x.fill();
    mist(x, rnd, H - 90, 50, "rgba(74,98,114,0.10)");
  }
}));

const crags = () => texture(canvas(W, H, (x) => {
  const rnd = seeded(9);
  const back = ridge(rnd, 74, 430, 96, [[0.18, 0.86, 0.13], [0.3, 0.55, 0.14], [0.42, 0.74, 0.1], [0.56, 0.42, 0.16], [0.7, 0.98, 0.12], [0.84, 0.5, 0.16]]);
  peaks(x, rnd, back, { dark: fade(x, 170, [[0, "#1b151b"], [0.6, "#1c161c"], [1, "#2b2024"]]), lit: fade(x, 170, [[0, "#6e2c1e"], [0.45, "#3c1e1e"], [1, "#2b2024"]]), light: -1, deep: 0.7 });
}));

const moor = () => texture(canvas(W, H, (x) => {
  const rnd = seeded(31), line = ridge(rnd, 60, 190, 14, [[0.2, 1, 0.3], [0.5, 0.42, 0.3], [0.8, 0.95, 0.3]]);
  const deck = H - 262, span = 104, dark = fade(x, deck, [[0, "#10151d"], [0.7, "#151a22"], [1, "#26242a"]]);
  // the bridge: tall piers, round arches between them, and a parapet
  const gone = new Set([6, 7, 12]);
  x.fillStyle = dark;
  for (let i = 0; i < 16; i++) {
    const px = W * 0.1 + i * span, broken = gone.has(i);
    const cut = broken ? 60 + rnd() * 90 : 0;
    x.beginPath(); x.moveTo(px - 15, H); x.lineTo(px - 11, deck + cut); x.lineTo(px + 2, deck + cut - (broken ? 16 : 0)); x.lineTo(px + 11, deck + cut + (broken ? 12 : 0)); x.lineTo(px + 15, H); x.fill();
    if (broken || gone.has(i + 1) || i === 15) {      // the springing of an arch that fell
      if (!broken && i < 15) { x.beginPath(); x.moveTo(px, deck - 20); x.lineTo(px + 34, deck - 20); x.lineTo(px + 28, deck - 4); x.lineTo(px + 18, deck + 6); x.lineTo(px + 11, deck + 46); x.lineTo(px, deck + 46); x.fill(); }
      continue;
    }
    x.beginPath(); x.moveTo(px, deck - 20); x.lineTo(px + span, deck - 20); x.lineTo(px + span, deck + 52);
    x.lineTo(px + span - 11, deck + 52); x.arc(px + span / 2, deck + 52, span / 2 - 11, 0, Math.PI, true); x.lineTo(px, deck + 52); x.fill();
    for (let k = 0; k < 7; k++) if (rnd() > 0.25) x.fillRect(px + k * (span / 7) + 2, deck - 29, span / 7 - 5, 10);
  }
  mist(x, rnd, H - 150, 70, "rgba(92,74,82,0.15)");
  under(x, line); x.fillStyle = fade(x, H - 190, [[0, "#0e1219"], [0.6, "#14161d"], [1, "#231f25"]]); x.fill();
  x.fillStyle = "#0c1017"; pines(x, rnd, line, 60, 44);
}));

/* hung round the fight like the two cards of the city: to the bearing `at`
   degrees from north, so far off, so wide and high, its foot at that height */
const CARDS = [
  { paint: range, at: -92, off: 74, wide: 128, high: 40, foot: -7, gain: 1 },
  { paint: forest, at: -90, off: 56, wide: 98, high: 30.6, foot: -6, gain: 1 },
  { paint: crags, at: 92, off: 74, wide: 128, high: 40, foot: -7, gain: 1 },
  { paint: moor, at: 90, off: 56, wide: 98, high: 30.6, foot: -5.5, gain: 1 },
];

export function createHorizon(scene) {
  CARDS.forEach(({ paint, at, off, wide, high, foot, gain }, i) => {
    const a = THREE.MathUtils.degToRad(at), m = new THREE.Mesh(new THREE.PlaneGeometry(wide, high), new THREE.MeshBasicMaterial({ map: paint(), transparent: true, fog: false, depthWrite: false, color: new THREE.Color(gain, gain, gain) }));
    m.position.set(Math.sin(a) * off, foot + high / 2, -Math.cos(a) * off);
    m.lookAt(0, m.position.y, 0);
    m.renderOrder = -9.8 + i * 0.1;            // behind the city, where they meet
    scene.add(m);
  });
}
