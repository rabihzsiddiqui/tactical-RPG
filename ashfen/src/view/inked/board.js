/* Ashfen Pass for the inked look: the same map from core/map.js, tile for
   tile and height for height, built again out of rock, turf, conifers and a
   broken keep, with some country round it to stand in.

   Everything here is in tiles, centred like the board scene.js knows, in a
   group that look.js scales up to metres. Whatever stands between the
   camera and a fight is made of paint marked `stands`, which steps aside:
   see WASH_STANDS in gouache.js. */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { MW, MH, CX, CZ, cell, inB } from "../../core/map.js";
import { INK_LAYER } from "../../remake/fighter.js";
import { seeded } from "../../remake/ornament.js";
import { gouache } from "./gouache.js";

const WATER = -0.1, BED = -0.35, FAR = 34;     // how far the country goes on past the map
const RIVER = 4;                               // the row it runs along, in and out of the map
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const { lerp, smoothstep } = THREE.MathUtils;

const PAINT = {
  rock: [0x8d8494, 0x7b7284], earth: [0x7d6a58, 0x6b5a50], pine: [0x3d5650, 0x486258, 0x33494a], trunk: 0x5a463f,
  leaf: [0x5b6f4a, 0x6c7f52, 0x4c6148], stone: [0xaaa1ab, 0x978d9b], wood: [0x8b6d52, 0x745a49], banner: 0x7a2a34, gold: 0xb9924a,
};

/* a soft random push for a point of a rock face, the same for every point
   at the same place, so that neighbouring faces stay joined */
function wander(x, y, z, by) {
  const s = (a, b, c) => Math.sin(x * a + y * b + z * c);
  return [by * (0.6 * s(9.1, 5.3, 2.7) + 0.4 * s(21.7, -13.1, 17.3)), by * (0.6 * s(3.1, 7.9, 8.3) + 0.4 * s(-18.3, 11.7, 23.9))];
}

/* gives every point of a geometry one colour, or one each from a function */
function dye(geo, color) {
  const n = geo.attributes.position.count, a = new Float32Array(n * 3), c = new THREE.Color();
  for (let i = 0; i < n; i++) { c.set(typeof color === "function" ? color(i) : color); c.toArray(a, i * 3); }
  geo.setAttribute("color", new THREE.BufferAttribute(a, 3));
  return geo;
}
const place = (geo, { at = [0, 0, 0], turn = [0, 0, 0], size = 1 }) =>
  geo.applyMatrix4(new THREE.Matrix4().compose(V(...at), new THREE.Quaternion().setFromEuler(new THREE.Euler(...turn)), Array.isArray(size) ? V(...size) : V(size, size, size)));
/* one geometry, flat faced, from many of them */
const join = (parts) => {
  const g = mergeGeometries(parts.map((p) => { const o = p.index ? p.toNonIndexed() : p; o.deleteAttribute("uv"); o.deleteAttribute("normal"); return o; }));
  g.computeVertexNormals();
  return g;
};

/* ---- the lie of the land ---- */

const level = (x, y) => (inB(x, y) ? (cell(x, y).water ? BED : cell(x, y).h) : y === RIVER ? BED : 0);

/* the tops of the tiles, cut fine enough for their edges to wander */
function tops() {
  const N = 5, pos = [], idx = [];
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const h = level(x, y), base = pos.length / 3;
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const X = x - CX - 0.5 + i / N, Z = y - CZ - 0.5 + j / N, [a, b] = edge(X, Z) ? wander(X, h, Z, 0.035) : [0, 0];
      pos.push(X + a, h, Z + b);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  // and the country round the map, with the river's channel left open in it
  const lay = (x0, x1, z0, z1) => { const b = pos.length / 3; pos.push(x0, 0, z0, x0, 0, z1, x1, 0, z0, x1, 0, z1); idx.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); };
  const W = MW / 2, H = MH / 2, r0 = RIVER - CZ - 0.5, r1 = r0 + 1;
  lay(-W - FAR, W + FAR, -H - FAR, -H); lay(-W - FAR, W + FAR, H, H + FAR);
  for (const [a, b] of [[-W - FAR, -W], [W, W + FAR]]) { lay(a, b, -H, r0); lay(a, b, r1, H); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* whether a point lies on the line between two tiles of different heights */
function edge(X, Z) {
  const x = X + CX + 0.5, y = Z + CZ + 0.5, hs = new Set();
  for (const a of [-0.01, 0.01]) for (const b of [-0.01, 0.01]) hs.add(level(Math.floor(x + a), Math.floor(y + b)));
  return hs.size > 1;
}

/* the faces between them: rock under the hills, earth along the river. Each
   swells toward its foot, and is broken into uneven courses */
function walls() {
  const N = 5, pos = [], col = [], idx = [], c = new THREE.Color();
  const face = (x0, z0, x1, z1, hi, lo, out) => {
    const M = Math.max(2, Math.round((hi - lo) / 0.12)), base = pos.length / 3, shades = lo < -0.2 ? PAINT.earth : PAINT.rock;
    for (let j = 0; j <= M; j++) for (let i = 0; i <= N; i++) {
      const u = i / N, v = j / M, X = lerp(x0, x1, u), Z = lerp(z0, z1, u), y = lerp(hi, lo, v), bulge = i % N ? (0.05 + 0.03 * Math.sin(X * 17 + Z * 13 + j * 2.4)) * v : 0;     // none at the corners, where two faces meet
      const [a, b] = wander(X, hi, Z, 0.035);
      pos.push(X + a + out[0] * bulge, y, Z + b + out[1] * bulge);
      c.set(shades[(i + j) % 2]).toArray(col, col.length);
    }
    for (let j = 0; j < M; j++) for (let i = 0; i < N; i++) { const a = base + j * (N + 1) + i, b = a + N + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  };
  for (let y = -1; y <= MH; y++) for (let x = -1; x <= MW; x++) {
    const h = level(x, y), X = x - CX, Z = y - CZ;
    if (level(x + 1, y) < h) face(X + 0.5, Z + 0.5, X + 0.5, Z - 0.5, h, level(x + 1, y), [1, 0]);
    if (level(x - 1, y) < h) face(X - 0.5, Z - 0.5, X - 0.5, Z + 0.5, h, level(x - 1, y), [-1, 0]);
    if (level(x, y + 1) < h) face(X - 0.5, Z + 0.5, X + 0.5, Z + 0.5, h, level(x, y + 1), [0, 1]);
    if (level(x, y - 1) < h) face(X + 0.5, Z - 0.5, X - 0.5, Z - 0.5, h, level(x, y - 1), [0, -1]);
  }
  const r0 = RIVER - CZ - 0.5, W = MW / 2 + 1;
  for (const [a, b] of [[-W - FAR, -W], [W, W + FAR]]) { face(a, r0, b, r0, 0, BED, [0, 1]); face(b, r0 + 1, a, r0 + 1, 0, BED, [0, -1]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

/* ---- what stands on it ---- */

/* a rock: a lump with its corners knocked about */
function rock(rnd, size) {
  const g = new THREE.IcosahedronGeometry(size, 1), p = g.attributes.position, seed = rnd() * 9;
  for (let i = 0; i < p.count; i++) {
    const k = 1 + 0.22 * Math.sin(p.getX(i) / size * 3.1 + seed) * Math.cos(p.getZ(i) / size * 2.7 + seed * 2);
    p.setXYZ(i, p.getX(i) * k, Math.max(-0.2 * size, p.getY(i) * k * 0.72), p.getZ(i) * k);
  }
  return dye(g, PAINT.rock[rnd() > 0.5 ? 1 : 0]);
}

/* a conifer: skirts of boughs one over the other, each with a ragged hem,
   darker toward the ground */
function conifer(rnd, tall) {
  const parts = [dye(place(new THREE.CylinderGeometry(0.035, 0.055, tall * 0.3, 6), { at: [0, tall * 0.15, 0] }), PAINT.trunk)];
  const rows = 5, bend = (rnd() - 0.5) * 0.12;
  for (let r = 0; r < rows; r++) {
    const t = r / (rows - 1), y = tall * lerp(0.2, 0.74, t), wide = tall * lerp(0.30, 0.10, t ** 0.85), high = tall * lerp(0.30, 0.27, t), n = 11, turn = rnd() * 6;
    const pos = [], top = [bend * (y + high), y + high, 0], rim = [];
    for (let i = 0; i < n * 2; i++) {
      const a = turn + (i / (n * 2)) * Math.PI * 2, k = i % 2 ? 0.70 : 1 + (rnd() - 0.5) * 0.22;
      rim.push([bend * y + Math.cos(a) * wide * k, y + (i % 2 ? 0.05 : -0.02) * tall, Math.sin(a) * wide * k]);
    }
    rim.forEach((p, i) => { const q = rim[(i + 1) % rim.length]; pos.push(...top, ...q, ...p, ...p, ...q, bend * y, y + 0.03 * tall, 0); });
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    const shade = PAINT.pine[r === 0 ? 2 : (r + (rnd() > 0.6 ? 1 : 0)) % 2];
    parts.push(dye(g, shade));
  }
  return join(parts);
}

/* a tuft of brush: long leaves out of one root, knee high to a man */
function brush(rnd) {
  const pos = [], shades = [];
  for (let k = 0; k < 40; k++) {
    const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.27, lean = 0.10 + r * 0.55, h = lerp(0.25, 0.15, r / 0.27) * (0.75 + rnd() * 0.5), w = 0.022 + rnd() * 0.018;
    const x = Math.cos(a) * r, z = Math.sin(a) * r, b = a + (rnd() - 0.5) * 1.6, dx = Math.cos(b), dz = Math.sin(b), sx = -dz * w, sz = dx * w;
    const m = [x + dx * lean * h * 1.1, h * 0.62, z + dz * lean * h * 1.1], t = [x + dx * lean * h * 3.2, h, z + dz * lean * h * 3.2];
    pos.push(x - sx * 0.6, 0, z - sz * 0.6, x + sx * 0.6, 0, z + sz * 0.6, m[0] + sx, m[1], m[2] + sz, x - sx * 0.6, 0, z - sz * 0.6, m[0] + sx, m[1], m[2] + sz, m[0] - sx, m[1], m[2] - sz, m[0] - sx, m[1], m[2] - sz, m[0] + sx, m[1], m[2] + sz, ...t);
    const c = PAINT.leaf[Math.floor(rnd() * 3)];
    for (let i = 0; i < 9; i++) shades.push(c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  // lit from above like the ground it grows from, or half the leaves would be in the dark
  const n = g.attributes.normal;
  for (let i = 0; i < n.count; i++) { const v = V(n.getX(i), n.getY(i), n.getZ(i)); if (v.y < 0) v.negate(); v.y += 0.8; v.normalize().toArray(n.array, i * 3); }
  return dye(g, (i) => shades[i]);
}

/* the keep: the corners that are left of a wall about Garrick's tile, and
   his banner on one. He can be fought from all four sides, and a blow runs
   through the middle of one, so there the wall is down to its footing */
function keep(rnd) {
  const parts = [], R = 0.46;
  const block = (x, y, z, w, h, d, turn = 0) => {
    const g = new THREE.BoxGeometry(w, h, d, 2, 2, 2), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const [a, b] = wander(p.getX(i) * 3 + x * 7, p.getY(i) * 3 + y * 5, p.getZ(i) * 3 + z * 7, 0.006); p.setXYZ(i, p.getX(i) + a, p.getY(i) + b, p.getZ(i) + a); }
    parts.push(dye(place(g, { at: [x, y + h / 2, z], turn: [0, turn, 0] }), PAINT.stone[rnd() > 0.55 ? 1 : 0]));
  };
  const course = (x0, z0, x1, z1, rows) => {
    const n = 5, turn = -Math.atan2(z1 - z0, x1 - x0), len = Math.hypot(x1 - x0, z1 - z0) / n;
    rows.forEach((left, r) => { for (let i = 0; i < n; i++) { if (!(left >> i & 1)) continue; const u = (i + 0.5 + (r % 2 ? 0.12 : -0.12)) / n; block(lerp(x0, x1, u), r * 0.085, lerp(z0, z1, u), len * 0.96, 0.083, 0.085, turn); } });
  };
  course(-R, -R, R, -R, [17, 17, 16]);
  course(-R, R, -R, -R, [17, 16, 16]);
  course(R, -R, R, R, [17, 1]);
  for (const [x, z, h] of [[-R, -R, 0.62], [R, -R, 0.5], [-R, R, 0.2], [R, R, 0.13]]) for (let y = 0; y < h; y += 0.1) block(x, y, z, 0.15 - y * 0.03, 0.098, 0.15 - y * 0.03, rnd() * 0.12);
  const stones = join(parts);
  // the banner, on a pole behind him
  const px = -R + 0.03, pz = -R + 0.03, cloth = new THREE.PlaneGeometry(0.2, 0.46, 4, 6), p = cloth.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) / 0.2 + 0.5, v = 0.5 - p.getY(i) / 0.46;
    p.setXYZ(i, px + 0.03 + u * 0.21, 1.3 - v * 0.46 - (v > 0.99 ? (i % 2 ? 0.05 : 0) : 0), pz + 0.02 * Math.sin(u * 5 + v * 3) * u);
  }
  const flag = join([
    dye(cloth, (i) => (p.getY(i) > 1.24 || p.getX(i) < px + 0.04 ? PAINT.gold : PAINT.banner)),
    dye(place(new THREE.CylinderGeometry(0.012, 0.014, 0.8, 6), { at: [px, 0.98, pz] }), PAINT.trunk),
    dye(place(new THREE.CylinderGeometry(0.009, 0.009, 0.26, 5), { at: [px + 0.12, 1.31, pz], turn: [0, 0, Math.PI / 2] }), PAINT.trunk),
    dye(place(new THREE.ConeGeometry(0.022, 0.08, 6), { at: [px, 1.41, pz] }), PAINT.gold),
  ]);
  return [stones, flag];
}

/* a bridge over a run of w tiles: planks across, a beam and posts either side */
function bridge(rnd, w) {
  const parts = [], n = 9;
  for (let i = 0; i < n; i++) {
    const z = -0.56 + (i + 0.5) * (1.12 / n);
    parts.push(dye(place(new THREE.BoxGeometry(w - 0.06 + (rnd() - 0.5) * 0.07, 0.045, 1.12 / n - 0.014), { at: [(rnd() - 0.5) * 0.03, -0.022 + rnd() * 0.006, z], turn: [0, (rnd() - 0.5) * 0.03, 0] }), PAINT.wood[rnd() > 0.5 ? 1 : 0]));
  }
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - 0.05);
    parts.push(dye(place(new THREE.BoxGeometry(0.06, 0.08, 1.2), { at: [x, -0.09, 0] }), PAINT.wood[1]));
    parts.push(dye(place(new THREE.BoxGeometry(0.04, 0.04, 1.12), { at: [x, 0.2, 0], turn: [0.02 * s, 0, 0] }), PAINT.wood[0]));
    for (const z of [-0.5, 0, 0.5]) parts.push(dye(place(new THREE.BoxGeometry(0.055, z ? 0.62 : 0.34, 0.055), { at: [x, z ? -0.05 : 0.08, z], turn: [0, rnd() * 0.3, 0] }), PAINT.wood[1]));
  }
  return join(parts);
}

/* ---- the country behind ---- */

/* mountains, as they are painted: flat shapes one behind the other, the
   farther the paler. Each is a ring of silhouette round the whole map */
function range(rnd, { radius, low, high, color, peak }) {
  const n = 220, pos = [], ps = Array.from({ length: 5 }, () => rnd() * 6.283);
  const ridge = (a) => {
    let h = 0.5 + 0.26 * Math.sin(a * 3 + ps[0]) + 0.16 * Math.sin(a * 7 + ps[1]) + 0.10 * Math.abs(Math.sin(a * 13 + ps[2])) + 0.07 * Math.abs(Math.sin(a * 29 + ps[3])) + 0.035 * Math.abs(Math.sin(a * 61 + ps[4]));
    if (peak) { const d = Math.abs(((a - peak + Math.PI * 3) % (Math.PI * 2)) - Math.PI); h = Math.max(h, 2.1 - d * 5.2 - 0.2 * smoothstep(0.1 - d, 0, 0.1)); }     // the burnt mountain, its top gone
    return lerp(low, high, h);
  };
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, b = ((i + 1) / n) * Math.PI * 2, p = (t, y) => [Math.sin(t) * radius, y, -Math.cos(t) * radius];
    pos.push(...p(a, -4), ...p(b, -4), ...p(b, ridge(b)), ...p(a, -4), ...p(b, ridge(b)), ...p(a, ridge(a)));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
}

/* the sky: dusk, laid in from the horizon up in bands with a loaded brush,
   a pale moon, and long clouds */
function sky() {
  const m = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { uMoon: { value: V(-0.42, 0.20, -0.88).normalize() } },
    vertexShader: `varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix*mat4(mat3(viewMatrix))*vec4(position,1.); gl_Position = p.xyww; }`,
    fragmentShader: `precision highp float; varying vec3 vD; uniform vec3 uMoon;
      float h(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
      float n(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x), f.y); }
      float cut(float v, float at){ float w = max(fwidth(v), 1e-5); return smoothstep(-w, w, v-at); }
      vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
      void main(){ vec3 d = normalize(vD); float a = atan(d.x, -d.z);
        vec2 p = vec2(a*3., d.y*9.); float y = d.y + (n(p*vec2(1.,2.)+3.)-.5)*.05 + (n(p*vec2(3.,9.))-.5)*.016;
        vec3 c = lin(vec3(.80,.62,.56));
        c = mix(c, lin(vec3(.72,.56,.60)), cut(y, .055)); c = mix(c, lin(vec3(.60,.50,.61)), cut(y, .12));
        c = mix(c, lin(vec3(.48,.43,.58)), cut(y, .21)); c = mix(c, lin(vec3(.38,.36,.52)), cut(y, .34)); c = mix(c, lin(vec3(.30,.30,.46)), cut(y, .52));
        float r = acos(clamp(dot(d, uMoon),-1.,1.)); c = mix(c, c*1.12, 1.-cut(r, .115)); c = mix(c, lin(vec3(.93,.88,.79)), 1.-cut(r, .062));
        c = mix(c, lin(vec3(.85,.79,.72)), (1.-cut(r,.062))*cut(n(d.xy*46.), .58));
        float cl = n(vec2(a*2.6+1., d.y*15.))*.62 + n(vec2(a*7., d.y*42.))*.38, band = smoothstep(.02,.09,d.y)*smoothstep(.46,.2,d.y);
        // long banks of cloud, lit along their upper edge
        float over = n(vec2(a*2.6+1., (d.y+.012)*15.))*.62 + n(vec2(a*7., (d.y+.012)*42.))*.38, body = cut(cl*band, .50);
        c = mix(c, lin(vec3(.64,.51,.60)), body*.9); c = mix(c, lin(vec3(.91,.76,.67)), body*(1.-cut(over*band, .50))*smoothstep(.40,.30,d.y));
        gl_FragColor = vec4(c, 1.); }`,
  });
  const o = new THREE.Mesh(new THREE.SphereGeometry(20, 32, 20), m);
  o.frustumCulled = false; o.renderOrder = -10;
  return o;
}

export function buildBoard() {
  const board = new THREE.Group(), rnd = seeded(41);
  const paint = { ground: gouache("ground"), wall: gouache("wall"), prop: gouache("prop", { stands: true }), leaf: gouache("prop", { side: THREE.DoubleSide, stands: true, sway: true }), water: gouache("water") };
  const add = (geo, mat, { cast = true, ink = true } = {}) => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = cast; m.receiveShadow = true;
    if (ink) m.layers.enable(INK_LAYER);
    board.add(m);
    return m;
  };
  add(tops(), paint.ground);
  add(walls(), paint.wall);

  const water = add(place(new THREE.PlaneGeometry(MW + FAR * 2, 1), { at: [0, WATER, RIVER - CZ], turn: [-Math.PI / 2, 0, 0] }), paint.water, { cast: false });
  water.renderOrder = -1;

  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = cell(x, y), X = x - CX, Z = y - CZ, stand = (geo, mat, off, size = 1) => { const m = add(geo, mat); m.position.set(X + (rnd() - 0.5) * off, t.h, Z + (rnd() - 0.5) * off); m.rotation.y = rnd() * 6.28; m.scale.setScalar(size); return m; };
    // a unit can stand in a wood, so its trees keep to the back and the sides of the tile
    if (t.tree) for (const [dx, dz, s] of [[-0.30, -0.24, 1.25], [0.27, -0.30, 1.5], [0.36, 0.16, 0.8]]) stand(conifer(rnd, s), paint.prop, 0.06).position.add(V(dx, 0, dz));
    if (t.bush) stand(brush(rnd), paint.leaf, 0.08, 1.1);
    if (t.keep) keep(rnd).forEach((g) => add(g, g.attributes.position.count > 3000 ? paint.prop : gouache("prop", { side: THREE.DoubleSide, stands: true })).position.set(X, t.h, Z));
    if (t.bridge && !(inB(x - 1, y) && cell(x - 1, y).bridge)) { let w = 1; while (inB(x + w, y) && cell(x + w, y).bridge) w++; add(bridge(rnd, w), paint.prop).position.set(X + (w - 1) / 2, 0, Z); }
  }

  /* fallen rock at the foot of the hills, and round the map a scatter of
     rock and trees, thicker with distance, so that it does not end at a line */
  const loose = [], near = new THREE.Group();
  for (const [x, y] of [[3.62, 1.1], [8.42, 2.35], [4.4, 3.45], [7.55, 3.4], [3.6, 0.35], [8.45, 0.7]]) for (let k = 0; k < 3; k++) loose.push(place(rock(rnd, 0.05 + rnd() * 0.07), { at: [x - CX + (rnd() - 0.5) * 0.35, 0.01, y - CZ + (rnd() - 0.5) * 0.35], turn: [0, rnd() * 6, 0] }));
  const kinds = [0, 1, 2].map((i) => conifer(rnd, 1.5 + i * 0.28)), spots = [[], [], []];
  for (let k = 0; k < 900; k++) {
    const a = rnd() * 6.283, r = 1 + 30 * rnd() ** 1.25, w = MW / 2 + r, h = MH / 2 + r, q = Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)));
    const X = (Math.cos(a) / q) * w, Z = (Math.sin(a) / q) * h;
    if (Math.abs(Z - (RIVER - CZ)) < 0.9 || (Z > 0 && r < 7 && Math.abs(X) < 9 && rnd() < 0.8)) continue;     // the camera looks in over this side
    if (Math.sin(X * 0.55 + 1) + Math.sin(Z * 0.6 + X * 0.2) < -0.25 + (r < 3 ? 0.9 : 0)) { if (rnd() < 0.16) loose.push(place(rock(rnd, 0.08 + rnd() * 0.22), { at: [X, 0, Z], turn: [0, rnd() * 6, 0] })); continue; }
    spots[k % 3].push(new THREE.Matrix4().compose(V(X, 0, Z), new THREE.Quaternion().setFromAxisAngle(V(0, 1, 0), rnd() * 6), V(1, 1, 1).multiplyScalar(0.7 + rnd() * 0.6)));
  }
  kinds.forEach((g, i) => { const m = new THREE.InstancedMesh(g, paint.prop, spots[i].length); spots[i].forEach((s, k) => m.setMatrixAt(k, s)); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; m.layers.enable(INK_LAYER); near.add(m); });
  board.add(near);
  add(join(loose), paint.prop);

  const back = new THREE.Group();
  back.add(sky(),
    range(rnd, { radius: 52, low: 2, high: 13, color: 0x9c8b9f, peak: 0.52 }),
    range(rnd, { radius: 46, low: 0.5, high: 7.5, color: 0x857a94 }),
    range(rnd, { radius: 40, low: -0.5, high: 3.6, color: 0x716c83 }));
  back.children.forEach((o) => (o.frustumCulled = false));
  board.add(back);
  return board;
}
