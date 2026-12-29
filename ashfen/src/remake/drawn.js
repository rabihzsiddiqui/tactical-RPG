/* what is painted on a face: a cel out of an old fantasy film.

   The form is sculpted in face.js, and the pen goes round it in paint.js.
   Here is all that lies on the skin itself, and it is laid the way such a cel
   is painted: the skin flat, one shade over it with a hard edge to it, the
   eyes in ink with a wet light in them, brows of single strokes, a dark
   mark under the lip, and the pen over the cheeks.

   Some of the shade is always in the same place, under the brow, the nose, the lips and
   the hair. That is in the picture. The rest is on whichever side of the face is
   turned from the light: the side of the nose and all behind the cheekbone.
   That has a picture of its own, umbra(), laid round the head and not
   straight on to it, and ink.js says which side it goes to.

   Millimetres, as in face.js: x to his left, y up. */

import * as THREE from "three";
import * as brute from "./brute.js";
import * as fair from "./fair.js";
import { canvas, seeded, texture } from "./ornament.js";

const { abs, atan2, cos, hypot, max, min, PI, pow, sin, sqrt } = Math;
const mix = (a, b, t) => a + (b - a) * t;
const clamp = (x, a = 0, b = 1) => min(b, max(a, x));

/* where the painting lies: straight on to the face, 160 across. Anything off it is plain skin */
export const SHEET = { x0: -80, x1: 80, y0: -30, y1: 130 };
/* and the shade round the head: from a little past the middle of the face to well behind the ear, in degrees, and from under the chin to the crown */
export const ROUND = { a0: -15, a1: 117, y0: -30, y1: 200 };
/* a corner of the painting that no part of the face reaches: skin on the left, the shade inside an ear on the right */
export const INNER = [0.05, 0.02];
/* what a shade makes of the skin it lies on. The same in ink.js */
export const SHADE = [0.62, 0.4, 0.35];

/* a skin in the shade */
export const toned = (skin, [r, g, b] = SHADE, k = 1) => { const c = new THREE.Color(skin); return "#" + c.setRGB(c.r * mix(1, r, k), c.g * mix(1, g, k), c.b * mix(1, b, k)).getHexString(); };

/* a line through points, smooth but at those that have a 1 for a third number: there it has a corner */
function along(pts) {
  const out = []; let run = [pts[0]];
  const lay = () => {
    if (run.length > 2) { const c = new THREE.CatmullRomCurve3(run.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, "centripetal"), n = run.length * 6; for (let i = 0; i < n; i++) { const p = c.getPoint(i / n); out.push([p.x, p.y]); } } else out.push(run[0]);
  };
  for (let k = 1; k < pts.length; k++) { run.push(pts[k]); if (pts[k][2]) { lay(); run = [pts[k]]; } }
  if (run.length > 1) lay();
  out.push(pts.at(-1));
  return out;
}

/* the tools: px says where on the picture a place on the face is */
function tools(g, px) {
  const path = (pts) => { g.beginPath(); for (const p of pts) g.lineTo(...px(p[0], p[1])); g.closePath(); };
  const flat = (pts, fill, alpha = 1) => { g.globalAlpha = alpha; g.fillStyle = fill; path(along([...pts, [pts[0][0], pts[0][1], 1]])); g.fill(); g.globalAlpha = 1; };
  /* a brush stroke through [x, y, half its width] */
  const stroke = (pts, fill, alpha = 1, fat = 1) => {
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "centripetal"), n = pts.length * 7, L = [], R = [], P = Array.from({ length: n + 1 }, (_, i) => c.getPoint(i / n));
    for (let i = 0; i <= n; i++) {
      const p = P[i], a = P[max(0, i - 1)], b = P[min(n, i + 1)], tx = b.x - a.x, ty = b.y - a.y, l = hypot(tx, ty) || 1, w = max(0, p.z) * fat;
      L.push([p.x - (ty / l) * w, p.y + (tx / l) * w]); R.unshift([p.x + (ty / l) * w, p.y - (tx / l) * w]);
    }
    g.globalAlpha = alpha; g.fillStyle = fill; path([...L, ...R]); g.fill(); g.globalAlpha = 1;
  };
  /* one flick of the pen from (x, y): broad where it is set down, and gone at the end. bend: how far it swings to the left of its way. both: thin where it starts as well */
  const flick = (x, y, dx, dy, w, fill, { alpha = 1, bend = 0, both = false } = {}) => {
    const l = hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, mx = x + dx * 0.45 + nx * bend, my = y + dy * 0.45 + ny * bend, k = both ? 0 : w;
    g.globalAlpha = alpha; g.fillStyle = fill; g.beginPath();
    g.moveTo(...px(x + nx * k, y + ny * k)); g.quadraticCurveTo(...px(mx + nx * w * (both ? 2 : 0.8), my + ny * w * (both ? 2 : 0.8)), ...px(x + dx, y + dy)); g.quadraticCurveTo(...px(mx - nx * w * (both ? 0 : 0.8), my - ny * w * (both ? 0 : 0.8)), ...px(x - nx * k, y - ny * k));
    g.fill(); g.globalAlpha = 1;
  };
  /* thin colour, soft at its edges: the same stroke many times, ever narrower */
  const wash = (pts, fill, alpha) => { for (let i = 1; i <= 12; i++) stroke(pts, fill, alpha / 7, i / 9); };
  return { path, flat, stroke, flick, wash };
}

/* a place on a line of [x, y, w], t of the way along it, and which way it goes there */
const on = (pts, t) => { const k = clamp(t) * (pts.length - 1), i = min(pts.length - 2, Math.floor(k)), f = k - i, a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = hypot(dx, dy) || 1; return [mix(a[0], b[0], f), mix(a[1], b[1], f), mix(a[2], b[2], f), dx / l, dy / l]; };

/* the picture of one mood. m has all that MOODS in face.js says a mood may have, and hand what is only the pen's:

   lashes   [how many at the outer corner, how long, how many small ones under it]
   socket   how much of the hollow under the brow lies in shade, from the nose outward: 0 none, 1 as far as the outer corner of the eye
   bristle  how far the hairs of the brow stand up out of it, in parts of its width
   crown    the lower edge of the shade that the hair or a brim throws on the brow, all the way across
   hollow   shade that is there whatever the light, on the cheek under the eye, as outlines of it
   hatch    strokes of the pen over the cheek: [x, y, dx, dy, how many, step x, step y, half their width]
   lines    the same as single strokes [x, y, half the width], for the lines of a face: a hollow cheek, the fold beside the mouth
   hairs    single hairs of the brow that have a colour of their own: [where along it, how far turned up, how long, how wide, the colour, how far across it]
   mole     a beauty spot: [x, y, how big], on the one side it is on
   stubble, snout: what only a brute has, see brute.js. What only a woman has is in fair.js, for whoever is soft
   gleam    pale lights, as strokes: on the cheekbone, down the nose, on the lower lip
   lip      how dark the upper lip is, tuft: how broad the mark under the lower one is, and pout: how broad the shade there, for a full one
   square   a nose with a blunt end: the shade under it is cut straight across, with a corner on either side
   tone     what a shade makes of this skin, if not SHADE. A fair face wants a lighter one
   flush    warm colour, soft at its edges: [stroke, colour, how strong]
   bag      how dark it is under the lower lid, and glints: how many lights there are in an eye
   white    the white of the eye, and line: the colour of the pen where it is not the ink of the lashes
   clean    a face that stays handsome in a rage: two short lines between the brows and no more, and one pale band of teeth
   sideOf(m, s): what it is like on one side */
export function paint({ skin, ink }, mood, PX, { sideOf, parting: PARTING, corner: CORNER, span: SPAN, gaze: GAZE }) {
  return texture(canvas(PX, PX, (g) => {
    g.fillStyle = skin; g.fillRect(0, 0, PX, PX);
    const px = (x, y) => [((x - SHEET.x0) / 160) * PX, (1 - (y - SHEET.y0) / 160) * PX], mm = PX / 160;
    const { flat, stroke, flick, wash } = tools(g, px), hand = mood.hand ?? {};
    const { lashes: [many, long, few] = [3, 4.5, 2], socket = 0.62, bristle = 0.9, lip = 1, tuft = 1, soft, tone = SHADE, flush, bag = 0.75, glints = 2, clean } = hand;
    const shade = toned(skin, tone), deep = toned(skin, [0.34, 0.17, 0.13]), line = hand.line ?? "#2c1410", any = seeded(5), rnd = (a, b) => a + any() * (b - a);

    if (hand.crown) flat([[-90, 140, 1], [90, 140, 1], ...hand.crown.map((p) => [...p]).reverse()], shade);
    /* the lines of a face: those of its years, and the strokes of the pen over it */
    const pen = (m, h, at, s) => {
      for (const l of m.age ?? []) stroke(at(l), line, 0.72);
      for (const l of h.lines ?? []) stroke(at(l), line, 0.85);
      for (const [x, y, dx, dy, n, sx, sy, w = 0.42] of h.hatch ?? []) for (let i = 0; i < n; i++) { const k = 1 - 0.45 * abs(i / max(1, n - 1) * 2 - 1) * rnd(0.5, 1.2); flick((x + sx * i + rnd(-0.6, 0.6)) * s, y + sy * i + rnd(-0.6, 0.6), dx * k * s, dy * k, w, line, { alpha: 0.85, bend: rnd(0.2, 0.9) * s, both: true }); }
      for (const l of h.gleam ?? []) stroke(at(l), "#fff4e2", 0.75);
    };
    for (const s of [1, -1]) {
      const at = (p) => p.map(([x, y, ...w]) => [x * s, y, ...w]), m = sideOf(mood, s), h = m.hand ?? {}, [from, to] = m.span ?? SPAN, [ex, ey] = m.gaze ?? GAZE, brow = m.brow, tall = m.tall ?? 1, wide = to - from;
      const under = (t) => { const [x, y, w] = on(brow, t); return [x, y - w * 0.7]; }, over = (x) => m.lid(x) + 1.2;
      if (soft) { fair.eye({ g, px, mm, flat, stroke, flick }, m, s, { ink, shade, line, any, span: SPAN, gaze: GAZE }); pen(m, h, at, s); continue; }

      for (const p of h.hollow ?? []) flat(at(p), shade, 0.85);
      if (flush) for (const [pts, col, a] of flush) wash(at(pts), col, a);
      /* the hollow between brow and eye: deepest by the nose */
      if (socket) {
        const [bx, by] = under(0.12), end = mix(from, to, socket);
        flat(at([[bx + 1, by, 1], under(0.3), under(0.45), [...under(mix(0.3, 0.86, socket)), 1], [end, over(end), 1], [mix(from, end, 0.6), over(mix(from, end, 0.6))], [mix(from, end, 0.25), over(mix(from, end, 0.25))], [from - 0.5, m.lid(from) - 1.5], [from + 1.5, m.lid(from) - 9.5, 1], [from - 6, m.lid(from) + 0.5]]), shade);
      }
      // the lower lid stands out a little, and is dark underneath
      if (!soft && bag) flat(at([[from + wide * 0.12, m.under(from + wide * 0.12) - 0.4, 1], [from + wide * 0.5, m.under(from + wide * 0.5) - 1], [to - 1, m.under(to - 1) - 0.6, 1], [from + wide * 0.62, m.under(from + wide * 0.62) - 4.4], [from + wide * 0.3, m.under(from + wide * 0.3) - 3.4]]), shade, bag);

      if (!m.shut) {
        const edge = Array.from({ length: 41 }, (_, i) => mix(from, to, i / 40)), high = m.lid(ex) - m.under(ex);
        const slit = (up = 0, down = 0) => { g.beginPath(); for (const x of edge) g.lineTo(...px(x * s, m.lid(x) + up)); for (const x of edge.toReversed()) g.lineTo(...px(x * s, m.under(x) - down)); g.closePath(); };
        g.fillStyle = m.white ?? hand.white ?? "#f1e9dc"; slit(); g.fill(); g.save(); slit(0.2, 0.2); g.clip();
        // the lid throws a shade on the white, and it is cold
        g.fillStyle = "#93a0b4"; g.beginPath(); for (const x of edge) g.lineTo(...px(x * s, m.lid(x) + 1)); for (const x of edge.toReversed()) g.lineTo(...px(x * s, m.lid(x) - high * mix(0.3, 0.42, (x - from) / wide))); g.fill();
        const disc = (x, y, r, fill, k = tall) => { g.fillStyle = fill; g.beginPath(); g.ellipse(...px(x * s, y), r * mm, r * k * mm, 0, 0, 7); g.fill(); };
        const R = m.iris ?? 10.6, [rim, dark, pale] = m.hues ?? ["#24100d", "#5a2f1e", "#a0603a"], [, y0] = px(0, ey + R * tall), [, y1] = px(0, ey - R * tall), glow = g.createLinearGradient(0, y0, 0, y1);
        for (const [k, c] of [[0, rim], [0.36, rim], [0.5, dark], [0.74, pale], [1, pale]]) glow.addColorStop(k, c);
        disc(ex, ey, R, "#0d0709"); disc(ex, ey, R - max(0.9, R * 0.1), glow);
        // light comes through the lower half of it, along its threads
        g.save(); g.beginPath(); g.ellipse(...px(ex * s, ey), R * 0.88 * mm, R * 0.88 * tall * mm, 0, 0, 7); g.clip();
        for (let i = 0; i < 17; i++) { const a = mix(PI * 1.06, PI * 1.94, i / 16), r = rnd(0.84, 1); flick(ex * s + cos(a) * R * r, ey + sin(a) * R * r * tall, -cos(a) * R * 0.5, -sin(a) * R * 0.5 * tall, R * 0.045, i % 2 ? "#ffffff" : dark, { alpha: i % 2 ? 0.34 : 0.55 }); }
        g.restore();
        disc(ex, ey + 0.2, R * 0.42, "#070406", tall * 1.1);
        // and the shade of the lid lies on it too
        g.globalAlpha = 0.66; g.fillStyle = "#0d080c"; g.beginPath(); for (const x of edge) g.lineTo(...px(x * s, m.lid(x) + 1)); for (const x of edge.toReversed()) g.lineTo(...px(x * s, m.lid(x) - min(high * 0.3, m.veil ?? 1.6) - 0.6)); g.save(); g.fill(); g.restore(); g.globalAlpha = 1;
        // a large light and a small one across from it, on the same side in both eyes
        const lit = soft ? 1 : clean ? 0.66 : 0.82, hx = ex - s * R * 0.4, hy = min(ey + R * 0.3 * tall, m.lid(hx) - R * 0.42 * tall);
        disc(hx, hy, R * 0.25 * lit, "#ffffff", 1.35); if (glints > 1) disc(ex + s * R * 0.42, ey - R * 0.42 * tall, R * 0.13 * lit, "#ffffff", 1.1); if (soft) disc(ex + s * R * 0.14, ey - R * 0.68 * tall, R * 0.08, "#ffffff", 1);
        g.restore();
      }

      /* the lashes: the heavy line of the lid, and at its outer end single ones, longer the further out */
      stroke(at(m.lash), ink);
      const top = m.lash, down = m.shut ? -1 : 1;
      for (let i = 0; i < many; i++) {
        const t = mix(0.66, 0.97, many > 1 ? i / (many - 1) : 1), [x, y, w] = on(top, t), a = down * mix(0.8, 0.22, (t - 0.5) / 0.47), l = long * mix(0.6, 1, i / max(1, many - 1)) * rnd(0.88, 1.1);
        flick(x * s, y + down * w * 0.3, cos(a) * l * s, sin(a) * l, max(0.55, w * 0.42), ink, { bend: -down * s * l * 0.12 });
      }
      if (m.low) {
        stroke(at(m.low), line);
        for (let i = 0; i < few; i++) { const x = mix(from, to, mix(0.62, 0.95, few > 1 ? i / (few - 1) : 0.5)), a = mix(1.25, 0.5, i / max(1, few - 1)); flick(x * s, m.under(x) - 0.4, cos(a) * long * 0.42 * s, -sin(a) * long * 0.42, 0.42, line); }
      }
      if (m.crease) stroke(at(m.crease), line, 0.9);

      /* a brow is one brush stroke, and hairs over it: by the nose they stand up out of it, further out they lie along it and only break its upper edge */
      stroke(at(brow), ink, 1, 0.84);
      if (bristle) for (let i = 0, n = 11; i < n; i++) {
        const t = mix(0.02, 0.62, pow(i / (n - 1), 1.25)), [x, y, w, dx, dy] = on(brow, t), up = mix(0.95, 0.06, pow(t / 0.62, 0.5)) * mix(0.7, 1, bristle), l = max(w, 1.4) * mix(1.7, 4.2, pow(t, 0.5)) * rnd(0.85, 1.15), ux = dx * cos(up) - dy * sin(up), uy = dy * cos(up) + dx * sin(up);
        flick(x * s, y + w * rnd(-0.4, 0.25), ux * l * s, uy * l, max(0.5, w * rnd(0.24, 0.36)), ink, { bend: -s * l * 0.07 });
      }
      // and those that have gone grey, or stand out at the end of it
      for (const [t, up, long, wide, colour = ink, off = -0.3] of h.hairs ?? []) { const [x, y, w, dx, dy] = on(brow, t), c = cos(up), d = sin(up); flick(x * s, y + w * off, (dx * c - dy * d) * long * s, (dy * c + dx * d) * long, wide, colour, { bend: -s * long * 0.12 }); }

      pen(m, h, at, s);
      if (m.gape) {
        // in a rage the skin is drawn together between the brows and over the nose, and there is a fold from the wing of the nose to the corner of the mouth
        if (clean) stroke(at([[4, 101, 0.1], [4.8, 106, 0.62], [5.6, 111, 0.55], [6.6, 116, 0.1]]), line, 0.85);
        else stroke(at([[2.8, 98, 0.1], [4, 104, soft ? 0.6 : 0.95], [6.2, 110.5, soft ? 0.5 : 0.8], [9.4, 116.5, 0.1]]), line, 0.92);
        if (!soft && !clean) { stroke(at([[0.8, 91.4, 0.1], [5.4, 94.4, 0.75], [10.6, 93.6, 0.1]]), line, 0.85); if (!h.lines) stroke(at([[19, 56, 0.1], [25.4, 47, 0.95], [31, 36, 0.8], [33, 25, 0.1]]), line, 0.9); }
      }
    }
    if (hand.stubble) brute.stubble({ g, px, mm, path: tools(g, px).path, along }, hand.stubble);
    if (mood.blush) fair.blush({ g, px, mm }, mood.blush);
    if (hand.mole) { const [x, y, r] = hand.mole; g.fillStyle = "#3a1712"; g.beginPath(); g.ellipse(...px(x, y), r * mm, r * mm, 0, 0, 7); g.fill(); }
    // over the nose and the tops of the cheeks, closest together in the middle
    if (mood.freckles) {
      const pick = seeded(7);
      g.fillStyle = "#8a4a2c";
      for (const s of [1, -1]) for (let i = 0; i < mood.freckles; i++) {
        const x = 6 + 50 * pow(pick(), 0.85), y = 73 + 5 * Math.exp(-pow((x - 6) / 14, 2)) + (pick() - 0.5) * 20 * (0.45 + 0.55 * Math.exp(-pow((x - 34) / 20, 2))), r = 0.55 + pick() * 0.55;
        g.globalAlpha = 0.34 + pick() * 0.3; g.beginPath(); g.ellipse(...px(x * s, y), r * mm, r * 0.85 * mm, 0, 0, 7); g.fill();
      }
      g.globalAlpha = 1;
    }
    // an old cut: healed pale, with a darker lip to it
    if (mood.scar) { stroke(mood.scar.map(([x, y, w]) => [x + 0.7, y - 0.8, w * 1.9]), deep, 0.7); stroke(mood.scar, "#f3cfac"); }

    /* under the nose: a dark wedge from one wing to the other, and the nostrils */
    if (soft) fair.nose({ flat, stroke }, { shade, deep }, mood); else {
    const w = mood.wings ?? 14, hang = mood.drop ?? 0, n = (y) => y - hang * clamp((102 - y) / 52, 0, 1.1);
    if (hand.snout) brute.snout({ g, px, mm, flat, stroke }, { shade: toned(skin, SHADE, 1.2), dark: "#1c0a0b", line }, w, n);
    else if (hand.square) {      // or a blunt one: flat across, with a corner at either side of its front
      flat([[-w * 0.9, n(47), 1], [-w * 0.62, n(47.8), 1], [w * 0.62, n(47.8), 1], [w * 0.9, n(47), 1], [w * 0.7, n(42.2), 1], [-w * 0.7, n(42.2), 1]], toned(skin, SHADE, 1.25));
      for (const s of [1, -1]) stroke([[s * w * 0.6, n(57), 0.1], [s * w * 0.64, n(51), 0.7], [s * w * 0.6, n(47.6), 0.9], [s * w * 0.34, n(47), 0.1]], line, 0.85);
    } else flat([[-w * 0.82, n(46.6), 1], [-w * 0.42, n(47.6)], [0, n(48.8)], [w * 0.42, n(47.6)], [w * 0.82, n(46.6), 1], [w * 0.36, n(42.6)], [0, n(41.4), 1], [-w * 0.36, n(42.6)]], toned(skin, SHADE, 1.25));
    if (!hand.snout) for (const s of [1, -1]) stroke([[s * w * 0.66, n(45.6), 0.1], [s * w * 0.44, n(46.4), 0.95], [s * w * 0.2, n(45.4), 0.1]], deep);
    }

    // the shade inside the ears
    const inside = g.createLinearGradient(0, 0, INNER[0] * PX, 0);
    inside.addColorStop(0, skin); inside.addColorStop(1, "#" + new THREE.Color(skin).lerp(new THREE.Color("#8a4426"), 0.62).getHexString());
    g.fillStyle = inside; g.fillRect(0, (1 - INNER[1] * 2) * PX, INNER[0] * PX * 1.2, INNER[1] * 2 * PX);

    if (mood.gape) {
      if (mood.teeth) { brute.maw({ g, px, mm, flat, stroke }, { line }, (x) => sideOf(mood, x).gape[0](abs(x)), (x) => sideOf(mood, x).gape[1](abs(x)), mood.corner ?? CORNER, mood.teeth); return; }
      const C = mood.corner ?? CORNER, edge = (k, x) => sideOf(mood, x).gape[k](abs(x)), mouth = () => { g.beginPath(); for (let x = -C; x <= C; x += 0.5) g.lineTo(...px(x, edge(0, x))); for (let x = C; x >= -C; x -= 0.5) g.lineTo(...px(x, edge(1, x))); g.closePath(); };
      const low = edge(1, 0) - 18.4, far = C / CORNER;
      // the mark under the lip is there as well when he shouts
      flat([[-8.5 * far * tuft, 13.4 + low, 1], [0, 12.4 + low], [8.5 * far * tuft, 13.4 + low, 1], [4 * far, 10.2 + low], [-4 * far, 10.2 + low]], deep, 0.85);
      mouth();
      if (mood.cry) {
        // a shout: the dark of the mouth, the tongue at the bottom of it, and as much as cry says of the upper teeth
        g.fillStyle = "#2a0b0c"; g.fill(); g.save(); g.clip();
        g.fillStyle = "#a8433c"; g.beginPath(); g.ellipse(...px(0, edge(1, 0) - 0.6), C * 0.64 * mm, (edge(0, 0) - edge(1, 0)) * 0.46 * mm, 0, 0, 7); g.fill();
        g.fillStyle = "#d8786a"; g.beginPath(); g.ellipse(...px(-C * 0.1, edge(1, 0) - 0.4), C * 0.36 * mm, (edge(0, 0) - edge(1, 0)) * 0.3 * mm, 0, 0, 7); g.fill();
        const teeth = (k) => { g.beginPath(); for (let x = -C; x <= C; x += 0.5) g.lineTo(...px(x, edge(0, x) + 1)); for (let x = C; x >= -C; x -= 0.5) g.lineTo(...px(x, edge(0, x) - k * mood.cry * sqrt(clamp(1 - pow(abs(x) / (C * 0.9), 2))))); g.closePath(); };
        g.fillStyle = "#fbf3e6"; teeth(1); g.fill(); g.fillStyle = "#a9b2c0"; teeth(0.36); g.fill();
        g.restore(); return;
      }
      if (clean) {
        // clenched teeth on a face that is to stay handsome in a rage: one pale band in the shade of the upper lip, dark at the corners, and a line low down where the two rows meet
        const at = (x, k) => mix(edge(1, x), edge(0, x), k), run = (k0, k1, C1 = C + 1) => { g.beginPath(); for (let x = -C1; x <= C1; x += 0.5) g.lineTo(...px(x, k0(x))); for (let x = C1; x >= -C1; x -= 0.5) g.lineTo(...px(x, k1(x))); g.fill(); };
        g.fillStyle = "#e0cbb6"; g.fill(); g.save(); g.clip();
        g.fillStyle = "#a5847a"; run((x) => edge(0, x) + 1, (x) => at(x, mix(0.8, 0.5, pow(abs(x) / C, 2))));
        for (const s of [1, -1]) flat([[s * (C + 2), 44, 1], [s * C * 0.78, at(C * 0.78, 1) + 1, 1], [s * C * 0.7, at(C * 0.7, 0.62)], [s * C * 0.56, at(C * 0.56, 0.38), 1], [s * C * 0.7, at(C * 0.7, 0.2)], [s * C * 0.76, at(C * 0.76, 0) - 1, 1], [s * (C + 2), 8, 1]], "#35110f");
        stroke([-0.62, -0.36, 0, 0.36, 0.62].map((k) => [C * k, at(C * k, 0.38), 0.34 + 0.4 * k * k]), "#6a3a32");
        g.restore();
        return;
      }
      // clenched teeth, dark at the corners and where the two rows meet
      g.fillStyle = "#f6ecdc"; g.fill(); g.save(); g.clip();
      g.fillStyle = "#a9b0be"; g.beginPath(); for (let x = -C; x <= C; x += 0.5) g.lineTo(...px(x, edge(0, x) + 1)); for (let x = C; x >= -C; x -= 0.5) g.lineTo(...px(x, edge(0, x) - 2.6)); g.fill();
      for (const s of [1, -1]) flat([[s * (C + 2), 44, 1], [s * C * 0.7, 32], [s * C * 0.8, 25, 1], [s * C * 0.72, 18], [s * (C + 2), 8, 1]], "#240a0a");
      const sink = mood.sink ?? 0;      // how far down the ends of that line are, for one who snarls and does not grin
      stroke([[-22 * far, 25.6 - sink, 0.9], [-9 * far, 24.4 - sink * 0.25, 0.62], [0, 24.1, 0.55], [9 * far, 24.4 - sink * 0.25, 0.62], [22 * far, 25.6 - sink, 0.9]], "#3a1512");
      g.strokeStyle = "#5a3a34"; g.globalAlpha = 0.7; g.lineWidth = 0.42 * mm; for (const x of [-15, -9.6, -4.6, 0, 4.6, 9.6, 15]) { g.beginPath(); g.moveTo(...px(x * far, 34)); g.lineTo(...px(x * far * 0.98, 15)); g.stroke(); } g.globalAlpha = 1;
      g.restore();
      return;
    }

    /* the lips: the upper one lies in shade, the lower one catches the light, and there is the short dark mark under it */
    if (soft) { fair.mouth({ flat, stroke }, { skin, line, deep }, (x) => sideOf(mood, x || 1).parting?.(abs(x)) ?? PARTING(abs(x)), mood.mouth ?? 18, hand); return; }
    const up = mood.raise ?? 0, by = up ? mood.mouth / 19.5 : 1, meet = (x) => sideOf(mood, x || 1).parting?.(abs(x)) ?? PARTING(abs(x)), M = (mood.mouth ?? 27) * 0.7;
    if (lip) flat([[-M, meet(-M), 1], [-M * 0.5, meet(-M * 0.5) + 2.6 * lip], [-M * 0.16, meet(0) + 3.5 * lip], [0, meet(0) + 2.7 * lip, 1], [M * 0.16, meet(0) + 3.5 * lip], [M * 0.5, meet(M * 0.5) + 2.6 * lip], [M, meet(M), 1], [M * 0.5, meet(M * 0.5) - 0.2], [0, meet(0) - 0.4], [-M * 0.5, meet(-M * 0.5) - 0.2]], shade);
    if (mood.smile) for (const s of [1, -1]) {
      // the corners of the mouth, drawn on from where the line between the lips thins out, and the small fold beyond them
      const m = sideOf(mood, s), C = (m.mouth ?? 27) * 0.8, y = (x) => (m.parting ?? PARTING)(x), k = mood.smile;
      stroke([[C * 0.42, y(C * 0.42), 0.15], [C * 0.72, y(C * 0.72) + 0.5 * k, 0.75], [C * 0.96, y(C * 0.72) + 2.2 * k, 0.85], [C * 1.14, y(C * 0.72) + 4.8 * k, 0.2]].map(([x, h, w]) => [x * s, h, w]), line, 0.9);
      stroke([[C * 1.16, y(C * 0.72) + 7.4 * k, 0.1], [C * 1.28, y(C * 0.72) + 4.2 * k, 0.55], [C * 1.24, y(C * 0.72) + 1, 0.1]].map(([x, h, w]) => [x * s, h, w]), line, 0.7);
    }
    if (hand.pout) { const k = hand.pout, y = meet(0) + up; flat([[-13 * k, y - 5.6, 1], [-7 * k, y - 8], [0, y - 8.6], [7 * k, y - 8], [13 * k, y - 5.6, 1], [8.4 * k, y - 11], [0, y - 13], [-8.4 * k, y - 11]], shade); }
    if (tuft) { const y = 18.8 + up, k = 8.4 * tuft * by, d = 3.8 * tuft; flat([[-k, y, 1], [0, y - 0.8], [k, y, 1], [k * 0.42, y - d * 0.8], [0, y - d], [-k * 0.42, y - d * 0.8]], deep); }
  }));
}

/* the shade on the side turned from the light, as it lies round his left side. ink.js lays it on the right as well.
   cheek: its front edge, from the hair down to the jaw. nose: all round the side of the nose. Both in [x, y], and
   bearing says how far round the head that is, in degrees.
   feather: how many strokes of the pen run out of it into the light
   brim: the lower edge of the shade under a circlet, all the way round, in degrees and y */
export function umbra(mood, bearing) {
  const N = 512, { cheek, nose, brim, feather = 0 } = mood.hand ?? {};
  return texture(canvas(N, N, (g) => {
    g.fillStyle = "#000"; g.fillRect(0, 0, N, N);
    const spot = (a, y) => [((a - ROUND.a0) / (ROUND.a1 - ROUND.a0)) * N, (1 - (y - ROUND.y0) / (ROUND.y1 - ROUND.y0)) * N], { flat, flick } = tools(g, spot), round = (pts) => pts.map(([x, y, c]) => [bearing(x, y), y, c]);
    if (cheek) {
      const front = round(cheek);
      flat([...front, [front.at(-1)[0] + 4, -40, 1], [140, -40, 1], [140, 210, 1], [front[0][0], 210, 1]], "#fff");
      for (let i = 0; i < feather; i++) { const t = mix(0.34, 0.62, feather > 1 ? i / (feather - 1) : 0.5), k = t * (front.length - 1), j = min(front.length - 2, Math.floor(k)), a = mix(front[j][0], front[j + 1][0], k - j), y = mix(front[j][1], front[j + 1][1], k - j); flick(a + 3, y + 1, -mix(11, 17, (i * 0.37) % 1), -5.5, 0.8, "#fff"); }
    }
    if (nose) flat(round(nose), "#fff");
    if (brim) flat([[ROUND.a0 - 9, 210, 1], [ROUND.a0 - 9, brim[0][1], 1], ...brim, [ROUND.a1 + 9, brim.at(-1)[1], 1], [ROUND.a1 + 9, 210, 1]], "#fff");
  }), { srgb: false });
}
/* and where on that picture a place is */
export const turned = (x, y, z) => [atan2(x, z - 26) / PI, (y - ROUND.y0) / (ROUND.y1 - ROUND.y0)];
