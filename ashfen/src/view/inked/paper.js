/* the frame of the inked look, in passes:

     1  the board and the figures in flat paint, with depth
     2  the same again as shapes only, by pieces() in remake/paint.js: which
        way each point faces, how far off, and which piece of what it is
     3  ink, drawn round what 2 shows, over 1. In the 1 to 1 scene whatever
        is behind the figures is gone over with a brush first, on a sheet
        half the size, for a brush is much too broad to show the difference
        and has a great many hairs
     4  brushwork: flames, dust, trails and the rest, tested against 1's depth
     5  while the camera falls or rises: everything smeared along the way it
        went past the lens
     6  health bars, which belong to the board and not to the picture
     7  the glow of what is bright
     8  the sheet it is all painted on: night colours, grain, a dark edge

   Passes 1, 2 and 6 are the one scene seen through three sets of layers.
   Close to, 3, 7 and 8 do what remake/paint.js does, so that the 1 to 1
   scene looks like the first duel. */

import * as THREE from "three";
import { INK_LAYER } from "../../remake/fighter.js";
import { grain, grains } from "../../remake/grain.js";
import { inkShared } from "../../remake/ink.js";
import { VEILED, faintU } from "../../remake/ash.js";
import { BLUR, BRIGHT, BRUSHED, pieces } from "../../remake/paint.js";
import { NO_OUTLINE_LAYER } from "../meshes.js";
import { byKind, byPaint } from "./prepare.js";
import { TILE, land } from "./figure.js";

export const BAR_LAYER = 3;

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const NOISE = grain("chalk");

/* how much is left of what a dot of pass 2 shows: all of it, but for those who fade, see fade() in remake/ash.js. Needs uFaint */
const FAINT = `float faint(vec4 f){ return f.x > 2. ? uFaint : 1.; }`;

/* the pen. The rules for where a line goes are the ones remake/paint.js
   sets out: a figure's outline, a seam between two pieces, a fold, a crease.
   What differs is the weight. A unit on the map is a tenth of the height it
   has in the 1 to 1 scene, so its inside lines are drawn finer and fewer
   there, or it would fill up with ink. uClose says which of the two it is. */
const INK = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tScene, tFig, tBrushed;
  uniform vec2 uTexel; uniform float uPx, uSpan, uClose, uFaint;
  ${NOISE} ${FAINT} ${VEILED}
  bool loose(vec4 f){ return f.w > .5 && fract(f.w) > .6; }     // hair, which has no outline
  bool before(vec4 f, vec4 o){ return loose(f) != loose(o) && (loose(f) ? f.z - o.z : o.z - f.z) > .012; }
  vec3 facing(vec4 f){ if (f.x > 2.) f.x -= 4.; return vec3(f.xy, sqrt(max(0., 1.-dot(f.xy,f.xy)))); }
  // on the map a unit is a hand high, and has to be told from the night at a glance: its darks are opened up and its colour made strong
  vec3 held(vec3 x){ vec3 up = pow(min(x, 1.)*.80, vec3(.80)); up = max(mix(vec3(dot(up, vec3(.3,.59,.11))), up, 1.35), 0.); return mix(up, x, smoothstep(.1, .9, uClose)); }
  void main(){
    vec4 f = texture2D(tFig, vUv);
    bool fig = f.w > .5, hair = fig && fract(f.w) > .25, strand = loose(f);
    vec2 px = vUv/uTexel/uPx;
    float wob = noise(px*.045);
    float outline = 0., inner = 0., thing = 0.;
    bool wisps = false; vec4 fill = vec4(0.);      // strands of hair beside this pixel, as in remake/paint.js
    vec2 ax[4];
    ax[0]=vec2(1.,0.); ax[1]=vec2(0.,1.); ax[2]=vec2(.707,.707); ax[3]=vec2(.707,-.707);
    for (int r=0; r<3; r++) {
      float pen = mix(1., 1.3, uClose), w = max(uPx*(pen + wob*pen), .8)*(.5 + .5*float(r)), k = r==0 ? 1. : r==1 ? .85 : .35;
      float reach = w*uSpan;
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
          // up on the map the line lies outside the unit, or a thin blade would be all line, and even hair has one
          if (fig ? !strand : (fa && !loose(a)) || (fb && !loose(b))) outline = max(outline, (r==2 ? .65 : k)*(fig ? mix(.22, 1., uClose) : 1.)*min(faint(a), faint(b)));
          else if (!fig) outline = max(outline, k*.8*(1.-uClose)*min(faint(a), faint(b)));
          continue;
        }
        if (strand || loose(a) || loose(b)) { if (r < 2 && (before(f, a) || before(f, b))) inner = max(inner, k*.9); continue; }
        float bend = 1. - dot(facing(a), facing(b)), jump = a.z + b.z - 2.*f.z;
        if (fig) {
          if (!hair) inner = max(inner, (r==2 ? .6*uClose : k)*smoothstep(.95, 1.2, bend));
          if (r > (uClose > .5 ? 1 : 0)) continue;
          if (abs(a.w-f.w) > .5 || abs(b.w-f.w) > .5) inner = max(inner, k*.9);
          inner = max(inner, k*smoothstep(.8, 1.6, jump/((hair ? .012 : .0035) + reach*.9)));
          if (!hair) inner = max(inner, k*.8*smoothstep(.34, .75, bend));
        } else if (r < 2) {
          bool board = f.w < -.5 && (a.w < -.5 || b.w < -.5);
          float s = smoothstep(.8, 1.8, jump/(.05 + reach*1.6));
          if (board) s = max(s, .8*smoothstep(.45, .95, bend)*(1. - smoothstep(20., 60., uSpan*900.)*.3));
          if (f.w < -.5) thing = max(thing, k*s*mix(1., 1. - smoothstep(4., 30., f.z), uClose));
        }
      }
    }
    vec3 col = texture2D(tScene, vUv).rgb;
    float left = faint(f);
    if (left < 1.) {      // the sixteen dots round this one, some his and some of what is behind him, make one colour. While he is nearly all there he stays as sharp as he was
      vec3 mean = (texture2D(tScene, vUv + uTexel*vec2(-.5,-.5)).rgb + texture2D(tScene, vUv + uTexel*vec2(1.5,-.5)).rgb + texture2D(tScene, vUv + uTexel*vec2(-.5,1.5)).rgb + texture2D(tScene, vUv + uTexel*vec2(1.5,1.5)).rgb)*.25;
      if (!veiled(gl_FragCoord.xy)) mean = mix(mean, col, smoothstep(.7, 1., left));
      col = mix(mean, held(mean), left);
      inner *= left; outline *= left;
    } else if (fig) col = held(col);
    else if (uClose > .02 && !wisps) col = mix(col, texture2D(tBrushed, vUv).rgb, smoothstep(0., .5, uClose));
    if (fill.w > 3.5) col = mix(col, fill.rgb/fill.w, .8*uClose);
    vec3 ink = vec3(.010,.006,.014);
    // a brush pen, going dry here and there
    float dry = .80 + .20*smoothstep(.2, .5, noise(px*vec2(.35,.5)));
    col = mix(col, col*.20 + ink*.8, thing*mix(dry*.8, .55 + .35*wob, uClose));
    col = mix(col, col*.10 + ink*.7, inner*mix(.5, .97, uClose));
    col = mix(col, ink*.5, outline*.96);
    gl_FragColor = vec4(col, 1.);
  }`;

const BACKDROP = `
  precision highp float; varying vec2 vUv; uniform sampler2D tScene, tFig; uniform vec2 uTexel; uniform float uPx;
  ${BRUSHED}
  void main(){ gl_FragColor = vec4(brushed(), 1.); }`;

/* what the shutter sees while the camera falls. Every point of the picture
   is put back where it was a frame ago, from its depth, the camera then and
   the size of the land then, and the picture is drawn out along the way
   between. uShut is how many frames long the shutter is open, so that the
   smear is as long on a slow screen as on a fast one. The figures are only
   smeared with themselves, or they would leave ghosts on the ground */
const SMEAR = `
  precision highp float; varying vec2 vUv;
  uniform sampler2D tIn, tDepth, tFig; uniform mat4 uBack, uThen; uniform vec3 uAt; uniform float uGrown, uShut, uAspect, uTaps, uFaint;
  ${FAINT}
  float figure(vec4 f){ return f.w > .5 ? faint(f) : 0.; }
  float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  void main(){
    float z = texture2D(tDepth, vUv).x;
    vec4 p = uBack*vec4(vec3(vUv, z)*2. - 1., 1.); p.xyz /= p.w;
    float fig = figure(texture2D(tFig, vUv));       // someone who fades is less and less of one
    if (z < .99999) p.xyz = uAt + (p.xyz - uAt)*mix(uGrown, 1., fig);
    vec4 q = uThen*vec4(p.xyz, 1.);
    vec2 went = q.w > .05 ? (vUv - (q.xy/q.w*.5 + .5))*uShut : vec2(0.);
    went *= mix(1., .45, fig);                     // the eye follows the two of them down
    float len = length(went*vec2(uAspect, 1.));
    if (len > .42) went *= .42/len;
    vec3 sum = vec3(0.); float n = 0., jit = hash(gl_FragCoord.xy) - .5;
    for (float i=0.; i<uTaps; i++) {
      vec2 uv = vUv + went*((i + jit + .5)/uTaps - .5);
      if (uv.x < 0. || uv.y < 0. || uv.x > 1. || uv.y > 1.) continue;
      float f = figure(texture2D(tFig, uv)), w = mix(mix(1., .04, f), mix(.35, 1., f), fig);
      sum += min(texture2D(tIn, uv).rgb, vec3(6.))*w; n += w;
    }
    vec3 c = n > 0. ? sum/n : texture2D(tIn, vUv).rgb;
    gl_FragColor = vec4(c, 1.);
  }`;

const SHEET = `
  precision highp float; varying vec2 vUv;
  uniform sampler2D tIn, tB0, tB1, tB2; uniform vec2 uTexel; uniform float uPx, uAspect, uHit, uClose, uPlain, uTime, uGrain; uniform vec2 uOff;
  ${NOISE}
  float lum(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
  vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
  // cold pressed paper: a tooth of soft lumps, with fibres in it
  float tooth(vec2 p){ return noise(p*.62)*.55 + noise(p*1.37+9.)*.30 + noise(p*vec2(.16,.9)+31.)*.15; }
  void main(){
    vec3 c = texture2D(tIn, vUv).rgb;
    float n=lum(film(texture2D(tIn,vUv+vec2(0.,uTexel.y)).rgb)), s=lum(film(texture2D(tIn,vUv-vec2(0.,uTexel.y)).rgb));
    float e=lum(film(texture2D(tIn,vUv+vec2(uTexel.x,0.)).rgb)), w=lum(film(texture2D(tIn,vUv-vec2(uTexel.x,0.)).rgb));
    vec2 g = vec2(n-s, w-e); float gl = length(g);
    if (gl > .05) { g = g/gl*uTexel; c = c*.4 + (texture2D(tIn,vUv+g*.75).rgb + texture2D(tIn,vUv-g*.75).rgb)*.3; }
    c += (texture2D(tB0,vUv).rgb*.22 + texture2D(tB1,vUv).rgb*.26 + texture2D(tB2,vUv).rgb*.34)*(1.-uPlain);
    c = film(c*1.25);
    float l = lum(c);
    // shadows to plum and bottle green, lights to old varnish
    c = mix(c, c*vec3(.86,.93,1.10) + vec3(.010,.004,.016), 1.-smoothstep(0.,.35,l));
    c = mix(c, c*vec3(1.07,1.0,.84), smoothstep(.3,.9,l));
    c = mix(vec3(l), c, 1.08);
    vec2 q = (vUv-.5)*vec2(min(uAspect,1.9)/1.6, 1.);
    c *= 1. - smoothstep(.30,.86,length(q*vec2(.92,1.05)))*mix(.52, .82, uClose)*(1.-uPlain);
    c += vec3(.5,.03,.02)*uHit*smoothstep(.2,.75,length(q));
    c = pow(max(c, 0.), vec3(1./2.2));
    // the light rakes across the sheet from the upper left. Up on the map the grain is the coarser, for there the picture is the smaller
    vec2 p = (vUv/uTexel + uOff)/uGrain;
    float t = tooth(p), lit = t - tooth(p + vec2(1.1, -1.1)), tone = lum(c), rough = mix(1., .55, uClose);
    c *= 1. + lit*.24*rough*(.55 + .45*tone);
    c *= 1. - smoothstep(.62,.30,t)*.075*rough*(1.25-tone);
    c += smoothstep(.70,.86,t)*.035*rough*(1.-tone);
    c *= 1. + (noise(p*.021)-.5)*.03 + (noise(p*.006+4.)-.5)*.04;
    c += (hash(p + fract(uTime)*61.)-.5)*.014;
    gl_FragColor = vec4(c, 1.);
  }`;

export function createPaper(renderer) {
  const half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const rtScene = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: true, samples: 4 });
  rtScene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const rtFig = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const rtBrushed = new THREE.WebGLRenderTarget(4, 4, half), rtInk = new THREE.WebGLRenderTarget(4, 4, half), rtSmear = new THREE.WebGLRenderTarget(4, 4, half);
  const blooms = [0, 1, 2].map(() => [new THREE.WebGLRenderTarget(4, 4, half), new THREE.WebGLRenderTarget(4, 4, half)]);

  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const U = (v) => ({ value: v });
  const pass = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms: frag.includes("uGrains") ? { ...grains("chalk"), ...uniforms } : uniforms, defines, depthTest: false, depthWrite: false });
  const texel = U(new THREE.Vector2()), close = U(0);
  const ink = pass(INK, { tScene: U(rtScene.texture), tFig: U(rtFig.texture), uTexel: texel, uPx: inkShared.uPx, uSpan: U(0.003), uClose: close, tBrushed: U(rtBrushed.texture), ...faintU });
  /* the brush reaches as far however many hairs it has */
  const REACH = 4.6, brushes = {};
  const brushOf = (hairs) => (brushes[hairs] ??= pass(BACKDROP, { tScene: U(rtScene.texture), tFig: U(rtFig.texture), uTexel: texel, uPx: inkShared.uPx }, { BRUSH: hairs, HAIR: (REACH / hairs).toFixed(2) }));
  let brush = null, wanted = null;
  const smear = pass(SMEAR, { tIn: U(rtInk.texture), tDepth: U(rtScene.depthTexture), tFig: U(rtFig.texture), uBack: U(new THREE.Matrix4()), uThen: U(new THREE.Matrix4()), uAt: U(new THREE.Vector3()), uGrown: U(1), uShut: U(0), uAspect: U(1.7), uTaps: U(22), ...faintU });
  const bright = pass(BRIGHT, { tIn: U(null) }), blur = pass(BLUR, { tIn: U(null), uDir: U(new THREE.Vector2()) });
  const sheet = pass(SHEET, { tIn: U(null), tB0: U(blooms[0][0].texture), tB1: U(blooms[1][0].texture), tB2: U(blooms[2][0].texture), uTexel: texel, uPx: inkShared.uPx, uAspect: U(1.7), uHit: U(0), uClose: close, uPlain: U(0), uTime: U(0), uGrain: inkShared.uPx, uOff: U(new THREE.Vector2()) });
  const rtAway = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), pixel = new Uint8Array(4);
  const then = { view: new THREE.Matrix4(), s: 1, moving: false };       // the camera and the land a frame ago
  const shapes = pieces();
  const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };

  return {
    away: false,             // draws where nobody sees it, and waits until it is done
    sheet: sheet.uniforms,
    sheets: { scene: rtScene, ink: rtInk },
    /* asks for the programs of all passes at once, and gives back what is made with them. They are ready when forged() in prepare.js says so */
    make() {
      const all = [ink, brush, smear, bright, blur, sheet, sheet], to = [rtInk, rtBrushed, rtSmear, rtInk, rtInk, rtAway, null];
      all.forEach((m, i) => { quad.material = m; renderer.setRenderTarget(to[i]); renderer.compile(quadScene, quadCam); });
      renderer.setRenderTarget(null);
      return all;
    },
    depth: { tDepth: U(rtScene.depthTexture), uRes: U(new THREE.Vector2()), uNear: U(0.1), uFar: U(100) },
    /* how finely it is all drawn, a row of FINISH. A brush that has not been
       used yet takes a while to make, so the old one goes on until it is
       done, which is what the answer waits for */
    async finish({ samples, hairs, taps }) {
      if (rtScene.samples !== samples) { rtScene.samples = samples; rtScene.dispose(); }
      smear.uniforms.uTaps.value = taps;
      const next = (wanted = brushOf(hairs));
      if (!brush) { brush = next; return; }
      quad.material = next; renderer.setRenderTarget(rtBrushed);
      const made = renderer.compileAsync(quadScene, quadCam);
      renderer.setRenderTarget(null);
      await made;
      if (next === wanted) brush = next;
    },
    size(w, h) {
      for (const t of [rtScene, rtFig, rtInk, rtSmear, rtAway]) t.setSize(w, h);
      rtBrushed.setSize(w >> 1, h >> 1);
      blooms.forEach((b, i) => b.forEach((t) => t.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2)))));
      texel.value.set(1 / w, 1 / h);
      sheet.uniforms.uAspect.value = smear.uniforms.uAspect.value = w / h;
      inkShared.uPx.value = Math.max(0.6, h / 1080);
      this.depth.uRes.value.set(w, h);
    },
    /* dist: how far the camera is from what it looks at. near: 0 over the
       map, 1 in the 1 to 1 scene. shut: how many frames long the shutter is
       open, or 0 for no smear. plain: without the glow and the dark edge.
       bars: whether there are any to be seen */
    render(scene, fxScene, camera, { dist, near, lines = true, shut = 0, plain = false, bars = false, time = 0 }) {
      this.depth.uNear.value = camera.near; this.depth.uFar.value = camera.far;
      shapes.uniforms.uFocus.value = dist;
      close.value = near;
      ink.uniforms.uSpan.value = (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / rtFig.height;
      const auto = renderer.shadowMap.autoUpdate, clear = renderer.autoClear, back = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
      renderer.autoClear = true;
      renderer.setClearColor(0x000000, 0);
      camera.layers.set(0); camera.layers.enable(NO_OUTLINE_LAYER);      // washes on the tiles, which take no lines
      renderer.setRenderTarget(rtScene);
      renderer.render(scene, camera);
      renderer.shadowMap.autoUpdate = scene.matrixWorldAutoUpdate = false;      // both are done, and hold for the rest of the frame

      renderer.setRenderTarget(rtFig);
      if (lines) {
        camera.layers.set(INK_LAYER);
        scene.overrideMaterial = shapes; renderer.setOpaqueSort(byKind);
        renderer.render(scene, camera);
        scene.overrideMaterial = null; renderer.setOpaqueSort(byPaint);
      } else renderer.clear();
      if (near > 0.02) draw(brush, rtBrushed);
      draw(ink, rtInk);

      renderer.autoClear = false;
      renderer.setRenderTarget(rtInk);
      if (fxScene) { camera.layers.set(0); renderer.render(fxScene, camera); }

      const now = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse), su = smear.uniforms;
      let out = rtInk;
      if (shut > 0 && then.moving) {
        su.uBack.value.copy(now).invert(); su.uThen.value.copy(then.view); su.uShut.value = shut;
        su.uAt.value.copy(land.at).multiplyScalar(TILE).setY(0); su.uGrown.value = then.s / land.s;
        draw(smear, out = rtSmear);
      }
      then.view.copy(now); then.s = land.s; then.moving = shut > 0;

      if (bars) { renderer.setRenderTarget(out); camera.layers.set(BAR_LAYER); renderer.render(scene, camera); }
      camera.layers.set(0);
      renderer.autoClear = scene.matrixWorldAutoUpdate = true;

      let src = out;
      blooms.forEach(([a, b], i) => {
        const mat = i ? blur : bright;
        mat.uniforms.tIn.value = src.texture;
        if (i) blur.uniforms.uDir.value.set(0, 0);
        draw(mat, a);
        for (let k = 0; k < 2; k++) {
          blur.uniforms.tIn.value = a.texture; blur.uniforms.uDir.value.set((1 + k) / a.width, 0); draw(blur, b);
          blur.uniforms.tIn.value = b.texture; blur.uniforms.uDir.value.set(0, (1 + k) / a.height); draw(blur, a);
        }
        src = a;
      });
      sheet.uniforms.tIn.value = out.texture; sheet.uniforms.uPlain.value = plain ? 1 : 0; sheet.uniforms.uTime.value = time;
      draw(sheet, this.away ? rtAway : null);
      if (this.away) renderer.readRenderTargetPixels(rtAway, 0, 0, 1, 1, pixel);

      renderer.shadowMap.autoUpdate = auto; renderer.autoClear = clear; renderer.setClearColor(back, alpha);
    },
    dispose() { [rtScene, rtFig, rtBrushed, rtInk, rtSmear, rtAway, ...blooms.flat()].forEach((t) => t.dispose()); [...Object.values(brushes), ink, smear, bright, blur, sheet, shapes].forEach((m) => m.dispose()); },
  };
}
