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
/* one without a size of its own: it is as large as what it is laid over, and a % in it goes by that */
const spread = (body, defs) => uri(`<svg xmlns="http://www.w3.org/2000/svg"><defs>${defs}</defs>${body}</svg>`);

/* light above and deep below, from y0 to y1, and all of it `down` further down */
const tones = (id, list, y0, y1, down = 0) => `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${y0}" y2="${y1}"${down ? ` gradientTransform="translate(0 ${down})"` : ""}>${list.map((c, k) => `<stop offset="${k / (list.length - 1)}" stop-color="${c}"/>`).join("")}</linearGradient>`;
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

/* the plate of a button: hollowed corners with a thorn in each, and its own
   ground, since a background would show in the hollows. In px, and as large as
   the button: the corners stay as they are and the sides between them grow.

   It must be one piece. Cut in nine and stretched, the way a border-image is,
   a hairline of what is behind it shows along every cut as soon as the cut
   falls between two dots of the screen, which the sheet's stretch
   (HudLayer.jsx) sees to in nearly every window. So each quarter of the ground
   reaches past the middle, each side runs in one go from hollow to hollow, and
   the corners go on over the sides, their gilt a little further than their ink. */
export const PLATE_IN = 3;       // px, from the edge of the drawing to the line
export function plate(metal, [high, low]) {
  const i = PLATE_IN, o = i + 6.5, t = i + 2.75, u = t + 7, [lit, dark] = facets([i - 1, i - 1], [i + 7, i + 7], 1.7, 0.45);
  const ink = `stroke="${INK}" stroke-width="2.5"`, gilt = (side) => `stroke="url(#a${side})"`, thread = `stroke="${metal[1]}" stroke-width=".5" stroke-opacity=".35"`;
  /* what is drawn once and turned over for the rest. The lower ones are upside down, and so are their paints */
  const at = (x, y, flip, body) => `<svg x="${x}" y="${y}"><g transform="scale(${flip})">${body}</g></svg>`;
  const corners = (one) => at(0, 0, "1 1", one("")) + at("100%", 0, "-1 1", one("")) + at(0, "100%", "1 -1", one("-low")) + at("100%", "100%", "-1 -1", one("-low"));
  /* the four sides of a line `a` px from the edge, but for `b` px at either end */
  const sides = (a, b, looks) => {
    const across = (side) => looks(side).map((l) => `<line x1="${b * 2}" y1="${a}" x2="100%" y2="${a}" ${l}/>`).join(""), down = looks("-side").map((l) => `<line x1="${a}" y1="${b * 2}" x2="${a}" y2="100%" ${l}/>`).join("");
    return at(-b, 0, "1 1", across("")) + at(-b, "100%", "1 -1", across("-low")) + at(0, -b, "1 1", down) + at("100%", -b, "-1 1", down);
  };
  /* and what joins them: `on` is how far it goes on over them */
  const hollow = (a, b, on, look) => `<path d="M${b + on} ${a}H${b}A${b - a} ${b - a} 0 0 1 ${a} ${b}V${b + on}" fill="none" ${look}/>`;
  return spread("<style>svg{overflow:visible}</style>"
    + corners((k) => `<g fill="url(#g${k})"><path d="M${o} ${i}A6.5 6.5 0 0 1 ${i} ${o}V${o + 1}H${o + 1}V${i}Z"/><rect x="${i}" y="${o}" width="50%" height="50%"/><rect x="${o}" y="${i}" width="50%" height="50%"/></g>`)
    + sides(i, o, (k) => [ink, gilt(k)]) + sides(t, u, () => [thread])
    + corners((k) => hollow(i, o, 1, ink) + hollow(i, o, 2, gilt(k)) + hollow(t, u, 0, thread) + `<g ${inked(1.2)}><path d="${lit}" fill="${metal[k ? 1 : 0]}"/><path d="${dark}" fill="${metal[k ? 2 : 1]}"/></g>`),
    tones("g", [high, low], 0, "100%") + tones("g-low", [low, high], 0, "100%") + tones("a", metal, 0, "100%") + tones("a-low", [...metal].reverse(), 0, "100%") + tones("a-side", metal, 0, "100%", o));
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
