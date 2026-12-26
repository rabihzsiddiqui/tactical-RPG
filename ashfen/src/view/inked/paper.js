/* the frame of the inked look, in passes:

     1  the board and the figures in flat paint, with depth
     2  the same again as shapes only, by pieces() in remake/paint.js: which
        way each point faces, how far off, and which piece of what it is
     3  ink, drawn round what 2 shows, over 1
     4  brushwork: dust, trails and the rest, tested against 1's depth
     5  health bars, which belong to the board and not to the picture
     6  the sheet it is all painted on: chalky blacks, grain, a softer edge

   Passes 1, 2 and 5 are the one scene seen through three sets of layers. */

import * as THREE from "three";
import { INK_LAYER } from "../../remake/fighter.js";
import { inkShared } from "../../remake/ink.js";
import { pieces } from "../../remake/paint.js";
import { NO_OUTLINE_LAYER } from "../meshes.js";

export const BAR_LAYER = 3;

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;
const NOISE = `
  float hash(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }`;

/* the pen. The rules for where a line goes are the ones remake/paint.js
   sets out: a figure's outline, a seam between two pieces, a fold, a crease.
   What differs is the weight. A unit on the map is a tenth of the height it
   has in the 1 to 1 scene, so its inside lines are drawn finer and fewer
   there, or it would fill up with ink. uClose says which of the two it is. */
const INK = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tScene, tFig;
  uniform vec2 uTexel; uniform float uPx, uSpan, uClose;
  ${NOISE}
  bool loose(vec4 f){ return f.w > .5 && fract(f.w) > .6; }     // hair, which has no outline
  bool before(vec4 f, vec4 o){ return loose(f) != loose(o) && (loose(f) ? f.z - o.z : o.z - f.z) > .012; }
  vec3 facing(vec4 f){ return vec3(f.xy, sqrt(max(0., 1.-dot(f.xy,f.xy)))); }
  // the figures' paint is mixed for lamplight. This brings it to daylight, as flat as the board's
  vec3 daylight(vec3 x){ x = pow(x*mix(1.7, 1.35, uClose), vec3(mix(.70, .80, uClose))); x = clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14), 0., 1.);
    return max(mix(vec3(dot(x, vec3(.3,.59,.11))), x, mix(1.45, 1.12, uClose)), 0.); }      // and small things need their colour strong
  void main(){
    vec4 f = texture2D(tFig, vUv);
    bool fig = f.w > .5, hair = fig && fract(f.w) > .25, strand = loose(f);
    vec2 px = vUv/uTexel/uPx;
    float wob = noise(px*.045);
    float outline = 0., inner = 0., thing = 0.;
    vec2 ax[4];
    ax[0]=vec2(1.,0.); ax[1]=vec2(0.,1.); ax[2]=vec2(.707,.707); ax[3]=vec2(.707,-.707);
    for (int r=0; r<3; r++) {
      float pen = mix(1., 1.3, uClose), w = max(uPx*(pen + wob*pen), .8)*(.5 + .5*float(r)), k = r==0 ? 1. : r==1 ? .85 : .35;
      float reach = w*uSpan;
      for (int i=0; i<4; i++) {
        vec2 d = ax[i]*uTexel*w;
        vec4 a = texture2D(tFig, vUv + d), b = texture2D(tFig, vUv - d);
        bool fa = a.w > .5, fb = b.w > .5;
        if (fa != fig || fb != fig) {
          // up on the map the line lies outside the unit, or a thin blade would be all line, and even hair has one
          if (fig ? !strand : (fa && !loose(a)) || (fb && !loose(b))) outline = max(outline, (r==2 ? .65 : k)*(fig ? mix(.22, 1., uClose) : 1.));
          else if (!fig) outline = max(outline, k*.8*(1.-uClose));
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
          if (f.w < -.5) thing = max(thing, k*s);
        }
      }
    }
    vec3 col = texture2D(tScene, vUv).rgb;
    if (fig) col = daylight(col);
    vec3 ink = vec3(.022,.012,.030);
    // a brush pen, going dry here and there
    float dry = .80 + .20*smoothstep(.2, .5, noise(px*vec2(.35,.5)));
    col = mix(col, col*.16 + ink*.8, thing*dry*mix(.70, .88, uClose));
    col = mix(col, col*.10 + ink*.7, inner*mix(.5, .97, uClose));
    col = mix(col, ink*.5, outline*.96);
    gl_FragColor = vec4(col, 1.);
  }`;

const SHEET = `
  precision highp float; varying vec2 vUv;
  uniform sampler2D tIn; uniform vec2 uTexel; uniform float uPx, uAspect, uHit, uClose, uFlat;
  ${NOISE}
  float lum(vec3 c){ return dot(c, vec3(.3,.59,.11)); }
  // cold pressed paper: a tooth of soft lumps, with fibres in it
  float tooth(vec2 p){ return noise(p*.62)*.55 + noise(p*1.37+9.)*.30 + noise(p*vec2(.16,.9)+31.)*.15; }
  void main(){
    vec3 c = texture2D(tIn, vUv).rgb;
    float n=lum(texture2D(tIn,vUv+vec2(0.,uTexel.y)).rgb), s=lum(texture2D(tIn,vUv-vec2(0.,uTexel.y)).rgb);
    float e=lum(texture2D(tIn,vUv+vec2(uTexel.x,0.)).rgb), w=lum(texture2D(tIn,vUv-vec2(uTexel.x,0.)).rgb);
    vec2 g = vec2(n-s, w-e); float gl = length(g);
    if (gl > .05) { g = g/gl*uTexel; c = c*.4 + (texture2D(tIn,vUv+g*.75).rgb + texture2D(tIn,vUv-g*.75).rgb)*.3; }
    c = pow(clamp(c, 0., 1.), vec3(1./2.2));
    float l = lum(c);
    // gouache dries with chalk in it: nothing quite black, nothing quite white, and a little grey in every colour
    c = mix(vec3(l), c, .93);
    c = mix(vec3(.085,.062,.105), vec3(.965,.935,.875), c);
    vec2 p = vUv/uTexel/uPx;
    float t = tooth(p), lit = t - tooth(p + vec2(1.1, -1.1));        // the light rakes across the sheet from the upper left
    float tone = lum(c);
    c *= 1. + lit*.26*(.55 + .45*tone);
    // the pigment settles into the hollows, more where it is dark; pools of it dry unevenly
    c *= 1. - (smoothstep(.62,.30,t)*.075)*(1.25-tone);
    c += (smoothstep(.70,.86,t))*.055*(1.-tone);
    c *= 1. + (noise(p*.021)-.5)*.03 + (noise(p*.006+4.)-.5)*.04;
    vec2 q = (vUv-.5)*vec2(min(uAspect,1.9)/1.6, 1.);
    float edge = smoothstep(.34,.92,length(q*vec2(.94,1.05)))*mix(1., .1, uFlat);
    c = mix(c, c*vec3(.50,.42,.56), edge*mix(.40, .55, uClose));
    c = mix(c, vec3(.62,.12,.10), uHit*smoothstep(.25,.8,length(q))*.6);
    gl_FragColor = vec4(c, 1.);
  }`;

export function createPaper(renderer) {
  const half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const rtScene = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: true, samples: 4 });
  rtScene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const rtFig = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const rtInk = new THREE.WebGLRenderTarget(4, 4, half);

  const quadCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
  quad.frustumCulled = false;
  const quadScene = new THREE.Scene();
  quadScene.add(quad);
  const U = (v) => ({ value: v });
  const pass = (frag, uniforms) => new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: frag, uniforms, depthTest: false, depthWrite: false });
  const texel = U(new THREE.Vector2()), close = U(0);
  const ink = pass(INK, { tScene: U(rtScene.texture), tFig: U(rtFig.texture), uTexel: texel, uPx: inkShared.uPx, uSpan: U(0.003), uClose: close });
  const sheet = pass(SHEET, { tIn: U(rtInk.texture), uTexel: texel, uPx: inkShared.uPx, uAspect: U(1.7), uHit: U(0), uClose: close, uFlat: U(0) });
  const shapes = pieces();
  const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };

  return {
    sheet: sheet.uniforms,
    depth: { tDepth: U(rtScene.depthTexture), uRes: U(new THREE.Vector2()), uNear: U(0.1), uFar: U(100) },
    size(w, h) {
      for (const t of [rtScene, rtFig, rtInk]) t.setSize(w, h);
      texel.value.set(1 / w, 1 / h);
      sheet.uniforms.uAspect.value = w / h;
      inkShared.uPx.value = Math.max(0.6, h / 1080);
      this.depth.uRes.value.set(w, h);
    },
    /* dist: how far the camera is from what it looks at. near: 0 over the
       map, 1 in the 1 to 1 scene. target: null for the screen */
    render(scene, fxScene, camera, { dist, near, lines = true, target = null }) {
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
      renderer.shadowMap.autoUpdate = false;

      renderer.setRenderTarget(rtFig);
      if (lines) {
        camera.layers.set(INK_LAYER);
        scene.overrideMaterial = shapes;
        renderer.render(scene, camera);
        scene.overrideMaterial = null;
      } else renderer.clear();
      draw(ink, rtInk);

      renderer.autoClear = false;
      renderer.setRenderTarget(rtInk);
      if (fxScene) { camera.layers.set(0); renderer.render(fxScene, camera); }
      camera.layers.set(BAR_LAYER);
      renderer.render(scene, camera);
      camera.layers.set(0);
      renderer.autoClear = true;
      draw(sheet, target);

      renderer.shadowMap.autoUpdate = auto; renderer.autoClear = clear; renderer.setClearColor(back, alpha);
    },
    dispose() { [rtScene, rtFig, rtInk].forEach((t) => t.dispose()); [ink, sheet, shapes].forEach((m) => m.dispose()); },
  };
}
