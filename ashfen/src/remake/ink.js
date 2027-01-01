/* the look of a figure: cel shading with ink in the shadows.

   It rides on MeshStandardMaterial, so skinning, normal maps, shadows and
   any number of lights keep working. Three's lighting runs as usual, then
   the last step throws its smooth result away and keeps only how much
   light arrived. That number is cut into three tones, with a ragged,
   brushed edge between them:

     shadow   nearly black, tinted, and cross-hatched where it meets light
     half     the local colour, held down
     light    the local colour under the colour of whatever is lighting it

   Skin gets a red line where light turns to shadow, the way an oil
   painter would lay it. Metal ignores the tones and reflects a painted
   sky and ground instead, a dark band between two bright ones, which is
   how hand-drawn armour has always been shaded.

   What shines, shines as matter.js says it does: each surface is some
   MATTER, and the lamps and the night around it are reflected in it as they
   would be in that. That too is cut, into four flat washes. A smooth surface
   gives them hard edges and a rough one soft.

   The outlines are not here. They are drawn in screen space by paint.js,
   from the normals and depth of the figures alone. */

import * as THREE from "three";
import { ROUND, SHADE } from "./drawn.js";
import { grain, grains } from "./grain.js";
import { MATTER, SHINE, about } from "./matter.js";

export const inkShared = {
  uMoonDir: { value: new THREE.Vector3(-0.5, 0.45, -0.8).normalize() },
  uMoonCol: { value: new THREE.Color(0.5, 0.72, 0.92) },
  uPx: { value: 1 }, // device pixels per 1/1080 of the frame's height, so hatching keeps its scale
};

const KIND = { cloth: 0, skin: 1, metal: 2, hair: 3 };
const MADE_OF = { cloth: "cloth", skin: "skin", metal: "steel", hair: "cloth" };      // what each is unless it is told

const known = new WeakMap();      // what each paint was made of, for inkAll()

/* o.kind       cloth | skin | metal | hair
   o.matter     what it is made of, a row of MATTER by name
   o.leaf       with gild, on what is no metal: the gilt is gold and shines, and
                is not only a colour, as in tooled leather
   o.thread     the yellow in the map is gold thread
   o.map        base colour
   o.normalMap
   o.orm        occlusion/roughness/metal map; its blue channel marks metal
   o.dye        { cloth, leather, metal } recolours the outfit sheet, which
                is painted green cloth, brown leather and grey metal
   o.gild       a mask from chasing(): white takes o.gilt instead of o.color
   o.drawn      skin only: the map is a finished drawing, so light it gently
                and keep the shadow a warm wash instead of a dark mass
   o.crease     where the ink pass should find a fold too fine to model: see
                CREASES in paint.js
   o.facing     with drawn: the way the head points in the world, kept up to
                date by its owner
   o.loose      hair only: strands too fine to be drawn round, so no outline
   o.lining     colour of the back faces, for capes
   o.lit        metal only: shade it like blue steel in a watercolour, lit from
                the upper left of the picture, instead of by its reflections
   o.wash       with lit: how unsteady the edges of its washes are. A broad smooth
                plate wants less of it, or it comes out in blots
   o.sheen      with lit: how bright it is where the light sits. 1 is polished,
                less is blackened */
export function inkMaterial(o) {
  const { rough, metal = 0, f0 = 0.04, nap = 0, wear = 0 } = MATTER[o.matter ?? MADE_OF[o.kind || "cloth"]], mixed = o.orm || o.leaf || o.thread;
  /* a face is a finished drawing, hair has a light of its own, and wool throws nothing back that would show. They are spared the working out.
     What else there is to say is said in numbers, for every set of defines is a program more to be made while the game loads */
  const shiny = !o.drawn && o.kind !== "hair" && (rough < 0.75 || metal > 0 || nap > 0 || !!mixed);
  const m = new THREE.MeshStandardMaterial({
    color: o.color ?? 0xffffff,
    map: o.map || null,
    normalMap: o.normalMap || null,
    side: o.side ?? THREE.DoubleSide,
    alphaTest: o.alphaTest ?? 0,
    emissive: o.emissive ?? 0x000000,
  });
  if (o.normalScale) m.normalScale.setScalar(o.normalScale);
  const flash = { value: new THREE.Color(0, 0, 0) };
  m.userData.flash = flash;
  m.userData.crease = o.crease || null;
  m.userData.facing = o.facing || null;
  m.userData.loose = !!o.loose;
  m.userData.hair = o.kind === "hair";
  const col = (c) => ({ value: new THREE.Color(c ?? 0xffffff) });
  m.defines = {
    ...m.defines,
    ...(o.dye ? { INK_DYE: 1 } : {}),
    ...(o.orm ? { INK_ORM: 1 } : {}),
    ...(o.gild ? { INK_GILD: 1 } : {}),
    ...(o.lining !== undefined ? { INK_LINING: 1 } : {}),
    ...(o.drawn ? { INK_DRAWN: 1, UMBRA_FROM: ROUND.a0.toFixed(1), UMBRA_WIDE: (ROUND.a1 - ROUND.a0).toFixed(1) } : {}),
    ...(o.all ? { INK_ALL: 1, INK_RIM: (0.5 / o.fine).toFixed(6) } : {}),
  };
  /* what sort of thing it is goes to the shader in numbers as well. As defines they would make for twice as many programs, and the game loads as long as those take */
  const own = {
    inkKind: { value: KIND[o.kind || "cloth"] }, inkLit: { value: !!o.lit }, inkShiny: { value: shiny },
    uMatter: { value: new THREE.Vector4(rough, metal, f0, nap) }, uWear: { value: wear }, uGold: { value: new THREE.Vector2(o.leaf ? 1 : 0, o.thread ? 1 : 0) },
    uFlash: flash,
    uOrm: { value: o.orm || null },
    uGild: { value: o.gild || null },
    uGilt: col(o.gilt ?? 0xc8963e),
    uLining: col(o.lining ?? 0),
    uDyeCloth: col(o.dye?.cloth), uDyeLeather: col(o.dye?.leather), uDyeMetal: col(o.dye?.metal),
    uShade: col(o.shade ?? 0x2a1c34),
    uGloss: { value: o.gloss ?? 1 }, uSheen: { value: o.sheen ?? 1 },
    uWash: { value: o.wash ?? 0.06 },
    uFacing: { value: o.facing || null },
    ...(o.drawn ? { uUmbra: { value: null }, uShaped: { value: false }, uWhole: { value: 0 }, uSkin: { value: new THREE.Color() }, uTone: { value: new THREE.Vector3(...SHADE) } } : {}),
    ...o.all,
  };
  known.set(m, { o, own });
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, inkShared, about, grains("ink"), own);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", `#include <common>
        varying vec2 vInkUv;
        #ifdef INK_DRAWN
          attribute vec2 turn; varying vec2 vTurn;
        #endif
        #ifdef INK_ALL
          attribute float ink; flat varying float vInkOf;
        #endif`)
      .replace("#include <begin_vertex>", `#include <begin_vertex>
        vInkUv = uv;
        #ifdef INK_DRAWN
          vTurn = turn;
        #endif
        #ifdef INK_ALL
          vInkOf = ink;
        #endif`);
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", `#include <common>
        varying vec2 vInkUv;
        uniform sampler2D uOrm, uGild;
        uniform vec3 uFlash, uLining, uDyeCloth, uDyeLeather, uDyeMetal, uMoonDir, uMoonCol, uFacing;
        uniform float uPx;
        #ifdef INK_ALL
          /* many paints in one: which of them a piece has is written on its points, and what it is like in a list. See inkAll() */
          flat varying float vInkOf;
          uniform sampler2D uInkList; uniform highp sampler2DArray uInkLayers;
          int inkKind; bool inkLit, inkShiny, inkShaded, inkDrawn;
          vec3 uGilt, uShade; float uGloss, uSheen, uWash, uWear; vec4 uMatter; vec2 uGold;
          vec4 inkOf(int i){ return texelFetch(uInkList, ivec2(i, int(vInkOf + .5)), 0); }
          vec3 inkLayer(vec2 uv, float layer, float held){ return texture(uInkLayers, vec3(mix(uv, clamp(uv, INK_RIM, 1. - INK_RIM), held), max(layer, 0.))).rgb; }
        #else
          uniform int inkKind; uniform bool inkLit, inkShiny;
          uniform vec3 uGilt, uShade; uniform float uGloss, uSheen, uWash, uWear; uniform vec4 uMatter; uniform vec2 uGold;
          #ifdef INK_DRAWN
            const bool inkDrawn = true;
            varying vec2 vTurn; uniform sampler2D uUmbra; uniform bool uShaped; uniform float uWhole; uniform vec3 uSkin, uTone;
          #else
            const bool inkDrawn = false;
          #endif
        #endif
        ${grain("ink", "inkHash", "inkNoise")}
        /* a painted reflection: ground, a hot line at the horizon, a dark
           band over it, then open sky */
        vec3 inkChrome(float h){
          vec3 c = mix(vec3(.06,.035,.03), vec3(.34,.17,.09), smoothstep(-.9,-.12,h));
          c = mix(c, vec3(1.25,.92,.62), smoothstep(-.16,-.04,h));
          c = mix(c, vec3(.07,.08,.12), smoothstep(-.01,.07,h));
          c = mix(c, vec3(.30,.38,.50), smoothstep(.16,.6,h));
          return mix(c, vec3(.95,1.05,1.15), smoothstep(.62,.95,h));
        }
        /* washes laid over each other: ink in the hollows, violet, then the
           metal's own colour, then bare paper where the light sits */
        vec3 inkSteel(float h, vec3 alb){
          vec3 pale = mix(alb/max(alb.r, max(alb.g, alb.b)), vec3(1.), .5)*uSheen;
          vec3 c = mix(alb*vec3(.07,.07,.12), alb*vec3(.34,.33,.50), smoothstep(-.12,.10,h));
          c = mix(c, alb*.95, smoothstep(.36,.56,h));
          c = mix(c, mix(alb, pale, .42), smoothstep(.80,.86,h));
          return mix(c, pale*.98, smoothstep(.94,.965,h));
        }
        /* what shines, laid down in four flat washes, each half as wide again as the next */
        vec3 inkShine(vec3 s, float brush, float rough){
          float v = max(s.r, max(s.g, s.b)), u = v*(1. + brush*2.), soft = .10 + .55*rough;
          float w = .07*smoothstep(.11*(1.-soft), .11*(1.+soft), u) + .15*smoothstep(.36*(1.-soft), .36*(1.+soft), u)
                  + .34*smoothstep(1.*(1.-soft), 1.*(1.+soft), u) + .60*smoothstep(3.4*(1.-soft), 3.4*(1.+soft), u);
          return s*(w/max(v, 1e-4)); }`)
      /* three.js still says which lamp gives how much and what is in shadow. What the surface does with it is up to here */
      .replace("#include <lights_physical_pars_fragment>", `
        ${SHINE}
        struct Matter { vec3 f0; float a, nv; };
        void inkDirect(const in IncidentLight lamp, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cc, const in Matter m, inout ReflectedLight sum){
          float nl = saturate(dot(n, lamp.direction)); vec3 e = nl*lamp.color;
          if (e.r <= 0.) return;
          sum.directDiffuse += e;
          if (inkShiny) sum.directSpecular += e*mShine(lamp.direction, v, n, nl, m.nv, m.f0, m.a);
        }
        #define RE_Direct inkDirect`)
      .replace("#include <lights_physical_fragment>", `
        #ifdef INK_DRAWN
          if (uWhole > 0.) normal = normalize(mix(normal, (viewMatrix*vec4(uFacing, 0.)).xyz, uWhole));      // the light is for the whole of a face at once
        #endif
        Matter material; float rough = 1.;
        vec3 bend = max(abs(dFdx(nonPerturbedNormal)), abs(dFdy(nonPerturbedNormal)));
        if (inkShiny) {
          // worn smooth here and scuffed there, and rough where it is finer than a dot of the screen, or it would glitter
          rough = inkRough*(1. + uWear*(inkNoise(vInkUv*vec2(19.,23.)) - .5)*1.3);
          rough = clamp(rough + min(max(bend.x, max(bend.y, bend.z)), .4), .1, 1.);
          material.f0 = mix(vec3(uMatter.z), diffuseColor.rgb, inkPure);
        }
        material.a = rough*rough; material.nv = saturate(dot(normal, normalize(vViewPosition)));`)
      .replace("#include <map_fragment>", `#include <map_fragment>
        #ifdef INK_ALL
        vec4 inkA = inkOf(0), inkB = inkOf(2), inkC = inkOf(3), inkD = inkOf(4), inkMap = inkOf(5), inkMask = inkOf(6), inkE = inkOf(7), inkF = inkOf(8);
        inkKind = int(inkA.w); inkLit = inkMask.z > .5; inkShiny = inkMask.w > .5; inkShaded = inkE.w > .5; inkDrawn = inkF.w > 1.5;
        uMatter = inkOf(1); uWear = inkB.x; uGold = inkB.yz; uGloss = inkB.w; uShade = inkC.rgb; uSheen = inkC.w; uGilt = inkD.rgb; uWash = inkD.w;
        diffuseColor.rgb = inkA.rgb; totalEmissiveRadiance = inkE.rgb;
        { vec3 seen = inkLayer(vInkUv*inkMap.yz, inkMap.x, inkMap.w); if (inkMap.x >= 0.) diffuseColor.rgb *= seen; }
        #endif
        float inkMetal = inkKind == 2 ? 1.0 : 0.0, inkPure = uMatter.y, inkRough = uMatter.x;       // drawn as a metal, is one, and how rough
        #ifdef INK_DYE
        {
          vec3 t = diffuseColor.rgb;
          float lum = dot(t, vec3(.3,.59,.11));
          float met = 0.0;
          #ifdef INK_ORM
            vec3 orm = texture2D(uOrm, vInkUv).rgb;
            met = smoothstep(.35,.65, orm.b); inkPure = met; inkRough = orm.g;
          #endif
          float gr = smoothstep(0.0, .03, t.g - max(t.r, t.b)) * (1.-met);
          float le = (1.-gr)*(1.-met);
          diffuseColor.rgb = uDyeCloth*gr*pow(lum*3.6,1.15) + uDyeLeather*le*pow(lum*5.,1.1) + uDyeMetal*met*lum*3.;
          inkMetal = met;
        }
        #endif
        #if defined(INK_GILD) || defined(INK_ALL)
        {
          #ifdef INK_ALL
            float g = inkLayer(vInkUv, inkMask.x, inkMask.y).r*step(0., inkMask.x);
          #else
            float g = texture2D(uGild, vInkUv).r;
          #endif
          diffuseColor.rgb = mix(diffuseColor.rgb, uGilt, g);
          g *= uGold.x; inkPure = max(inkPure, g); inkRough = mix(inkRough, .36, g);
        }
        #endif
        #if defined(USE_MAP) || defined(INK_ALL)
        if (inkShiny) {
          float g = uGold.y*smoothstep(.05,.13, diffuseColor.g - diffuseColor.b);
          inkPure = max(inkPure, g); inkRough = mix(inkRough, .42, g);
        }
        #endif
        #if defined(INK_LINING) || defined(INK_ALL)
          #ifdef INK_ALL
            #define uLining inkF.rgb
            if (!gl_FrontFacing && mod(inkF.w, 2.) > .5)
          #else
            if (!gl_FrontFacing)
          #endif
          diffuseColor.rgb = uLining * (.75 + .5*inkNoise(vInkUv*vec2(60.,6.)));
        #endif`)
      .replace("#include <lights_fragment_begin>", `
        #ifdef INK_ALL
          #define receiveShadow inkShaded
        #endif
        #include <lights_fragment_begin>`)
      .replace("#include <opaque_fragment>", `
        {
          vec3 alb = max(diffuseColor.rgb, vec3(.004));
          vec3 light = reflectedLight.directDiffuse * (diffuseColor.rgb / alb);
          float l = max(light.r, max(light.g, light.b));
          vec3 hue = light / max(l, 1e-4);
          vec3 N = inverseTransformDirection(normal, viewMatrix);
          vec3 Vw = inverseTransformDirection(normalize(vViewPosition), viewMatrix);
          vec2 fc = gl_FragCoord.xy / uPx;
          // the brush: the edge between tones wanders by a few pixels
          float brush = (inkNoise(fc*.09) - .5)*.16 + (inkNoise(fc*vec2(.5,.16)) - .5)*.08;
          if (inkDrawn) brush *= .3;                  // a face wants a clean edge to its shadow
          float lb = l * (1. + brush*1.4) + brush*.12;
          float half1 = smoothstep(.10, .17, lb);
          float full = inkDrawn ? smoothstep(.26, .36, lb) : smoothstep(.62, .78, lb);     // and only one, though he stands between two lights
          float hot = smoothstep(1.9, 2.3, lb);
          vec3 shadow = alb * uShade * 1.15 + uShade*.012;
          // skin keeps more of its own pallor under a coloured light
          float take = inkKind == 1 ? .30 : inkKind == 3 ? .34 : .58;
          vec3 mid = alb * mix(vec3(.40,.34,.42), hue, take) * .42;
          vec3 lit = alb * mix(vec3(1.), hue, take) * 1.05;
          if (inkDrawn) {
            mid = alb * vec3(.86,.68,.57) * mix(vec3(1.), hue, .25);
            shadow = mid * vec3(.80,.72,.76);
            hot = 0.;
          }
          vec3 c = mix(shadow, mid, half1);
          c = mix(c, lit, full);
          c = mix(c, lit*1.35, hot);
          if (inkKind == 1 && !inkDrawn) {
            float edge = smoothstep(.04,.14,lb)*(1.-smoothstep(.2,.62,lb));
            c = mix(c, alb*vec3(.72,.34,.24), edge*.45);
          }
          // hatching, only in the band just inside the shadow
          float band = (1.-smoothstep(.12,.5,lb)) * smoothstep(-.02,.05,lb);
          float w = fc.x*.62 + fc.y*.78 + inkNoise(fc*.05)*5.;
          float hatch = smoothstep(.25,.75, abs(fract(w*.19)-.5)*2.);
          if (!inkDrawn) c *= 1. - (inkKind == 1 ? .22 : .45)*band*hatch;
          else {
            // thin warm colour down one side of the nose and under the jaw, wherever you stand: the planes
            // turned from a light over the viewer's shoulder, always on the side he is looking to
            float to = smoothstep(-.6, -.25, (viewMatrix*vec4(uFacing, 0.)).x)*2. - 1.;
            #ifdef INK_DRAWN
            if (uShaped) {
              // and on a face, as it is drawn on umbra() in drawn.js: that is his left side, and the right is its reflection
              float round = (vTurn.x*-sign(to)*180. - UMBRA_FROM)/UMBRA_WIDE;
              // what is painted in shade already gets no darker
              c *= mix(vec3(1.), max(alb*uTone, min(alb, uSkin*uTone))/max(alb, 1e-4), texture2D(uUmbra, vec2(round, vTurn.y)).r*abs(to)*mix(.6, 1., full));
            } else
            #endif
            c *= mix(vec3(1.), vec3(.74,.54,.46), full*(1. - smoothstep(.10, .16, dot(normal, vec3(to*.45,.40,.80)) + brush*.3)));
          }

          vec3 R = reflect(-Vw, N);
          vec3 chrome = inkChrome(R.y + (inkNoise(vInkUv*38.)-.5)*.10) * alb * (0.22 + .95*clamp(l,0.,1.5));
          chrome += alb * pow(max(dot(R, uMoonDir),0.), 18.) * uMoonCol * 1.6;
          if (inkLit) {
            float lay = dot(normal, normalize(vec3(-.46,.52,.72))) - .06 + (inkNoise(fc*vec2(.12,.05))-.5)*uWash;
            // turned edges go dark, as if the pen had gone round them
            lay -= .55*smoothstep(.55,.95, 1.-abs(dot(N,Vw)));
            // the dark band of a reflection survives, only thinner
            lay -= .30*(1.-smoothstep(.0,.10,abs(R.y+.22)));
            chrome = inkSteel(lay, alb) * mix(vec3(1.), hue, .28) * (.30 + .62*clamp(l,0.,1.1));
          }
          c = mix(c, chrome, inkMetal);

          float spread = fwidth(vInkUv.x);
          if (inkKind == 3) {
            // drawn strand by strand, as many strands as there are pixels for
            float fine = 90. / exp2(max(0., ceil(log2(max(spread, 1e-5)*90./.28))));
            float strand = inkNoise(vInkUv*vec2(max(fine, 9.), 4.));
            c *= 1. - .72*smoothstep(.52, .66, inkNoise(vInkUv*vec2(max(fine, 9.)*.8, 3.) + 17.));
            // and a hard ring of light round it, broken up by them
            float ring = pow(max(0., 1.-abs(dot(N, normalize(Vw+vec3(0.,.55,0.)))-.86)*7.), 2.);
            c += (alb*2.2+.03) * ring * smoothstep(.4,.7,strand) * (.15+min(l,1.2)) * mix(vec3(1.), hue, .5);
          }
          float nv = 1. - max(dot(N, Vw), 0.);
          if (inkShiny) {
            vec3 seen = mAbout(R, material.a)*mGlance(material.f0, rough, material.nv);
            c += inkShine((seen*1.8 + reflectedLight.directSpecular)*uGloss, brush, rough);
            // the pile of a cloth stands up along its edges, and takes the light there
            float pile = nv*nv*nv*uMatter.w*(1. - inkPure)*(.3 + min(l, 1.));
            c += (alb*1.5 + .01)*mix(vec3(1.), hue, .6)*smoothstep(.26,.34, pile + brush*.12)*.6;
          }

          // the moon behind them, as a thin cold edge
          float rim = smoothstep(.52,.72, nv + brush*.4) * smoothstep(-.15,.45, dot(N, uMoonDir));
          c += uMoonCol * rim * (.16 + alb*.85) * (inkKind == 3 ? .15 : inkKind == 0 ? .3 : 1.) * (inkDrawn ? .25 : 1.);       // a pale edge past the shadow would make his cheek look sunken
          // a blow lights the edges and the lit side, so the drawing survives it
          outgoingLight = c + totalEmissiveRadiance + uFlash * (.12 + 2.2*nv*nv + 1.4*min(l,1.));
        }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => "ink" + JSON.stringify(m.defines);
  return m;
}

/* how much of the light on bare skin is that of the face over it, 0 none and 1 all: a neck that catches the light under a face in the dark looks like somebody
   else's. Cloth wound round it keeps its own */
export function whole(m, k) { const { own } = known.get(m); if (own.uWhole) own.uWhole.value = k; return m; }
/* gives the paint of a face the shade that is drawn for it: see umbra() in drawn.js. Its light is for all of it at once, then */
export function shaped(m, round, skin, tone = SHADE) { const { own } = known.get(m); own.uUmbra.value = round; own.uShaped.value = true; own.uSkin.value.set(skin); own.uTone.value.set(...tone); return whole(m, 0.8); }

/* one paint that does the work of many, for whoever is so small that all of
   him can be drawn at once: see view/inked/bundle.js. What the others are
   like goes into a list, one row to a paint, and each point says in its
   attribute `ink` which row it goes by.

   The relief in a picture (o.normalMap) is left out: it is far finer than a dot of the screen from there.

   paints: [material, whether it takes shadows]. layer: says which layer of
   `layers` a picture is to be found on. fine: how many dots those are across */
const ROW = 9;
export const joins = (m) => { const { o } = known.get(m) ?? {}; return !!o && !m.alphaTest && !m.transparent && m.side === THREE.DoubleSide && !(o.dye || o.orm || o.crease); };
export function inkAll(paints, { layers, layer, fine }) {
  const list = new Float32Array(paints.length * ROW * 4), held = (t) => (t && t.wrapS !== THREE.RepeatWrapping ? 1 : 0);
  paints.forEach(([m, shaded], i) => {
    const { o, own: { inkKind, inkLit, inkShiny, uMatter, uWear, uGold, uGloss, uShade, uSheen, uGilt, uWash, uLining } } = known.get(m);
    list.set([
      ...m.color, inkKind.value,
      ...uMatter.value,
      uWear.value, ...uGold.value, uGloss.value,
      ...uShade.value, uSheen.value,
      ...uGilt.value, uWash.value,
      m.map ? layer(m.map) : -1, ...(m.map?.repeat ?? [1, 1]), held(m.map),
      o.gild ? layer(o.gild) : -1, held(o.gild), inkLit.value ? 1 : 0, inkShiny.value ? 1 : 0,
      ...m.emissive, shaded ? 1 : 0,
      ...uLining.value, (o.lining !== undefined ? 1 : 0) + (o.drawn ? 2 : 0),
    ], i * ROW * 4);
  });
  const rows = new THREE.DataTexture(list, ROW, paints.length, THREE.RGBAFormat, THREE.FloatType);
  rows.needsUpdate = true;
  const facing = paints.map(([m]) => m.userData.facing).find(Boolean) ?? new THREE.Vector3(0, 0, 1);
  return inkMaterial({ facing, all: { uInkList: { value: rows }, uInkLayers: layers }, fine });
}
