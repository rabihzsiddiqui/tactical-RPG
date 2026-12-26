/* makes the two sounds of a critical blow and writes them to public/audio.
   Nothing here is recorded: it is all worked out below, so it is the game's
   own and needs no credit.

     node tools/lightning.js

   Crit Charge.wav     while he gathers himself, eyes down. The air loads up
                       and is sucked in, then there is a breath of silence
   Crit Lightning.wav  the moment he looks up: the strike, the current
                       running along the blade, and thunder under his leap

   They are timed to closeUp() in src/view/inked/moves.js and to the bolt in
   src/remake/fx.js. The bolt flares three times, at STRIKES, and is redrawn
   FLICKER times a second; the picture cuts away at GLARE and the blow lands
   at LANDS. Change one of those and this wants running again.

   What marks it as a special attack rather than weather: it is drawn in
   before it goes off, it strikes three times, and steel rings in it, on the
   B and F sharp that the raven theme rests on. */

import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { makeRng } from "../src/core/rng.js";

const RATE = 48000, TAU = Math.PI * 2;
const RISE = 0.36, STRIKES = [[0, 1], [0.2, 0.55], [0.4, 0.75]], FLICKER = 15, GLARE = 0.66, LANDS = 1.32;
const B1 = 61.74, B2 = 123.47, B5 = 987.77, FS6 = 1479.98, B6 = 1975.53;

const rng = makeRng(1897);
const between = (a, b) => a + (b - a) * rng();
const noise = () => rng() * 2 - 1;
const clamp01 = (k) => Math.min(1, Math.max(0, k));
const smooth = (k) => { k = clamp01(k); return k * k * (3 - 2 * k); };
const glide = (a, b, k) => a * Math.pow(b / a, clamp01(k));     // even steps to the ear

/* a stereo sound, and the ways one is put together */
const blank = (s) => [0, 1].map(() => new Float64Array(Math.round(s * RATE)));
const each = (to, fn) => to.map((ch, side) => { for (let i = 0; i < ch.length; i++) ch[i] = fn(i / RATE, ch[i], side, i); return ch; });
const add = (to, from, gain = 1, at = 0) => { const o = Math.round(at * RATE); to.forEach((ch, s) => { for (let i = 0; i < from[s].length && i + o < ch.length; i++) ch[i + o] += from[s][i] * gain; }); return to; };
const peak = (x) => x.reduce((m, ch) => ch.reduce((a, v) => Math.max(a, Math.abs(v)), m), 0);
const level = (x, to) => { const g = to / peak(x); return each(x, (t, v) => v * g); };

/* a filter whose pitch can be moved while it runs. q: how narrow it is */
function filter(q = 0.7) {
  let a = 0, b = 0;
  return (x, hz) => {
    const g = Math.tan(Math.PI * Math.min(hz, RATE * 0.45) / RATE), k = 1 / q, h = 1 / (1 + g * (g + k));
    const band = h * (a + g * (x - b)), low = b + g * band, high = x - k * band - low;
    a = 2 * band - a; b = 2 * low - b;
    return { low, band: band * k, high };
  };
}
const sweep = (x, kind, hz, q) => { x.forEach((ch) => { const f = filter(q); for (let i = 0; i < ch.length; i++) ch[i] = f(ch[i], typeof hz === "function" ? hz(i / RATE) : hz)[kind]; }); return x; };

/* Thunder, the way it comes about. The bolt is a crooked line that starts
   near and climbs away. Every bit of it goes off at the same moment with a
   short push and pull of the air, and is heard when that arrives: the near
   end as a crack, the far end as a roll. */
function thunder({ near, high, push, secs }) {
  const out = blank(secs), ears = [-1.2, 1.2];
  const crawl = (p, dir, length, weight) => {
    const step = 0.4;
    let turn = [0, 0, 0];
    for (let gone = 0; gone < length; gone += step) {
      if (gone % 6 < step) turn = [noise() * 0.95, noise() * 0.5, noise() * 0.95];
      const d = dir.map((v, i) => v + turn[i]), l = Math.hypot(...d);
      p = p.map((v, i) => v + d[i] / l * step);
      if (weight > 0.5 && rng() < 0.012) crawl(p, [noise(), 0.4 * noise(), noise()], between(10, 45), weight * 0.45);
      ears.forEach((ear, s) => {
        const to = [p[0] - ear, p[1], p[2]], r = Math.hypot(...to);
        const along = Math.abs(to.reduce((m, v, i) => m + v * d[i], 0) / (r * l));    // little of it leaves by the ends
        const from = (r - near) / 343 * RATE, wide = push * (1 + Math.sqrt(r / 60)) * RATE;      // the push grows longer on the way
        const loud = weight * (1 - 0.85 * along) / Math.pow(r, 1.15);
        for (let i = Math.max(0, Math.ceil(from)); i < from + wide && i < out[s].length; i++) out[s][i] += loud * (1 - 2 * (i - from) / wide);
      });
    }
  };
  crawl([0, 0, near + 1.3], [0.1, 1, 0.25], high, 1);
  return out;
}

/* the current itself: a dry, uneven crackle. how: how thick it comes, by the moment */
function crackle(secs, how) {
  const out = blank(secs);
  for (let t = 0; t < secs; t += 1 / 4000) {
    const h = how(t);
    if (rng() > h / 9) continue;
    const hz = between(1800, 9500), dies = between(0.0004, 0.0032), loud = h * Math.pow(rng(), 2.2), pan = between(0.15, 0.85), ph = rng() * TAU, o = Math.round(t * RATE);
    for (let i = 0; i < dies * 7 * RATE; i++) {
      const v = loud * Math.exp(-i / RATE / dies) * (Math.sin(TAU * hz * i / RATE + ph) * 0.6 + noise() * 0.6);
      if (o + i < out[0].length) { out[0][o + i] += v * Math.sqrt(1 - pan); out[1][o + i] += v * Math.sqrt(pan); }
    }
  }
  return out;
}

/* steel, set ringing. Each tone is a pair a hair apart, so it shivers */
function ring(secs) {
  const tones = [[B5, 0.8, 0.34], [FS6, 1, 0.3], [B6, 0.6, 0.26], [FS6 * 2.005, 0.45, 0.2], [B5 * 5.404, 0.35, 0.13], [FS6 * 5.404, 0.2, 0.09]];
  const parts = tones.map(([hz, loud, dies]) => ({ hz, loud, dies, off: between(1.5, 4.5), ph: [rng() * TAU, rng() * TAU] }));
  return each(blank(secs), (t, _, s) => parts.reduce((v, p) => v + p.loud * Math.exp(-t / p.dies) * (Math.sin(TAU * p.hz * t + p.ph[s]) + Math.sin(TAU * (p.hz + p.off) * t + p.ph[1 - s])), 0) * smooth(t / 0.006));
}

/* the size of the place: a stone hall without a roof. Eight echoes feeding one another */
function hall(x, secs, dies, dark) {
  const waits = [1433, 1789, 2137, 2473, 2851, 3209, 3571, 3967], lines = waits.map((n) => new Float64Array(n)), last = waits.map(() => 0), out = blank(secs);
  const keep = waits.map((n) => Math.pow(10, -3 * n / RATE / dies));
  for (let i = 0; i < out[0].length; i++) {
    const heard = lines.map((l, j) => (last[j] += (l[i % waits[j]] - last[j]) * dark)), all = heard.reduce((a, b) => a + b, 0) / 4;
    heard.forEach((h, j) => { lines[j][i % waits[j]] = (x[j % 2][i] ?? 0) + (h - all) * keep[j]; });
    out[0][i] = heard[0] + heard[2] - heard[4] + heard[6]; out[1][i] = heard[1] - heard[3] + heard[5] + heard[7];
  }
  return out;
}

/* pushed into its own ceiling, which thickens it, so that the low end is heard on small speakers too */
const press = (x, drive, top) => each(x, (t, v) => Math.tanh(v * drive) * top);

function lightning() {
  const secs = 2.3, out = blank(secs);
  /* how fiercely the bolt burns: the same rise and fall as in fx.js */
  const flare = (t) => STRIKES.reduce((m, [at, loud], i) => Math.max(m, t < at ? 0 : loud * Math.exp(-(t - at) * [9, 11, 7][i])), 0);
  const lit = (t) => 1 - smooth((t - GLARE + 0.03) / 0.05);

  for (const [at, loud] of STRIKES) {
    const first = at === 0;
    const crack = level(thunder({ near: first ? 7 : 11, high: first ? 420 : 160, push: first ? 0.0011 : 0.0008, secs: first ? 2.2 : 0.6 }), 1);
    add(out, crack, loud * (first ? 1.3 : 1.15), at);
    // the sky tearing: a hiss that falls from the very top
    const tear = sweep(each(blank(0.5), (t) => noise() * Math.exp(-t / 0.085) * smooth(t / 0.002)), "band", (t) => glide(9500, 700, t / 0.26), 0.8);
    add(out, level(tear, 1), loud * 0.95, at);
  }

  // the body of it, and a blow to the chest under that, coming to rest on a low B
  add(out, level(thunder({ near: 8, high: 300, push: 0.0032, secs: 1.2 }), 1), 0.7);
  add(out, level(thunder({ near: 9, high: 120, push: 0.011, secs: 0.6 }), 1), 0.4);
  const thud = blank(0.8).map((ch) => { let ph = 0; return ch.map((_, i) => { const t = i / RATE; ph += TAU * glide(130, B1, t / 0.05) / RATE; return Math.sin(ph) * Math.exp(-t / 0.2) * smooth(t / 0.004); }); });
  add(out, thud, 0.3, 0.01);

  /* the current. It hums at the pitch of the blade's low B and jumps with every new bolt that is drawn */
  const jump = Array.from({ length: 16 }, () => between(0.72, 1.25));
  const now = (t) => jump[Math.floor(t * FLICKER) % 16];
  add(out, level(crackle(GLARE + 0.05, (t) => (0.35 + 1.1 * flare(t)) * now(t) * lit(t)), 1), 0.6);
  const hum = sweep(each(blank(GLARE + 0.05), (t) => { const k = (t * B2) % 1; return ((k < 0.12 ? 1 : -0.14) + noise() * 0.5 * Math.exp(-k * 5)) * (0.3 + flare(t)) * lit(t); }), "band", (t) => 2300 * now(t), 0.8);
  add(out, level(hum, 1), 0.3);

  add(out, level(ring(1.9), 1), 0.24, 0.004);

  // the roll that is left over: dark, carrying his leap, and half gone when the blade lands
  const roll = blank(secs);
  for (const near of [40, 60, 85, 115]) add(roll, level(thunder({ near, high: 900, push: 0.0028, secs }), 1));
  sweep(sweep(level(roll, 1), "low", (t) => glide(1600, 320, t / 1.8), 0.7), "high", 70, 0.7);
  add(out, each(roll, (t, v) => v * smooth(t / 0.12) * glide(1, 5, t / 1.1) * (1 - 0.5 * smooth((t - LANDS + 0.35) / 0.3))), 0.8);

  add(out, hall(out, secs, 1.5, 0.35), 0.16);
  sweep(out, "high", 40, 0.7);
  press(out, 1.9, 0.86);
  return each(out, (t, v) => v * (1 - smooth((t - secs + 0.7) / 0.7)));
}

function charge(strike) {
  const secs = RISE, hush = 0.035, out = blank(secs), k = (t) => clamp01(t / (secs - hush));
  // the strike itself, heard backwards: the ring and the echo of it are drawn in before it falls
  const back = each(blank(secs), (t, _, s) => strike[s][Math.round((0.05 + secs - t) * RATE)] ?? 0);
  add(out, level(sweep(back, "high", 380, 0.7), 1), 0.45);
  add(out, level(sweep(each(blank(secs), noise), "band", (t) => glide(350, 7000, k(t)), 1.4), 1), 0.42);
  add(out, level(crackle(secs, (t) => 0.1 + 1.4 * k(t) ** 2), 1), 0.55);
  let ph = 0;
  const climb = new Float64Array(out[0].length).map((_, i) => { ph += glide(B2, B2 * 4, k(i / RATE) ** 1.5) / RATE; return (ph % 1) * 2 - 1 + ((ph * 1.4983) % 1) * 2 - 1; });
  add(out, level(sweep(each(blank(secs), (t, v, s, i) => climb[i]), "low", (t) => glide(400, 3800, k(t)), 1.2), 1), 0.26);
  each(out, (t, v) => v * (0.06 + 0.94 * k(t) ** 1.7) * smooth(t / 0.01) * (1 - smooth((t - secs + hush + 0.012) / 0.012)));
  return level(press(out, 1.8, 1), 0.8);
}

function wav([l, r]) {
  const b = Buffer.alloc(44 + l.length * 4);
  b.write("RIFF", 0); b.writeUInt32LE(b.length - 8, 4); b.write("WAVEfmt ", 8); b.writeUInt32LE(16, 16); b.writeUInt16LE(1, 20); b.writeUInt16LE(2, 22);
  b.writeUInt32LE(RATE, 24); b.writeUInt32LE(RATE * 4, 28); b.writeUInt16LE(4, 32); b.writeUInt16LE(16, 34); b.write("data", 36); b.writeUInt32LE(l.length * 4, 40);
  l.forEach((v, i) => [v, r[i]].forEach((x, s) => b.writeInt16LE(Math.round(Math.max(-1, Math.min(1, x)) * 32767), 44 + i * 4 + s * 2)));
  return b;
}

const to = process.argv[2] ?? join(dirname(fileURLToPath(import.meta.url)), "../public/audio");
mkdirSync(to, { recursive: true });
const strike = lightning();
writeFileSync(join(to, "Crit Lightning.wav"), wav(strike));
writeFileSync(join(to, "Crit Charge.wav"), wav(charge(strike)));
