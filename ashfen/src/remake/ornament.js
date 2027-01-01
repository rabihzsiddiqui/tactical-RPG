/* the baroque scrollwork everything in the remake is trimmed with: cape
   hems, armour, banners, the floor inlay and the frames round the HUD.
   One generator draws all of it, so the metal on a breastplate and the
   metal on a menu are the same hand. Plants and scrolls only, no crosses
   and no occult marks. */

import * as THREE from "three";
import { kept } from "./tape.js";

/* a seeded random, so a texture is the same on every load */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/* one leaf: two curves from base to tip, bellied to one side */
function leaf(x, px, py, ang, len, fat) {
  const tx = px + Math.cos(ang) * len, ty = py + Math.sin(ang) * len;
  const nx = -Math.sin(ang), ny = Math.cos(ang);
  x.beginPath();
  x.moveTo(px, py);
  x.quadraticCurveTo(px + Math.cos(ang) * len * 0.45 + nx * fat, py + Math.sin(ang) * len * 0.45 + ny * fat, tx, ty);
  x.quadraticCurveTo(px + Math.cos(ang) * len * 0.5 - nx * fat * 0.25, py + Math.sin(ang) * len * 0.5 - ny * fat * 0.25, px, py);
  x.fill();
}

/* an acanthus scroll. It starts at (px, py) heading along `ang`, winds in
   on itself, sheds leaves off its outer edge and throws one smaller scroll
   the other way from its first third. */
export function scroll(x, px, py, ang, size, dir = 1, depth = 2) {
  const STEPS = 46, TURN = Math.PI * 2.9;
  let cx = px, cy = py, a = ang;
  const step = (size * 3.1) / STEPS;
  for (let i = 0; i < STEPS; i++) {
    const t = i / STEPS;
    const s = step * (1 - t * 0.82);
    const nx = cx + Math.cos(a) * s, ny = cy + Math.sin(a) * s;
    x.lineWidth = Math.max(0.6, size * 0.085 * (1 - t * 0.75));
    x.lineCap = "round";
    x.beginPath();
    x.moveTo(cx, cy);
    x.lineTo(nx, ny);
    x.stroke();
    if (i % 6 === 3 && t < 0.7) leaf(x, cx, cy, a - dir * 0.75, size * 0.5 * (1 - t * 0.7), size * 0.12 * dir);
    if (i === 13 && depth > 0) scroll(x, cx, cy, a - dir * 0.9, size * 0.6, -dir, depth - 1);
    cx = nx; cy = ny;
    a += (dir * TURN * (0.25 + t * 1.5)) / STEPS;
  }
  x.beginPath();
  x.arc(cx, cy, size * 0.075, 0, 7);
  x.fill();
}

/* the motif at the middle of a panel: a tulip in bud over a pair of
   scrolls, as on old tilework. It only ever opens upward. Anything hanging
   below the middle would make a cross of it at a distance. */
export function crest(x, cx, cy, size) {
  const foot = cy + size * 0.6;
  for (const d of [1, -1]) {
    x.save();
    x.translate(cx, foot);
    x.scale(d * size, size);
    // half the cup: out from the stem, up, and turned over at the lip
    x.beginPath();
    x.moveTo(0.03, 0);
    x.bezierCurveTo(0.52, -0.1, 0.6, -0.62, 0.42, -1.02);
    x.bezierCurveTo(0.52, -1.16, 0.62, -1.2, 0.74, -1.18);
    x.bezierCurveTo(0.5, -1.34, 0.3, -1.12, 0.26, -0.82);
    x.bezierCurveTo(0.22, -0.52, 0.16, -0.36, 0.03, -0.22);
    x.fill();
    // half the bud standing inside it
    x.beginPath();
    x.moveTo(0, -0.36);
    x.bezierCurveTo(0.24, -0.62, 0.22, -1.02, 0, -1.42);
    x.fill();
    x.scale(1 / size, 1 / size);
    scroll(x, size * 0.04, size * 0.06, 0.45, size * 0.55, -1, 0);
    x.restore();
  }
}

/* a running border: scrolls alternating either side of a wave */
export function border(x, x0, y0, len, h) {
  const n = Math.max(1, Math.round(len / (h * 1.55)));
  const w = len / n;
  for (let i = 0; i < n; i++) {
    const up = i % 2 ? 1 : -1;
    scroll(x, x0 + i * w, y0 + h / 2 + up * h * 0.22, up * 0.35, h * 0.44, -up, 1);
  }
}

/* what the enemies wear in place of tulips and scrolls: a bare stem with
   thorns, that sways as it climbs and throws off a barbed hook to either
   side in turn. len: how long it is; wide: how far it sways, which is also
   the measure of its thorns */
export function briar(x, px, py, ang, len, wide, dir = 1, hooks = true) {
  const n = Math.max(12, Math.round(len / wide * 7)), turns = len / wide * 1.15, C = Math.cos(ang), S = Math.sin(ang);
  const at = (t) => { const a = t * len, b = Math.sin(t * turns) * wide * 0.36 * dir; return [px + C * a - S * b, py + S * a + C * b]; };
  const barb = (cx, cy, a, long, fat) => {
    x.beginPath();
    x.moveTo(cx + Math.cos(a - 1.57) * fat, cy + Math.sin(a - 1.57) * fat);
    x.quadraticCurveTo(cx + Math.cos(a) * long * 0.4, cy + Math.sin(a) * long * 0.4, cx + Math.cos(a - 0.35) * long, cy + Math.sin(a - 0.35) * long);
    x.quadraticCurveTo(cx + Math.cos(a + 0.4) * long * 0.4, cy + Math.sin(a + 0.4) * long * 0.4, cx + Math.cos(a + 1.57) * fat, cy + Math.sin(a + 1.57) * fat);
    x.fill();
  };
  x.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const t = i / n, [ax, ay] = at(t), [bx, by] = at((i + 1) / n), a = Math.atan2(by - ay, bx - ax), slim = 1 - t * 0.55;
    x.lineWidth = Math.max(1, wide * 0.13 * slim);
    x.beginPath(); x.moveTo(ax, ay); x.lineTo(bx, by); x.stroke();
    if (i % 3 === 1) barb(ax, ay, a + (i % 2 ? 1 : -1) * 1.05, wide * 0.44 * slim, wide * 0.09 * slim);
    // a hook leaves on the outside of each bend, and winds in on itself
    if (hooks && i % 9 === 5) {
      const s = i % 2 ? 1 : -1;
      let hx = ax, hy = ay, h = a + s * 0.9;
      for (let k = 0; k < 14; k++) {
        const d = wide * 0.085 * slim, nx = hx + Math.cos(h) * d, ny = hy + Math.sin(h) * d;
        x.lineWidth = Math.max(0.8, wide * 0.1 * slim * (1 - k / 18));
        x.beginPath(); x.moveTo(hx, hy); x.lineTo(nx, ny); x.stroke();
        if (k === 5) barb(hx, hy, h + s * 1.2, wide * 0.3 * slim, wide * 0.06 * slim);
        hx = nx; hy = ny; h -= s * (0.12 + k * 0.035);
      }
    }
  }
  const [ex, ey] = at(1), [fx, fy] = at(1 - 1 / n);
  barb(ex, ey, Math.atan2(ey - fy, ex - fx) + 0.35, wide * 0.5, wide * 0.05);
}

/* a painting. In a worker there is no page to make a canvas on, and from a tape it comes as a finished picture: see tape.js */
export function canvas(w, h, draw) {
  return kept(`canvas ${w} ${h}`, () => {
    const c = typeof document === "undefined" ? new OffscreenCanvas(w, h) : document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    return c;
  });
}
/* paints more on one that is done already. On one from a tape it is there */
export function over(c, draw) { if (c.getContext) draw(c.getContext("2d"), c.width, c.height); }

export function texture(c, { srgb = true, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.anisotropy = 8;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

const GILT = "#c79a45";
export const gilt = (x) => { x.strokeStyle = GILT; x.fillStyle = GILT; };

/* cloth: a field colour, a gilt scroll border on the hem and both sides,
   and a scatter of small crests. u runs across the cloth and v down it.
   `mask` in the alpha channel is 1 where the thread is metal. */
export function brocade({ field, field2, w = 512, h = 1024, sides = true, sprigs = true, torn = 0, seed = 1, band = "rgba(6,4,8,0.72)", deep = 0, folds }) {
  const rnd = seeded(seed);
  const c = canvas(w, h, (x) => {
    const g = x.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, field);
    g.addColorStop(1, field2 || field);
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    // the weave: long soft streaks down the cloth
    for (let i = 0; i < 260; i++) {
      x.fillStyle = rnd() > 0.5 ? "rgba(255,240,220,0.022)" : "rgba(0,0,0,0.06)";
      x.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 3, 60 + rnd() * 260);
    }
    if (sprigs) {
      x.globalAlpha = 0.34;
      gilt(x);
      const step = w / 3;
      for (let r = 0; r * step < h - 150; r++) for (let k = 0; k < 3; k++) crest(x, step * (k + (r % 2 ? 1 : 0.5)), 70 + r * step, step * 0.17);
      x.globalAlpha = 1;
    }
    const b = 74;
    x.fillStyle = band;
    x.fillRect(0, h - b, w, b);
    if (sides) { x.fillRect(0, 0, b * 0.72, h); x.fillRect(w - b * 0.72, 0, b * 0.72, h); }
    gilt(x);
    border(x, 6, h - b + 8, w - 12, b - 18);
    if (!deep) x.fillRect(0, h - b, w, 4);
    x.fillRect(0, h - 7, w, 7);
    // a deep hem: loose foliage climbing the cloth, highest at the corners
    for (let i = 0; i < deep; i++) {
      const u = (i + rnd()) / deep, climb = deep > 20 ? 0.07 + 0.15 * Math.pow(Math.abs(u * 2 - 1), 1.7) : 0.1;
      for (let py = h - 66; py > h - 66 - climb * h; py -= 34 + rnd() * 12) {
        const fade = (h - 66 - py) / (climb * h);
        scroll(x, 26 + u * (w - 52) + (rnd() - 0.5) * 20, py, -1.57 + (rnd() - 0.5) * 2, 30 - fade * 12 + rnd() * 8, rnd() > 0.5 ? 1 : -1, 1);
      }
    }
    if (sides) for (const m of [0, 1]) {
      x.save();
      x.translate(m ? w : 0, 0);
      x.scale(m ? -1 : 1, 1);
      x.rotate(Math.PI / 2);
      border(x, 0, -b * 0.72 + 8, h - b, b * 0.72 - 16);
      x.restore();
      x.fillRect(m ? w - b * 0.72 : b * 0.72 - 3, 0, 3, h - b);
      x.fillRect(m ? w - 5 : 0, 0, 5, h);
    }
    folds?.(x, w, h);
    if (torn) {
      x.globalCompositeOperation = "destination-out";
      for (let i = 0; i < torn; i++) {
        const px = rnd() * w, d = 40 + rnd() * h * 0.3, half = 5 + rnd() * 24;
        x.beginPath();
        x.moveTo(px - half, h + 2);
        for (let k = 0; k < 5; k++) x.lineTo(px - half * (1 - k / 5) + (rnd() - 0.5) * 10, h - (d * (k + 1)) / 5);
        for (let k = 4; k >= 0; k--) x.lineTo(px + half * (1 - k / 5) + (rnd() - 0.5) * 10, h - (d * (k + 0.6)) / 5);
        x.lineTo(px + half, h + 2);      // or a sliver of the hem is left hanging in the air there
        x.fill();
      }
      for (let i = 0; i < torn * 1.5; i++) {
        x.beginPath();
        x.ellipse(rnd() * w, h * (0.4 + rnd() * 0.55), 2 + rnd() * 9, 4 + rnd() * 22, rnd() - 0.5, 0, 7);
        x.fill();
      }
      x.globalCompositeOperation = "source-over";
    }
  });
  return texture(c);
}

/* any other mask for ink.js: white where the gold goes */
export function gilding(draw, size = 512) {
  return texture(canvas(size, size, (x, w, h) => {
    x.fillStyle = "#000"; x.fillRect(0, 0, w, h);
    x.fillStyle = x.strokeStyle = "#fff"; x.lineCap = "round";
    draw(x, w, h);
  }), { srgb: false });
}

/* plate: dark steel, chased with a crest and bordered. White is where the
   gilding goes; ink.js reads it as a mask, so one sheet serves any metal. */
export function chasing({ size = 512, big = 0.27, rim = 22 } = {}) {
  const c = canvas(size, size, (x, w, h) => {
    x.fillStyle = "#000";
    x.fillRect(0, 0, w, h);
    x.fillStyle = x.strokeStyle = "#fff";
    crest(x, w / 2, h * 0.56, w * big);
    x.lineWidth = rim * 0.35;
    x.strokeRect(rim * 0.5, rim * 0.5, w - rim, h - rim);
    x.lineWidth = 2;
    x.strokeRect(rim * 1.5, rim * 1.5, w - rim * 3, h - rim * 3);
  });
  return texture(c, { srgb: false });
}
