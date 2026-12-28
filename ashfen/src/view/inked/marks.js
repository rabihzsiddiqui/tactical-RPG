/* the marks round those who can still act, and round whoever is picked: the
   corners of his tile, struck on the ground with a loaded brush, a light tone
   beside a deep one and an ink line round both.

   One mesh, one call, for all of them. A corner is a strip of paint that is
   nowhere wider than it is seen, and its shape is all in its points. They beat
   together: the beat is one number, worked out here once a frame, and nobody
   has one of his own. */

import * as THREE from "three";
import { TILE } from "./figure.js";
import { wash } from "./gouache.js";
import { DRAPE, drape } from "./relief.js";

const RATE = 4.5;                          // of the beat, in radians a second: once in 1.4 s
const OUT = 0.42, LONG = 0.25;             // how far from the middle of the tile they lie, and how far each reaches along its sides. In tiles
const WIDE = 0.075, THIN = 0.004;          // how wide the brush is in the middle of a stroke and at its ends
const KINK = 0.07;                         // how far the corner itself is drawn in
const FINE = 14;                           // joints in one. So few that it comes out jagged, like a flash of lightning, and that is how it should be
const INK = 0.014, DEEP = 0.12;            // how wide the ink line is, in tiles, and how much more than half of the rest is the deep tone
const PICKED = 1.05;                       // how much larger the mark of whoever is picked is
const { sin, abs, hypot, PI, min, max } = Math;

/* where the brush is in the corner to the south-east, s from 0 to 1: in along the one side, and out again along the other */
function corner(s) {
  const k = s * 2 - 1, back = OUT - LONG * abs(k) ** 1.25, kink = KINK * max(0, 1 - abs(k) * 2.5);
  return [(k < 0 ? back : OUT) - kink, (k > 0 ? back : OUT) - kink];
}

function corners() {
  const at = [], how = [], idx = [];
  for (const [c, d] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
    const first = at.length / 3;
    for (let i = 0; i <= FINE; i++) {
      const s = i / FINE, [x, y] = corner(s), a = corner(max(0, s - 0.01)), b = corner(min(1, s + 0.01));
      const l = hypot(b[0] - a[0], b[1] - a[1]), dx = (b[0] - a[0]) / l, dy = (b[1] - a[1]) / l, wide = THIN + (WIDE - THIN) * sin(PI * s) ** 0.9;
      for (const side of [-1, 1]) { const X = x - dy * side * wide / 2, Y = y + dx * side * wide / 2; at.push(X * c - Y * d, 0, X * d + Y * c); how.push(side, wide); }
      if (i) { const j = first + i * 2; idx.push(j - 2, j - 1, j, j, j - 1, j + 1); }
    }
  }
  return { at, how, idx };
}

/* most: how many can be in sight at once */
export function createMarks(most) {
  const g = new THREE.InstancedBufferGeometry(), { at, how, idx } = corners();
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  g.setAttribute("aHow", new THREE.Float32BufferAttribute(how, 2));        // which edge this is, -1 or 1, and how wide it is here
  g.setIndex(idx);
  const place = new THREE.InstancedBufferAttribute(new Float32Array(most * 4), 4);      // where the middle of it is, and its size, less than nothing for whoever is picked
  g.setAttribute("aPlace", place);
  g.instanceCount = 1;
  const beat = { value: 0 }, blue = [0x8ab6ee, 0x2a59b8], gold = [0xecd08a, 0xa8722c], tones = (i) => ({ value: [blue, gold].map((c) => new THREE.Color(c[i])) });
  const mesh = new THREE.Mesh(g, drape(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
    uniforms: { uLand: wash.uLand, uBeat: beat, uLit: tones(0), uDeep: tones(1) },
    vertexShader: `${DRAPE} attribute vec2 aHow; attribute vec4 aPlace; uniform float uBeat; uniform vec3 uLit[2], uDeep[2]; varying vec2 vHow; varying vec3 vLit, vDeep;
      void main(){ vHow = aHow; bool picked = aPlace.w < 0.; float glow = .9 + .22*uBeat;
        vLit = (picked ? uLit[1] : uLit[0])*glow; vDeep = (picked ? uDeep[1] : uDeep[0])*glow;
        vec4 c = modelMatrix*vec4(aPlace.xyz, 1.), w = modelMatrix*vec4(aPlace.xyz + position*abs(aPlace.w)*(1. + .05*uBeat), 1.);
        w.y += (gLie(w.xz) - gLie(c.xz))*${TILE.toFixed(2)}; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `precision highp float; varying vec2 vHow; varying vec3 vLit, vDeep;
      void main(){ float in1 = (1. - abs(vHow.x))*vHow.y*.5, dot1 = max(fwidth(in1), 1e-5);      // how far it is to the edge, and how large a dot of the screen is
        float paint = smoothstep(${INK} - dot1*.5, ${INK} + dot1*.5, in1), lit = smoothstep(-dot1, dot1, (vHow.x - ${DEEP})*vHow.y*.5);
        gl_FragColor = vec4(mix(vec3(.010,.006,.014), mix(vDeep, vLit, lit), paint), smoothstep(0., dot1, in1)*mix(.85, .96, paint)); }`,
  })));
  mesh.frustumCulled = false; mesh.visible = false;
  mesh.renderOrder = 1;                    // over the washes on the tiles

  const marks = [];
  return {
    mesh,
    /* a new one, to be put somewhere and shown or hidden like any other object. picked: in gold, for the one whose turn it is */
    mark(picked = false) { const m = { position: new THREE.Vector3(), visible: false, size: picked ? -PICKED : 1 }; marks.push(m); return m; },
    /* before a frame of the map */
    draw(time) {
      let n = 0, news = false;
      const now = place.array, put = (i, v) => { if (now[i] !== Math.fround(v)) { now[i] = v; news = true; } };
      for (const { visible, position: p, size } of marks) if (visible && n < most) { const i = n++ * 4; put(i, p.x); put(i + 1, p.y); put(i + 2, p.z); put(i + 3, size); }
      if (news) place.needsUpdate = true;
      mesh.visible = n > 0; g.instanceCount = max(n, 1);
      beat.value = sin(time * RATE);
    },
  };
}
