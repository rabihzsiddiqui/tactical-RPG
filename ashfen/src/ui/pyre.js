/* what fire cost somebody: a number that burns up. toll.js has all the others.

   It comes down white hot and is alight before it stands still. The fire is on
   the letters themselves, driven the way it came until it can rise. It browns
   them from below, then goes through them: a thin bright edge with char ahead
   of it, and nothing behind it but flakes of ash and sparks. Once nothing is
   left to burn the last tongues let go and are out.

   The fire is painted, as in remake/spells.js: a few flat tones with an edge
   between them. Where it is hot is worked out on a coarse grid, see hearth(). */

import { INK } from "./gilt.js";
import { letters, out, seeded, shine, smooth, width } from "./toll.js";

const clamp = (x) => Math.min(1, Math.max(0, x)), lerp = (a, b, k) => a + (b - a) * k, TAU = Math.PI * 2;

export const PYRE_MS = 1200;
const CATCH = 420, GONE = 920;      // ms, when the edge of the fire sets out through the letters, and when it is through
/* how far through them it is. Below 0 they only turn brown */
export const through = (t) => (t < CATCH ? lerp(-0.5, 0, smooth(t, 90, CATCH)) : 1.02 * ((t - CATCH) / (GONE - CATCH)) ** 1.15);

/* ---- chance laid out on a grid that repeats, and what lies between its points */
const N = 64, CHANCE = Float32Array.from({ length: N * N }, seeded(77)), ease = (k) => k * k * (3 - 2 * k);
const between = (up, low, l, r, u, v) => { const p = CHANCE[up + l], q = CHANCE[low + l], top = p + (CHANCE[up + r] - p) * u; return top + (q + (CHANCE[low + r] - q) * u - top) * v; };
function noise(x, y) { const i = Math.floor(x), j = Math.floor(y); return between((j & 63) * N, ((j + 1) & 63) * N, i & 63, (i + 1) & 63, ease(x - i), ease(y - j)); }
/* the same for a whole row of a grid at a time. x: where in it each of n columns is */
class Weave {
  constructor(n, x) {
    this.l = new Uint8Array(n); this.r = new Uint8Array(n); this.u = new Float32Array(n);
    for (let i = 0; i < n; i++) { const at = x(i), f = Math.floor(at); this.l[i] = f & 63; this.r[i] = (f + 1) & 63; this.u[i] = ease(at - f); }
  }
  row(y) { const f = Math.floor(y); this.up = (f & 63) * N; this.low = ((f + 1) & 63) * N; this.v = ease(y - f); }
  at(i) { return between(this.up, this.low, this.l[i], this.r[i], this.u[i], this.v); }
}

/* ---- the fire */
const CELL = 1.5;             // px of ours to a cell of its grid
const BEAT = 1000 / 60;       // ms to a step of it
const RISE = 240;             // px a second, how fast heat goes up

/* the grid round a number this wide: how far it reaches to each side and up, how
   many cells that is, and where a column and a row of them are, in px of ours */
export function plot(wide, crit) {
  const side = wide / 2 + (crit ? 66 : 58), up = crit ? 116 : 104;
  return { side, up, W: Math.ceil(2 * side / CELL), H: Math.ceil((up + 30) / CELL), x: (i) => (i + 0.5) * CELL - side, y: (j) => (j + 0.5) * CELL - up };
}

/* lit: which cells are letters. burnt(x, y): how far through() is when they are
   burnt there. Heat comes off whatever of them is left and off what is right
   beside them, is carried up, bent on its way, and cools unevenly, which is what
   parts it into tongues. step() takes it on by a beat, `show` is what is seen */
export function hearth({ W, H, x, y }, lit, burnt, { wide, high, way = 1, by = [0, 0] }) {
  const [bx, by1] = by, all = () => new Float32Array(W * H), beside = all(), wick = all(), goes = all(), late = all(), show = all(), X = Float32Array.from({ length: W }, (_, i) => x(i));
  let heat = all(), next = all(), left = W, right = 0, top = H, low = 0;      // where there is any heat, or anything to burn
  // it burns beside the letters as well, further out the higher up, or each of them would be a candle of its own
  for (let j = 0; j < H; j++) {
    const far = lerp(3, 12, smooth(-y(j), -high / 2, high * 0.35)), row = j * W; let l = -99, r = 999;
    for (let i = 0; i < W; i++) { if (lit[row + i]) l = i; beside[row + i] = 1 - ((i - l) / far) ** 2; }
    for (let i = W - 1; i >= 0; i--) { if (lit[row + i]) r = i; beside[row + i] = Math.max(beside[row + i], 1 - ((r - i) / far) ** 2); }
  }
  for (let j = 2; j < H - 1; j++) for (let i = 0, n = j * W; i < W; i++, n++) {
    const k = Math.max(beside[n], beside[n + W] - 0.08, beside[n - W] - 0.08, beside[n - 2 * W] - 0.33); if (k <= 0.05) continue;
    wick[n] = k; goes[n] = burnt(x(i), y(j)); late[n] = 170 * noise(x(i) * 0.12 + 5, y(j) * 0.05 + 3);
    if (i < left) left = i; if (i > right) right = i; if (j < top) top = j; if (j > low) low = j;
  }
  const bed = [left, right, top];
  const bends = new Weave(W, (i) => X[i] * 0.055 + bx), curls = new Weave(W, (i) => X[i] * 0.15 + by1), cools = new Weave(W, (i) => X[i] * 0.17 + 20 + bx), feeds = new Weave(W, (i) => X[i] * 0.17 + by1), streaks = new Weave(W, (i) => X[i] * 0.26 + 7), jets = new Weave(W, (i) => X[i] * 0.16 + 31);

  /* t: how old it is, k: how far it is through the letters */
  function step(t, k) {
    const dt = BEAT / 1000, move = dt / CELL, sec = t / 1000, burst = Math.exp(-t / 110), gust = way * 520 * burst, went = sec * RISE + 60 * (1 - burst), rise = (RISE + 620 * burst) * move, dying = 5 * smooth(k, 0.8, 1.1);
    const reach = Math.ceil(rise * 2.2) + 1, aside = 3 + Math.ceil(Math.abs(gust) * move * 1.3);
    const i0 = Math.max(0, left - aside), i1 = Math.min(W - 1, right + aside), j0 = Math.max(0, top - reach), j1 = Math.min(H - 1, low + 1);
    next.fill(0); show.fill(0); jets.row(sec * 6.5 + by1);
    if (k < 1) [left, right, top] = bed; else { left = W; right = 0; top = H; }
    for (let j = j0; j <= j1; j++) {
      const Y = y(j), y1 = (Y + went) * 0.045, tall = clamp((high / 2 - Y) / 70), lid = 20 * smooth(j, 36, 3);      // near the top all of it cools sooner, or a tall tongue would be cut off there
      bends.row(y1); curls.row((Y + went * 1.15) * 0.1); cools.row(y1 * 0.8 + 9); feeds.row(y1 * 1.4 + 3); streaks.row((Y + went * 1.05) * 0.055 + 13);
      for (let i = i0, n = j * W + i0; i <= i1; i++, n++) {
        const was = heat[n], curl = curls.at(i), jet = 0.42 + 1.25 * jets.at(i) - 0.28 * (X[i] / (wide / 2 + 10)) ** 2;
        // where what is here now has come from
        const u = i - (gust * (0.3 + was) + way * 10 + (150 * (bends.at(i) - 0.5) + 110 * (curl - 0.5)) * (0.35 + tall) - X[i] * 1.3 * tall) * move, v = j + rise * (0.55 + 0.75 * was) * jet, iu = Math.floor(u), iv = Math.floor(v);
        let h = 0;
        if (iu >= 1 && iu < W - 2 && iv >= 0 && iv < H - 1) {
          const f = u - iu, g = v - iv, m = iv * W + iu, a = 0.16 - 0.16 * f, b = 0.68 - 0.52 * f, c = 0.16 + 0.52 * f, d = 0.16 * f;      // spread out a little to either side
          h = (heat[m - 1] * a + heat[m] * b + heat[m + 1] * c + heat[m + 2] * d) * (1 - g) + (heat[m + W - 1] * a + heat[m + W] * b + heat[m + W + 1] * c + heat[m + W + 2] * d) * g;
        }
        if (h > 0) { const cool = cools.at(i); h -= dt * (0.5 + 9.5 * cool * cool * (0.25 + 0.75 * cool) * (0.25 + 1.5 * tall) + dying + lid * (0.2 + 1.6 * cool)) * (1 + 3.2 * burst); }
        const fed = wick[n], ahead = goes[n] - k;
        if (fed > 0.05 && ahead > 0) h = Math.max(h, (fed > 0.85 ? fed : fed * (0.35 + 0.9 * curl)) * smooth(t, late[n] - 40, late[n] + 40) * (0.5 + 0.55 * feeds.at(i)) * (ahead < 0.2 ? 1.12 : 1));
        if (h <= 0) continue;
        const s = streaks.at(i); next[n] = h; show[n] = h * (1.08 - 0.42 * s * Math.sqrt(s));
        if (i < left) left = i; if (i > right) right = i; if (j < top) top = j;
      }
    }
    [heat, next] = [next, heat];
  }
  return { show, step };
}

/* from the cool edge of it, 0, to its heart, 1: [where, colour, how thick] */
const TONES = [[0.02, [16, 6, 14], 0], [0.075, [20, 7, 14], 0.5], [0.105, [96, 12, 12], 0.9], [0.125, [142, 20, 12], 1], [0.235, [168, 30, 13], 1], [0.265, [224, 70, 18], 1], [0.42, [240, 96, 24], 1], [0.455, [252, 148, 40], 1], [0.65, [255, 176, 56], 1], [0.69, [255, 214, 108], 1], [0.86, [255, 228, 146], 1], [0.9, [255, 248, 216], 1]];
const RAMP = (() => {
  const all = new Uint8ClampedArray(256 * 4);
  for (let i = 0; i < 256; i++) {
    const h = i / 255, n = TONES.findIndex(([at]) => at > h), k = n < 0 ? TONES.length : n, [a, ca, ta] = TONES[Math.max(0, k - 1)], [b, cb, tb] = TONES[Math.min(TONES.length - 1, k)], u = b > a ? clamp((h - a) / (b - a)) : 0;
    for (let c = 0; c < 3; c++) all[i * 4 + c] = lerp(ca[c], cb[c], u);
    all[i * 4 + 3] = 255 * lerp(ta, tb, u);
  }
  return new Uint32Array(all.buffer);
})();

/* ---- the letters as the fire leaves them. Of what a dot has of its own, how
   much is left, and what is added, by how far ahead of the fire it is: the edge
   itself, embers in the char, char, brown, and as it was */
const FINE = 1024, BAND = Math.ceil(0.52 * FINE), EDGE = 0.036;
const SCORCH = (() => {
  const all = new Float32Array((BAND + 1) * 6);
  for (let i = 0; i <= BAND; i++) {
    const q = i / FINE, k = q / EDGE, char = 1 - smooth(q, 0.13, 0.3), brown = 0.9 * (1 - smooth(q, 0.2, 0.52)), glow = 1 - smooth(q, EDGE, 0.13), glow2 = glow * glow;
    all.set(q < EDGE ? [0, 0, 0, 255, lerp(248, 156, k), lerp(204, 46, k)] : [(1 - 0.28 * brown) * (1 - char), (1 - 0.58 * brown) * (1 - char), (1 - 0.8 * brown) * (1 - char), 24 * char + 226 * glow, 11 * char + 92 * glow2, 15 * char + 18 * glow2], i * 6);
  }
  return all;
})();

const sheet = (w, h) => { const el = document.createElement("canvas"); el.width = w; el.height = h; return [el, el.getContext("2d", { willReadFrequently: true })]; };

/* way: 1 when the fire came from the left of the screen, -1 from the right */
export function pyre(text, S, { crit = false, way = 1, seed = 1, still = false } = {}) {
  const px = crit ? 52 : 40, wide = width(text, px), high = px * 0.68, r = seeded(seed * 31 + 7), ms = PYRE_MS, by = [r() * 60, r() * 60], how = { rim: 7, lean: 0.12 };
  const grid = plot(wide, crit), { side, up, W, H } = grid;
  /* when a place in the letters is burnt: from below, but nowhere evenly, and a little sooner where the fire came from */
  const burnt = (x, y) => 0.6 * (0.5 - y / (high + 7)) + 0.27 * noise(x * 0.11 + by[0], y * 0.11 + by[1]) + 0.13 * noise(x * 0.34 + by[1], y * 0.34 + by[0]) + 0.05 * way * x / wide;

  /* the letters, and their dots in the order the fire comes to them */
  const LW = Math.ceil((wide + 22) * S), LH = Math.ceil((high + 20) * S), [plate, on] = sheet(LW, LH), white = letters(text, px, S, [[0, "#fff"], [1, "#fff6dc"]], how);
  on.setTransform(S, 0, 0, S, LW / 2, LH / 2); letters(text, px, S, crit ? [[0, "#fffbe6"], [0.55, "#ffe08a"], [1, "#ffb347"]] : [[0, "#fffaf0"], [0.5, "#fbeed6"], [1, "#ffd79a"]], { ...how, read: true })(on);
  let own, left, dots, when, order, first = 0;
  function dry() {
    own = new Uint32Array(on.getImageData(0, 0, LW, LH).data.buffer); left = on.createImageData(LW, LH); dots = new Uint32Array(left.data.buffer); dots.set(own); when = new Uint16Array(own.length);
    const many = new Uint32Array(258);
    for (let j = 0, n = 0; j < LH; j++) for (let i = 0; i < LW; i++, n++) if (own[n] >>> 24) { when[n] = 1 + FINE * Math.max(0, burnt((i - LW / 2) / S, (j - LH / 2) / S)); many[(when[n] >> 3) + 1]++; }
    for (let b = 1; b < 258; b++) many[b] += many[b - 1];
    order = new Uint32Array(many[257]);
    for (let n = 0; n < own.length; n++) if (when[n]) order[many[when[n] >> 3]++] = n;
  }
  function eat(k) {
    if (!own) dry();
    const K = Math.ceil(k * FINE);
    for (let m = first; m < order.length; m++) {
      const n = order[m], q = when[n] - K;
      if (q <= 0) { dots[n] = 0; if (m === first) first++; continue; }
      if (q > BAND) { if (q > BAND + 8) break; continue; }
      const c = own[n], s = q * 6;
      dots[n] = (c & 0xff000000) | ((((c >> 16) & 255) * SCORCH[s + 2] + SCORCH[s + 5]) << 16) | ((((c >> 8) & 255) * SCORCH[s + 1] + SCORCH[s + 4]) << 8) | ((c & 255) * SCORCH[s] + SCORCH[s + 3]);
    }
    on.putImageData(left, 0, 0);
  }

  /* the fire on them, two dots of it to a cell */
  const [, s] = sheet(W, H);
  s.setTransform(1 / CELL, 0, 0, 1 / CELL, side / CELL, up / CELL); letters(text, px, 1, [[0, "#fff"], [1, "#fff"]], { lean: how.lean, read: true })(s);
  const lit = new Uint32Array(s.getImageData(0, 0, W, H).data.buffer).map((c) => c >>> 24 > 90), fire = hearth(grid, lit, burnt, { wide, high, way, by }), FW = (W - 1) * 2, FH = (H - 1) * 2, [flames, f] = sheet(FW, FH), painted = f.createImageData(FW, FH), tones = new Uint32Array(painted.data.buffer);
  function lay() {
    const { show } = fire; tones.fill(0);
    for (let j = 0; j < H - 1; j++) for (let i = 0, m = j * W; i < W - 1; i++, m++) {
      const a = show[m], b = show[m + 1], c = show[m + W], d = show[m + W + 1];
      if (a + b + c + d < 0.08) continue;
      for (let e = 0; e < 4; e++) { const u = e & 1 ? 0.75 : 0.25, v = e > 1 ? 0.75 : 0.25, h = (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v; tones[(j * 2 + (e >> 1)) * FW + i * 2 + (e & 1)] = RAMP[h >= 1 ? 255 : (h * 255) | 0]; }
    }
    f.putImageData(painted, 0, 0);
  }

  /* what comes off it: sparks from the start, and ash from wherever the fire has just been */
  const spots = []; for (let n = 0; n < 400 && spots.length < (crit ? 34 : 24); n++) { const a = (r() - 0.5) * wide, b = (r() - 0.5) * high; if (lit[Math.floor((b + up) / CELL) * W + Math.floor((a + side) / CELL)]) spots.push([a, b]); }
  const ash = spots.map(([x, y]) => ({ x, y, late: CATCH - 20 + (GONE - CATCH) * (burnt(x, y) / 1.02) ** (1 / 1.15), up: 70 + 90 * r(), sway: (r() - 0.5) * 26, beat: r() * TAU, turn: (r() - 0.5) * 14, z: 0.7 + 1.3 * r() ** 2, long: 300 + 300 * r(), rim: Array.from({ length: 6 }, (_, i) => { const a = (i + 0.7 * r()) / 6 * TAU, f = 0.45 + 0.75 * r(); return [Math.cos(a) * f * 1.5, Math.sin(a) * f * 0.8]; }) }));
  const sparks = Array.from({ length: crit ? 40 : 28 }, (_, i) => ({ x: (r() - 0.5) * (wide + 10), y: -high * (0.1 + 0.6 * r()), late: i < 10 ? r() * 50 : 90 + r() * 820, thrown: i < 10 ? 50 + 90 * r() : 0, up: 90 + 130 * r(), beat: r() * TAU, z: 0.5 + 0.7 * r() ** 2, long: 260 + 380 * r() }));

  const slam = (t) => lerp(2.1, 1, out(t / 80)), jolt = (t) => Math.exp(-t / 90) * Math.sin(t / 9) * 5 * way, age = (t) => t + 150 * out(t / 120);      // the fire is older than the number, it has no time to grow
  let done = 0;
  return {
    half: [side, up], ms,
    draw(c, t) {
      const real = t; if (still) t = 330;
      const k = through(t), big = still ? 1 : slam(t), warm = smooth(t, 0, 70) * (1 - smooth(t, 700, 980)) * (0.92 + 0.08 * Math.sin(t / 21));
      if (done * BEAT + BEAT <= age(t)) { while (done * BEAT + BEAT <= age(t)) { done++; fire.step(done * BEAT, through(done * BEAT - 150)); } lay(); if (k > -0.5 && k < 1.02) eat(k); }
      c.save(); c.globalAlpha *= still ? smooth(real, 0, 120) * (1 - smooth(real, 900, ms)) : 1 - smooth(t, 1080, ms);
      shine(c, 0, -20, side + 6, up * 0.8, "255,104,30", 0.46 * warm);
      c.drawImage(flames, CELL / 2 - side, CELL / 2 - up, FW * CELL / 2, FH * CELL / 2);
      if (k < 1.02) {
        c.save(); c.translate(still ? 0 : jolt(t), -4 * clamp(k)); c.scale(big, big);
        c.drawImage(plate, -LW / S / 2, -LH / S / 2, LW / S, LH / S); white(c, 1 - smooth(t, 60, 150)); c.restore();
      }
      for (const q of still ? [] : ash) {
        const old = t - q.late, u = old / q.long; if (u <= 0 || u >= 1) continue;
        const z = q.z * (1 - u * u);
        c.save(); c.translate(q.x + way * 10 * u + Math.sin(q.beat + old / 110) * q.sway * u, q.y - q.up * old / 1000 - 4); c.rotate(q.beat + q.turn * old / 1000); c.scale(1, 0.35 + 0.65 * Math.abs(Math.cos(q.beat + old / 90)));
        c.beginPath(); for (const [a, b] of q.rim) c.lineTo(a * z, b * z); c.closePath();
        c.fillStyle = u < 0.1 ? "#ffb04a" : u < 0.24 ? "#e2521c" : u < 0.4 ? "#741d10" : INK; c.fill(); c.restore();      // still glowing when it comes off
      }
      c.lineCap = "round";
      for (const q of still ? [] : sparks) {
        const old = t - q.late, u = old / q.long; if (u <= 0 || u >= 1) continue;
        const go = (old) => [q.x + way * (q.thrown * out(old / 260) + 0.03 * old) + Math.sin(q.beat + old / 70) * 4 * old / q.long, q.y - q.up * old / 1000 - q.thrown * 0.12 * out(old / 200)], [x, y] = go(old), [x0, y0] = go(Math.max(0, old - 9)), z = q.z * (1 - 0.6 * u * u);
        c.strokeStyle = u < 0.6 ? "rgba(255,120,30,0.28)" : "rgba(220,60,16,0.25)"; c.lineWidth = z * 4.6; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y); c.stroke();
        c.strokeStyle = u < 0.3 ? "#fff0c0" : u < 0.65 ? "#ffb347" : "#f0641e"; c.lineWidth = z * 1.7; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x, y); c.stroke();
      }
      c.restore();
    },
  };
}
