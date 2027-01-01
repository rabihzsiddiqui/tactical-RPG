/* the frame, in passes.

     1  the world, lit, with its depth
     2  the same again without colour: which way each point faces, how far
        off it is, and which piece of what it belongs to
     3  paint: the backdrop is brushed (a Kuwahara filter, which replaces
        each pixel with the calmest of the four patches round it, so
        texture melts into strokes and edges stay put). Figures are left
        crisp. Then everything is inked, from pass 2: see LINES.
     4  fire, ash and light over the top, unbrushed, tested against 1's depth
     5  bloom, in three shrinking blurs
     6  grade: exposure, split tone, vignette, canvas grain, soft edges

   That split, inked figures on a painted ground, is how hand-drawn
   fantasy of the 1990s was made, and it is most of the look. */

import * as THREE from "three";
import { ASH, ashU, faintU } from "./ash.js";
import { INK_LAYER } from "./fighter.js";
import { inkShared } from "./ink.js";
import { WINDY, air } from "./wind.js";

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

/* the backdrop's brush. Needs tScene, tFig, uTexel, uPx, how wide it is, BRUSH, and how far one of its hairs is from the next, HAIR */
export const BRUSHED = `
  vec3 brushed(){
    vec3 best = texture2D(tScene, vUv).rgb; float low = 1e9;
    for (int q=0; q<4; q++) {
      vec2 s = vec2(q==0||q==3 ? 1. : -1., q<2 ? 1. : -1.);
      vec3 m = vec3(0.), v = vec3(0.); float n = 0.;
      for (int j=0; j<=BRUSH; j++) for (int i=0; i<=BRUSH; i++) {
        vec2 uv = vUv + vec2(float(i), float(j))*s*uTexel*uPx*HAIR;
        // never drag a figure's colour out into the backdrop
        float w = 1. - step(.5, texture2D(tFig, uv).w);
        vec3 c = min(texture2D(tScene, uv).rgb, vec3(6.));
        m += c*w; v += c*c*w; n += w;
      }
      if (n < 3.) continue;
      m /= n; v = abs(v/n - m*m);
      float e = (v.r+v.g+v.b) / (dot(m,m)+.004);
      if (e < low) { low = e; best = m; }
    }
    return best;
  }`;

/* LINES. A pen line goes wherever one thing passes in front of another, a
   plate meets its neighbour, or a surface turns a corner. All three are
   read off the screen, so the drawing is right from any side and nothing
   is drawn on the models. Each pixel looks both ways along four axes:

     outline  a figure on one side and not on the other. The heaviest line.
     seam     two different pieces of the same figure.
     fold     the near side of a jump in depth: a nose across a cheek, an
              arm across a chest. Measured against the slope of the surface
              itself, so a plane seen edge on does not fill with ink.
     crease   the two sides face different ways.

   A neck has none of its own, only those painted on it. But where it meets
   the face the least step makes one, so that the line of the jaw goes
   unbroken up to the ear.

   CREASES. A fold can be finer than the mesh, like the parting of the lips.
   A material may carry a map of them: how far the skin tips across (red)
   and up (green) on its way in, with half meaning flat. It bends the normals
   of pass 2, so the line is found like any other and from any side. Where
   blue is full the fold is one of a pair, like the sides of a nose, and a
   pen draws only the one turned away: see uFacing. Where it is three
   quarters full, it leaves off once the head has turned enough for the
   shape to make its own outline.

   Figures are inked in near black. The masonry behind them gets the same
   treatment in thin sepia, fading with distance. */
const PAINT = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tScene, tFig;
  uniform vec2 uTexel; uniform float uPx, uInk, uSpan;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }

  ${BRUSHED}
  // a head of hair has no lines of its own. Where it meets something else, the line belongs to that, and is drawn only if that is in front
  bool loose(vec4 f){ return f.w > .5 && fract(f.w) > .6; }
  // a neck, which has its folds painted on it
  bool plain(vec4 f){ return f.w > .5 && abs(fract(f.w) - .25) < .1; }
  bool before(vec4 f, vec4 o){ return loose(f) != loose(o) && (loose(f) ? f.z - o.z : o.z - f.z) > .012; }

  vec3 facing(vec4 f){ return vec3(f.xy, sqrt(max(0., 1.-dot(f.xy,f.xy)))); }

  void main(){
    vec4 f = texture2D(tFig, vUv);
    bool fig = f.w > .5, hair = fig && fract(f.w) > .25, strand = loose(f);
    float wob = noise(vUv/uTexel/uPx*.045);           // line weight swells and thins like a nib's
    float outline = 0., inner = 0., stone = 0.;
    bool wisps = false; vec4 fill = vec4(0.);         // strands beside this pixel, and how many of the eight round it they fill
    vec2 ax[4];
    ax[0]=vec2(1.,0.); ax[1]=vec2(0.,1.); ax[2]=vec2(.707,.707); ax[3]=vec2(.707,-.707);
    // three rings: the nearest inks fully and the farthest only softens the edge
    for (int r=0; r<3; r++) {
      float w = uPx*(1.15 + wob*1.)*(.5 + .5*float(r)), k = r==0 ? 1. : r==1 ? .85 : .35;
      float reach = w*uSpan;                          // that many pixels, in metres
      for (int i=0; i<4; i++) {
        vec2 d = ax[i]*uTexel*w;
        vec4 a = texture2D(tFig, vUv + d), b = texture2D(tFig, vUv - d);
        bool fa = a.w > .5, fb = b.w > .5;
        if (r < 2 && !strand && (loose(a) || loose(b))) {
          wisps = true;
          if (r == 1 && loose(a) && (!fig || f.z > a.z)) fill += vec4(texture2D(tScene, vUv + d).rgb, 1.);
          if (r == 1 && loose(b) && (!fig || f.z > b.z)) fill += vec4(texture2D(tScene, vUv - d).rgb, 1.);
        }
        if (fa != fig || fb != fig) {
          if (fig ? !strand : (fa && !loose(a)) || (fb && !loose(b))) outline = max(outline, r==2 ? .65 : k);
          continue;
        }
        if (strand || loose(a) || loose(b)) { if (r < 2 && (before(f, a) || before(f, b))) inner = max(inner, k*.9); continue; }
        float bend = 1. - dot(facing(a), facing(b)), jump = a.z + b.z - 2.*f.z;
        if (fig) {
          bool still = hair || (plain(f) && plain(a) && plain(b)), jaw = plain(a) != plain(b);
          if (!still) inner = max(inner, (r==2 ? .6 : k)*smoothstep(.95, 1.2, bend));        // past a right angle, press harder
          if (r > 1) continue;
          if (abs(a.w-f.w) > .5 || abs(b.w-f.w) > .5) inner = max(inner, k*.9);
          inner = max(inner, k*smoothstep(.8, 1.6, jump/((still ? .012 : jaw ? .0008 : .0035) + reach*(jaw ? .5 : .9))));
          if (!still) inner = max(inner, k*.8*smoothstep(.34, .75, bend));     // hair is all creases
        } else if (r < 2 && f.w < -.5) {
          float far = 1. - smoothstep(1., 9., f.z);
          float s = max(step(.5, abs(a.w-f.w)) + step(.5, abs(b.w-f.w)), smoothstep(.8, 1.8, jump/(.03 + reach*1.5)));
          stone = max(stone, k*far*max(min(s,1.), .8*smoothstep(.3, .8, bend)));
        }
      }
    }
    vec3 raw = texture2D(tScene, vUv).rgb, col = fig || wisps ? raw : brushed();
    if (fill.w > 3.5) col = mix(col, fill.rgb/fill.w, .8);      // a pinhole between strands would sparkle
    col = mix(col, col*.22 + vec3(.012,.005,.004), stone*(.55 + .35*wob));
    col = mix(col, col*.10 + vec3(.010,.004,.005), inner*uInk);
    col = mix(col, vec3(.006,.003,.006), outline*uInk);
    gl_FragColor = vec4(col, 1.);
  }`;

export const BRIGHT = `
  precision highp float; varying vec2 vUv; uniform sampler2D tIn;
  void main(){ vec3 c = min(texture2D(tIn, vUv).rgb, vec3(12.)); float l = max(c.r,max(c.g,c.b));
    gl_FragColor = vec4(c*smoothstep(.75, 1.7, l), 1.); }`;
export const BLUR = `
  precision highp float; varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uDir;
  void main(){ vec3 c = texture2D(tIn,vUv).rgb*.227;
    c += (texture2D(tIn,vUv+uDir*1.385).rgb + texture2D(tIn,vUv-uDir*1.385).rgb)*.316;
    c += (texture2D(tIn,vUv+uDir*3.231).rgb + texture2D(tIn,vUv-uDir*3.231).rgb)*.0703;
    gl_FragColor = vec4(c,1.); }`;

const GRADE = `
  precision highp float; varying vec2 vUv;
  uniform sampler2D tIn, tB0, tB1, tB2; uniform vec2 uTexel; uniform float uTime, uPx, uExposure, uFade, uHit, uAspect;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
  float lum(vec3 c){ return dot(film(c*uExposure), vec3(.3,.59,.11)); }
  void main(){
    // soften stair-steps along whichever way the edge runs
    vec3 c = texture2D(tIn, vUv).rgb;
    float n=lum(texture2D(tIn,vUv+vec2(0.,uTexel.y)).rgb), s=lum(texture2D(tIn,vUv-vec2(0.,uTexel.y)).rgb);
    float e=lum(texture2D(tIn,vUv+vec2(uTexel.x,0.)).rgb), w=lum(texture2D(tIn,vUv-vec2(uTexel.x,0.)).rgb);
    vec2 g = vec2(n-s, w-e); float gl = length(g);
    if (gl > .06) { g = g/gl*uTexel; c = c*.4 + (texture2D(tIn,vUv+g*.75).rgb + texture2D(tIn,vUv-g*.75).rgb)*.3; }

    c += texture2D(tB0,vUv).rgb*.22 + texture2D(tB1,vUv).rgb*.26 + texture2D(tB2,vUv).rgb*.34;
    c *= uExposure;
    c = film(c);
    float l = dot(c, vec3(.3,.59,.11));
    // shadows to plum and bottle green, lights to old varnish
    c = mix(c, c*vec3(.86,.93,1.10) + vec3(.010,.004,.016), 1.-smoothstep(0.,.35,l));
    c = mix(c, c*vec3(1.07,1.0,.84), smoothstep(.3,.9,l));
    c = mix(vec3(l), c, 1.08);
    vec2 q = (vUv-.5)*vec2(min(uAspect,1.9)/1.6, 1.);
    c *= 1. - smoothstep(.30,.86,length(q*vec2(.92,1.05)))*.82;
    c += vec3(.5,.03,.02)*uHit*smoothstep(.2,.75,length(q));
    // canvas: a weave, and pigment lying unevenly on it
    vec2 p = vUv/uTexel/uPx;
    float weave = (sin(p.x*2.1)*sin(p.y*2.1))*.010 + (noise(p*.55)-.5)*.028 + (noise(p*.03)-.5)*.03;
    c *= 1. + weave*1.3;
    c = pow(max(c,0.), vec3(1./2.2));
    c += (hash(p+fract(uTime)*61.)-.5)*.018;
    gl_FragColor = vec4(c*uFade, 1.);
  }`;

/* the number a piece of a figure goes by in pass 2, or the one it shares with another it is not to be told apart from. Hair has a part more, to be
   told from the rest, and loose hair another. What is plain, a neck, has less of one than either */
const numberOf = (o) => 1 + ((o.userData.as ?? o.id) % 500), hairy = ({ userData: { plain }, material: { userData: { hair, loose } } }) => (hair ? (loose ? 0.75 : 0.5) : plain ? 0.25 : 0);
/* and what the shader makes of that, for each part of the piece. For pieces that have been put together into one: see view/inked/bundle.js */
export const tagOf = (o) => (part) => 1 + ((numberOf(o) * 37 + part * 11) % 509) + hairy(o);

/* pass 2's material, put over the whole scene: which way each point faces,
   how far off it is, and which piece of what it belongs to */
export function pieces() {
  const U = (v) => ({ value: v });
  const figMat = new THREE.ShaderMaterial({
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      attribute float part;
      attribute vec3 whole;      // see whole in view/inked/shapes.js. Nothing, on whatever does not have it
      attribute vec4 stir;       // nor this: see swayed in wind.js
      uniform vec3 uGone; uniform float uTime;
      ${WINDY}
      varying vec3 vN, vAt; varying float vZ, vSide; varying vec2 vU; flat varying float vPart;
      void main(){ vU = uv; vPart = part;
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        vN = transformedNormal;
        #include <begin_vertex>
        transformed = swayed(transformed, stir, uTime);
        #include <skinning_vertex>
        #include <project_vertex>
        vZ = -mvPosition.z;
        vAt = (inverse(viewMatrix)*mvPosition).xyz;
        vSide = dot(whole.z > .5 ? (modelMatrix*vec4(whole.x, 0., whole.y, 1.)).xz : vAt.xz, uGone.xy) - uGone.z; }`,
    fragmentShader: `varying vec3 vN, vAt; varying float vZ, vSide; varying vec2 vU; flat varying float vPart; uniform vec3 uFacing; uniform sampler2D uCut, uCrease; uniform float uHasCut, uHasCrease, uId, uFocus, uHair, uBurns, uFades; ${ASH}
      void main(){ if (vSide > 0. || (uBurns > .5 && ashLeft(vAt) < 0.)) discard;
        if (uHasCut > .5 && texture2D(uCut, vU).a < .5) discard;
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.);
        if (uHasCrease > .5) {
          vec3 fold = texture2D(uCrease, vU).rgb*2. - 1.;
          float aside = (viewMatrix*vec4(uFacing, 0.)).x, right = smoothstep(.10, .26, aside);     // looking to the right of the screen. Square on, the left is drawn
          fold.x *= mix(1., vU.x > .5 ? right : 1. - right, step(0., fold.z));
          fold.x *= 1. - step(0., fold.z)*(1. - smoothstep(.5, .95, fold.z))*smoothstep(.28, .45, abs(aside));     // a nose has a true edge there by now
          vec2 across = vec2(dFdx(vU.x), dFdy(vU.x)), up = vec2(dFdx(vU.y), dFdy(vU.y));      // which way the map lies on the screen
          n = normalize(n + vec3(across/max(length(across), 1e-9)*fold.x + up/max(length(up), 1e-9)*fold.y, 0.)*2.);
        }
        gl_FragColor = vec4(n.x + 4.*uFades, n.y, vZ - uFocus, uId > 0. ? 1. + mod(uId*37. + vPart*11., 509.) + uHair : uId < 0. ? uId : vPart); }`,
    uniforms: { uCut: U(null), uHasCut: U(0), uCrease: U(null), uHasCrease: U(0), uFacing: U(new THREE.Vector3()), uId: U(0), uFocus: U(5), uHair: U(0), uGone: U(new THREE.Vector3(0, 0, 1)), uBurns: U(0), uFades: U(0), ...ashU, ...air }, side: THREE.DoubleSide,
  });
  Object.assign(figMat.defaultAttributeValues, { stir: [0, 0, 0, 0], whole: [0, 0, 0] });      // what a mesh without them has there
  // torn cloth keeps its tears in this pass too, and every mesh its own number: above zero for a figure's, below for the rest, and none for one that has it written on its points
  const here = figMat.uniforms.uGone.value;
  figMat.onBeforeRender = (r, s, c, g, obj) => {
    const cut = obj.material.alphaTest > 0 ? obj.material.map : null;
    figMat.uniforms.uCut.value = cut;
    figMat.uniforms.uHasCut.value = cut ? 1 : 0;
    figMat.uniforms.uCrease.value = obj.material.userData.crease || null;
    figMat.uniforms.uHasCrease.value = obj.material.userData.crease ? 1 : 0;
    if (obj.material.userData.facing) figMat.uniforms.uFacing.value.copy(obj.material.userData.facing);
    figMat.uniforms.uId.value = obj.userData.bundle ? 0 : obj.userData.figure ? numberOf(obj) : -1 - (obj.id % 1000);
    figMat.uniforms.uHair.value = hairy(obj);
    figMat.uniforms.uGone.value = obj.material.userData.gone?.value ?? here;   // what has been lifted out of the picture has no lines either: see uGone in view/inked/gouache.js
    const going = obj.material.defines?.ASH ? 1 : 0, faint = faintU.uFaint.value < 1;
    figMat.uniforms.uBurns.value = faint ? 0 : going;       // nor has what has fallen to ash
    figMat.uniforms.uFades.value = faint ? going : 0;       // whoever fades is drawn whole here, and marked: the pen presses less hard on him, see faint() in view/inked/paper.js
    figMat.uniformsNeedUpdate = true;
  };
  return figMat;
}

export function createPainter(renderer, { quality = 1 } = {}) {
  const half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const rtScene = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: true, samples: quality > 0 ? 4 : 0 });
  rtScene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  // half floats: distance is kept from the point the camera looks at, where they are fine enough for a nose
  const rtFig = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const rtPaint = new THREE.WebGLRenderTarget(4, 4, half);
  const blooms = [0, 1, 2].map(() => [new THREE.WebGLRenderTarget(4, 4, half), new THREE.WebGLRenderTarget(4, 4, half)]);

  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const pass = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false });
  const U = (v) => ({ value: v });

  const paint = pass(PAINT, { tScene: U(rtScene.texture), tFig: U(rtFig.texture), uTexel: U(new THREE.Vector2()), uPx: inkShared.uPx, uInk: U(0.97), uSpan: U(0.003) }, { BRUSH: quality > 0 ? 4 : 3, HAIR: 1.15 });
  const bright = pass(BRIGHT, { tIn: U(rtPaint.texture) });
  const blur = pass(BLUR, { tIn: U(null), uDir: U(new THREE.Vector2()) });
  const grade = pass(GRADE, {
    tIn: U(rtPaint.texture), tB0: U(blooms[0][0].texture), tB1: U(blooms[1][0].texture), tB2: U(blooms[2][0].texture),
    uTexel: U(new THREE.Vector2()), uTime: U(0), uPx: inkShared.uPx, uExposure: U(1.25), uFade: U(1), uHit: U(0), uAspect: U(1.7),
  });

  const figMat = pieces();

  const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };

  return {
    grade: grade.uniforms,
    depth: { tDepth: U(rtScene.depthTexture), uRes: U(new THREE.Vector2()), uNear: U(0.1), uFar: U(100) },
    size(w, h) {
      rtScene.setSize(w, h); rtFig.setSize(w, h); rtPaint.setSize(w, h);
      blooms.forEach((b, i) => b.forEach((t) => t.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2)))));
      paint.uniforms.uTexel.value.set(1 / w, 1 / h);
      grade.uniforms.uTexel.value.set(1 / w, 1 / h);
      grade.uniforms.uAspect.value = w / h;
      inkShared.uPx.value = Math.max(0.6, h / 1080);
      this.depth.uRes.value.set(w, h);
    },
    /* dist: from the camera to what it is looking at */
    render(scene, fxScene, camera, time, dist) {
      this.depth.uNear.value = camera.near;
      this.depth.uFar.value = camera.far;
      figMat.uniforms.uFocus.value = dist;
      paint.uniforms.uSpan.value = (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / rtFig.height;
      grade.uniforms.uTime.value = time;
      renderer.autoClear = true;
      renderer.setClearColor(0x000000, 0);

      camera.layers.set(0);
      renderer.setRenderTarget(rtScene);
      renderer.render(scene, camera);

      camera.layers.set(INK_LAYER);
      scene.overrideMaterial = figMat;
      const shadows = renderer.shadowMap.autoUpdate;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rtFig);
      renderer.render(scene, camera);
      scene.overrideMaterial = null;
      renderer.shadowMap.autoUpdate = shadows;
      camera.layers.set(0);

      draw(paint, rtPaint);
      renderer.autoClear = false;
      renderer.setRenderTarget(rtPaint);
      renderer.render(fxScene, camera);
      renderer.autoClear = true;

      let src = rtPaint;
      blooms.forEach(([a, b], i) => {
        const mat = i ? blur : bright;
        if (i) { blur.uniforms.tIn.value = src.texture; blur.uniforms.uDir.value.set(0, 0); }
        draw(mat, a);
        for (let k = 0; k < 2; k++) {
          blur.uniforms.tIn.value = a.texture; blur.uniforms.uDir.value.set((1 + k) / a.width, 0); draw(blur, b);
          blur.uniforms.tIn.value = b.texture; blur.uniforms.uDir.value.set(0, (1 + k) / a.height); draw(blur, a);
        }
        src = a;
      });
      draw(grade, null);
    },
    dispose() { [rtScene, rtFig, rtPaint, ...blooms.flat()].forEach((t) => t.dispose()); },
  };
}
