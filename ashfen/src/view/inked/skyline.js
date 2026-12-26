/* what lies north of the keep. The pass breaks off in a cliff there, and far
   down beyond it, out of a sea of mist, stand the ruined city and the burning
   mountain. They are the ones painted in remake/backdrop.js: the city from
   the left to behind the keep, with the moon over it, and the mountain
   behind it to the right, so that what the map shows past the keep is what
   stands behind a fight there.

   In tiles, like the rest of the board. It is built as far off as it looks,
   so it slides behind the cliff as the map is dragged about, and painted like
   the backdrop: in the shade against pale mist, lit by nothing in the scene
   and without ink lines, which are for what is near. */

import * as THREE from "three";
import { MW, MH } from "../../core/map.js";
import { seeded } from "../../remake/ornament.js";
import { BRUSH, wash } from "./gouache.js";
import { dye, join, place } from "./shapes.js";

const { lerp, smoothstep } = THREE.MathUtils;
const CLIFF = MH / 2 + 0.55;             // how far north the land goes
const DEEP = 9;                                 // and how far down the mist lies
const PAINT = { crag: [0x151a28, 0x131725, 0x171d2c], wall: [0x182030, 0x151c2a, 0x1c2536], roof: [0x10151f, 0x0e121b], ash: [0x3a2c37, 0x2d232e, 0x46343d] };
const LIT = 0xffa848, HOT = 0xffc060, LAVA = 0xf4551a;
const MOON = new THREE.Vector3(-0.5, 0.95, -0.62).normalize(), EYE = new THREE.Vector3(0, 0.62, 0.78);      // where the light comes from, and the side of it all that is seen

/* where the towers stand: x, how far north, how wide, how tall, and whether
   the top is broken off. The tall city, and what is left of a lower one on
   the far side of the mountain */
const TOWERS = [
  [-14.4, 20.4, 0.42, 1.6], [-13.0, 19.2, 0.5, 2.2], [-11.8, 20.8, 0.42, 1.8, true], [-10.8, 19.0, 0.58, 2.6], [-9.6, 20.4, 0.5, 2.1],
  [-8.5, 18.9, 0.46, 2.1, true], [-7.4, 19.8, 0.66, 2.7], [-6.4, 18.5, 0.42, 2.4], [-5.4, 20.2, 0.58, 2.3], [-4.5, 18.6, 0.62, 3.0], [-3.5, 19.8, 0.42, 2.3],
  [-2.6, 18.5, 0.42, 2.0, true], [-1.7, 19.4, 0.46, 2.1], [-0.8, 18.6, 0.34, 1.5],
  [11.4, 19.4, 0.36, 1.4], [12.6, 18.7, 0.42, 1.8, true], [13.9, 19.6, 0.4, 1.6], [15.2, 19.0, 0.34, 1.2],
];
const WALLS = [[1, 3], [3, 5], [5, 7], [7, 9], [9, 11], [11, 13], [14, 15], [15, 17]];     // from which tower to which a wall runs
const CRAG = [[-13, 20.0, 2.8, 0.55], [-9.9, 19.8, 3.1, 0.8], [-6.0, 19.5, 3.4, 1.0], [-2.2, 19.2, 2.6, 0.65], [13.2, 19.4, 2.8, 0.45]];     // x, how far north, radius, height
const FIRE = { x: 4.9, z: -19.4, wide: 5.6, high: 2.8, mouth: 0.52 };
const RUNS = [[1.5, 0.1, 0.8, 1], [1.8, 0.34, 0.62, 0.55, 1.5], [0.95, 0.1, 0.55, 0.7], [2.15, 0.1, 0.6, 0.8]];     // the way each run of lava goes, from where to where, how wide it is, and the way of the one it leaves

/* how far in or out the foot of a hill wanders */
const ragged = (a, r, seed) => 1 + r * (0.12 * Math.sin(a * 3 + seed) + 0.08 * Math.sin(a * 7 + seed * 2) + 0.05 * Math.sin(a * 13 + seed));

/* a hill, out of rings of points: high(r, a) is its height at so much of its
   radius out, on the bearing a */
function hill(at, wide, high, colour, { rings = 7, round = 22 } = {}) {
  const pos = [], shades = [], p = (i, j) => { const r = (i / rings) ** 0.85, a = (j / round) * Math.PI * 2, R = r * wide * ragged(a, r, at[0]); return [at[0] + Math.cos(a) * R, high(r, a), at[1] + Math.sin(a) * R]; };
  for (let i = 0; i < rings; i++) for (let j = 0; j < round; j++) {
    const a = p(i, j), b = p(i, j + 1), c = p(i + 1, j), d = p(i + 1, j + 1);
    pos.push(...a, ...b, ...c, ...b, ...d, ...c);
    for (let k = 0; k < 6; k++) shades.push(colour(i, j));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return dye(g, (i) => shades[i]);
}

/* a tower: a shaft, a gallery out on corbels with its battlements, a steep
   roof that sweeps in as it rises, and a pinnacle at each corner. Or no
   roof, and a broken edge */
function tower(rnd, [x, north, w, tall, broken], stone, light) {
  const z = -north, r = w / 2, turn = Math.PI / 8 + (rnd() - 0.5) * 0.3, shaft = broken ? tall * 0.9 : tall * 0.62, wall = PAINT.wall[Math.floor(rnd() * 3)], roof = PAINT.roof[rnd() > 0.5 ? 1 : 0];
  const put = (g, c, at, o = {}) => stone.push(dye(place(g, { at: [x + at[0], at[1], z + at[2]], turn: [0, turn, 0], ...o }), c));
  put(new THREE.CylinderGeometry(r * 0.94, r * 1.12, shaft, 8), wall, [0, shaft / 2, 0]);
  if (broken) {
    for (let i = 0; i < 6; i++) { const a = turn + i * 1.05, h = w * (0.2 + rnd() * 0.75); put(new THREE.BoxGeometry(r * 0.75, h, r * 0.3), wall, [Math.sin(a) * r * 0.78, shaft + h / 2 - 0.02, Math.cos(a) * r * 0.78], { turn: [0, a, (rnd() - 0.5) * 0.2] }); }
  } else {
    put(new THREE.CylinderGeometry(r * 1.32, r * 0.96, w * 0.3, 8), wall, [0, shaft + w * 0.1, 0]);
    const high = tall - shaft - w * 0.25, up = shaft + w * 0.25;
    put(new THREE.LatheGeometry([[1.16, 0], [0.7, 0.24], [0.34, 0.58], [0, 1]].map(([a, b]) => new THREE.Vector2(a * r, b * high)), 8), roof, [0, up, 0]);
    for (let i = 0; i < 4; i++) { const a = turn + i * Math.PI / 2 + Math.PI / 8; put(new THREE.ConeGeometry(w * 0.13, w * 0.95, 4), roof, [Math.sin(a) * r * 1.2, up + w * 0.4, Math.cos(a) * r * 1.2]); }
  }
  // lancets on the sides that can be seen, a few of them lit
  for (let y = shaft - w * 0.6; y > 0.9; y -= w * (0.8 + rnd() * 0.5)) for (const a of [-0.8, 0, 0.8]) {
    if (rnd() > 0.24) continue;
    const b = turn + Math.PI / 8 + Math.round((a - turn) / (Math.PI / 4)) * (Math.PI / 4), out = r * lerp(1.12, 0.94, y / shaft) * 0.93 + 0.01, s = w * 0.15;
    const g = new THREE.ShapeGeometry(new THREE.Shape([[-0.5, -1], [0.5, -1], [0.5, 0.3], [0.28, 0.8], [0, 1.1], [-0.28, 0.8], [-0.5, 0.3]].map(([u, v]) => new THREE.Vector2(u * s, v * s))));
    light.push(dye(place(g, { at: [x + Math.sin(b) * out, y, z + Math.cos(b) * out], turn: [0, b, 0] }), LIT));
  }
}

/* a wall between two towers, with its battlements */
function curtain([x0, n0, , h0], [x1, n1, , h1], stone) {
  const long = Math.hypot(x1 - x0, n1 - n0), turn = Math.atan2(n1 - n0, x1 - x0), high = Math.min(h0, h1) * 0.42, n = Math.round(long / 0.3);
  const put = (g, at, y) => stone.push(dye(place(g, { at: [lerp(x0, x1, at), y, -lerp(n0, n1, at)], turn: [0, turn, 0] }), PAINT.wall[1]));
  put(new THREE.BoxGeometry(long, high, 0.2), 0.5, high / 2);
  for (let i = 0; i < n; i++) put(new THREE.BoxGeometry(0.16, 0.13, 0.22), (i + 0.5) / n, high + 0.06);
}

/* the mountain, and the fire in it. slope: its height so far out from the
   middle, 0 to 1. The rim is ragged, and gullies run down from it */
function mountain(stone, light, glow) {
  const { x, z, wide, high, mouth } = FIRE, m = mouth / wide;
  const slope = (r, a) => {
    const gully = 0.07 * Math.sin(a * 7 + 1) + 0.05 * Math.sin(a * 11 + 4);
    if (r < m) return high * lerp(0.76, 0.97, r / m);
    const t = (r - m) / (1 - m);
    return high * ((1 - t) ** 1.6 * (1 + gully * Math.min(1, t * 4)) + (t < 0.05 ? 0.04 * Math.sin(a * 5) : 0)) - 0.1 * t;
  };
  const shape = { rings: 15, round: 36 };
  stone.push(hill([x, z], wide, slope, (i, j) => PAINT.ash[Math.sin((j / shape.round) * Math.PI * 14 + 1) < -0.2 ? 1 : (i * 5 + j * 3) % 7 ? 0 : 2], shape));      // darker down the gullies
  // the glow of the fire on the slopes round the mouth, in rings like the light of the candles
  const step = [0x7a2408, 0x4a1406, 0x2a0b05, 0x140604];
  glow.push(hill([x, z], wide, (r, a) => slope(r, a) + 0.01, (i) => step[Math.max(0, i - 2)] ?? 0, shape));

  for (const [r, up, colour] of [[0.84, 0.93, LAVA], [0.58, 0.935, HOT]]) light.push(dye(place(new THREE.CircleGeometry(mouth * r, 14), { at: [x, high * up, z], turn: [-Math.PI / 2, 0, 0] }), colour));
  for (const [way, from, far, width, parent = way] of RUNS) for (const [w, colour, up] of [[0.24, LAVA, 0.05], [0.085, HOT, 0.075]]) {
    const pos = [], N = 18, at = (i) => { const u = (i / N) * (w > 0.1 ? 1 : 0.9), r = lerp(from, far, u), a = lerp(parent, way, Math.sqrt(u)) + 0.1 * Math.sin(r * 9 + 2) + 0.05 * Math.sin(r * 23), half = (w * width * (1 - 0.72 * u) * (1 + 0.35 * Math.sin(i * 2.3))) / 2; return [a, r, half]; };
    const edge = (i, s) => { const [a, r, half] = at(i), R = r * wide * ragged(a, r, x), px = Math.cos(a) * R - Math.sin(a) * half * s, pz = Math.sin(a) * R + Math.cos(a) * half * s; return [x + px, Math.max(slope(r, a), 0) + up, z + pz]; };
    for (let i = 0; i < N; i++) pos.push(...edge(i, 1), ...edge(i, -1), ...edge(i + 1, 1), ...edge(i, -1), ...edge(i + 1, -1), ...edge(i + 1, 1));
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    light.push(dye(g, colour));
  }
}

/* the light on it, painted in once and for all: a face is in the shade or
   it is under the moon, and toward the foot it is lost in the mist */
function shade(geo) {
  const P = geo.attributes.position, N = geo.attributes.normal, C = geo.attributes.color, n = new THREE.Vector3(), c = new THREE.Color(), lit = new THREE.Color(0x5a6f96), mist = new THREE.Color(0x2c3750), warm = new THREE.Color(0x3a2c3a);
  for (let i = 0; i < P.count; i++) {
    n.fromBufferAttribute(N, i);
    if (n.dot(EYE) < 0) n.negate();
    c.fromBufferAttribute(C, i);
    if (n.dot(MOON) > 0.62) c.lerp(lit, 0.16);
    c.lerp(P.getX(i) > 1 ? warm : mist, 0.92 * (1 - smoothstep(P.getY(i), -0.1, 1.05)));
    c.toArray(C.array, i * 3);
  }
  return geo;
}

/* the mist itself: bands of it one behind the other, with torn edges, slowly
   on the move. It is palest under the moon, and has the fire in it on the
   other side */
const mist = () => new THREE.ShaderMaterial({
  uniforms: { uTime: wash.uTime },
  vertexShader: "varying vec3 vAt; void main(){ vAt = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }",
  fragmentShader: `precision highp float; varying vec3 vAt; uniform float uTime;
    ${BRUSH}
    void main(){
      vec2 p = vec2(vAt.x, -vAt.z);
      float moon = exp(-pow(length((p - vec2(-6.5, 21.5))/vec2(9., 5.)), 2.)), fire = exp(-pow(length((p - vec2(${FIRE.x.toFixed(1)}, 19.5))/vec2(8., 5.)), 2.));
      float drift = gFbm(vec2(p.x*.16 - uTime*.012, p.y*.42)) + .5*gFbm(vec2(p.x*.4 + uTime*.02, p.y*1.1 + 9.)) - .75;
      float v = .20 + .55*moon + .22*fire + drift*.9 + .10*smoothstep(15., 23., p.y) + .30*(1. - smoothstep(16., 18.5, p.y));
      vec3 c = mix(vec3(.008,.010,.024), vec3(.014,.019,.040), gCut(v, .18));
      c = mix(c, vec3(.024,.033,.062), gCut(v, .36));
      c = mix(c, vec3(.041,.056,.094), gCut(v, .56));
      c = mix(c, vec3(.068,.090,.135), gCut(v, .78));
      c = mix(c, c*vec3(1.7,.92,.82) + vec3(.012,.001,.0), fire*.8);
      gl_FragColor = vec4(c, 1.);
    }`,
});

export function buildSkyline() {
  const group = new THREE.Group(), city = new THREE.Group(), rnd = seeded(12), stone = [], light = [], glow = [];
  for (const [x, north, wide, high] of CRAG) stone.push(hill([x, -north], wide, (r, a) => high * (1 - r ** 2.4) * (1 + 0.16 * Math.sin(a * 5 + x) * r) - 0.1 * r, (i, j) => PAINT.crag[Math.floor(2.99 * Math.abs(Math.sin(i * 12.9 + j * 4.1)))]));
  for (const t of TOWERS) tower(rnd, t, stone, light);
  for (const [a, b] of WALLS) curtain(TOWERS[a], TOWERS[b], stone);
  mountain(stone, light, glow);

  const flat = (o) => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false, ...o });
  city.add(
    new THREE.Mesh(shade(join(stone)), flat()),
    new THREE.Mesh(join(light), flat({ color: new THREE.Color(1.5, 1.5, 1.5) })),
    new THREE.Mesh(join(glow), flat({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 })),
  );
  const sea = new THREE.Mesh(place(new THREE.PlaneGeometry(150, 60), { at: [0, 0, -CLIFF - 30], turn: [-Math.PI / 2, 0, 0] }), mist());
  group.add(sea, city);
  group.position.y = -DEEP;

  /* on the way down to a fight all of it comes up level with the land and
     lies flat, and is gone before the painted ones can be seen: in, 0 to 1 */
  group.userData.lay = (down) => {
    const s = 1 - 0.98 * smoothstep(down, 0.25, 0.7);
    group.visible = down < 0.7; group.scale.y = s; group.position.y = -DEEP * s;
  };
  return group;
}

/* the edge of the land up there, out of line and broken into spurs */
export const brink = (x) => -CLIFF - 0.16 * Math.sin(x * 1.7 + 1) - 0.12 * Math.sin(x * 4.3) - 0.07 * Math.sin(x * 11.1 + 2) - 0.7 * smoothstep(Math.abs(x), MW / 2 + 1, MW / 2 + 9) * (1 + 0.5 * Math.sin(x * 0.9));
