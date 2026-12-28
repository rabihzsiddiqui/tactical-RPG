/* a timber bridge over a run of w tiles, from bank to bank. A fight on it is
   looked at from the side and from close by, so it is built as one would
   be: boards laid over long beams, those over two rows of piles that stand
   in the river, and a stone footing on either bank to take the ends.

   In tiles, like the rest of the board, with the boards at height 0 and the
   way over it along z. How tall it all is against how wide is the business
   of board.js, for on the map a railing has to be larger than life to be
   seen at all.

   It comes in two pieces. The railings can stand between the camera and a
   fight, and go out of the picture when they do, a length at a time. All the
   rest is no higher than a man's ankle and always stays. */

import * as THREE from "three";
import { dye, join, place, whole } from "./shapes.js";

const PAINT = { board: [0x9c8468, 0x8a7259, 0xa68f75, 0x7e6852], beam: [0xae9074, 0x9a7e66], under: 0x1c1720, stone: [0x7c7462, 0x6c6555, 0x887f6b] };
const { lerp } = THREE.MathUtils;

const HALF = 0.53;               // from the middle of the river to the end of the boards
const ROWS = 20;                 // how many boards one crosses on the way over
const THICK = 0.022, TOP = 0.002;  // a board, and how high the top of it is, a finger over the ground it runs out on
const GAP = 0.0075, SEAM = 0.002;  // between two of them side by side, and end to end
const BEAM = [-0.028, -0.085];   // the long beams, top and bottom
const CAP = -0.125;              // the foot of the beams that lie across the piles
const FOOT = -0.42;              // and of the piles, a good way under the water
const PILES = [-0.2, 0.2];       // where the two rows of them stand
const POSTS = [-0.5, -0.25, 0, 0.25, 0.5];     // and the posts of the railing
const KERB = 0.03, RAIL = 0.19;  // how high the timber along the edge of the boards is, and the railing

/* X, Z: the middle of it */
export function buildBridge(rnd, w, X, Z) {
  const frame = [], rails = [], edge = w / 2 - 0.03, some = (a) => a[Math.floor(rnd() * a.length)], off = (by) => (rnd() - 0.5) * 2 * by;
  /* a block from one corner to the other, a little out of true */
  const block = (into, color, [x0, x1], [y0, y1], [z0, z1], askew = 0) => {
    const g = place(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), { at: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2], turn: [off(askew), off(askew), off(askew)] });
    into.push(dye(g, color));
    return g;
  };
  /* a timber from one point to another */
  const strut = (into, color, a, b, thick) => {
    const from = new THREE.Vector3(...a), way = new THREE.Vector3(...b).sub(from), long = way.length();
    const g = new THREE.BoxGeometry(thick, thick, long).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), way.clone().normalize()));
    into.push(dye(g.translate(...from.addScaledVector(way, 0.5).toArray()), color));
  };

  /* the boards, each row in a few lengths that do not end over the same beam as the ones beside them. They lie
     flat on one dark sheet, which shows between them: a true gap would be a row of dots from any distance. Only at
     the sides of the bridge can one see how thick they are, so there each has an end of its own */
  const deep = (HALF * 2) / ROWS;
  for (let r = 0; r < ROWS; r++) {
    const z = -HALF + deep * r, ends = [-edge - 0.014 + off(0.01), edge + 0.014 + off(0.01)], cuts = [ends[0]];
    for (let x = -w / 2 + (r % 2 ? 0.5 : 0.95) + off(0.06); x < edge - 0.3; x += 0.9 + off(0.06)) cuts.push(x);
    cuts.push(ends[1]);
    for (let i = 1; i < cuts.length; i++) {
      const long = cuts[i] - cuts[i - 1] - (i < cuts.length - 1 ? SEAM : 0), wide = deep - GAP, color = some(PAINT.board);
      frame.push(dye(place(new THREE.PlaneGeometry(long, wide), { at: [cuts[i - 1] + long / 2, TOP, z + deep / 2], turn: [-Math.PI / 2, 0, 0] }), color));
      for (const x of [i === 1 && ends[0] + 0.02, i === cuts.length - 1 && ends[1] - 0.02]) if (x) block(frame, color, [x - 0.02, x + 0.02], [TOP - THICK, TOP - 0.0004], [z + GAP / 2, z + deep - GAP / 2]);
    }
  }
  block(frame, PAINT.under, [-edge, edge], [BEAM[0], TOP - 0.0008], [-HALF + 0.002, HALF - 0.002]);

  // the beams under them, the outer two to be seen from the side, and the piles, those at the sides leaning out a little
  const lines = [-edge + 0.025, ...Array.from({ length: w * 2 - 1 }, (_, i) => -w / 2 + (i + 1) / 2), edge - 0.025];
  for (const x of lines) block(frame, PAINT.beam[0], [x - 0.025, x + 0.025], [BEAM[1], BEAM[0]], [-HALF, HALF]);
  for (const z of PILES) {
    block(frame, PAINT.beam[1], [-edge - 0.05 + off(0.01), edge + 0.05 + off(0.01)], [CAP, BEAM[1]], [z - 0.024, z + 0.024], 0.004);
    for (const x of lines) {
      const lean = Math.abs(x) > edge - 0.1 ? Math.sign(x) * 0.05 : 0, g = new THREE.CylinderGeometry(0.021, 0.026, CAP - FOOT, 7);
      frame.push(dye(place(g, { at: [x + lean / 2, (CAP + FOOT) / 2, z], turn: [off(0.03), rnd() * 6, Math.atan2(lean, CAP - FOOT)] }), some(PAINT.beam)));
    }
    // braces from the outer piles up to the beam, to the one side and to the other
    for (const s of [-1, 1]) for (const way of [-1, 1]) strut(frame, PAINT.beam[0], [s * (edge - 0.004), -0.21, z], [s * (edge - 0.012), BEAM[1] + 0.012, z + way * 0.13], 0.018);
  }

  /* along both sides a kerb, and the posts of the railing bolted to the outside of the beam. All of them stay as
     far up as the kerb, and what is over it belongs to the railing */
  for (const s of [-1, 1]) {
    const x = s * (edge - 0.022), out = s * (edge + 0.024), joint = off(0.08);
    for (const [a, b] of [[-HALF + 0.01, joint], [joint + 0.004, HALF - 0.01]]) block(frame, some(PAINT.beam), [x - 0.017, x + 0.017], [0, KERB], [a, b], 0.004);
    POSTS.forEach((z, i) => {
      const last = i === 0 || i === POSTS.length - 1, thick = last ? 0.023 : 0.016, color = some(PAINT.beam), tall = last ? 0.235 : RAIL + 0.012, askew = off(0.02);
      const post = (into, y0, y1) => into.push(dye(place(new THREE.BoxGeometry(thick * 2, y1 - y0, thick * 2).translate(0, (y0 + y1) / 2, 0), { at: [out, 0, z], turn: [askew, off(0.02), 0] }), color));
      post(frame, BEAM[1] - 0.012, KERB);
      const up = [];
      post(up, KERB, tall);
      if (last) up.push(dye(place(new THREE.ConeGeometry(thick * 1.7, 0.03, 4, 1).rotateY(Math.PI / 4), { at: [out, tall + 0.012, z + askew * tall] }), PAINT.beam[0]));
      rails.push(...up.map((g) => whole(g, X + out, Z + z)));
      if (!i) return;
      const from = POSTS[i - 1], mid = (from + z) / 2, length = [];
      strut(length, PAINT.board[1], [out - s * 0.004, RAIL + off(0.005), from - 0.012], [out - s * 0.004, RAIL + off(0.005), z + 0.012], 0.026);
      strut(length, PAINT.board[3], [out - s * 0.012, 0.108 + off(0.006), from], [out - s * 0.012, 0.108 + off(0.006), z], 0.018);
      rails.push(...length.map((g) => whole(g, X + out, Z + mid)));
    });
  }

  /* the stone on either bank: a threshold level with the boards, courses of blocks down into the river under it,
     and at each corner a pier of larger ones, for the last post to stand against */
  for (const e of [-1, 1]) {
    const across = (a, b) => (e > 0 ? [a, b] : [-b, -a]);
    const course = (x0, x1, n, y, z0, z1, jut) => {
      const cuts = Array.from({ length: n + 1 }, (_, i) => lerp(x0, x1, (i + (i % n ? off(0.2) : 0)) / n));
      for (let i = 0; i < n; i++) block(frame, some(PAINT.stone), [cuts[i] + 0.002, cuts[i + 1] - 0.002], y, across(z0 + off(jut), z1 + off(jut)), 0.004);
    };
    course(-w / 2 + 0.02, w / 2 - 0.02, w * 4, [-0.07, 0.0012], HALF + 0.004, 0.6, 0);
    [[-0.09, -0.028], [-0.155, -0.092], [-0.42, -0.157]].forEach((y, i) => course(-w / 2 + 0.02, w / 2 - 0.02, w * 4 - (i % 2), y, 0.44 - i * 0.012, 0.56, 0.006));
    for (const s of [-1, 1]) [[-0.018, 0.026], [-0.075, -0.02], [-0.145, -0.077], [-0.42, -0.147]].forEach((y, i) => {
      const x = [w / 2 - 0.012 - i * 0.004 + off(0.004), w / 2 + 0.085 + i * 0.008 + off(0.008)];
      block(frame, some(PAINT.stone), s > 0 ? x : [-x[1], -x[0]], y, across(0.425 - i * 0.01 + off(0.006), 0.6 + off(0.01)), 0.008);
    });
  }
  const at = [X, 0, Z];
  return { frame: place(join(frame), { at }), rails: place(join(rails), { at }) };
}
