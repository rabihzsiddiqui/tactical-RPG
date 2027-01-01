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
import { BRIGHT, BRUSHED, pieces } from "../../remake/paint.js";
import { NO_OUTLINE_LAYER } from "../meshes.js";
import { byKind, byPaint } from "./prepare.js";
import { TILE, land } from "./figure.js";

export const BAR_LAYER = 3;

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const NOISE = grain("chalk");

const AFAR = 0.7;      // how much of the moon's line along their edges there is on the map, as a part of what there is in a fight
/* how much is left of what a dot of pass 2 shows: all of it, but for those who fade, see fade() in remake/ash.js. Needs uFaint */
const FAINT = `float faint(vec4 f){ return f.x > 2. ? uFaint : 1.; }`;

/* the pen. The rules for where a line goes are the ones remake/paint.js
   sets out: a figure's outline, a seam between two pieces, a fold, a crease.
   What differs is the weight. A unit on the map is a tenth of the height it
   has in the 1 to 1 scene, so its inside lines are drawn finer and fewer
   there, or it would fill up with ink. uClose says which of the two it is.

   In a fight the pen is not alone. Half of those who fight wear black, and
   what is behind them is night, so two things are done there to tell the
   one from the other. The moon, which is always somewhere behind them, draws
   a pale line along every edge that is turned to it, just inside the
   outline: uRim is which way it lies in the picture, and how strong it is.
   And mist hangs over the ground further off and up against the horizon,
   for a dark coat to stand out against. For as long as the light of a hit
   lasts it falls on both of them from where the blow landed, in one flat
   tone: uSpark is where that is, how far it goes and how strong it is. */
const INK = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tScene, tFig, tBrushed;
  uniform vec2 uTexel; uniform vec3 uRim, uSparkCol; uniform vec4 uSpark; uniform float uPx, uSpan, uClose, uFaint, uDist, uHorizon;
  ${NOISE} ${FAINT} ${VEILED}
  bool loose(vec4 f){ return f.w > .5 && fract(f.w) > .6; }     // hair, which has no outline
  bool plain(vec4 f){ return f.w > .5 && abs(fract(f.w) - .25) < .1; }     // a neck, which has its folds painted on it
  bool before(vec4 f, vec4 o){ return loose(f) != loose(o) && (loose(f) ? f.z - o.z : o.z - f.z) > .012; }
  vec3 facing(vec4 f){ if (f.x > 2.) f.x -= 4.; return vec3(f.xy, sqrt(max(0., 1.-dot(f.xy,f.xy)))); }
  // on the map a unit is a hand high, and has to be told from the night at a glance: its darks are opened up and its colour made strong
  vec3 held(vec3 x){ vec3 up = pow(min(x, 1.)*.80, vec3(.80)); up = max(mix(vec3(dot(up, vec3(.3,.59,.11))), up, 1.35), 0.); return mix(up, x, smoothstep(.1, .9, uClose)); }
  // whether there is nothing of anybody a way off, or only something a good deal further back
  float open(vec4 f, vec2 off){ vec4 o = texture2D(tFig, vUv + off*uTexel); return o.w < .5 ? 1. : smoothstep(.10, .30, o.z - f.z)*faint(o); }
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
          bool still = hair || (plain(f) && plain(a) && plain(b)), jaw = plain(a) != plain(b);
          if (!still) inner = max(inner, (r==2 ? .6*uClose : k)*smoothstep(.95, 1.2, bend));
          if (r > (uClose > .5 ? 1 : 0)) continue;
          if (abs(a.w-f.w) > .5 || abs(b.w-f.w) > .5) inner = max(inner, k*.9);
          inner = max(inner, k*smoothstep(.8, 1.6, jump/((still ? .012 : jaw ? .0008 : .0035) + reach*(jaw ? .5 : .9))));
          if (!still) inner = max(inner, k*.8*smoothstep(.34, .75, bend));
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
    if (fig && uRim.z > 0.) {
      float wide = clamp(.020/(uSpan*max(.2, 1. + f.z/uDist)), 1.6*uPx, 8.*uPx), from = 1.5*uPx;
      float rim = (open(f, uRim.xy*(from + wide*.45)) + open(f, uRim.xy*(from + wide)))*.5*smoothstep(-.15, .4, dot(facing(f).xy, uRim.xy));
      col = mix(col, col*.5 + vec3(.50,.68,.95), rim*uRim.z*left*(strand ? .2 : hair ? .5 : .85));
      if (uSpark.w > 0.) {
        vec2 to = (uSpark.xy - vUv)/uTexel; float away = length(to), near = 1. - smoothstep(.2, 1., away/uSpark.z); to /= max(away, 1.);
        float turned = dot(facing(f).xy, to), edge = (open(f, to*(from + wide*.6)) + open(f, to*(from + wide*1.4)))*.5*smoothstep(.0, .3, turned);
        col += uSparkCol*uSpark.w*near*((col*1.5 + .035)*smoothstep(.40, .48, turned + near*.2) + edge);
      }
    } else if (!fig && !wisps && uClose > .02) {
      float over = vUv.y - uHorizon, mist = f.w < -.5 ? smoothstep(3., 26., f.z)*exp(-max(over, 0.)*4.5) : exp(-abs(over)*9.);
      col = mix(col, vec3(.062,.074,.108), mist*(.8 + .4*noise(px*vec2(.004,.012)))*.5*uClose*step(.001, uRim.z));
    }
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

/* the glow, spread out one way. remake/paint.js goes over it twice, the second time in longer strides. This is what the two of them come to in one go,
   weight for weight, because to a phone it is the taking up of another sheet that costs, and not the few hairs more on the brush */
const GLOW = `
  precision highp float; varying vec2 vUv; uniform sampler2D tIn; uniform vec2 uDir;
  vec3 pair(float off){ return texture2D(tIn, vUv + uDir*off).rgb + texture2D(tIn, vUv - uDir*off).rgb; }
  void main(){ gl_FragColor = vec4(texture2D(tIn, vUv).rgb*.0956 + pair(1.4933)*.1891 + pair(3.4401)*.1505 + pair(5.3947)*.0741 + pair(7.3688)*.0296 + pair(9.2833)*.0084, 1.); }`;

const SHEET = `
  precision highp float; varying vec2 vUv;
  uniform sampler2D tIn, tB0, tB1, tB2; uniform vec2 uTexel; uniform float uPx, uAspect, uHit, uClose, uPlain, uTime, uGrain, uLines, uShock; uniform vec2 uOff, uBlow; uniform vec3 uTint;
  ${NOISE}
  float lum(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
  vec3 film(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.); }
  // cold pressed paper: a tooth of soft lumps, with fibres in it
  float tooth(vec2 p){ return noise(p*.62)*.55 + noise(p*1.37+9.)*.30 + noise(p*vec2(.16,.9)+31.)*.15; }
  // how much of the picture is lines that run in on the blow from its edges. Each is a wedge of its own length, and they are drawn anew a dozen times a second
  float rays(){
    vec2 d = (vUv - uBlow)*vec2(uAspect, 1.); float r = length(d)/mix(1., .66, step(uAspect, 1.)), u = (atan(d.y, d.x)/6.2832 + .5)*84., i = floor(u), s = floor(uTime*13.)*3.;
    float k = hash(vec2(i, s)), l = hash(vec2(i + 17., s)), open = .30 + .34*l, wide = .85*k*k*smoothstep(open, open + .9, r);
    return smoothstep(.0, .14, wide - abs(fract(u) - .5)*2.);
  }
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
    // whoever is hit on the player's side: the edge of the sheet runs red, and what is in the middle stays as it is
    if (uHit > 0.) { float red = uHit*smoothstep(.80, 1.30, length((vUv - .5)*2.) + (noise(vUv/uTexel/uPx*.012) - .5)*.22); c = mix(c, vec3(.34,.012,.018) + c*vec3(.7,.2,.2), red); }
    if (uShock > 0.) {      // the frame a great blow lands in: three flat tones, ink, a colour and the bare sheet
      float t = lum(film(texture2D(tIn, vUv).rgb*1.25))*1.25 + rays()*.9; vec3 three = mix(vec3(.012,.008,.020), uTint, smoothstep(.085,.105,t));
      c = mix(c, mix(three, vec3(.93,.89,.80), smoothstep(.27,.30,t)), uShock);
    } else if (uLines > 0.) c = mix(c, mix(uTint, vec3(.95,.92,.86), .75), rays()*uLines);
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
  const ink = pass(INK, { tScene: U(rtScene.texture), tFig: U(rtFig.texture), uTexel: texel, uPx: inkShared.uPx, uSpan: U(0.003), uClose: close, tBrushed: U(rtBrushed.texture), uRim: U(new THREE.Vector3()), uSpark: U(new THREE.Vector4()), uSparkCol: U(new THREE.Color()), uDist: U(5), uHorizon: U(0.5), ...faintU });
  /* the brush reaches as far however many hairs it has */
  const REACH = 4.6, brushes = {};
  const brushOf = (hairs) => (brushes[hairs] ??= pass(BACKDROP, { tScene: U(rtScene.texture), tFig: U(rtFig.texture), uTexel: texel, uPx: inkShared.uPx }, { BRUSH: hairs, HAIR: (REACH / hairs).toFixed(2) }));
  let brush = null, wanted = null;
  const smear = pass(SMEAR, { tIn: U(rtInk.texture), tDepth: U(rtScene.depthTexture), tFig: U(rtFig.texture), uBack: U(new THREE.Matrix4()), uThen: U(new THREE.Matrix4()), uAt: U(new THREE.Vector3()), uGrown: U(1), uShut: U(0), uAspect: U(1.7), uTaps: U(22), ...faintU });
  const bright = pass(BRIGHT, { tIn: U(null) }), glow = pass(GLOW, { tIn: U(null), uDir: U(new THREE.Vector2()) });
  const sheet = pass(SHEET, { tIn: U(null), tB0: U(blooms[0][0].texture), tB1: U(blooms[1][0].texture), tB2: U(blooms[2][0].texture), uTexel: texel, uPx: inkShared.uPx, uAspect: U(1.7), uHit: U(0), uClose: close, uPlain: U(0), uTime: U(0), uGrain: inkShared.uPx, uLines: U(0), uShock: U(0), uBlow: U(new THREE.Vector2(0.5, 0.5)), uTint: U(new THREE.Color(0.30, 0.012, 0.022)), uOff: U(new THREE.Vector2()) });
  const rtAway = new THREE.WebGLRenderTarget(4, 4, { depthBuffer: false }), pixel = new Uint8Array(4);
  const then = { view: new THREE.Matrix4(), s: 1, moving: false, lined: false };       // the camera and the land a frame ago, and whether its lines are still there
  const shapes = pieces(), moon = new THREE.Vector3(), level = new THREE.Vector3();
  const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };

  return {
    away: false,             // draws where nobody sees it
    /* until the graphics card is done with all of that */
    wait() { renderer.readRenderTargetPixels(rtAway, 0, 0, 1, 1, pixel); },
    sheet: sheet.uniforms,
    /* nothing of a blow is left on the sheet */
    clear() { for (const k of ["uHit", "uShock", "uLines"]) sheet.uniforms[k].value = 0; },
    sheets: { scene: rtScene, ink: rtInk },
    /* asks for the programs of all passes at once, and gives back what is made with them. They are ready when forged() in prepare.js says so */
    make() {
      const all = [ink, brush, smear, bright, glow, sheet, sheet], to = [rtInk, rtBrushed, rtSmear, rtInk, rtInk, rtAway, null];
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
      then.lined = false;
    },
    /* dist: how far the camera is from what it looks at. near: 0 over the
       map, 1 in the 1 to 1 scene. shut: how many frames long the shutter is
       open, or 0 for no smear. plain: without the glow and the dark edge.
       bars: whether there are any to be seen. spark: the light of a hit, from fx.js. again: whether the lines of the last frame will do for this one
       as well, if the camera is where it was */
    render(scene, fxScene, camera, { dist, near, lines = true, again = false, shut = 0, plain = false, spark = null, bars = false, time = 0 }) {
      this.depth.uNear.value = camera.near; this.depth.uFar.value = camera.far;
      shapes.uniforms.uFocus.value = dist;
      close.value = near;
      ink.uniforms.uSpan.value = (2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / rtFig.height;
      // not on a face that fills the picture, nor on a portrait, which are lit as they should be
      moon.copy(inkShared.uMoonDir.value).transformDirection(camera.matrixWorldInverse);
      ink.uniforms.uRim.value.set(moon.x, moon.y, 0).normalize().setZ(plain ? 0 : Math.max(near * THREE.MathUtils.smoothstep(dist, 1.8, 3.2), AFAR * (1 - near)) * THREE.MathUtils.lerp(1, 0.6, THREE.MathUtils.smoothstep(moon.z, 0, 0.8)));
      camera.getWorldDirection(level).setY(0).normalize().multiplyScalar(1000).add(camera.position).project(camera);
      ink.uniforms.uDist.value = dist; ink.uniforms.uHorizon.value = level.y * 0.5 + 0.5;
      if (spark) {
        const far = spark.far / ink.uniforms.uSpan.value; level.copy(spark.at).project(camera);
        ink.uniforms.uSpark.value.set(level.x * 0.5 + 0.5, level.y * 0.5 + 0.5, far, spark.left ** 1.5); ink.uniforms.uSparkCol.value.copy(spark.color);
        sheet.uniforms.uBlow.value.set(ink.uniforms.uSpark.value.x, ink.uniforms.uSpark.value.y);
      } else ink.uniforms.uSpark.value.w = 0;
      const auto = renderer.shadowMap.autoUpdate, clear = renderer.autoClear, back = renderer.getClearColor(new THREE.Color()), alpha = renderer.getClearAlpha();
      renderer.autoClear = true;
      renderer.setClearColor(0x000000, 0);
      camera.layers.set(0); camera.layers.enable(NO_OUTLINE_LAYER);      // washes on the tiles, which take no lines
      renderer.setRenderTarget(rtScene);
      renderer.render(scene, camera);
      renderer.shadowMap.autoUpdate = scene.matrixWorldAutoUpdate = false;      // both are done, and hold for the rest of the frame

      const now = camera.projectionMatrix.clone().multiply(camera.matrixWorldInverse);
      if (!(again && lines && then.lined && now.equals(then.view))) {
        renderer.setRenderTarget(rtFig);
        if (lines) {
          camera.layers.set(INK_LAYER);
          scene.overrideMaterial = shapes; renderer.setOpaqueSort(byKind);
          renderer.render(scene, camera);
          scene.overrideMaterial = null; renderer.setOpaqueSort(byPaint);
        } else renderer.clear();
      }
      then.lined = lines;
      if (near > 0.02) draw(brush, rtBrushed);
      draw(ink, rtInk);

      renderer.autoClear = false;
      renderer.setRenderTarget(rtInk);
      if (fxScene) { camera.layers.set(0); renderer.render(fxScene, camera); }

      const su = smear.uniforms;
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

      // each time on a sheet half as large as the last. That it becomes so by the way, the first time over it
      bright.uniforms.tIn.value = out.texture; draw(bright, blooms[0][0]);
      let src = blooms[0][0];
      for (const [a, b] of blooms) {
        glow.uniforms.tIn.value = src.texture; glow.uniforms.uDir.value.set(1 / a.width, 0); draw(glow, b);
        glow.uniforms.tIn.value = b.texture; glow.uniforms.uDir.value.set(0, 1 / a.height); draw(glow, src = a);
      }
      sheet.uniforms.tIn.value = out.texture; sheet.uniforms.uPlain.value = plain ? 1 : 0; sheet.uniforms.uTime.value = time;
      draw(sheet, this.away ? rtAway : null);

      renderer.shadowMap.autoUpdate = auto; renderer.autoClear = clear; renderer.setClearColor(back, alpha);
    },
  };
}
