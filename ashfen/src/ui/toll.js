/* what a blow cost somebody and what a heal gave back, in the inked battle:
   the numbers over their heads, drawn anew for every picture on a small
   canvas (Toll.jsx) by the clock of the scene.

   blow()  the number comes down hard, is cut in two like whoever was hit, and
           bleeds: the lower half soaks through, and the blood flies on the
           way the blow went. The halves slide off each other and fall. A
           critical is larger, in gold, and bleeds more. Whoever is burnt has
           flames there in place of blood. A blow that does nothing is a dull
           number, whole and without either.
   heal()  the number is there but empty. A ribbon of light comes up round it,
           the same light Mira's staff sends, and the number fills with it
           from below like a cup. No ring that lies level, for over a head
           that is a halo.

   Both give { half: [w, h], ms, draw(c, t) }: how far it reaches from its
   middle in px, how long it lasts, and the picture at t ms. */

import { INK } from "./gilt.js";

export const TOLL_ROOM = { blow: [70, 48], crit: [98, 62], heal: [128, 74] };      // px to each side of its middle, what of it has to be inside the picture

const TAU = Math.PI * 2, clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k;
const smooth = (x, a, b) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, out = (k) => 1 - (1 - clamp(k)) ** 3;
/* chance that is the same every time for the same number */
export const seeded = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

/* ---- lettering, painted once for each look it has */
const face = (c, px) => { c.font = `700 ${px}px "Libertinus Sans", serif`; c.textAlign = "center"; c.lineJoin = "round"; };
const TALL = 0.68;      // of the size, how high a figure is
let ruler;
const width = (text, px) => { ruler ??= document.createElement("canvas").getContext("2d"); face(ruler, px); return ruler.measureText(text).width; };
/* paint: from top to bottom, [where, colour]. S: device px to one of ours */
function letters(text, px, S, paint, { rim = 0, lean = 0 } = {}) {
  const w = width(text, px) + 26, h = px * TALL + 26, el = document.createElement("canvas"), c = el.getContext("2d"), b = px * TALL / 2;
  el.width = Math.ceil(w * S); el.height = Math.ceil(h * S);
  c.setTransform(S, 0, -lean * S, S, el.width / 2, el.height / 2); face(c, px);
  if (rim) { c.strokeStyle = INK; c.lineWidth = rim; c.strokeText(text, 0, b); }
  const g = c.createLinearGradient(0, -b, 0, b);
  for (const [at, tone] of paint) g.addColorStop(at, tone);
  c.fillStyle = g; c.fillText(text, 0, b);
  return (to, k = 1) => { if (k <= 0) return; const was = to.globalAlpha; to.globalAlpha = was * k; to.drawImage(el, -el.width / S / 2, -el.height / S / 2, el.width / S, el.height / S); to.globalAlpha = was; };
}

/* ---- blood */
const BLOOD = ["#b6202a", "#5f0c17"], EMBER = ["#f08a34", "#a32a17"];
/* tongues all round, longest the way the blow went: wide at the root and thin where they end. And drops that have come loose */
export function splash(seed, wide, high, n, way) {
  const r = seeded(seed);
  const tongues = Array.from({ length: n }, (_, i) => {
    const a = (i + 0.1 + 0.8 * r()) / n * TAU, along = Math.cos(a - way), on = Math.max(0, along);
    return { a, far: (0.56 + 0.72 * on) * (0.72 + 0.5 * r()), drop: 0.45 + 1.3 * r() ** 3, neck: 0.8 + 1.5 * r() * (0.4 + on), dip: 0.36 + 0.12 * r() + 0.1 * on, late: r() * 35, sag: 0.1 * r() };
  });
  const loose = Array.from({ length: Math.round(n * 1.7) }, () => ({ a: way + (r() - 0.5) * 2.2 * (0.3 + r()), far: 0.8 + 0.95 * r(), w: 0.6 + 2.2 * r() ** 3, late: 20 + r() * 50 }));
  return { tongues, loose, wide, high };
}
function spill(c, { tongues, loose, wide, high }, t, [lit, deep], gone) {
  const n = tongues.length, at = (a, f) => [Math.cos(a) * wide * f, Math.sin(a) * high * f], valley = (q, p) => { const d = p.a - q.a; return at(q.a + (d < 0 ? d + TAU : d) / 2, p.dip * out((t - p.late) / 130) * (1 - 0.3 * gone)); };
  const trace = () => {
    c.beginPath();
    tongues.forEach((q, i) => {
      const k = out((t - q.late) / 130), [x, y0] = at(q.a, q.far * k * (1 - 0.62 * gone)), y = y0 + q.sag * high * smooth(t, 80, 500) + 16 * gone * gone * (0.4 + 6 * q.sag);
      const d = Math.atan2(y, x), u = -Math.sin(d), v = Math.cos(d), w = q.drop * k * (1 - 0.6 * gone), neck = q.neck * k * (1 - 0.5 * gone), off = (f, m) => [x * f + u * m, y * f + v * m];
      if (!i) c.moveTo(...valley(tongues[n - 1], q));
      c.quadraticCurveTo(...off(0.5, -neck * 1.3), ...off(0.76, -neck * 0.62)); c.lineTo(...off(1, -w));
      c.arc(x, y, w, d - Math.PI / 2, d + Math.PI / 2);
      c.lineTo(...off(0.76, neck * 0.62)); c.quadraticCurveTo(...off(0.5, neck * 1.3), ...valley(q, tongues[(i + 1) % n]));
    });
    c.closePath();
  };
  trace(); c.lineJoin = "round"; c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.fillStyle = deep; c.fill();
  c.save(); c.clip(); c.translate(-1, -2.6); trace(); c.fillStyle = lit; c.fill(); c.restore();
  // long while they fly, round as they drop
  c.beginPath();
  for (const q of loose) {
    const age = t - q.late, w = q.w * (1 - smooth(t, 420, 800));
    if (age <= 0 || w < 0.25) continue;
    const k = out(age / 240), left = 1 - k, g = Math.max(0, age - 90) / 1000, [x, y] = at(q.a, q.far * k), long = w * (1 + 2.6 * left + g), d = Math.atan2(Math.sin(q.a) * high * left + 40 * g, Math.cos(q.a) * wide * left + 0.01);
    c.moveTo(x + Math.cos(d) * long, y + 230 * g * g + Math.sin(d) * long); c.ellipse(x, y + 230 * g * g, long, w * (1 - 0.4 * left), d, 0, TAU);
  }
  c.lineWidth = 2; c.stroke(); c.fillStyle = lit; c.fill();
}
/* and fire, for whoever is burnt: tongues that lick up from under the number, bent the way it came, and sparks */
export function blaze(seed, wide, high, n) {
  const r = seeded(seed);
  return { wide, high, tongues: Array.from({ length: n }, (_, i) => ({ x: (i + 0.5) / n * 2 - 1, up: (0.62 + 0.38 * Math.cos(((i + 0.5) / n - 0.5) * 2.4)) * (0.7 + 0.5 * r()), beat: r() * TAU, late: r() * 60 })), sparks: Array.from({ length: n * 2 }, () => ({ x: r() * 2 - 1, up: 0.5 + r(), w: 0.7 + 1.1 * r(), late: 60 + r() * 420 })) };
}
function burn(c, { tongues, sparks, wide, high }, t, [lit, deep], gone, way) {
  const n = tongues.length, low = high * 0.36;
  const trace = (m) => {
    const W = wide * m, up = (q) => high * m * q.up * 1.25 * out((t - q.late) / 170) * (1 - gone) * (1 + 0.12 * Math.sin(t / 55 + q.beat));
    c.beginPath(); c.moveTo(-W, low * 0.5);
    tongues.forEach((q, i) => {
      const x0 = (i / n * 2 - 1) * W, x1 = ((i + 1) / n * 2 - 1) * W, h = up(q), tx = q.x * W * 0.86 + way * h * 0.3 + Math.sin(t / 90 + q.beat) * 3, dip = (x) => low * 0.5 - high * m * 0.5 * (1 - (x / W) ** 2) * (1 - gone);
      const y = low * 0.5 - h, s = W / n * 0.42, bend = tx - way * h * 0.2;      // the stem of a tongue leans less than its tip
      c.bezierCurveTo(x0, dip(x0) - h * 0.3, bend - s, y + h * 0.42, tx, y);
      c.bezierCurveTo(bend + s, y + h * 0.5, x1, dip(x1) - h * 0.3, x1, i < n - 1 ? dip(x1) : low * 0.5);
    });
    c.bezierCurveTo(W * 0.96, low * 1.3, W * 0.5, low * 1.8, 0, low * 1.8); c.bezierCurveTo(-W * 0.5, low * 1.8, -W * 0.96, low * 1.3, -W, low * 0.5); c.closePath();
  };
  trace(1); c.lineJoin = "round"; c.strokeStyle = INK; c.lineWidth = 3; c.stroke(); c.fillStyle = deep; c.fill();
  c.save(); c.clip(); c.translate(0, 2); trace(0.76); c.fillStyle = lit; c.fill(); c.restore();
  c.beginPath(); for (const q of sparks) { const k = (t - q.late) / 420; if (k <= 0 || k >= 1) continue; const x = q.x * wide + way * 26 * k, y = low - high * 2.1 * q.up * k, w = q.w * (1 - k); c.moveTo(x + w, y); c.arc(x, y, w, 0, TAU); }
  c.fillStyle = "#ffcf7d"; c.fill();
}
/* a stroke of a blade, thicker past its middle, from k0 to k1 of its length */
function stroke(c, long, wide, k0 = 0, k1 = 1) {
  const p = (i, s) => { const k = lerp(k0, k1, i / 16); c.lineTo((k - 0.5) * long, s * Math.sin(Math.PI * k ** 1.35) * wide); };
  c.beginPath(); for (let i = 0; i <= 16; i++) p(i, -0.4); for (let i = 16; i >= 0; i--) p(i, 0.6);
  c.closePath();
}

const BONE = [[0, "#fffaf0"], [1, "#f7e6cb"]], BONE_LOW = [[0.3, "#f7e6cb"], [1, "#e7b394"]], GOLD = [[0, "#fffbe6"], [1, "#ffe08a"]], GOLD_LOW = [[0.3, "#ffe08a"], [1, "#f0a63c"]];
const SOAKED = (dry, mid) => [[0.3, dry], [0.62, mid], [1, "#dd3f38"]], DULL = [[0, "#c9ced8"], [0.5, "#9aa2b3"], [0.52, "#717b90"], [1, "#a3abba"]];

/* way: 1 when the blow goes to the right on the screen, -1 to the left */
export function blow(text, S, { crit = false, fire = false, dull = false, way = 1, seed = 1, still = false } = {}) {
  const px = dull ? 34 : crit ? 52 : 40, ms = 900, w = width(text, px), how = { rim: 7, lean: 0.12 }, tilt = -0.42 * way, half = [w / 2 + (crit ? 112 : 88), crit ? 104 : 84];
  const jolt = (t) => (still ? 0 : Math.exp(-t / 90) * Math.sin(t / 9) * 5 * way), slam = (t) => lerp(2.1, 1, out(t / 80));
  if (dull) {
    const all = letters(text, px, S, DULL, how);
    return { half, ms, draw(c, t) { if (still) t = 400; c.save(); c.globalAlpha *= 1 - smooth(t, 620, ms); c.translate(jolt(t), 10 * smooth(t, 560, ms) ** 2); c.scale(lerp(1.35, 1, out(t / 90)), lerp(1.35, 1, out(t / 90))); all(c); c.restore(); } };
  }
  const upper = letters(text, px, S, crit ? GOLD : BONE, how), lower = letters(text, px, S, crit ? GOLD_LOW : BONE_LOW, how), soaked = letters(text, px, S, crit ? SOAKED("#ffe08a", "#f0a63c") : SOAKED("#f7e6cb", "#e7a184"), how), white = letters(text, px, S, [[0, "#fff"]], how);
  const blood = fire ? blaze(seed, w / 2 + (crit ? 40 : 28), crit ? 58 : 44, crit ? 7 : 5) : splash(seed, w / 2 + (crit ? 50 : 36), crit ? 50 : 38, crit ? 19 : 15, way > 0 ? tilt : Math.PI + tilt), tones = fire ? EMBER : BLOOD, slip = crit ? 3.6 : 2.5, long = w + (fire ? 6 : crit ? 120 : 88);
  return {
    half, ms,
    draw(c, t) {
      const real = t; if (still) t = 420;
      const gone = smooth(t, 640, ms), fall = gone * gone, cut = smooth(t, 70, 130), big = still ? 1 : slam(t);
      c.save(); c.globalAlpha *= still ? smooth(real, 0, 120) * (1 - smooth(real, 700, ms)) : 1 - smooth(t, 740, ms);
      if (t > 30 && t < 830) { c.save(); c.globalAlpha *= 1 - smooth(t, 700, 830); const k = 0.7 + 0.3 * out(t / 90); c.scale(k, k); (fire ? burn : spill)(c, blood, t - 30, tones, smooth(t, 560, 830), way); c.restore(); }
      c.translate(jolt(t), 0);
      // the line it leaves, seen in the gap: over the figures it would make another figure of them
      if (t > 90 && gone < 1) { c.save(); c.globalAlpha *= 1 - gone; c.rotate(tilt); if (way < 0) c.scale(-1, 1); stroke(c, long, 1 + 2 * (1 - smooth(t, 90, 260))); c.fillStyle = tones[1]; c.fill(); c.restore(); }
      for (const side of [-1, 1]) {
        c.save(); c.rotate(tilt); c.translate(side * (slip * 0.8 * cut + 5 * fall), side * 0.9 * cut + (side > 0 ? 26 : -3) * fall); c.rotate(side * 0.16 * fall);
        c.beginPath(); c.rect(-400, side > 0 ? 0 : -400, 800, 400); c.clip(); c.rotate(-tilt); c.scale(big, big);
        if (side < 0) upper(c); else { const wet = smooth(t, 90, 420); lower(c, wet < 1 ? 1 : 0); soaked(c, wet); }
        white(c, 1 - smooth(t, 60, 130)); c.restore();
      }
      // white while the blade goes through
      if (t > 20 && t < 260 && !fire) { c.rotate(tilt); if (way < 0) c.scale(-1, 1); const from = smooth(t, 90, 260); stroke(c, long * 1.15, lerp(9, 1, from), from * 0.9, smooth(t, 20, 90)); c.fillStyle = "#fff"; c.fill(); }
      c.restore();
    },
  };
}

/* ---- healing */
const LIGHT = "127,232,180";      // the light itself, as in view/inked/moves.js
function shine(c, x, y, rx, ry, rgb, a) {
  if (a <= 0) return;
  c.save(); c.translate(x, y); c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1); g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.45, `rgba(${rgb},${a * 0.38})`); g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g; c.fillRect(-1, -1, 2, 2); c.restore();
}
const TURNS = 1.6, TILT = 0.36;
/* the ribbon's strands: how wide to either side, how far below its middle, and their colours before the number and behind it */
const STRANDS = [[7.5, 0, `rgba(${LIGHT},0.2)`, `rgba(${LIGHT},0.14)`], [4.6, 0, "#0c4a38", "rgba(12,74,56,0.8)"], [3.5, 0, "#63dca2", "#3fae7f"], [1.7, -0.8, "#f2fff6", "#b9f3d2"], [1, 7.5, "#c8ffe0", `rgba(${LIGHT},0.7)`]];

export function heal(text, S, { seed = 3, still = false } = {}) {
  const px = 41, ms = 1200, w = width(text, px), W = w / 2 + 29, b = px * TALL / 2, r = seeded(seed);
  const empty = letters(text, px, S, [[0, "#12382f"]], { rim: 6 }), full = letters(text, px, S, [[0, "#fff"], [0.45, "#e2ffe9"], [1, "#6fdca4"]]);
  const motes = Array.from({ length: 12 }, (_, i) => ({ x: lerp(-W, W, (i + r()) / 12), late: r() * 420, up: 60 + 14 * r(), z: 1.4 + 1.5 * r(), i }));
  const at = (k) => { const a = 2.5 + k * TURNS * TAU, x = Math.cos(a) * W * lerp(0.96, 0.9, k); return [x, lerp(20, -13, k) - 24 * smooth(k, 0.7, 1) + Math.sin(a) * 18 - x * TILT, Math.sin(a)]; };
  /* one strand of it, before the number or behind it: a band as wide as it is thick there */
  function strand(c, tail, head, front, [wide, low, near, far]) {
    let L = [], R = [];
    const lay = () => { if (L.length > 1) { c.beginPath(); for (const p of L) c.lineTo(p[0], p[1]); for (const p of R.reverse()) c.lineTo(p[0], p[1]); c.closePath(); c.fill(); } L = []; R = []; };
    c.fillStyle = front ? near : far;
    for (let i = 0; i <= 60; i++) {
      const u = i / 60, k = lerp(tail, head, u), [x, y, z] = at(k), [x1, y1] = at(k + 0.004), d = Math.atan2(y1 - y, x1 - x), s = wide * Math.sin(Math.PI * u ** 1.5) ** 0.8 * (0.7 + 0.4 * z), Y = y + low * (0.6 + 0.5 * z);
      const inside = z > 0 === front;
      if (inside || L.length) { L.push([x + Math.sin(d) * s, Y - Math.cos(d) * s]); R.push([x - Math.sin(d) * s, Y + Math.cos(d) * s]); }
      if (!inside) lay();
    }
    lay();
  }
  return {
    half: [W + 44, 92], ms,
    draw(c, t) {
      const real = t; if (still) t = 640;
      const gone = still ? 0 : smooth(t, 900, ms), k = smooth(t, 90, 520), head = out(t / 640), tail = smooth(t, 330, 1050) * 0.96;
      c.save(); c.globalAlpha *= still ? smooth(real, 0, 150) * (1 - smooth(real, 950, ms)) : 1 - gone; c.translate(0, still ? 0 : lerp(6, 0, out(t / 200)) - 10 * gone);
      shine(c, 0, 0, W + 34, 42, "4,16,18", 0.62 * smooth(t, 0, 120)); shine(c, 0, 4, W + 34, 46, LIGHT, 0.6 * smooth(t, 0, 160) * (1 - 0.45 * smooth(t, 300, 900)));
      if (head - tail > 0.01) for (const s of STRANDS) strand(c, tail, head, false, s);
      empty(c, 1);
      // it fills, and the top of the light is not still while it does
      const top = lerp(b + 3, -b - 5, k), calm = 1 - smooth(k, 0.8, 1), wave = (x) => top + Math.sin(x / 6 + t / 60) * 1.8 * calm;
      if (k > 0) {
        c.save(); c.beginPath(); c.moveTo(-w, 60); for (let x = -w / 2 - 6; x <= w / 2 + 6; x += 3) c.lineTo(x, wave(x)); c.lineTo(w, 60); c.closePath(); c.clip(); full(c);
        c.restore();
      }
      if (head - tail > 0.01) for (const s of STRANDS) strand(c, tail, head, true, s);
      if (!still) for (const m of motes) {
        const q = (t - m.late) / 620; if (q <= 0 || q >= 1) continue;
        const a = Math.sin(Math.PI * q), x = m.x + Math.sin(q * 5 + m.i) * 4, y = 24 - q * m.up;
        shine(c, x, y, m.z * 3.2, m.z * 3.2, LIGHT, 0.7 * a); c.beginPath(); c.arc(x, y, m.z * 0.7, 0, TAU); c.fillStyle = `rgba(240,255,246,${a})`; c.fill();
      }
      c.restore();
    },
  };
}
