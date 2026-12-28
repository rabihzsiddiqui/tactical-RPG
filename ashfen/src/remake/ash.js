/* how a beaten unit leaves the board: he falls to ash where he lies, and
   the wind takes it.

   A front runs over him from the side the wind blows to, ragged, eating
   in through the plate and cloth. Ahead of it everything chars, along it
   is a thin line of embers, and behind it there is nothing. ashLeft() says
   how long any point in the world still has. Everything that draws him
   asks it: his paint, his shadow, and paint.js for his lines, so they all
   go together. The flakes ask as well, each for the spot on him it comes
   from, and that is when it flies.

   It works on any figure in ink, and only one falls at a time. */

import * as THREE from "three";
import { SOFT } from "./fx.js";
import { WIND } from "./wind.js";

const EAT = 0.95, LAST = 2.6, DONE = 1.35;       // seconds until the front is over him, until the last flake is out, and until the game goes on
const CHAR = 0.18;                               // how far ahead of the front he starts to char, as a part of the whole way
const FLAKES = 900, POOL = 1800;

/* uAsh: how far the front has come, from -CHAR to 1. uAshWay: the line it
   goes along, over the ground: which way, where he begins and one over how
   long he is */
export const ashU = { uAsh: { value: -CHAR }, uAshWay: { value: new THREE.Vector4(1, 0, 0, 1) } };

export const ASH = `
  uniform float uAsh; uniform vec4 uAshWay;
  float ashHash(vec3 p){ p = fract(p*vec3(.1031, .1030, .0973)*3.7); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y)*p.z); }
  float ashNoise(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
    return mix(mix(mix(ashHash(i), ashHash(i+vec3(1,0,0)), f.x), mix(ashHash(i+vec3(0,1,0)), ashHash(i+vec3(1,1,0)), f.x), f.y),
               mix(mix(ashHash(i+vec3(0,0,1)), ashHash(i+vec3(1,0,1)), f.x), mix(ashHash(i+vec3(0,1,1)), ashHash(i+vec3(1,1,1)), f.x), f.y), f.z); }
  // when a point's turn comes, from 0 to 1
  float ashTurn(vec3 p){
    float rag = smoothstep(.22, .78, ashNoise(p*5.5)*.62 + ashNoise(p*14. + 7.)*.38);
    return clamp((dot(p.xz, uAshWay.xy) - uAshWay.z)*uAshWay.w, 0., 1.)*.66 + rag*.34; }
  float ashLeft(vec3 p){ return ashTurn(p) - uAsh; }`;

/* gives a material a second way to be drawn, for while he burns. It is a
   program of its own, so nobody else pays for it */
function kindle(m) {
  if (m.userData.kindled) return;
  m.userData.kindled = true;
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    if (!m.defines?.ASH) return;
    Object.assign(sh.uniforms, ashU);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n varying vec3 vAsh;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n vAsh = (modelMatrix*vec4(transformed, 1.)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n varying vec3 vAsh; ${ASH}`)
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n float ashNow = ashLeft(vAsh); if (ashNow < 0.) discard;")
      .replace("#include <opaque_fragment>", `
        outgoingLight = mix(outgoingLight, outgoingLight*.14 + vec3(.012,.009,.010), smoothstep(${CHAR.toFixed(2)}, .05, ashNow));
        outgoingLight = mix(outgoingLight, vec3(1.,.20,.03), smoothstep(.026, .010, ashNow));
        #include <opaque_fragment>`);
  };
}
const shade = new THREE.MeshDepthMaterial();      // and his shadow
shade.defines = { ASH: 1 };
kindle(shade);

const meshes = (fighter) => { const out = []; fighter.group.traverseVisible((o) => { if (o.isMesh && !o.userData.bundle) out.push(o); }); return out; };

/* sets him alight, or puts him back as he was. Only what there is to be seen of him: every paint that burns is one more program to be made */
function alight(fighter, on) {
  const seen = new Set();
  if (on) fighter.group.traverseVisible((o) => { if (o.isMesh && o.layers.mask) seen.add(o.material); });
  for (const m of fighter.mats) {
    if (on === !!m.defines.ASH || (on && !seen.has(m))) continue;
    kindle(m);
    if (on) m.defines.ASH = 1; else delete m.defines.ASH;
    m.needsUpdate = true;
  }
  fighter.group.traverse((o) => { if (o.isMesh) o.customDepthMaterial = on ? shade : undefined; });
}
export const mend = (fighter) => alight(fighter, false);

/* depth: what fx.js reads to go behind things */
export function createAsh(depth) {
  const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1), from = new Float32Array(FLAKES * 3), seed = new Float32Array(FLAKES * 4);
  g.index = p.index; g.setAttribute("position", p.attributes.position); g.setAttribute("uv", p.attributes.uv);
  g.setAttribute("aFrom", new THREE.InstancedBufferAttribute(from, 3)); g.setAttribute("aSeed", new THREE.InstancedBufferAttribute(seed, 4));
  const now = { value: 0 };
  const flakes = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthTest: false, depthWrite: false, uniforms: { ...depth, ...ashU, uNow: now, uWind: { value: WIND } },
    /* a flake lies where it is until its turn, lifts, and is carried off, tumbling, smaller and smaller */
    vertexShader: `attribute vec3 aFrom; attribute vec4 aSeed; uniform float uNow; uniform vec3 uWind; varying vec2 vUv; varying float vZ, vK; varying vec3 vSeed; uniform vec2 uRes; ${ASH}
      void main(){ vUv = uv; vSeed = aSeed.xyz;
        float age = uNow - (ashTurn(aFrom) + ${CHAR.toFixed(2)})*${(EAT / (1 + CHAR)).toFixed(4)}, k = age/mix(.6, 1.6, aSeed.x); vK = k;
        float off = age - (1. - exp(-7.*age))/7., a = age*mix(3., 9., aSeed.y) + aSeed.z*6.3;       // the wind takes a moment to get hold of it
        vec3 p = aFrom + uWind*off*mix(1.2, 3.4, aSeed.w) + vec3(0., off*mix(.4, 1.7, aSeed.z), 0.)
          + vec3(sin(age*4.1 + aSeed.y*19.), sin(age*5.3 + aSeed.z*23.)*.6, cos(age*3.7 + aSeed.w*17.))*.14*min(age, 1.);
        float size = mix(.030, .092, aSeed.y*aSeed.y)*(1. - k*k*.6);
        vec2 q = position.xy*vec2(1., .35 + .65*abs(sin(a*1.3))); q = mat2(cos(a), sin(a), -sin(a), cos(a))*q;
        vec4 mv = viewMatrix*vec4(p, 1.); vZ = -mv.z - .12;
        mv.xy += q*max(size, 2.*(1.4 + 1.6*aSeed.y)*-mv.z/(projectionMatrix[1][1]*uRes.y));      // from far up they are still a few dots each
        gl_Position = k < 0. || k > 1. ? vec4(2.,2.,2.,1.) : projectionMatrix*mv; }`,
    // cut out of paper: a few torn corners, one flat grey, and some that still glow
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vK; varying vec3 vSeed; ${SOFT}
      void main(){ vec2 p = vUv - .5; float a = atan(p.y, p.x), r = .36 + .10*sin(a*3. + vSeed.x*40.) + .05*sin(a*5. + vSeed.z*70.);
        float d = r - length(p), w = max(fwidth(d), 1e-4);
        float glows = step(.86, fract(vSeed.x*7.3));
        vec3 c = mix(vec3(.022,.018,.022), vec3(.17,.165,.19), step(.45, vSeed.z)*(.35 + .65*vSeed.y)*(1. - glows));
        c = mix(c, vec3(1.5,.27,.03), glows*smoothstep(.7, .2, vK));
        gl_FragColor = vec4(c, smoothstep(-w, w, d)*smoothstep(1., .7, vK)*clear(.05)); }`,
  }));
  flakes.frustumCulled = flakes.visible = false;

  /* where the flakes come off him, spread evenly over all of him, and how far he reaches along the wind */
  const at = [0, 1, 2].map(() => new THREE.Vector3()), side = new THREE.Vector3(), up = new THREE.Vector3();
  const crumble = (fighter) => {
    const parts = [], pool = [];
    let all = 0, area = 0, low = Infinity, high = -Infinity;
    for (const o of meshes(fighter)) { const n = o.geometry.index ? o.geometry.index.count : 0; if (n) parts.push([o, all += n / 3]); }
    for (let i = 0; i < POOL; i++) {
      const pick = Math.floor((i + Math.random()) / POOL * all), [o, end] = parts.find((q) => pick < q[1]), { index } = o.geometry, first = index.count / 3 - (end - pick);
      at.forEach((v, c) => o.getVertexPosition(index.getX(first * 3 + c), v).applyMatrix4(o.matrixWorld));
      for (const v of at) { const s = -v.dot(WIND); low = Math.min(low, s); high = Math.max(high, s); }
      const size = side.subVectors(at[1], at[0]).cross(up.subVectors(at[2], at[0])).length();
      pool.push([area += size, at[0].clone().add(at[1]).add(at[2]).divideScalar(3)]);
    }
    let i = 0;
    for (let n = 0; n < FLAKES; n++) {
      const want = (n + Math.random()) / FLAKES * area;
      while (i < POOL - 1 && pool[i][0] < want) i++;
      pool[i][1].toArray(from, n * 3);
      for (let c = 0; c < 4; c++) seed[n * 4 + c] = Math.random();
    }
    g.attributes.aFrom.needsUpdate = g.attributes.aSeed.needsUpdate = true;
    ashU.uAshWay.value.set(-WIND.x, -WIND.z, low, 1 / Math.max(0.1, high - low));
  };

  let who = null, done = null;
  const set = (t) => { now.value = t; ashU.uAsh.value = -CHAR + (1 + CHAR) * Math.min(1, t / EAT); };
  return {
    flakes,
    /* begins. The answer comes when nothing is left of him, though a few flakes are still in the air */
    take(fighter) {
      crumble(fighter); alight(fighter, true); set(0);
      who = fighter; flakes.visible = true;
      return new Promise((r) => { done = r; });
    },
    step(dt) {
      if (!flakes.visible || dt <= 0) return;
      set(now.value + dt);
      if (who && now.value >= EAT) { who.group.visible = false; mend(who); who = null; }
      if (done && now.value >= DONE) { done(); done = null; }
      if (now.value >= LAST) flakes.visible = false;
    },
    /* one of them half gone, for look.js to draw where nobody sees it, and back again */
    show(fighters, on) { for (const f of fighters) { if (on) crumble(f); alight(f, on); } set(on ? EAT / 2 : 0); flakes.visible = on; },
  };
}
