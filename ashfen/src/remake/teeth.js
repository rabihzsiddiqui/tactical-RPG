/* everybody's teeth. A row of them is one smooth band, as in the old films:
   no tooth is told from the next. Only a brute has bad ones, see brute.js.

   The first of what these take are the tools of drawn.js. top(x) and foot(x)
   are the edges of the open mouth, and C is how far out its corners are.
   Millimetres, as there. */

const { abs, max, PI, pow } = Math;
const mix = (a, b, t) => a + (b - a) * t;

const WHITE = "#f3e8d9", SHADED = "#c4b1ab", DARK = "#2a0b0c", MEET = "#7a4a40";

/* all that lies between two lines across the mouth */
function band({ g, px }, high, low, C, fill) {
  g.beginPath();
  for (let x = -C; x <= C; x += 0.5) g.lineTo(...px(x, high(x)));
  for (let x = C; x >= -C; x -= 0.5) g.lineTo(...px(x, low(x)));
  g.closePath(); g.fillStyle = fill; g.fill();
}

/* set together: both rows as one, with a fine line low down where they meet. The upper lip throws its shade on them, and it is dark at the corners */
export function clenched(tools, top, foot, C) {
  const { g, flat, stroke } = tools, at = (x, k) => mix(foot(x), top(x), k);
  g.save(); band(tools, top, foot, C, WHITE); g.clip();
  band(tools, (x) => top(x) + 1, (x) => at(x, mix(0.82, 0.56, pow(abs(x) / C, 2))), C, SHADED);
  for (const s of [1, -1]) {
    const dark = (k, h, up = 0) => [s * C * k, at(s * C * k, h) + up];
    flat([[s * (C + 2), top(s * C) + 9, 1], [...dark(0.8, 1, 1), 1], dark(0.75, 0.62), [...dark(0.66, 0.38), 1], dark(0.75, 0.2), [...dark(0.8, 0, -1), 1], [s * (C + 2), foot(s * C) - 9, 1]], DARK);
  }
  stroke([-0.7, -0.4, 0, 0.4, 0.7].map((k) => [C * k, at(C * k, 0.38), 0.3 + 0.36 * k * k]), MEET);
  g.restore();
}

/* a shout: the dark of the mouth, the tongue at the bottom of it, and a band of the upper teeth, that much of it. Its edge is a plain arc, whatever the lip above it does */
export function shout(tools, top, foot, C, much) {
  const { g, px, mm } = tools, tall = top(0) - foot(0), over = max(top(0), top(C * 0.35), top(-C * 0.35)), arc = (from) => (x) => mix(from, top(x < 0 ? -C : C), pow(abs(x) / C, 2.6));
  g.save(); band(tools, top, foot, C, DARK); g.clip();
  for (const [fill, x, y, wide, high] of [["#a8433c", 0, -0.6, 0.64, 0.46], ["#d8786a", -0.1, -0.4, 0.36, 0.3]]) { g.fillStyle = fill; g.beginPath(); g.ellipse(...px(x * C, foot(0) + y), C * wide * mm, tall * high * mm, 0, 0, PI * 2); g.fill(); }
  band(tools, (x) => top(x) + 1, arc(over - much), C, WHITE);
  band(tools, (x) => top(x) + 1, arc(over - much * 0.38), C, SHADED);
  g.restore();
}
