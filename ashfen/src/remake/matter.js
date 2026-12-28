/* what things are made of, and how light comes off it. Physically based: a
   surface is told by how rough it is, whether it is a metal, and how much it
   throws back seen straight on, and the same few lines work out the rest for
   every lamp there is. ink.js, keep.js and view/inked/gouache.js all use it,
   and each then draws what comes out in its own hand, in flat washes with a
   hard edge. So steel, brass, wet stone and velvet differ in where the light
   sits on them, how large it is and what colour, and not in style.

   three.js has all of this too, but asks more of it than the picture shows:
   for each of nine lamps it corrects for light that bounces twice inside a
   rough surface, with two looks into a table. That is left out here, which
   pays for the reflections. */

import * as THREE from "three";

/* rough  0 is a mirror and 1 is chalk
   metal  1 throws light back in its own colour and has no other
   f0     for what is no metal: how much of the light it throws back, seen straight on
   nap    how much light catches in the pile along the edges, as on velvet
   wear   how uneven the polish is */
export const MATTER = {
  steel: { rough: 0.3, metal: 1, wear: 0.35 },
  blade: { rough: 0.2, metal: 1, wear: 0.3 },
  iron: { rough: 0.44, metal: 1, wear: 0.7 },
  rust: { rough: 0.66, metal: 0.6, wear: 0.9 },
  brass: { rough: 0.32, metal: 1, wear: 0.4 },
  glass: { rough: 0.1, f0: 0.08 },
  leather: { rough: 0.44, f0: 0.055, wear: 0.6 },
  suede: { rough: 0.78, nap: 0.4, wear: 0.4 },
  cloth: { rough: 0.9 },
  velvet: { rough: 0.8, nap: 1 },
  silk: { rough: 0.6, f0: 0.035, nap: 0.35, wear: 0.2 },
  mail: { rough: 0.4, metal: 0.8, wear: 1 },
  wood: { rough: 0.46, f0: 0.05, wear: 0.7 },
  paint: { rough: 0.6, f0: 0.045, wear: 0.3 },
  bone: { rough: 0.36, f0: 0.05, wear: 0.5 },
  feather: { rough: 0.55, nap: 0.5 },
  skin: { rough: 0.5, f0: 0.028, wear: 0.3 },
  stone: { rough: 0.46, f0: 0.045 },
  water: { rough: 0.2, f0: 0.025 },
  leaf: { rough: 0.42 },
};

/* what there is to be seen in a polished surface: the night sky, the ground,
   the line between them, and three things that shine. Each of those is a
   soft spot in some direction: xyz is which way, w how small it is, and the
   colour how bright. A rough surface sees the same spot larger and fainter,
   by as much as it is rough, so no picture of the surroundings has to be
   made, kept or looked up. night.js moves them */
export const about = {
  uAir: { value: new THREE.Color(0.05, 0.085, 0.15) },
  uSoil: { value: new THREE.Color(0.022, 0.02, 0.03) },
  uBrink: { value: new THREE.Color(0.16, 0.2, 0.3) },
  uSpots: { value: [new THREE.Vector4(-0.5, 0.45, -0.8, 14), new THREE.Vector4(0.72, 0.2, -0.66, 10), new THREE.Vector4(-0.16, -0.05, -0.98, 7)] },
  uShine: { value: [new THREE.Color(0.55, 0.75, 1.0), new THREE.Color(0.75, 0.13, 0.04), new THREE.Color(1.5, 0.62, 0.17)] },
};
const [, LAVA, CANDLES] = about.uShine.value.map((c) => c.clone());
/* moon: which way it is. lit: how much candlelight there is, 0 to 1. alone:
   for the portraits, where someone stands before a plain wall and there is
   neither a volcano nor a candle to be seen in his armour */
export function surround(moon, lit, alone = false) {
  about.uSpots.value[0].set(moon.x, moon.y, moon.z, 14);
  about.uShine.value[1].copy(LAVA).multiplyScalar(alone ? 0 : 1);
  about.uShine.value[2].copy(CANDLES).multiplyScalar(alone ? 0 : lit);
}

export const SHINE = `
  uniform vec3 uAir, uSoil, uBrink, uShine[3]; uniform vec4 uSpots[3];
  // light off a rough surface: Trowbridge and Reitz for how its facets lie, Smith (as Hammon shortened it) for
  // how they shade each other, Schlick for how much more they throw back at a slant. a is the roughness squared
  vec3 mShine(vec3 l, vec3 v, vec3 n, float nl, float nv, vec3 f0, float a){
    vec3 h = normalize(l + v); float nh = saturate(dot(n, h)), a2 = a*a, d = nh*nh*(a2 - 1.) + 1., f = 1. - saturate(dot(v, h)), f2 = f*f;
    return (f0 + (1. - f0)*f2*f2*f)*(a2/(PI*d*d)*.5/(mix(2.*nl*nv, nl + nv, a) + 1e-4)); }
  // what lies in the direction r, as rough a surface as that sees it
  vec3 mAbout(vec3 r, float a){
    float wide = .05 + a, s = .7/(a*a + .002);
    vec3 c = mix(uSoil, uAir, smoothstep(-wide, wide, r.y)) + uBrink*(.12/(.12 + a))*exp(-r.y*r.y/(.012 + a*a*.5));
    for (int i=0; i<3; i++) { float k = s/(s + uSpots[i].w); c += uShine[i]*k*exp(uSpots[i].w*k*(dot(r, uSpots[i].xyz) - 1.)); }
    return c; }
  // and how much of it comes back, after Karis
  vec3 mGlance(vec3 f0, float rough, float nv){
    vec4 r = rough*vec4(-1., -.0275, -.572, .022) + vec4(1., .0425, 1.04, -.04);
    float k = min(r.x*r.x, exp2(-9.28*nv))*r.x + r.y;
    return f0*(-1.04*k + r.z) + (1.04*k + r.w); }`;

/* for a MeshStandardMaterial of three.js that is to stay smooth, as the
   masonry is: its own way of working out highlights is swapped for the one
   above, and it shows its surroundings. all: how much of them */
export function burnish(m, all = 1) {
  const was = m.onBeforeCompile;
  m.onBeforeCompile = (sh, r) => {
    was.call(m, sh, r);
    Object.assign(sh.uniforms, about, { uAll: { value: all } });
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <lights_physical_pars_fragment>", `
        ${SHINE}
        uniform float uAll;
        struct Matter { vec3 dye, f0; float a, nv; };
        void mDirect(const in IncidentLight lamp, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cc, const in Matter m, inout ReflectedLight sum){
          float nl = saturate(dot(n, lamp.direction)); vec3 e = nl*lamp.color;
          if (e.r <= 0.) return;                 // behind it, in the shade, or too far off, as most of the lamps are for any one spot
          sum.directDiffuse += e*RECIPROCAL_PI*m.dye;
          sum.directSpecular += e*mShine(lamp.direction, v, n, nl, m.nv, m.f0, m.a); }
        void mAmbient(const in vec3 e, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cc, const in Matter m, inout ReflectedLight sum){ sum.indirectDiffuse += e*RECIPROCAL_PI*m.dye; }
        #define RE_Direct mDirect
        #define RE_IndirectDiffuse mAmbient`)
      .replace("#include <lights_physical_fragment>", `
        vec3 mBend = max(abs(dFdx(nonPerturbedNormal)), abs(dFdy(nonPerturbedNormal)));
        float mRough = clamp(roughnessFactor + max(mBend.x, max(mBend.y, mBend.z)), .08, 1.);
        Matter material = Matter(diffuseColor.rgb*(1. - metalnessFactor), mix(vec3(.04), diffuseColor.rgb, metalnessFactor), mRough*mRough, saturate(dot(normal, normalize(vViewPosition))));`)
      .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
        reflectedLight.indirectSpecular += uAll*mAbout(inverseTransformDirection(reflect(-geometryViewDir, normal), viewMatrix), material.a)*mGlance(material.f0, mRough, material.nv);`);
  };
  const key = m.customProgramCacheKey.bind(m);
  m.customProgramCacheKey = () => key() + was.toString() + "burnish";
  return m;
}
