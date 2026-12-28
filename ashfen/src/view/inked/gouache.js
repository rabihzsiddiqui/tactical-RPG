/* the paint the board is made of: flat, chalky, opaque. It is night, so a
   surface has one colour in the shade and one under the moon, with a hard
   edge between them, and round a flame a few rings of amber, cut as hard.
   Inside any of those the brush leaves dabs a shade darker or lighter.

   It rides on MeshLambertMaterial for the lights and the shadow maps, and
   throws the smooth result away: all it keeps is whether the moon arrived
   and how much of the fire did. A cold light is the moon and a warm one is
   fire, which is how it tells them apart. A pale one is there for the
   figures only, see night.js, and is passed over. So is the lamp beside the
   camera, as far as there are no candles about that it could be the light of.

   kinds:  prop    the mesh's own vertex colours
           wall    the same, with strata
           ground  painted per tile from a map of the level
           water   the river
   Most of it is chalk. Water, paved stone and leaves are not, and take the
   moon and the sky on them as matter.js says that they would, in flat
   patches: see WASH_SHINE. Weathered planks were tried, and went blue.

   Positions are in tiles, however large the land lies at the moment: see
   land in figure.js. */

import * as THREE from "three";
import { MW, MH, CX, CZ, cell, inB } from "../../core/map.js";
import { DABS, dabs } from "./dabs.js";
import { TILE as METRES, land } from "./figure.js";
import { inkShared } from "../../remake/ink.js";
import { WINDY, air } from "../../remake/wind.js";
import { MATTER, SHINE, about } from "../../remake/matter.js";

/* muted jewel tones over chalk, as they should look on the screen */
export const INKS = {
  shade: 0x2f3650,         // what the shade multiplies a colour by: plum blue, never grey
  moon: 0x5f7499,          // and the moonlight
  ember: 0xffb35c,         // and firelight
  haze: 0x141a2c,          // distance
  grass: [0x71836a, 0x596c5a, 0x8f9c7b],      // a colour, its darker dab, its lighter one
  burnt: [0x7d6b6c, 0x65575f, 0x9a8482],      // north of the river, under the volcano
  path: [0xb3a18a, 0x958470, 0xcdbd9f],
  wood: [0x526460, 0x435350, 0x6b7c6d],
  hill: [0x858876, 0x6d7164, 0xa3a48c],
  stone: [0x8d8697, 0x756f84, 0xaaa3b0],
  flags: [0xa39ca9, 0x8a8396, 0xc0b8c0],
  water: [0x3f5f70, 0x2d4859, 0x5b7f8c],
  foam: 0xc9d2d2,
};

const KIND = { prop: 0, wall: 1, ground: 2, water: 3 };
const TILES = ["grass", "burnt", "path", "wood", "hill", "stone", "flags"];
const lin = (hex) => new THREE.Color(hex);
const LAMP = "getSpotLightInfo( spotLight, geometryPosition, directLight );";      // where three.js has worked out what comes from the lamp

/* shared by all of them, and moved by look.js */
export const wash = {
  uShade: { value: lin(INKS.shade) },
  uMoonlit: { value: lin(INKS.moon) },
  uEmber: { value: lin(INKS.ember) },
  uHaze: { value: lin(INKS.haze) },
  uClose: { value: 0 },    // 0 over the map, 1 in the 1 to 1 scene
  uGlow: { value: 1 },     // how much of the lamp the ground takes for candlelight, see glow in night.js
  uGone: { value: new THREE.Vector3(0, 0, 1) },    // what stands farther along the ground than z, going the way of (x, y), is left out: the camera's side of a fight. In metres
  uDoused: { value: 0 },   // how much of the firelight is gone from there, where whatever burns has been left out as well: see clearing.js
  uTime: air.uTime,
  uLand: { value: land.lay(new THREE.Vector4()) },
};

/* which paint a tile takes, the country round the map included */
export function paintOf(x, y) {
  const t = inB(x, y) ? cell(x, y) : { h: 0 };
  return t.keep ? "flags" : t.h >= 0.6 ? "stone" : t.h > 0 ? "hill" : t.tree ? "wood" : t.name === "Path" ? "path" : y < 4 ? "burnt" : "grass";
}
/* the same for the shaders, one texel a tile */
function tileMap() {
  const data = new Uint8Array(MW * MH);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) data[y * MW + x] = TILES.indexOf(paintOf(x, y)) * 30;
  const tex = new THREE.DataTexture(data, MW, MH, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.NearestFilter;
  tex.needsUpdate = true;
  return tex;
}
let tiles = null;

/* how far each point of the river is from its bank, over the whole map */
function shore() {
  const R = 8, W = MW * R, H = MH * R, data = new Uint8Array(W * H);
  const dry = (x, y) => (inB(x, y) ? !cell(x, y).water : y !== 4);
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const tx = (i + 0.5) / R - 0.5, ty = (j + 0.5) / R - 0.5;
    let best = 1;
    for (let y = Math.round(ty) - 1; y <= Math.round(ty) + 1; y++) for (let x = Math.round(tx) - 1; x <= Math.round(tx) + 1; x++) {
      if (dry(x, y)) best = Math.min(best, Math.hypot(Math.max(Math.abs(tx - x) - 0.5, 0), Math.max(Math.abs(ty - y) - 0.5, 0)));
    }
    data[j * W + i] = best * 255;
  }
  const tex = new THREE.DataTexture(data, W, H, THREE.RedFormat);
  tex.minFilter = tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

export const BRUSH = `
  float gHash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float gNoise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(gHash(i),gHash(i+vec2(1,0)),f.x), mix(gHash(i+vec2(0,1)),gHash(i+vec2(1,1)),f.x), f.y); }
  float gFbm(vec2 p){ return gNoise(p)*.58 + gNoise(p*2.13+7.1)*.28 + gNoise(p*4.41+3.7)*.14; }
  // a cut with a paper edge: hard, but no harder than a pixel
  float gCut(float v, float at){ float w = max(fwidth(v), 1e-5); return smoothstep(-w, w, v-at); }`;

/* the moon and the sky on what is not chalk: water, stone, leaves */
const GLOSS = `
  #ifdef WASH_SHINE
    uniform vec3 uMoonDir; uniform vec2 uMatter;
    ${SHINE}
    // the moon and the sky on a surface that lies this way, in three flat patches
    vec3 gShine(vec3 n, float rough, float rag){
      vec3 v = inverseTransformDirection(normalize(vViewPosition), viewMatrix); float nv = saturate(dot(n, v)), a = rough*rough;
      vec3 s = gMoon*mShine(uMoonDir, v, n, 1., nv, vec3(uMatter.y), a) + mAbout(reflect(-v, n), a)*mGlance(vec3(uMatter.y), rough, nv);
      float most = max(s.r, max(s.g, s.b)), u = most*(1. + rag);
      return s*((.045*smoothstep(.030, .036, u) + .07*smoothstep(.10, .115, u) + .40*smoothstep(.6, .66, u))/max(most, 1e-4)); }
  #endif`;

/* the shadow of what stirs in the wind stirs with it. Every mesh in paint made with `sway` wants this for its customDepthMaterial */
export const swept = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide });
swept.onBeforeCompile = (sh) => {
  sh.uniforms.uTime = air.uTime;
  sh.vertexShader = sh.vertexShader.replace("#include <common>", `#include <common>
    attribute vec4 stir; uniform float uTime; ${WINDY}`).replace("#include <begin_vertex>", "#include <begin_vertex>\n transformed = swayed(transformed, stir, uTime);");
};

/* stands: it steps aside when it is between the camera and a fight. whole: all of it at once, see whole in shapes.js.
   sway: it stirs in the wind, as rooted in shapes.js has written on it. leaf: it is as smooth as a leaf */
export function gouache(kind = "prop", o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: kind === "prop" || kind === "wall", side: o.side ?? THREE.FrontSide, flatShading: o.flat ?? false });
  m.defines = { ...m.defines, WASH_KIND: KIND[kind], ...(o.stands ? { WASH_STANDS: 1 } : {}), ...(o.whole ? { WASH_WHOLE: 1 } : {}), ...(o.open ? { WASH_OPEN: 1 } : {}), ...(o.sway ? { WASH_SWAY: 1 } : {}) };
  m.defines.HEIGHT = METRES.toFixed(2);
  const of = MATTER[{ ground: "stone", water: "water", prop: o.leaf ? "leaf" : null }[kind]];
  if (of) m.defines.WASH_SHINE = 1;
  if (o.stands) m.userData.gone = wash.uGone;
  const tones = (n) => ({ value: INKS[n].map(lin) });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, wash, about, {
      uMoonDir: inkShared.uMoonDir, uMatter: { value: new THREE.Vector2(of?.rough, of?.f0 ?? 0.04) },
      uTiles: { value: (tiles ??= tileMap()) },
      uTones: { value: TILES.flatMap((n) => INKS[n].map(lin)) },
      uWater: tones("water"), uFoam: { value: lin(INKS.foam) },
      uDabs: { value: kind === "ground" ? dabs() : null },
      uShore: { value: kind === "water" ? shore() : null },
    });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
        varying vec3 vT; varying vec2 vGone; uniform float uTime; uniform vec4 uLand;
        #ifdef WASH_SWAY
          attribute vec4 stir;       // how it takes the wind: see swayed in remake/wind.js, and rooted in shapes.js
          ${WINDY}
        #endif
        #ifdef WASH_WHOLE
          attribute vec3 whole;      // the point of the board the whole of a piece goes by: see whole in shapes.js
        #endif`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef WASH_SWAY
        transformed = swayed(transformed, stir, uTime);
        #endif`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        // back to tiles, whatever the mesh's own place on the board
        { vec4 at = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            at = instanceMatrix*at;
          #endif
          at = modelMatrix*at; vGone = at.xz;
          #ifdef WASH_WHOLE
            vGone = (modelMatrix*vec4(whole.x, 0., whole.y, 1.)).xz;
          #endif
          vT = (at.xyz - uLand.xyz)/uLand.w;
          #if WASH_KIND != 0
            vT.y = at.y/HEIGHT;        // the ground itself only spreads, it does not grow taller
          #endif
        }`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <lights_lambert_pars_fragment>", THREE.ShaderChunk.lights_lambert_pars_fragment.replace("reflectedLight.directDiffuse +=", `
        if (directLight.color.b > directLight.color.r) gMoon += irradiance;
        else if (directLight.color.g < directLight.color.r*.6) gFire += irradiance;
        reflectedLight.directDiffuse +=`) + GLOSS)
      .replace("#include <lights_fragment_begin>", THREE.ShaderChunk.lights_fragment_begin.replace(LAMP, `${LAMP}
        directLight.color = vec3(1., .4, .1)*max(directLight.color.r, max(directLight.color.g, directLight.color.b))*uGlow;`))
      .replace("#include <common>", `#include <common>
        varying vec3 vT; varying vec2 vGone;
        vec3 gMoon = vec3(0.), gFire = vec3(0.);
        uniform vec3 uShade, uMoonlit, uEmber, uHaze, uFoam, uTones[${TILES.length * 3}], uWater[3];
        uniform float uClose, uTime, uGlow, uDoused; uniform vec3 uGone;
        uniform sampler2D uTiles, uShore, uDabs;
        ${BRUSH}
        #if WASH_KIND == 2
          ${WINDY}
        #endif
        const vec2 gHalf = vec2(${(CX + 0.5).toFixed(1)}, ${(CZ + 0.5).toFixed(1)});
        int gTile(vec2 c){ if (c.x < 0. || c.y < 0. || c.x >= ${MW}. || c.y >= ${MH}.) return c.y < 4. ? 1 : 0;
          return int(texelFetch(uTiles, ivec2(c), 0).r*255./30. + .5); }
        bool gFlat(int t){ return t < 5; }`)
      .replace("#include <color_fragment>", `
        vec3 gWash = vec3(1.);
        #ifdef USE_COLOR
          gWash = vColor.rgb;
        #endif
        vec2 gP = vT.xz + gHalf;
        float gPolish = 1., gRough = 1.; vec2 gTilt = vec2(0.);       // how much of it is bare enough to shine, how rough that is, and which way it is tipped
        #ifdef WASH_SHINE
          gRough = uMatter.x;
        #endif
        #ifdef WASH_STANDS
        { // what stands between the lens and the fight is lifted out of the picture
          if (dot(vGone, uGone.xy) > uGone.z) discard; }
        #endif
        #if WASH_KIND == 2
        {
          vec2 lost = vec2(0.), off = vec2(.31, -.31);
          int t = gTile(floor(gP));
          // a path's edge wanders, and a hill's. Stone does not. It never gets further than off, so most of the land need not ask
          if (!gFlat(t) || gTile(floor(gP + off.xx)) != t || gTile(floor(gP + off.xy)) != t || gTile(floor(gP + off.yx)) != t || gTile(floor(gP + off.yy)) != t) {
            lost = vec2(gFbm(gP*2.1), gFbm(gP*2.1+31.7)) - .5;
            int near = gTile(floor(gP + lost*.62));
            if (gFlat(t) && gFlat(near)) t = near;
          }
          vec3 a = uTones[t*3], b = uTones[t*3+1], c = uTones[t*3+2];
          float n = gFbm(gP*vec2(1.7,2.6) + 11.), n2 = gFbm(gP*vec2(3.4,5.6)+vec2(5.,29.));
          gWash = mix(a, mix(a,b,.62), gCut(.43, n));
          gWash = mix(gWash, mix(a,c,.62), gCut(n, .60));
          gWash = mix(gWash, mix(gWash,b,.55), gCut(.34, n2));
          float fine = max(uClose, .5 - .5*smoothstep(.004, .014, fwidth(gP.x)));
          vec2 dab = gP*${DABS.toFixed(2)}, dabX = dFdx(dab), dabY = dFdy(dab);
          if (fine > 0.) {
            // the dabs of dabs.js, seen only from close by: earth where the turf is worn through, the dark under the grass, its blades, and small stones
            vec4 d = textureGrad(uDabs, dab, dabX, dabY);
            float turf = t == 2 ? .55 : t < 5 ? 1. : .2, bare = t == 2 || t >= 5 ? 0. : gCut(d.a + (n2 - .45)*1.3, .56)*uClose;
            gWash = mix(gWash, mix(vec3(.21,.145,.075), b, t == 0 || t == 3 ? .3 : .6), bare*.62);
            turf *= 1. - .7*bare;
            gWash = mix(gWash, b*.72, gCut(d.g, .42)*fine*.62*turf);
            gWash = mix(gWash, c*1.08, gCut(d.r, .36)*fine*.72*turf);
            float grit = max(bare, t == 2 || t >= 5 ? 1. : gCut(n2, .52)*.8)*uClose;
            gWash = mix(gWash, b*.58, gCut(.36, d.b)*grit*.8);
            gWash = mix(gWash, mix(b, c, .85), gCut(d.b, .72)*grit*.8);
          }
          if (t == 0 || t == 1 || t == 3 || t == 4) {
            // the wind in the grass: where a gust lays it over it shows its lighter side, in patches that run along with it
            float gust = gustAt(vT.xz, uTime), r = gNoise(vec2(dot(vT.xz, WAY)*1.5 - uTime*1.05, dot(vT.zx, vec2(WAY.x, -WAY.y))*3.1))*.62 + gNoise(vec2(dot(vT.xz, WAY)*4.1 - uTime*2.5, dot(vT.zx, vec2(WAY.x, -WAY.y))*6.7 + 5.))*.38;
            gWash = mix(gWash, c, gCut(r, .74 - .20*gust)*(t == 1 ? .28 : .42));
          }
          if (t >= 5) {
            // flagstones and cracks
            vec2 q = gP*vec2(3.,3.); q.x += step(1., mod(floor(q.y),2.))*.5; q += lost*.22;
            vec2 e = abs(fract(q)-.5); float crack = max(e.x, e.y);
            gWash = mix(gWash, b*.62, gCut(crack, .5-.018-.012*gNoise(gP*9.))*(t == 6 ? .8 : .8*step(.45,gHash(floor(q)))));
            gWash *= .95 + .1*gHash(floor(q));
            gRough += .3*(n2 - .45) + .12*(gHash(floor(q) + 4.) - .5);        // each stone worn in its own way
          } else gPolish = 0.;
          // where the ground slopes, bare rock comes through it in patches, laid along the slope
          vec3 up = normalize(cross(dFdx(vT), dFdy(vT))); float steep = smoothstep(.02, .3, 1. - abs(up.y));
          if (steep > 0.) {
            float s = gFbm(vec2((gP.x+gP.y)*3.1, vT.y*9. + (gP.x-gP.y)*1.7) + 3.);
            gWash = mix(gWash, b, gCut(s, 1. - steep*.62)*.6);
            gWash = mix(gWash, uTones[16], gCut(s, 1. - steep*.46));
            gWash = mix(gWash, uTones[17], gCut(s, 1. - steep*.37));
          }
          // the squares: a thin broken line, as if ruled with a pencil, fainter in the 1 to 1 scene
          if (gP.x > -.02 && gP.y > -.02 && gP.x < ${MW}.02 && gP.y < ${MH}.02) {
            vec2 e = min(fract(gP), 1.-fract(gP)); float w = max(fwidth(gP.x)*.7, .006);
            float l = 1. - smoothstep(w*.6, w*1.5, min(e.x, e.y));
            if (l > 0.) gWash = mix(gWash, gWash*vec3(.42,.38,.46), l*smoothstep(.25,.5,gNoise(gP*5.))*mix(.62,.16,uClose));
          }
        }
        #elif WASH_KIND == 3
        {
          float bank = (gP.x > 0. && gP.x < ${MW}.) ? texture2D(uShore, vec2(gP.x/${MW}., gP.y/${MH}.)).r : min(fract(gP.y), 1.-fract(gP.y));
          vec2 q = vec2(gP.x*.9 - uTime*.10, gP.y*6.5 + (gFbm(vec2(gP.x*1.3 - uTime*.05, gP.y*2.))-.5)*4.);
          float n = gFbm(q), w = gFbm(q*vec2(.7,.5)+17.);
          gWash = mix(uWater[0], uWater[1], gCut(.17 + .12*w, bank));
          gWash = mix(gWash, uWater[2], gCut(n, .60)*step(.12, bank));
          float line = gCut(.022 + .02*w, abs(n-.47))*gCut(w, .50);
          gWash = mix(gWash, uFoam, line*.85);
          gWash = mix(gWash, uFoam, gCut(.035 + .05*gNoise(vec2(gP.x*6. - uTime*.3, floor(gP.y*2.))), bank)*.9);
          gTilt = (vec2(gNoise(q*vec2(2.6,.9) + 3.), gNoise(q*vec2(2.6,.9) + 41.)) - .5)*.42;
        }
        #elif WASH_KIND == 1
        {
          float s = gFbm(vec2((vT.x+vT.z)*2.2, vT.y*13.));
          gWash = mix(gWash, gWash*.74, gCut(.44, s));
          gWash = mix(gWash, gWash*1.16, gCut(s, .62));
        }
        #else
          gWash = mix(gWash, gWash*.86, gCut(.40, gFbm((vT.xz+vT.yy*1.7)*vec2(6.,9.)))*.8);
        #endif
        diffuseColor.rgb = vec3(1.);`)
      .replace("#include <opaque_fragment>", `
        {
          float ragged = 0.;                       // how torn the edge of a light is, which is only asked where there is one
          #ifdef WASH_SHINE
            if (gFire.r > .03 || gPolish > 0.)
          #else
            if (gFire.r > .03)
          #endif
          ragged = (gFbm(gP*3.1)-.5)*.5;
          float fire = (gFire.r*(1. + ragged) + ragged*.06)*(1. - uDoused*smoothstep(-2., 1., dot(vGone, uGone.xy) - uGone.z));
          vec3 dark = uShade;
          #if WASH_KIND == 3
            dark *= 2.8;         // water has the sky in it, even in the shade of a bridge
          #endif
          #ifdef WASH_OPEN
          { // what is seen from its dark side and has to be made out there: some light off the water, and each way it faces a tone of its own
            vec3 face = abs(normalize(cross(dFdx(vT), dFdy(vT))));
            dark *= vec3(1.12, 1., .88)*(1. + 1.1*face.x + .7*face.z); }
          #endif
          vec3 c = gWash*mix(dark, uMoonlit, gCut(gMoon.b, .30));
          c += gWash*uEmber*(gCut(fire, .10)*.10 + gCut(fire, .42)*.20 + gCut(fire, 1.2)*.34 + gCut(fire, 3.2)*.42);
          #ifdef WASH_SHINE
            if (gPolish > 0.) {
              vec3 n = inverseTransformDirection(normal, viewMatrix); n = normalize(n + vec3(gTilt.x, 0., gTilt.y));
              c += gShine(n, clamp(gRough, .1, 1.), ragged);
            }
          #endif
          // far country, laid in flat washes one behind the other
          vec2 over = max(abs(vT.xz) - gHalf, 0.);
          float far = length(over);
          if (far > .5) {
            float w = clamp((far-1.)/30., 0., 1.); w = 1.-(1.-w)*(1.-w);
            float step5 = w*6. + (gFbm(vT.xz*.32)-.5)*1.3;
            c = mix(c, uHaze, clamp((floor(step5) + smoothstep(0., .12, fract(step5)))/6., 0., 1.)*.94);
          }
          outgoingLight = c;
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "wash" + JSON.stringify(m.defines);
  return m;
}
