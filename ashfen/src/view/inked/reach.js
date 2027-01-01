/* where somebody can go and whom he can strike, laid over the tiles.

   Each kind of tile, those he can walk over, those he can hit, is one stretch
   of ground, and it is painted as one: a thin wash the grass shows through,
   and a line of brighter paint round the outside of all of it, as a border is
   drawn on a map. Inside it only the corners of the tiles are ticked. It runs
   out from whoever has been picked, so that the eye goes with it.

   All of it is two calls at the most, one for level tiles and one for those on
   a slope. Which sides of a tile the border runs along is worked out here,
   once, when somebody is picked. */

import * as THREE from "three";
import { CX, CZ, MW, MH, lvlH } from "../../core/map.js";
import { TILE } from "./figure.js";
import { wash } from "./gouache.js";
import { DRAPE, drape, flat } from "./relief.js";

const { smoothstep } = THREE.MathUtils;
/* what each kind is painted with: the line and the wash, and how much of the wash there is */
const KINDS = { move: [0x7db0f2, 0x31589c, 0.2], attack: [0xf0785e, 0x96222e, 0.24], heal: [0x9fdc8c, 0x35754c, 0.2], threat: [0xb85a78, 0x6a1c3c, 0.24] };
const ORDER = Object.keys(KINDS), MANY = ORDER.length;
const THREAT = ORDER.indexOf("threat");      // lies under the others, and can be where they are
const MOST = MW * MH * 2;
const LIFT = 0.009;                          // off the ground, in tiles
const RUNS = 0.032;                          // how long it takes from one tile to the next, seconds
const SIDES = [[1, 0], [0, -1], [-1, 0], [0, 1]], NOOKS = [[1, -1], [-1, -1], [-1, 1], [1, 1]];      // east, north, west and south, and the corners after each
const calm = matchMedia("(prefers-reduced-motion: reduce)");

/* how rough the edge is, and the strokes of the brush, as one picture that is laid over the land again and again. To work
   both out in every dot of the screen would take most of the time there is for a dot. How many specks there are across it and down it: */
const ROUGH = [18, 18], STROKES = [16, 72], SHEET = 8, DOTS = 256;      // and how many metres it covers, and how many dots
function grain() {
  const data = new Uint8Array(DOTS * DOTS * 2), soft = (f) => f * f * (3 - 2 * f);
  for (const [k, [w, h]] of [ROUGH, STROKES].entries()) {
    const specks = Float32Array.from({ length: w * h }, (_, i) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); });
    for (let y = 0; y < DOTS; y++) for (let x = 0; x < DOTS; x++) {
      const u = (x / DOTS) * w, v = (y / DOTS) * h, i = Math.floor(u), j = Math.floor(v), a = soft(u - i), at = (n, m) => specks[(m % h) * w + (n % w)];
      const up = at(i, j) + (at(i + 1, j) - at(i, j)) * a, down = at(i, j + 1) + (at(i + 1, j + 1) - at(i, j + 1)) * a;
      const much = up + (down - up) * soft(v - j);
      data[(y * DOTS + x) * 2 + k] = 255 * (k ? 0.78 + 0.22 * smoothstep(much, 0.35, 0.5) : much);
    }
  }
  const t = new THREE.DataTexture(data, DOTS, DOTS, THREE.RGFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

/* cut: into how many pieces a tile is cut each way, to lie on what is under it */
function tiles(material, cut) {
  const g = new THREE.InstancedBufferGeometry(), one = new THREE.PlaneGeometry(0.99, 0.99, cut, cut).rotateX(-Math.PI / 2);
  g.setIndex(one.index); g.setAttribute("position", one.attributes.position); g.setAttribute("uv", one.attributes.uv);
  const own = (name, Kind, size, normalized) => { const a = new THREE.InstancedBufferAttribute(new Kind(MOST * size), size, normalized); g.setAttribute(name, a); return a; };
  const place = own("aPlace", Float32Array, 4), side = own("aSide", Uint8Array, 4, true), nook = own("aNook", Uint8Array, 4, true), far = own("aFar", Float32Array, 1);
  g.instanceCount = 1;
  const mesh = new THREE.Mesh(g, material);
  mesh.frustumCulled = false; mesh.visible = false; mesh.renderOrder = 0.5;      // over the ground, under the marks
  return { mesh, place, side, nook, far, n: 0 };
}

export function createReach() {
  const since = { value: 9 }, tones = (i) => ({ value: ORDER.map((k) => new THREE.Color(KINDS[k][i])) });
  const material = drape(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uGrain: { value: grain() }, uSince: since, uLand: wash.uLand, uLine: tones(0), uWash: tones(1), uMuch: { value: ORDER.map((k) => KINDS[k][2]) } },
    vertexShader: `${DRAPE} attribute vec4 aPlace, aSide, aNook; attribute float aFar; uniform float uSince, uMuch[${MANY}]; uniform vec3 uLine[${MANY}], uWash[${MANY}];
      varying vec4 vAt; flat varying vec4 vSide, vNook, vLine, vWash; flat varying float vThere;
      void main(){ int kind = int(aPlace.w + .5); float late = uSince - aFar*${RUNS.toFixed(3)};
        vec4 c = modelMatrix*vec4(aPlace.xyz, 1.), w = modelMatrix*vec4(aPlace.xyz + position, 1.);
        vAt = vec4(uv, w.xz/${SHEET.toFixed(1)}); vSide = aSide; vNook = aNook; vThere = smoothstep(0., .09, late);
        vLine = vec4(uLine[kind], uMuch[kind]); vWash = vec4(uWash[kind], exp(-max(late, 0.)*6.));
        w.y += (gLie(w.xz) - gLie(c.xz))*${TILE.toFixed(2)}; gl_Position = late < 0. ? vec4(2., 2., 2., 1.) : projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; varying vec4 vAt; flat varying vec4 vSide, vNook, vLine, vWash; flat varying float vThere;
      uniform sampler2D uGrain;
      void main(){
        // of its four corners only the nearest matters. e: how far to either side there, ends: whether it ends at them, and nook: whether only the tile across the corner is another
        vec2 b = vAt.xy, e = min(b, 1. - b); bool east = b.x > .5, north = b.y > .5;
        vec2 ends = vec2(east ? vSide.x : vSide.z, north ? vSide.y : vSide.w); float nook = north ? (east ? vNook.x : vNook.y) : (east ? vNook.w : vNook.z);
        float far = max(e.x, e.y), d = ends.x + ends.y < .5 ? (nook > .5 ? far : .5) : ends.x*ends.y > .5 && far < .2 ? .2 - length(.2 - e) : min(ends.x > .5 ? e.x : .5, ends.y > .5 ? e.y : .5);
        vec2 grain = texture2D(uGrain, vAt.zw).rg; float rough = grain.r;
        d += (rough - .5)*.035;
        float dot1 = 1./max(fwidth(d)*1.5, 1e-4), in1 = clamp((d - .035)*dot1 + .5, 0., 1.), line = in1*clamp((.1 - .02*rough - d)*dot1 + .5, 0., 1.);
        // the corners of the tiles in it, ticked
        float tick = clamp((.014 - min(e.x, e.y))*dot1 + 1., 0., 1.)*clamp(4. - far*25., 0., 1.)*in1;
        float edge = 1. - min(max(d - .09, 0.)*2.4, 1.);
        float under = in1*vLine.a*grain.g*(.7 + 1.3*edge*edge + 1.2*vWash.a);
        gl_FragColor = vec4(mix(vWash.rgb, vLine.rgb, min(line + tick*.55 + vWash.a*.35, 1.)), max(min(under, .8), max(line*.95, tick*.45))*vThere); }`,
  }));
  const level = tiles(material, 1), sloping = tiles(material, 24), mesh = new THREE.Group();      // as many pieces as DRAPE has dots to a tile
  mesh.add(level.mesh, sloping.mesh);
  const lies = new Map();      // whether a tile is level
  const what = new Int8Array(MW * MH), risky = new Uint8Array(MW * MH);
  let last = "";
  const inside = (x, y) => x >= 0 && y >= 0 && x < MW && y < MH;
  const clear = () => { what.fill(-1); risky.fill(0); level.mesh.visible = sloping.mesh.visible = false; };
  clear();

  return {
    mesh,
    /* nothing is laid anywhere */
    clear,
    /* kind: one of KINDS */
    put(x, y, kind) { const k = ORDER.indexOf(kind), i = y * MW + x; if (k === THREAT) risky[i] = 1; else what[i] = k; },
    /* all of it has been put, and shows. from: whoever it runs out from, or null, and name: what is shown, so that it does not start again if that is still the same */
    spread(from, name) {
      level.n = sloping.n = 0;
      const lay = (x, y, kind, same) => {
        const key = y * MW + x;
        if (!lies.has(key)) lies.set(key, flat(x, y));
        const t = lies.get(key) ? level : sloping, i = t.n++, ends = ([dx, dy]) => (inside(x + dx, y + dy) && same(key + dy * MW + dx) ? 0 : 255);
        t.place.setXYZW(i, x - CX, lvlH(x, y) + LIFT, y - CZ, kind);
        t.side.array.set(SIDES.map(ends), i * 4); t.nook.array.set(NOOKS.map(ends), i * 4);
        t.far.setX(i, from ? Math.abs(x - from.x) + Math.abs(y - from.y) : 0);
      };
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (risky[y * MW + x]) lay(x, y, THREAT, (i) => risky[i]);
      for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const k = what[y * MW + x]; if (k >= 0) lay(x, y, k, (i) => what[i] === k); }
      for (const t of [level, sloping]) { t.mesh.visible = t.n > 0; t.mesh.geometry.instanceCount = Math.max(t.n, 1); for (const a of [t.place, t.side, t.nook, t.far]) a.needsUpdate = true; }
      if (name !== last) since.value = calm.matches ? 9 : 0;
      last = name;
    },
    step(dt) { since.value = Math.min(9, since.value + dt); },
  };
}
