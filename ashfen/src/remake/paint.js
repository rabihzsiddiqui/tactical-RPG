/* the frame, in passes.

     1  the world, lit, with its depth
     2  the figures alone: their normals and depth, no colour
     3  paint: the backdrop is brushed (a Kuwahara filter, which replaces
        each pixel with the calmest of the four patches round it, so
        texture melts into strokes and edges stay put). Figures are left
        crisp and get ink lines, found in the output of pass 2.
     4  fire, ash and light over the top, unbrushed, tested against 1's depth
     5  bloom, in three shrinking blurs
     6  grade: exposure, split tone, vignette, canvas grain, soft edges

   That split, inked figures on a painted ground, is how hand-drawn
   fantasy of the 1990s was made, and it is most of the look. */

import * as THREE from "three";
import { FIGURE_LAYER } from "./fighter.js";
import { inkShared } from "./ink.js";

const VERT = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }`;

const PAINT = `
  precision highp float;
  varying vec2 vUv;
  uniform sampler2D tScene, tDepth, tFig;
  uniform vec2 uTexel; uniform float uNear, uFar, uPx, uInk;
  float viewZ(vec2 uv){ float d = texture2D(tDepth, uv).r; return uNear*uFar/(uFar - d*(uFar-uNear)); }
  // figure sample: normal.xy, distance, and 1 where a figure is in front
  vec4 fig(vec2 uv){
    vec4 f = texture2D(tFig, uv);
    f.w *= step(f.z, viewZ(uv)*1.004 + .01);
    return f;
  }
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }

  vec3 brushed(){
    vec3 best = texture2D(tScene, vUv).rgb; float low = 1e9;
    for (int q=0; q<4; q++) {
      vec2 s = vec2(q==0||q==3 ? 1. : -1., q<2 ? 1. : -1.);
      vec3 m = vec3(0.), v = vec3(0.); float n = 0.;
      for (int j=0; j<=BRUSH; j++) for (int i=0; i<=BRUSH; i++) {
        vec2 uv = vUv + vec2(float(i), float(j))*s*uTexel*uPx*1.15;
        // never drag a figure's colour out into the backdrop
        float w = 1. - texture2D(tFig, uv).w;
        vec3 c = min(texture2D(tScene, uv).rgb, vec3(6.));
        m += c*w; v += c*c*w; n += w;
      }
      if (n < 3.) continue;
      m /= n; v = abs(v/n - m*m);
      float e = (v.r+v.g+v.b) / (dot(m,m)+.004);
      if (e < low) { low = e; best = m; }
    }
    return best;
  }

  void main(){
    vec4 f = fig(vUv);
    vec2 px = vUv/uTexel/uPx;
    float wob = noise(px*.045);                       // line weight swells and thins like a nib's
    float w = uPx*(.75 + wob*.85);
    vec3 col;
    float ink = 0.;
    float outside = 0.;
    vec2 dirs[4];
    dirs[0]=vec2(1.,0.); dirs[1]=vec2(-1.,0.); dirs[2]=vec2(0.,1.); dirs[3]=vec2(0.,-1.);
    for (int i=0;i<4;i++) {
      vec4 g = fig(vUv + dirs[i]*uTexel*w);
      vec4 g2 = fig(vUv + (dirs[i]+dirs[i<2 ? i+2 : 3-i])*uTexel*w*.8);
      outside = max(outside, max(abs(g.w-f.w), abs(g2.w-f.w)));
      if (g.w > .5 && f.w > .5) {
        float dz = g.z - f.z;
        ink = max(ink, smoothstep(.022, .05, dz) );                       // a fold or limb in front of another
        float bend = 1. - dot(vec3(f.xy, sqrt(max(0.,1.-dot(f.xy,f.xy)))), vec3(g.xy, sqrt(max(0.,1.-dot(g.xy,g.xy)))));
        ink = max(ink, smoothstep(.30,.62, bend)*(.45+.4*wob));            // a crease
      }
    }
    if (f.w > .5) col = texture2D(tScene, vUv).rgb; else col = brushed();
    ink = max(ink, outside);
    col = mix(col, col*.06 + vec3(.006,.003,.007), clamp(ink*uInk,0.,1.));
    gl_FragColor = vec4(col, 1.);
  }`;

const BRIGHT = `
  precision highp float; varying vec2 vUv; uniform sampler2D tIn;
  void main(){ vec3 c = min(texture2D(tIn, vUv).rgb, vec3(12.)); float l = max(c.r,max(c.g,c.b));
    gl_FragColor = vec4(c*smoothstep(.75, 1.7, l), 1.); }`;
const BLUR = `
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

export function createPainter(renderer, { quality = 1 } = {}) {
  const half = { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false };
  const rtScene = new THREE.WebGLRenderTarget(4, 4, { ...half, depthBuffer: true, samples: quality > 0 ? 4 : 0 });
  rtScene.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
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

  const paint = pass(PAINT, { tScene: U(rtScene.texture), tDepth: U(rtScene.depthTexture), tFig: U(rtFig.texture), uTexel: U(new THREE.Vector2()), uNear: U(0.1), uFar: U(100), uPx: inkShared.uPx, uInk: U(0.96) }, { BRUSH: quality > 0 ? 4 : 3 });
  const bright = pass(BRIGHT, { tIn: U(rtPaint.texture) });
  const blur = pass(BLUR, { tIn: U(null), uDir: U(new THREE.Vector2()) });
  const grade = pass(GRADE, {
    tIn: U(rtPaint.texture), tB0: U(blooms[0][0].texture), tB1: U(blooms[1][0].texture), tB2: U(blooms[2][0].texture),
    uTexel: U(new THREE.Vector2()), uTime: U(0), uPx: inkShared.uPx, uExposure: U(1.25), uFade: U(1), uHit: U(0), uAspect: U(1.7),
  });

  const figMat = new THREE.ShaderMaterial({
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      varying vec3 vN; varying float vZ; varying vec2 vU;
      void main(){ vU = uv;
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        vN = normalMatrix * objectNormal;
        #include <begin_vertex>
        #include <skinning_vertex>
        vec4 mv = modelViewMatrix * vec4(transformed, 1.); vZ = -mv.z; gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `varying vec3 vN; varying float vZ; varying vec2 vU; uniform sampler2D uCut; uniform float uHasCut;
      void main(){ if (uHasCut > .5 && texture2D(uCut, vU).a < .5) discard;
        vec3 n = normalize(vN) * (gl_FrontFacing ? 1. : -1.); gl_FragColor = vec4(n.xy, vZ, 1.); }`,
    uniforms: { uCut: U(null), uHasCut: U(0) }, side: THREE.DoubleSide,
  });
  // torn cloth keeps its tears in the line pass too
  figMat.onBeforeRender = (r, s, c, g, obj) => {
    const cut = obj.material.alphaTest > 0 ? obj.material.map : null;
    figMat.uniforms.uCut.value = cut;
    figMat.uniforms.uHasCut.value = cut ? 1 : 0;
    figMat.uniformsNeedUpdate = true;
  };

  const draw = (mat, target) => { quad.material = mat; renderer.setRenderTarget(target); renderer.render(quadScene, quadCam); };

  return {
    grade: grade.uniforms,
    depth: { tDepth: U(rtScene.depthTexture), uRes: U(new THREE.Vector2()), uNear: paint.uniforms.uNear, uFar: paint.uniforms.uFar },
    size(w, h) {
      rtScene.setSize(w, h); rtFig.setSize(w, h); rtPaint.setSize(w, h);
      blooms.forEach((b, i) => b.forEach((t) => t.setSize(Math.max(2, w >> (i + 2)), Math.max(2, h >> (i + 2)))));
      paint.uniforms.uTexel.value.set(1 / w, 1 / h);
      grade.uniforms.uTexel.value.set(1 / w, 1 / h);
      grade.uniforms.uAspect.value = w / h;
      inkShared.uPx.value = Math.max(0.6, h / 1080);
      this.depth.uRes.value.set(w, h);
    },
    render(scene, fxScene, camera, time) {
      paint.uniforms.uNear.value = camera.near;
      paint.uniforms.uFar.value = camera.far;
      grade.uniforms.uTime.value = time;
      renderer.autoClear = true;
      renderer.setClearColor(0x000000, 0);

      camera.layers.set(0);
      renderer.setRenderTarget(rtScene);
      renderer.render(scene, camera);

      camera.layers.set(FIGURE_LAYER);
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
