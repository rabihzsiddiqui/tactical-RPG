/* how a beaten unit leaves the board: he falls to ash where he lies, and
   the wind takes it.

   A front runs over him from the side the wind blows to, ragged, eating
   in through the plate and cloth. Ahead of it everything chars, along it
   is a thin line of embers, and behind it there is nothing. ashLeft() says
   how long any point in the world still has. Everything that draws him
   asks it: his paint, his shadow, and paint.js for his lines, so they all
   go together. The flakes ask as well, each for the spot on him it comes
   from, and that is when it flies.

   It works on any figure in ink, and only one falls at a time.

   The same second way of drawing him is also what someone fades with who
   stands between the camera and a fight: see fade(). */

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

/* uFaint: how much is left of whoever is fading, 1 when nobody is. They all go together. Rather than being mixed with what is behind him, which would
   mean painting that first and him in layers, he is painted with holes in him, one dot after another out of each four by four, and paper.js spreads
   those sixteen out again. So he costs no more than he did. veiled(): whether a dot is a hole. Needs uFaint */
export const faintU = { uFaint: { value: 1 } };
export const VEILED = `
  float veil2(vec2 a){ a = floor(a); return fract(a.x*.5 + a.y*a.y*.75); }
  bool veiled(vec2 p){ return veil2(p*.5)*.25 + veil2(p) + .03 > uFaint; }`;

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
    Object.assign(sh.uniforms, ashU, m.userData.faint ?? faintU);
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\n varying vec3 vAsh;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n vAsh = (modelMatrix*vec4(transformed, 1.)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", `#include <common>\n varying vec3 vAsh; uniform float uFaint; ${ASH} ${VEILED}`)
      .replace("#include <clipping_planes_fragment>", "#include <clipping_planes_fragment>\n float ashNow = 1.; if (uFaint < 1.) { if (veiled(gl_FragCoord.xy)) discard; } else { ashNow = ashLeft(vAsh); if (ashNow < 0.) discard; }")
      .replace("#include <opaque_fragment>", `
        outgoingLight = mix(outgoingLight, outgoingLight*.14 + vec3(.012,.009,.010), smoothstep(${CHAR.toFixed(2)}, .05, ashNow));
        outgoingLight = mix(outgoingLight, vec3(1.,.20,.03), smoothstep(.026, .010, ashNow));
        #include <opaque_fragment>`);
  };
}
/* and his shadow. three.js makes a shader for each sort of mesh, and one material that served them all would need another one whenever the first of
   them is of another sort. So each sort has its own, and all of them are made while the game loads */
const shades = {}, shadeOf = (mesh, faint) => {
  const { side, shadowSide, alphaTest, map } = mesh.material, sort = [!!mesh.isSkinnedMesh, shadowSide ?? side, alphaTest > 0, !!map, faint === faintU];
  if (!shades[sort]) { const m = (shades[sort] = new THREE.MeshDepthMaterial()); m.defines = { ASH: 1 }; m.userData.faint = faint; kindle(m); }
  return shades[sort];
};
/* that of someone who fades has holes in it as well. The land is painted in the shade or in the light, and turns from one to the other
   when about a third of the moon comes through, so all that can be seen of it happens in a small part of the way: SHADE */
const SHADE = [0.44, 0.85], wane = { uFaint: { value: 1 } };

const meshes = (fighter) => { const out = []; fighter.group.traverseVisible((o) => { if (o.isMesh && !o.userData.bundle) out.push(o); }); return out; };

/* sets him alight, or puts him back as he was. Only what there is to be seen of him, the dark behind Garrick's visor too, on which no light falls:
   every paint that burns is one more program to be made. faint: how much is left of his shadow meanwhile */
const alit = new WeakSet();
function alight(fighter, on, faint = faintU) {
  const paints = new Set(on ? [] : fighter.mats);
  if (on) fighter.group.traverseVisible((o) => { if (o.isMesh && o.layers.mask) paints.add(o.material); });
  fighter.group.traverse((o) => { if (o.isMesh) { if (!on) paints.add(o.material); o.customDepthMaterial = on ? shadeOf(o, faint) : undefined; } });
  if (on) alit.add(fighter); else alit.delete(fighter);
  for (const m of paints) {
    if (on === !!m.defines?.ASH) continue;
    kindle(m);
    if (on) (m.defines ??= {}).ASH = 1; else delete m.defines.ASH;
    m.needsUpdate = true;
  }
}
export const mend = (fighter) => alight(fighter, false);

/* these fighters fade, and so much is left of them: from 1, all, to 0, nothing */
export function fade(fighters, left) {
  const on = left < 1;
  faintU.uFaint.value = left > 0 && fighters.length ? left : 1;      // once they are gone nothing in the picture fades
  wane.uFaint.value = on ? THREE.MathUtils.lerp(...SHADE, left) : 1;
  for (const f of fighters) { if (on !== alit.has(f)) alight(f, on, wane); f.group.visible = left > 0; }      // in this order: whoever is hidden has nothing to be seen
}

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
    /* for a new battle: nobody burns, and no flake is in the air */
    clear() { who = done = null; set(0); flakes.visible = false; },
    /* one of them half gone, for look.js to draw where nobody sees it, and back again */
    show(fighters, on) { for (const f of fighters) { if (on) crumble(f); alight(f, on); } set(on ? EAT / 2 : 0); flakes.visible = on; },
  };
}
