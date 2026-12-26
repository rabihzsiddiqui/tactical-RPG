/* the paint the board is made of: flat, chalky, opaque. Every surface has
   one colour in the light and one in the shade, with a hard edge between
   them, and that edge is the only modelling there is. Inside either tone
   the brush leaves dabs a shade darker or lighter, cut hard too.

   It rides on MeshLambertMaterial for the lights and the shadow map, and
   throws the smooth result away: all it keeps is whether the sun arrived.

   kinds:  prop    the mesh's own vertex colours
           wall    the same, with strata
           ground  painted per tile from a map of the level
           water   the river
   Positions are in tiles, since the board is built in tiles and scaled up. */

import * as THREE from "three";
import { MW, MH, CX, CZ, cell, inB } from "../../core/map.js";
import { TILE } from "./figure.js";

/* muted jewel tones over chalk, as they should look on the screen */
export const INKS = {
  shade: 0x8379a6,         // what the shade multiplies a colour by: violet, never grey
  sun: 0xfff3dd,           // and the light: a low warm sun
  haze: 0xc3aeb4,          // distance
  grass: [0x7f8a63, 0x67754f, 0x9ba072],      // a colour, its darker dab, its lighter one
  burnt: [0x8a7566, 0x725f56, 0xa58e79],      // north of the river, under the volcano
  path: [0xb9a27c, 0x9f8866, 0xd2bf99],
  wood: [0x5f6b50, 0x4e5a46, 0x77805c],
  hill: [0x90926a, 0x7a7d5a, 0xaaa87c],
  stone: [0x958c9b, 0x7f7689, 0xada4ae],
  flags: [0xa79eab, 0x91879a, 0xbfb6bd],
  water: [0x456a7a, 0x34566a, 0x5f8791],
  foam: 0xdcdcd0,
};

const KIND = { prop: 0, wall: 1, ground: 2, water: 3 };
const TILES = ["grass", "burnt", "path", "wood", "hill", "stone", "flags"];
const lin = (hex) => new THREE.Color(hex);

/* shared by all of them, and moved by look.js */
export const wash = {
  uShade: { value: lin(INKS.shade) },
  uSunCol: { value: lin(INKS.sun) },
  uHaze: { value: lin(INKS.haze) },
  uClose: { value: 0 },    // 0 over the map, 1 in the 1 to 1 scene
  uGone: { value: new THREE.Vector3(0, 0, 1) },    // what stands farther along the ground than z, going the way of (x, y), is left out: the camera's side of a fight. In metres
  uTime: { value: 0 },
};

/* which paint each tile takes, one texel a tile */
function tileMap() {
  const data = new Uint8Array(MW * MH);
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
    const t = cell(x, y);
    const k = t.keep ? "flags" : t.h >= 0.6 ? "stone" : t.h > 0 ? "hill" : t.tree ? "wood" : t.name === "Path" ? "path" : y < 4 ? "burnt" : "grass";
    data[y * MW + x] = TILES.indexOf(k) * 30;
  }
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

export function gouache(kind = "prop", o = {}) {
  const m = new THREE.MeshLambertMaterial({ vertexColors: kind === "prop" || kind === "wall", side: o.side ?? THREE.FrontSide, flatShading: o.flat ?? false });
  m.defines = { ...m.defines, WASH_KIND: KIND[kind], ...(o.stands ? { WASH_STANDS: 1 } : {}), ...(o.sway ? { WASH_SWAY: 1 } : {}) };
  if (o.stands) m.userData.gone = wash.uGone;
  const tones = (n) => ({ value: INKS[n].map(lin) });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, wash, {
      uTiles: { value: (tiles ??= tileMap()) },
      uTones: { value: TILES.flatMap((n) => INKS[n].map(lin)) },
      uWater: tones("water"), uFoam: { value: lin(INKS.foam) },
      uShore: { value: kind === "water" ? shore() : null },
    });
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
        varying vec3 vT; uniform float uTime;`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        #ifdef WASH_SWAY
        { vec2 at = (modelMatrix*vec4(0.,0.,0.,1.)).xz; float w = position.y*position.y*.10;
          transformed.x += w*(sin(uTime*1.7 + at.x*.9 + position.x*5.) + .6*sin(uTime*.6 + at.y)); }
        #endif`)
      .replace("#include <project_vertex>", `#include <project_vertex>
        // back to tiles, whatever the mesh's own place on the board
        { vec4 at = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            at = instanceMatrix*at;
          #endif
          vT = (modelMatrix*at).xyz / ${TILE.toFixed(4)}; }`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec3 vT;
        uniform vec3 uShade, uSunCol, uHaze, uFoam, uTones[${TILES.length * 3}], uWater[3];
        uniform float uClose, uTime; uniform vec3 uGone;
        uniform sampler2D uTiles, uShore;
        ${BRUSH}
        const vec2 gHalf = vec2(${(CX + 0.5).toFixed(1)}, ${(CZ + 0.5).toFixed(1)});
        int gTile(vec2 c){ if (c.x < 0. || c.y < 0. || c.x >= ${MW}. || c.y >= ${MH}.) return c.y < 4. ? 1 : 0;
          return int(texelFetch(uTiles, ivec2(c), 0).r*255./30. + .5); }
        bool gFlat(int t){ return t < 4; }`)
      .replace("#include <color_fragment>", `
        vec3 gWash = vec3(1.);
        #ifdef USE_COLOR
          gWash = vColor.rgb;
        #endif
        vec2 gP = vT.xz + gHalf;
        #ifdef WASH_STANDS
        { // what stands between the lens and the fight is lifted out of the picture
          if (dot(vT.xz*${TILE.toFixed(4)}, uGone.xy) > uGone.z) discard; }
        #endif
        #if WASH_KIND == 2
        {
          vec2 c0 = floor(gP), lost = vec2(gFbm(gP*2.1), gFbm(gP*2.1+31.7)) - .5;
          int t = gTile(c0), near = gTile(floor(gP + lost*.62));
          if (gFlat(t) && gFlat(near)) t = near;            // a path's edge wanders; a hill's does not
          vec3 a = uTones[t*3], b = uTones[t*3+1], c = uTones[t*3+2];
          float n = gFbm(gP*vec2(1.7,2.6) + 11.), n2 = gFbm(gP*vec2(3.4,5.6)+vec2(5.,29.));
          gWash = mix(a, mix(a,b,.62), gCut(.43, n));
          gWash = mix(gWash, mix(a,c,.62), gCut(n, .60));
          gWash = mix(gWash, mix(gWash,b,.55), gCut(.34, n2));
          float fine = 1. - smoothstep(.004, .014, fwidth(gP.x));
          if (fine > 0.) {
            // short strokes of a dry brush, seen only from close by
            vec2 q = gP*vec2(9.,13.); q.x += q.y*.35; vec2 i = floor(q), f = fract(q) - .5;
            float h = gHash(i), len = .16 + .30*gHash(i+3.1), up = t == 0 || t == 3 || t == 4 ? 1. : .25;
            f += (vec2(gHash(i+7.), gHash(i+9.))-.5)*.4;
            f.x += f.y*(gHash(i+5.)-.5)*1.4;
            float s = step(.52, h)*gCut(len*up - abs(f.y), 0.)*gCut(.05*(1.-abs(f.y)/(len*up+1e-3)) - abs(f.x)*(up<1. ? .25 : 1.), 0.);
            gWash = mix(gWash, h > .78 ? c : b*.86, s*fine*.8);
          }
          if (t >= 5) {
            // flagstones and cracks
            vec2 q = gP*vec2(3.,3.); q.x += step(1., mod(floor(q.y),2.))*.5; q += lost*.22;
            vec2 e = abs(fract(q)-.5); float crack = max(e.x, e.y);
            gWash = mix(gWash, b*.62, gCut(crack, .5-.018-.012*gNoise(gP*9.))*(t == 6 ? .8 : .8*step(.45,gHash(floor(q)))));
            gWash *= .95 + .1*gHash(floor(q));
          }
          // the squares: a thin broken line, as if ruled with a pencil, fainter in the 1 to 1 scene
          if (gP.x > -.02 && gP.y > -.02 && gP.x < ${MW}.02 && gP.y < ${MH}.02) {
            vec2 e = min(fract(gP), 1.-fract(gP)); float w = max(fwidth(gP.x)*.7, .006);
            float l = 1. - smoothstep(w*.6, w*1.5, min(e.x, e.y));
            gWash = mix(gWash, gWash*vec3(.42,.38,.46), l*smoothstep(.25,.5,gNoise(gP*5.))*mix(.62,.16,uClose));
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
          vec3 light = reflectedLight.directDiffuse*PI;
          float l = max(light.r, max(light.g, light.b));
          float lit = gCut(l, .52);
          vec3 c = gWash*mix(uShade, uSunCol, lit);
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
