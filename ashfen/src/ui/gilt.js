/* the ornament of the inked battle's HUD (/?duel): scrollwork, frames and
   dividers in old gilt, drawn here as svg and handed to the style sheet in
   gothic.js as data urls. Nothing is fetched for it and the original game
   never calls any of it.

   All of it is made of one thing, a stem: a line that swells and thins, runs
   straight for a while and then winds up into a curl with a bead at its end.
   It is painted the way the health bars on the map are (view/inked/bars.js):
   an ink line round it, light above and deep below, and no soft shading. */

export const INK = "#050308";
/* light above, the metal itself, deep below */
export const GILT = ["#dcc48c", "#9a7640", "#553a1c"];
export const BLOOD = ["#e09a8c", "#9c3436", "#4c131c"];
export const BALM = ["#d9ffe9", "#62cf9b", "#1d6a4c"];      // the light Mira heals with, see BALM in view/inked/moves.js

const n = (v) => String(Math.round(v * 10) / 10);
const spot = ([x, y]) => n(x) + " " + n(y);

/* a stem from `at`, setting out at `turn` degrees: straight for `run`, then
   `winds` full turns to the side `hand` (1 to the right of the way it goes)
   that begin `wide` across and tighten. `thick` is its width at the start,
   where it is thickest, and at the end. Gives the outline, and its last point. */
function stem({ at, turn = 0, run = 0, winds = 0, wide = 10, hand = 1, thick = [0.8, 3, 1], bend = 0 }) {
  const steps = 14 + Math.round(winds * 22), way = [];
  let [x, y] = at, a = turn * Math.PI / 180;
  const curl = winds * Math.PI * 2;
  way.push([x, y, a]);
  const flat = run > 0 ? 6 : 0;
  for (let i = 0; i < flat; i++) { a += hand * bend * Math.PI / 180 / flat; x += Math.cos(a) * run / flat; y += Math.sin(a) * run / flat; way.push([x, y, a]); }
  for (let i = 0; i < steps && winds; i++) {
    const k = (i + 0.5) / steps, r = wide / 2 * Math.pow(1 - k * 0.8, 1.15), da = curl / steps;
    a += hand * da / 2; x += Math.cos(a) * r * da; y += Math.sin(a) * r * da; a += hand * da / 2;
    way.push([x, y, a]);
  }
  const L = [], R = [], last = way.length - 1;
  way.forEach(([px, py, pa], i) => {
    const k = i / last, w = (k < 0.42 ? thick[0] + (thick[1] - thick[0]) * Math.sin(k / 0.42 * Math.PI / 2) : thick[1] + (thick[2] - thick[1]) * (1 - Math.cos((k - 0.42) / 0.58 * Math.PI / 2))) / 2;
    L.push([px + Math.sin(pa) * w, py - Math.cos(pa) * w]); R.push([px - Math.sin(pa) * w, py + Math.cos(pa) * w]);
  });
  return { d: smooth([...L, ...R.reverse()]), end: way[last] };
}

/* a closed line through points, rounded: each point is the handle and the middle between two the way */
function smooth(p) {
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = "M" + spot(mid(p[p.length - 1], p[0]));
  p.forEach((q, i) => { d += "Q" + spot(q) + " " + spot(mid(q, p[(i + 1) % p.length])); });
  return d + "Z";
}

const bead = ([x, y], r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(r)} 0 1 0 ${n(r * 2)} 0a${n(r)} ${n(r)} 0 1 0 ${n(-r * 2)} 0Z`;
/* a leaf like a thorn: from its foot to a sharp tip, bent over to one side by `hook` */
function leaf(x, y, turn, long, wide, hook = 0.25) {
  const a = turn * Math.PI / 180, c = Math.cos(a), s = Math.sin(a), at = (u, v) => spot([x + c * u - s * v, y + s * u + c * v]);
  return `M${at(0, wide * 0.25)}Q${at(long * 0.3, -wide)} ${at(long, long * hook)}Q${at(long * 0.42, wide * 0.35)} ${at(0, wide * 0.25)}Z`;
}
/* a curl with its bead */
function curl(o, r = 1.9) { const s = stem(o); return s.d + bead(s.end, r); }

/* a cut stone or spearhead from tip to tip, `w` to either side: one half of it light and one deep */
const facets = ([x0, y0], [x1, y1], w, at = 0.4) => {
  const dx = x1 - x0, dy = y1 - y0, len = Math.hypot(dx, dy), mx = x0 + dx * at, my = y0 + dy * at, ox = -dy / len * w, oy = dx / len * w;
  return [`M${spot([x0, y0])}L${spot([mx + ox, my + oy])}L${spot([x1, y1])}Z`, `M${spot([x0, y0])}L${spot([mx - ox, my - oy])}L${spot([x1, y1])}Z`];
};

const uri = (svg) => `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/%20/g, " ").replace(/%3D/g, "=").replace(/%3A/g, ":").replace(/%2F/g, "/").replace(/%22/g, "'")}")`;
const sheet = (w, h, body, defs = "") => uri(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><defs>${defs}</defs>${body}</svg>`);

/* light above and deep below, from y0 to y1 */
const tones = (id, [light, mid, deep], y0, y1) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y0}" y2="${y1}"><stop stop-color="${light}"/><stop offset=".5" stop-color="${mid}"/><stop offset="1" stop-color="${deep}"/></linearGradient>`;
/* the ink goes round every piece, so that one leaf stands off the next */
const inked = (w = 2.6) => `stroke="${INK}" stroke-width="${w}" stroke-miterlimit="3" paint-order="stroke"`;
const paths = (list) => list.map((d) => `<path d="${d}"/>`).join("");
const MIRRORED = (s) => [[1, 0, 0, 1, 0, 0], [-1, 0, 0, 1, s, 0], [1, 0, 0, -1, 0, s], [-1, 0, 0, -1, s, s]].map((m) => `transform="matrix(${m})"`);

/* the frame of a panel, for border-image: CUT px of it are a corner, and its
   line runs IN px inside its edge. */
export const CUT = 74, IN = 15, FRAME = 180;
export function frame(metal) {
  const S = FRAME, e = S - IN, c = IN, [lit, dark] = facets([c - 11, c - 11], [c + 13, c + 13], 6.5);
  const line = (i) => `M${IN + i} ${IN + i}H${e - i}V${e - i}H${IN + i}Z`;
  const arm = [leaf(c + 35, c, -16, 21, 4.2, 0.12), leaf(c + 23, c - 0.5, -30, 17, 4.6), leaf(c + 10, c, -38, 19, 5.5), leaf(c + 21, c + 0.5, 58, 10, -3.4, -0.3),
    curl({ at: [c + 1, c + 0.5], turn: -4, run: 34, winds: 1.4, wide: 15.5, hand: 1, thick: [1.2, 3.4, 0.9], bend: 6 }, 1.5)];
  return sheet(S, S,
    `<path d="${line(0)}" fill="none" stroke="${INK}" stroke-width="5"/><path d="${line(0)}" fill="none" stroke="url(#a)" stroke-width="2"/>`
    + `<path d="${line(6)}" fill="none" stroke="${metal[1]}" stroke-opacity=".4"/>`
    + MIRRORED(S).map((m, i) => `<use href="#c" ${m} fill="url(#${i < 2 ? "t" : "b"})"/><path d="${dark}" ${m} fill="${metal[i < 2 ? 1 : 2]}"/>`).join(""),
    `<g id="c" ${inked()}><g id="w">${paths(arm)}</g><use href="#w" transform="matrix(0 1 1 0 0 0)"/><path d="${lit}"/><path d="${dark}"/></g>`
    + tones("a", metal, 0, S) + tones("t", [metal[0], metal[0], metal[1]], 0, 50) + tones("b", [metal[1], metal[1], metal[2]], 50, 0));
}

/* the plate of a button, for border-image with `fill`: hollowed corners with a
   thorn in each, and its own ground, since a background would show in the hollows */
export const PLATE_CUT = 30, PLATE_IN = 6, PLATE = 90;
export function plate(metal, [high, low]) {
  const S = PLATE, i = PLATE_IN, e = S - i, r = 13;
  const shape = (k, q = r) => `M${i + k + q} ${i + k}H${e - k - q}A${q} ${q} 0 0 0 ${e - k} ${i + k + q}V${e - k - q}A${q} ${q} 0 0 0 ${e - k - q} ${e - k}H${i + k + q}A${q} ${q} 0 0 0 ${i + k} ${e - k - q}V${i + k + q}A${q} ${q} 0 0 0 ${i + k + q} ${i + k}Z`;
  const [lit, dark] = facets([i - 2, i - 2], [i + 14, i + 14], 3.4, 0.45);
  return sheet(S, S,
    `<path d="${shape(0)}" fill="url(#g)" stroke="${INK}" stroke-width="5"/><path d="${shape(0)}" fill="none" stroke="url(#a)" stroke-width="2"/><path d="${shape(5.5, r + 1)}" fill="none" stroke="${metal[1]}" stroke-opacity=".35"/>`
    + MIRRORED(S).map((m, k) => `<g ${m} ${inked(2.4)}><path d="${lit}" fill="${metal[k < 2 ? 0 : 1]}"/><path d="${dark}" fill="${metal[k < 2 ? 1 : 2]}"/></g>`).join(""),
    tones("a", metal, 0, S) + `<linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop stop-color="${high}"/><stop offset="1" stop-color="${low}"/></linearGradient>`);
}

/* the small frame round a face or a gauge, for border-image: a line and four studs */
export const STUD_CUT = 16, STUD = 60;
export function studded(metal) {
  const S = STUD, i = 7, [lit, dark] = facets([i - 6, i - 6], [i + 7, i + 7], 3.8);
  return sheet(S, S,
    `<path d="M${i} ${i}H${S - i}V${S - i}H${i}Z" fill="none" stroke="${INK}" stroke-width="6"/><path d="M${i} ${i}H${S - i}V${S - i}H${i}Z" fill="none" stroke="url(#a)" stroke-width="2.4"/>`
    + MIRRORED(S).map((m, k) => `<g ${m} ${inked(2.4)}><path d="${lit}" fill="${metal[k < 2 ? 0 : 1]}"/><path d="${dark}" fill="${metal[k < 2 ? 1 : 2]}"/></g>`).join(""),
    tones("a", metal, 0, S));
}

/* what stands in the middle of a divider, and larger over the head of a panel: a stone between two scrolls */
export const CREST = [200, 56];
export function crest(metal) {
  const [W, H] = CREST, x = W / 2, y = H / 2, [l0, d0] = facets([x, y - 23], [x, y + 23], 8.5, 0.5);
  const arm = [leaf(x + 62, y + 1, 4, 34, 3.4, -0.08), leaf(x + 44, y + 1, -28, 25, 5), leaf(x + 26, y, -46, 22, 5.6), leaf(x + 30, y + 1, 40, 20, -4.6, -0.25),
    curl({ at: [x + 9, y], turn: 4, run: 42, winds: 1.45, wide: 23, hand: 1, thick: [1.4, 4.4, 1.1], bend: -10 }, 2.1)];
  return sheet(W, H, `<g ${inked(3)} fill="url(#t)"><g id="w">${paths(arm)}</g><use href="#w" transform="matrix(-1 0 0 1 ${W} 0)"/><path d="${d0}" fill="${metal[0]}"/><path d="${l0}" fill="${metal[1]}"/></g>`,
    tones("t", metal, 0, H));
}

/* the same, small enough for a line between two rows */
export const KNOT = [72, 20];
export function knot(metal) {
  const [W, H] = KNOT, x = W / 2, y = H / 2, [l0, d0] = facets([x, y - 8.5], [x, y + 8.5], 5, 0.5);
  const arm = [leaf(x + 9, y, -20, 24, 4.4, 0.32), leaf(x + 9, y, 20, 24, -4.4, -0.32)];
  return sheet(W, H, `<g ${inked(2)} fill="url(#t)"><g id="w">${paths(arm)}</g><use href="#w" transform="matrix(-1 0 0 1 ${W} 0)"/><path d="${d0}" fill="${metal[0]}"/><path d="${l0}" fill="${metal[1]}"/></g>`,
    tones("t", metal, 0, H));
}

/* the cloth behind a panel's words: a brocade of ogees and leaves in one faint thread */
export const CLOTH = [64, 96];
export function brocade(thread) {
  const [W, H] = CLOTH, x = W / 2;
  const net = `M${x} 0C${x} 20 0 28 0 48S${x} 76 ${x} 96M${x} 0C${x} 20 ${W} 28 ${W} 48S${x} 76 ${x} 96`;
  const bud = facets([0, -15], [0, 9], 4.6, 0.62).join("") + [1, -1].map((s) => curl({ at: [s * 2, 13], turn: s > 0 ? -28 : 208, run: 5, winds: 1.2, wide: 11, hand: -s, thick: [0.8, 2.2, 0.8] }, 1.2)).join("");
  return sheet(W, H, `<path d="${net}" fill="none" stroke="${thread}" stroke-width="1.4"/><g fill="${thread}">${[[x, 47], [0, -1], [W, -1], [0, 95], [W, 95]].map(([u, v]) => `<use href="#b" x="${u}" y="${v}"/>`).join("")}</g>`, `<path id="b" d="${bud}"/>`);
}

/* half of the wreath round a healing number: a sprig that sets out from the
   stone under it and grows up along its side. The other half is its mirror */
export const SPRIG = [104, 92];
export function sprig(metal, lit) {
  const [W, H] = SPRIG, from = [3, 74], to = [88, 10], by = [[34, 92], [92, 72]];
  const at = (t) => { const r = 1 - t, f = (i) => r * r * r * from[i] + 3 * r * r * t * by[0][i] + 3 * r * t * t * by[1][i] + t * t * t * to[i]; return [f(0), f(1)]; };
  const turn = (t) => { const [a, b] = [at(t - 0.01), at(t + 0.01)]; return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const L = [], R = [];
  for (let i = 0; i <= 16; i++) { const t = i / 16, [x, y] = at(t), a = turn(t), w = 0.5 + 1.5 * Math.sin(Math.PI * Math.min(1, t * 0.8 + 0.2)); L.push([x + Math.sin(a) * w, y - Math.cos(a) * w]); R.push([x - Math.sin(a) * w, y + Math.cos(a) * w]); }
  /* one leaf in, one out, smaller toward the tip, and the last goes on where the stem ends */
  const leaves = [0.2, 0.34, 0.47, 0.6, 0.72, 0.83, 0.92].map((t, i) => { const out = i % 2 ? 1 : -1, [x, y] = at(t); return leaf(x, y, turn(t) * 180 / Math.PI + out * 34, 27 - i * 1.6, out * 6.2, -0.06); });
  const [cx, cy] = at(0.1), scroll = curl({ at: [cx, cy], turn: 40, run: 7, winds: 1.3, wide: 12, hand: -1, thick: [1.2, 2.6, 0.9], bend: 24 }, 1.3);
  const [x, y] = at(1), tip = leaf(x, y + 2, turn(1) * 180 / Math.PI, 13, 3.4, 0.05);
  return sheet(W, H, `<g ${inked(2.6)} fill="url(#t)"><path d="${smooth([...L, ...R.reverse()])}"/>${paths([scroll, ...leaves, tip])}</g>`,
    `<linearGradient id="t" gradientUnits="userSpaceOnUse" x1="10" y1="${H}" x2="70" y2="0"><stop stop-color="${metal[1]}"/><stop offset=".5" stop-color="${metal[0]}"/><stop offset="1" stop-color="${lit[0]}"/></linearGradient>`);
}

/* and the stone they grow from */
export const GEM = [28, 40];
export function gem([light, mid, deep], metal) {
  const [W, H] = GEM, x = W / 2, y = H / 2, [l0, d0] = facets([x, 4], [x, H - 4], 8, 0.42), [l1, d1] = facets([x, 11], [x, H - 13], 4, 0.42);
  return sheet(W, H, `<g ${inked(2.6)}><path d="${d0}" fill="${metal[0]}"/><path d="${l0}" fill="${metal[1]}"/></g><path d="${d1}" fill="${light}"/><path d="${l1}" fill="${mid}"/><path d="M${x} ${y - 9}V${y + 7}" stroke="${deep}" stroke-width=".8"/>`);
}
