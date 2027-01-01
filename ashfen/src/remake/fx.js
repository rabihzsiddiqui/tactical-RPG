/* light and loose matter, drawn over the painted frame: candle flames,
   falling ash, embers, ground mist, sword trails and sparks, and what a
   dash leaves behind it, and the lightning of a critical blow. None of it
   writes depth; each material reads the scene's depth and fades itself out
   behind things, softly, so mist does not end in a line on a pillar. */

import * as THREE from "three";
import { bearing } from "./bearing.js";
import { seeded } from "./ornament.js";
import { createSpells } from "./spells.js";

export const SOFT = `
  uniform sampler2D tDepth; uniform vec2 uRes; uniform float uNear, uFar; varying float vZ;
  float clear(float soft){
    float d = texture2D(tDepth, gl_FragCoord.xy/uRes).r;
    float z = uNear*uFar/(uFar - d*(uFar-uNear));
    return clamp((z - vZ)/soft, 0., 1.);
  }`;
const NOISE = `
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }`;

/* flames: where the candles are. weather: ash, embers and mist, which are
   laid out for the hall and not for anywhere else. gone: the ground a fight
   is looked at across, as uGone in view/inked/gouache.js, where no flame is
   drawn either. glow: how much candlelight there is, for the dust */
export function createFx(depth, flames, { weather = true, gone = { value: new THREE.Vector3(0, 0, 1) }, glow = { value: 1 } } = {}) {
  const scene = new THREE.Scene();
  const time = { value: 0 };
  const mat = (o) => new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending, ...o, uniforms: { ...depth, uTime: time, ...o.uniforms } });
  const quad = (n, attrs) => {
    const g = new THREE.InstancedBufferGeometry();
    const p = new THREE.PlaneGeometry(1, 1);
    g.index = p.index; g.setAttribute("position", p.attributes.position); g.setAttribute("uv", p.attributes.uv);
    for (const [k, [arr, size]] of Object.entries(attrs)) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(arr), size));
    g.instanceCount = n;
    return g;
  };
  const put = (g, m, to = scene) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; to.add(o); return o; };
  /* what belongs to the hall and not to the fight hangs in here, to be moved
     with it: its flames, and its weather. wick is the size of a flame */
  const hall = new THREE.Group(), air = new THREE.Group(), wick = { value: 1 };
  scene.add(hall.add(air));
  /* the line a fight is fought along. Dust and the lines of a dash are given
     as if that were the x axis; this puts them where it is */
  const frame = { value: new THREE.Matrix4() };

  /* flames: a teardrop that leans and licks, and a wide faint glow */
  if (flames.length) put(quad(flames.length, { aPos: [flames.flatMap((f) => [f.x, f.y, f.z]), 3], aSeed: [flames.map((_, i) => i * 1.7), 1] }), mat({
    uniforms: { uWick: wick, uGone: gone },
    vertexShader: `attribute vec3 aPos; attribute float aSeed; uniform float uWick; uniform vec3 uGone; varying vec2 vUv; varying float vZ, vS;
      void main(){ vUv = uv; vS = aSeed; vec4 mv = modelViewMatrix*vec4(aPos + vec3(0.,.035,0.),1.); vZ = -mv.z - .1; mv.xy += position.xy*vec2(.5,.5)*uWick; gl_Position = projectionMatrix*mv;
        if (dot((modelMatrix*vec4(aPos,1.)).xz, uGone.xy) > uGone.z) gl_Position = vec4(2.,2.,2.,1.); }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vS; uniform float uTime; ${SOFT} ${NOISE}
      void main(){ vec2 p = (vUv-.5)*.5; float t = uTime*5.+vS*9.;
        float fl = .82+.18*noise(vec2(t,vS)); p.x += (noise(vec2(t*.6,vS+3.))-.5)*.035*smoothstep(-.02,.08,p.y);
        float y = (p.y+.030)/(.105*fl); float w = .0165*sqrt(max(0.,y))*(1.-y)*2.3;
        float body = smoothstep(w, w*.35, abs(p.x))*step(0.,y)*step(y,1.);
        vec3 c = mix(vec3(3.4,1.15,.22), vec3(4.6,3.1,1.35), smoothstep(.95,.1,y))*body;
        float r = length(p); c += vec3(1.,.38,.09)*(.0011/(r*r+.0035))*fl*smoothstep(.25,.05,r)*.55;
        gl_FragColor = vec4(c*clear(.05),1.); }`,
  }), hall);

  /* ash and embers share one drift: down and across for ash, up for embers */
  const rnd = seeded(2), N = 520, seeds = [], kinds = [];
  for (let i = 0; i < N; i++) { seeds.push(rnd(), rnd(), rnd()); kinds.push(i < 130 ? 1 : 0); }
  if (weather) put(quad(N, { aSeed: [seeds, 3], aKind: [kinds, 1] }), mat({
    blending: THREE.NormalBlending,
    vertexShader: `attribute vec3 aSeed; attribute float aKind; uniform float uTime; varying vec2 vUv; varying float vZ, vK, vA;
      void main(){ vUv = uv; vK = aKind; vec3 box = vec3(20.,7.5,13.); float s = .6+aSeed.x*.8;
        vec3 v = mix(vec3(.55,-.34,.12), vec3(.75,.62,.10), aKind)*s;
        vec3 p = mod(aSeed*box + v*uTime + vec3(sin(uTime*.9+aSeed.y*40.),cos(uTime*.7+aSeed.z*40.),0.)*.22, box);
        vA = smoothstep(0.,1.,p.y)*smoothstep(7.5,6.,p.y);
        p += vec3(-10.,-.2,-6.2); vec4 mv = modelViewMatrix*vec4(p,1.); vZ = -mv.z; vA *= smoothstep(.8,2.2,vZ);
        float a = uTime*(1.+aSeed.z*2.)+aSeed.y*6.; float size = mix(.030,.021,aKind)*(.6+aSeed.y);
        vec2 q = position.xy*vec2(1.,.45+.55*abs(sin(a))); q = mat2(cos(a),sin(a),-sin(a),cos(a))*q;
        mv.xy += q*size; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vK, vA; uniform float uTime; ${SOFT}
      void main(){ float r = length(vUv-.5)*2.; float a = smoothstep(1.,.4,r)*vA*clear(.05);
        vec3 c = mix(vec3(.30,.27,.26), vec3(4.4,1.15,.18), vK); gl_FragColor = vec4(c, a*mix(.7,1.,vK)); }`,
  }), air);

  /* mist lying on the floor and between the piers. Each card of it is flat, and fades where it is seen edge on */
  const cards = [[0, 0.55, -4.0, 22, 2.3, 0.34], [2, 0.42, -2.3, 20, 1.5, 0.17], [-1, 0.36, 2.2, 22, 1.3, 0.13], [4, 1.6, -7.5, 30, 5, 0.3]];
  for (const [x, y, z, w, h, a] of weather ? cards : []) {
    const m = put(new THREE.PlaneGeometry(w, h), mat({
      blending: THREE.NormalBlending, uniforms: { uA: { value: a }, uO: { value: z } },
      vertexShader: `varying vec2 vUv; varying float vZ; varying vec3 vAt, vOut; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vZ = -mv.z; vAt = mv.xyz; vOut = (modelViewMatrix*vec4(0.,0.,1.,0.)).xyz; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vAt, vOut; uniform float uTime, uA, uO; ${SOFT} ${NOISE}
        void main(){ vec2 p = vUv*vec2(9.,2.2)+vec2(uTime*.07+uO,0.); float n = noise(p+noise(p*2.1+uTime*.05))*.6+noise(p*2.7)*.3;
          float a = uA*smoothstep(.12,.75,n)*smoothstep(0.,.25,vUv.x)*smoothstep(1.,.75,vUv.x)*smoothstep(1.,.25,vUv.y)*smoothstep(0.,.1,vUv.y);
          vec3 c = mix(vec3(.075,.10,.13), vec3(.17,.075,.045), smoothstep(.45,1.,vUv.x)); gl_FragColor = vec4(c, a*clear(.9)*smoothstep(.3,.65,abs(dot(normalize(vAt), normalize(vOut))))); }`,
    }), air);
    m.position.set(x, y, z);
  }

  /* one weapon's ribbon at a time: a strip through the last few places the
     edge has been, PAST seconds back. A fast swing covers a quarter circle
     between frames, so what lies between two of them is filled in the way the
     blade got there: round the axis it turned about, not straight across. It stays on the blade to the end, so as the blow slows
     down its tail catches up, and what is left of it goes out. */
  const PAST = 0.15, LEN = 72, past = [], curves = [new THREE.CatmullRomCurve3(), new THREE.CatmullRomCurve3()], ribbon = new THREE.BufferGeometry(), rp = new Float32Array(LEN * 6), ru = [], ri = [];
  for (let i = 0; i < LEN; i++) { ru.push(i / (LEN - 1), 0, i / (LEN - 1), 1); if (i) ri.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  ribbon.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  ribbon.setAttribute("uv", new THREE.Float32BufferAttribute(ru, 2));
  ribbon.setIndex(ri);
  const trailU = { uCol: { value: new THREE.Color() }, uGain: { value: 0 } };
  const trail = put(ribbon, mat({
    side: THREE.DoubleSide, uniforms: trailU,
    vertexShader: `varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 mv = viewMatrix*vec4(position,1.); vZ = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; uniform vec3 uCol; uniform float uGain; ${SOFT} ${NOISE}
      // a crescent, laid down in three flat tones as with a broad brush: nearly white along the way of the tip, then the colour, then a thin
      // wash of it. Full at the blade, thinning to the line of the tip, and breaking up into dry bristle marks as it goes
      void main(){ float age = vUv.x, from = mix(.12,1.,pow(age,.75)), in_ = (vUv.y-from)/max(1.-from,.02), soft = max(fwidth(in_)*1.2,.03);
        float bristle = .5*noise(vec2(age*4., vUv.y*30.))+.5*noise(vec2(age*8.+7., vUv.y*84.)), left = smoothstep(-.05,.05,bristle-(age*1.05-.22));
        float body = smoothstep(0.,soft*2.,in_), mid = smoothstep(.34-soft,.34+soft,in_), tip = smoothstep(.74-soft,.74+soft,in_)*(1.-age);
        float a = left*smoothstep(0.,.05,age)*(1.-smoothstep(.8,1.,age))      // soft where the blade was last, too
          *(1.-smoothstep(.5,1.4,fwidth(vUv.y)));      // and gone where it is seen so nearly edge on that only dots of it would be left
        gl_FragColor = vec4((uCol*(.16*body+.50*mid) + mix(uCol,vec3(1.),.6)*tip*1.7)*a*uGain*clear(.1),1.); }`,
  }));
  trail.visible = false;
  let owner = null, letGo = false;
  const was = new THREE.Quaternion(), is = new THREE.Quaternion(), axis = new THREE.Vector3();
  /* a point t of the way from p to q, on a turn of `angle` about the axis */
  const round = (p, q, angle, t) => {
    if (angle < 0.02) return p.clone().lerp(q, t);
    const go = q.clone().sub(p), up = axis.clone().multiplyScalar(go.dot(axis)); go.sub(up);
    const hub = p.clone().addScaledVector(go, 0.5).addScaledVector(axis.clone().cross(go), 0.5 / Math.tan(angle / 2));
    return p.clone().sub(hub).applyAxisAngle(axis, angle * t).add(hub).addScaledVector(up, t);
  };
  const A = new THREE.Vector3(), B = new THREE.Vector3();

  /* sparks: thrown from the point of contact, falling and going out */
  const SP = 90, sp = Array.from({ length: SP }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, max: 1 }));
  const sa = new Float32Array(SP * 3), sb = new Float32Array(SP * 3), sl = new Float32Array(SP);
  const sg = quad(SP, {});
  sg.setAttribute("aA", new THREE.InstancedBufferAttribute(sa, 3)); sg.setAttribute("aB", new THREE.InstancedBufferAttribute(sb, 3)); sg.setAttribute("aL", new THREE.InstancedBufferAttribute(sl, 1));
  const sparkCol = { value: new THREE.Color(5, 2.2, 0.7) };
  put(sg, mat({
    uniforms: { uCol: sparkCol },
    vertexShader: `attribute vec3 aA, aB; attribute float aL; varying vec2 vUv; varying float vZ, vL; void main(){ vUv = uv; vL = aL;
      vec4 a = viewMatrix*vec4(aA,1.), b = viewMatrix*vec4(aB,1.); vec2 d = a.xy-b.xy; d = length(d)>1e-4 ? normalize(d) : vec2(1.,0.);
      vec4 m = mix(b,a,uv.x); m.xy += vec2(-d.y,d.x)*position.y*.02*aL; vZ = -m.z - .25; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vL; uniform vec3 uCol; ${SOFT} void main(){ gl_FragColor = vec4(uCol*vL*smoothstep(0.,.8,vUv.x)*(1.-abs(vUv.y-.5)*2.)*clear(.05),1.); }`,
  }));

  /* the line an arrow leaves in the air behind it, thin and gone at the far end */
  const wakeU = { uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uCol: { value: new THREE.Color() }, uGain: { value: 0 } };
  const wake = put(new THREE.PlaneGeometry(1, 1), mat({
    uniforms: wakeU,
    vertexShader: `uniform vec3 uFrom, uTo; varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 a = viewMatrix*vec4(uFrom,1.), b = viewMatrix*vec4(uTo,1.); vec2 d = b.xy-a.xy; d = length(d)>1e-4 ? normalize(d) : vec2(1.,0.);
      vec4 m = mix(a,b,uv.x); m.xy += vec2(-d.y,d.x)*position.y*.075; vZ = -m.z - .1; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; uniform vec3 uCol; uniform float uGain; ${SOFT} void main(){ float y = abs(vUv.y-.5)*2., x = vUv.x;
      gl_FragColor = vec4(uCol*uGain*x*x*(smoothstep(.35*x,.0,y)*1.5 + .4*smoothstep(x,0.,y))*smoothstep(1.,.9,x)*clear(.05),1.); }`,
  }));
  wake.visible = false;
  let waning = false;

  /* the flare on contact, cut out with a sharp knife and not blurred: a long
     thin slash of light across the wound, a star with uneven points round
     where it was hit, and splinters that fly off it. It does not grow paler as it goes but
     thinner. The first of it stands still for as long as the hit does, so it
     begins with most of it there. uGlint is 1 for light that catches a blade, which is only
     a line and a few soft rays */
  const BEGIN = 0.14, flareU = { uK: { value: 1 }, uGlint: { value: 0 }, uSeed: { value: 0 }, uCol: { value: new THREE.Color() }, uRot: { value: 0 }, uSize: { value: 1 }, uAt: { value: new THREE.Vector3() } };
  const flare = put(new THREE.PlaneGeometry(1, 1), mat({
    uniforms: flareU,
    vertexShader: `uniform vec3 uAt; uniform float uSize, uRot; varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 m = viewMatrix*vec4(uAt,1.); vZ = 0.; float c=cos(uRot), s=sin(uRot);
      m.xy += mat2(c,s,-s,c)*position.xy*uSize; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; uniform float uK, uGlint, uSeed; uniform vec3 uCol; ${NOISE}
      float under(float d){ float w = fwidth(d)*.8; return smoothstep(w, -w, d); }
      void main(){ vec2 p = (vUv-.5)*2.; float k = 1.-uK;
      if (uGlint < .5) {
        float r = length(p), an = atan(p.y,p.x)/6.2832+.5, grown = 1.-pow(1.-min(1.,uK*1.5),3.);
        float lens = .046*k*sqrt(k)*(1.-pow(min(1.,abs(p.x)/mix(.7,1.,grown)),1.5)), cut = under(abs(p.y)-lens)*step(.0005,lens), heart = under(abs(p.y)-lens*.5)*step(.0005,lens);
        float u = an*13. + .5*sin(an*18.85+uSeed) + .3*sin(an*31.4+uSeed*2.), i = floor(u), f = abs(fract(u)-.5)*2., h = hash(vec2(mod(i,13.),uSeed));
        float point = (.05+(.06+.36*h*h)*pow(1.-f,2.4))*mix(.55,1.,grown)*smoothstep(0.,.5,k), star = under(r-point), core = under(r-point*.62);
        float v = an*11.+.4, j = floor(v), g = abs(fract(v)-.5)*2., q = hash(vec2(j+31.,uSeed)), at = (.20+.70*q)*grown;
        float chip = under(abs(r-at)/(.05+.10*q)+g/(.10+.14*(1.-q))-k)*step(.35,hash(vec2(j,uSeed+5.)));
        gl_FragColor = vec4(uCol*(max(cut,star)*1.15+chip*1.3) + mix(uCol,vec3(1.),.75)*max(heart,core)*1.9,1.); return;
      }
      float line = smoothstep(.055*k,0.,abs(p.y)*(1.+abs(p.x)*2.))*smoothstep(1.,.2,abs(p.x)); float r = length(p);
      float an = atan(p.y,p.x); float rays = pow(noise(vec2(an*5.,1.)),3.)*smoothstep(.9*(.4+uK),.0,r)*1.6;
      gl_FragColor = vec4(uCol*(line*3.4+rays*k*.55+exp(-r*r*26.)*k*.7)*k,1.); }`,
  }));
  flare.visible = false;
  let edge = null;   // two points it is to lie along, wherever the camera goes
  flare.onBeforeRender = (r, sc, cam) => {
    if (!edge) return;
    A.copy(edge[0]).applyMatrix4(cam.matrixWorldInverse); B.copy(edge[1]).applyMatrix4(cam.matrixWorldInverse);
    flareU.uRot.value = Math.atan2(B.y - A.y, B.x - A.x);
    flare.material.uniformsNeedUpdate = true;
  };

  /* afterimages: the figure as it stood a moment ago, as one flat shape of
     light. Lighten-only blending, so limbs that overlap do not add up and
     show each other through, and set back in depth, so an image never covers
     the figure that left it. */
  const GHOSTS = 5, ghosts = {};
  const shade = (skinned) => mat({
    blending: THREE.CustomBlending, blendEquation: THREE.MaxEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, side: THREE.DoubleSide,
    uniforms: { uCol: { value: new THREE.Color() }, uK: { value: 0 } }, defines: skinned ? {} : { LOOSE: 1 },
    vertexShader: `#include <common>
      #include <skinning_pars_vertex>
      varying float vZ, vRim;
      void main(){
        #include <beginnormal_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        #include <skinning_vertex>
        #include <project_vertex>
        vZ = -mvPosition.z + .6; vRim = 1.-abs(normalize(transformedNormal).z); }`,
    fragmentShader: `precision highp float; varying float vRim; uniform vec3 uCol; uniform float uK; ${SOFT}
      ${NOISE}
      // brightest along the edges, and gone in streaks, the way he went
      void main(){ vec2 p = gl_FragCoord.xy/uRes.y; float n = noise(vec2(p.x*7., p.y*120.))*.7+noise(vec2(p.x*16.+9., p.y*260.))*.3;
        gl_FragColor = vec4(uCol*(.20+1.15*vRim*sqrt(vRim))*sqrt(uK)*smoothstep(-.10,.10,n-(1.-uK)*.8)*clear(.05),1.); }`,
  });
  const haunt = (fighter) => {
    const from = [];
    fighter.group.traverse((o) => { if (o.isMesh && o.visible) from.push(o); });
    return Array.from({ length: GHOSTS }, () => {
      const ms = [shade(true), shade(false)], group = new THREE.Group();
      const parts = from.map((o) => {
        const loose = fighter.cloths.some((c) => c.mesh === o);
        const m = o.isSkinnedMesh ? new THREE.SkinnedMesh(o.geometry, ms[0]) : new THREE.Mesh(loose ? o.geometry.clone() : o.geometry, ms[1]);
        if (o.isSkinnedMesh) { m.bind(new THREE.Skeleton(o.skeleton.bones, o.skeleton.boneInverses), o.bindMatrix); m.skeleton.update(); m.skeleton.update = () => {}; }
        m.matrixAutoUpdate = m.matrixWorldAutoUpdate = m.frustumCulled = false;
        group.add(m);
        return { o, m, loose };
      });
      group.visible = false;
      group.updateMatrixWorld = () => {};      // ghost() puts them where they belong. three.js would go through all of them in every picture, seen or not, and there are thousands
      scene.add(group);
      return { group, ms, parts, life: 0, max: 1 };
    });
  };
  const still = THREE.Skeleton.prototype.update;

  /* the wind of a dash, drawn as lines in the air. Each has a stretch of the
     way to itself, long or short, and a moment of its own to start: it races
     along that, and then its tail catches up. Both ends run out to a point
     and to nothing, so that none of them stops at an edge.
     aAt: height, depth, weight. aRun: where on the way it begins, how much
     of it it covers, and how late it is */
  const LINES = 40, lineU = { uFrame: frame, uCol: { value: new THREE.Color() }, uK: { value: 1 }, uFrom: { value: 0 }, uTo: { value: 0 } }, gust = { at: [], run: [] };
  for (let i = 0; i < LINES; i++) {
    const long = 0.16 + 0.74 * rnd() ** 1.25, middle = 0.06 + 0.98 * ((i * 0.618) % 1);        // the middles spread evenly over the way, in no order
    gust.at.push(0.1 + 1.8 * ((i + rnd()) / LINES), (rnd() - 0.5) * 1.1, rnd());
    gust.run.push(middle - long / 2, long, 0.34 * rnd());
  }
  const lines = put(quad(LINES, { aAt: [gust.at, 3], aRun: [gust.run, 3] }), mat({
    uniforms: lineU, side: THREE.DoubleSide,
    vertexShader: `attribute vec3 aAt, aRun; uniform mat4 uFrame; uniform float uK, uFrom, uTo; varying vec2 vUv; varying float vZ, vA; void main(){ vUv = uv; float s = aAt.z;
      float k = clamp((uK-aRun.z)/(1.-aRun.z), 0., 1.), head = 1.-pow(1.-min(1.,k*2.4),3.), tail = .8*smoothstep(.2,1.,k);
      float x = mix(uFrom, uTo, aRun.x + aRun.y*mix(tail,head,uv.x));
      vec4 mv = viewMatrix*uFrame*vec4(x, aAt.x, aAt.y, 1.); mv.y += position.y*mix(.010,.034,s*s); vZ = -mv.z; vA = smoothstep(0.,.15,k)*(1.-k)*mix(.3,.95,s*s); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vA; uniform vec3 uCol; ${SOFT}
      void main(){ float u = vUv.x, a = smoothstep(0.,.65,u)*smoothstep(1.,.62,u);
        gl_FragColor = vec4(uCol*vA*a*smoothstep(0.,.5,sqrt(a)-abs(vUv.y-.5)*2.)*clear(.1),1.); }`,
  }));
  lines.visible = false;

  /* dust kicked up by a foot: lumps that swell and slow, each in two flat tones with an edge to it, lit from above. They
     do not thin out but are eaten away */
  const DU = 44, dust = Array.from({ length: DU }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0, max: 1, size: 1 }));
  const da = new Float32Array(DU * 4), db = new Float32Array(DU * 2), dg = quad(DU, {});
  dg.setAttribute("aP", new THREE.InstancedBufferAttribute(da, 4)); dg.setAttribute("aK", new THREE.InstancedBufferAttribute(db, 2));
  put(dg, mat({
    blending: THREE.NormalBlending, uniforms: { uGlow: glow },
    vertexShader: `attribute vec4 aP; attribute vec2 aK; varying vec2 vUv; varying float vZ, vK, vS; void main(){ vUv = uv; vK = aK.x; vS = aK.y; vec4 mv = viewMatrix*vec4(aP.xyz,1.); vZ = -mv.z - .1; mv.xy += position.xy*aP.w; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vK, vS; uniform float uGlow; ${SOFT} ${NOISE}
      void main(){ vec2 p = vUv-.5; float r = length(p)*2., n = noise(p*3.2+vS*40.)*.75+noise(p*8.+vS*70.)*.25;
        float d = 1.-r-(n-.5)*.62-(1.-vK)*.7, a = smoothstep(.0,.10,d)*mix(.25,.66,vK), top = smoothstep(-.05,.05,p.y*.9+(n-.5)*.42-.04);
        vec3 c = mix(mix(vec3(.052,.060,.090),vec3(.125,.142,.195),top), mix(vec3(.17,.12,.10),vec3(.46,.35,.26),top), uGlow);
        gl_FragColor = vec4(c, a*clear(.15)); }`,
  }));

  /* lightning, for the moment before a critical blow. It covers the picture
     but lies in depth just behind the attacker's head, so the head and hair
     stand in front of it. The rest of the picture goes dark while it lasts.
     The bolt is a jagged line, drawn afresh fifteen times a second. */
  const boltU = { uT: { value: 0 }, uLen: { value: 1 }, uAt: { value: new THREE.Vector3() }, uAsp: { value: 1.7 }, uSide: { value: 1 }, uCol: { value: new THREE.Color() } };
  const bolt = put(new THREE.PlaneGeometry(2, 2), mat({
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: boltU,
    vertexShader: `uniform vec3 uAt; uniform float uAsp, uSide; varying vec2 vP; varying float vZ; void main(){ vP = vec2((position.x)*uAsp*uSide, position.y-uAt.y); vZ = uAt.z; gl_Position = vec4(position.xy,0.,1.); }`,
    fragmentShader: `precision highp float; varying vec2 vP; uniform float uT, uLen, uAsp; uniform vec3 uCol; ${SOFT}
      float h(float n){ return fract(sin(n*127.1)*43758.5453)-.5; }
      float zig(float x, float s){ float i = floor(x); return mix(h(i+s), h(i+1.+s), x-i); }
      float path(float x, float s){ return zig(x*1.7+3., s)*.42 + zig(x*4.3+9., s+17.)*.20 + zig(x*11.+5., s+31.)*.085 + zig(x*27., s+53.)*.03; }
      // how bright a line is at a point: a hard thin core and a glow round it
      float line(float d, float slope, float w){ d = abs(d)/sqrt(1.+slope*slope); return 3.2*smoothstep(w, w*.35, d) + .020/(d+.028) - .03; }
      void main(){ float s = floor(uT*15.)*7.3+1., x = vP.x, e = .004;
        float strike = max(max(exp(-uT*9.), step(.2,uT)*exp(-(uT-.2)*11.)), step(.4,uT)*exp(-(uT-.4)*7.)), live = (.42+.9*strike)*smoothstep(uLen,uLen-.1,uT);
        float reach = mix(-uAsp-.2, uAsp+.4, min(1.,uT/.09));     // it runs across from behind him toward the enemy
        float y = path(x,s), g = (path(x+e,s)-y)/e, on = smoothstep(reach,reach-.1,x);
        float b = line(vP.y-y, g, .017)*on;
        for (int i=0; i<5; i++) { float f = float(i), x0 = (h(f*3.1+s)*2.)*uAsp*.95, l = .5+h(f+s*2.)*.5, u = (x-x0)/l;     // forks
          float k = step(0.,u)*step(u,1.)*(1.-u); float up = h(f*5.+s)>0. ? 1. : -1.;
          float yy = path(x0,s)+up*u*l*(.55+h(f*9.+s)*.5)+(path(x*1.6+f*11.,s+f)-path(x0*1.6+f*11.,s+f))*.55; b += line(vP.y-yy, up*.8, .009)*k*on*.6; }
        float haze = exp(-vP.y*vP.y*5.)*(.10+.38*strike);
        float far = clear(40.), back = min(1., far*333.), dark = (.78+.2*smoothstep(.3,1.,far))*smoothstep(0.,.05,uT)*smoothstep(uLen,uLen-.1,uT);     // darkest far off, or the snow on the mountains shines through it
        vec3 c = uCol*(max(b,0.)+haze)*live + vec3(1.)*max(0.,b-1.1)*live*1.3;
        gl_FragColor = vec4(c*back, dark*back); }`,
  }));
  bolt.visible = false;
  bolt.renderOrder = 5;
  const headAt = new THREE.Vector3(); let behind = 0;
  bolt.onBeforeRender = (r, sc, cam) => {
    A.copy(headAt).applyMatrix4(cam.matrixWorldInverse);
    boltU.uAt.value.z = -A.z + behind; boltU.uAt.value.y = B.copy(headAt).project(cam).y; boltU.uAsp.value = cam.aspect;
    bolt.material.uniformsNeedUpdate = true;
  };

  const spells = createSpells({ mat, quad, put, SOFT, NOISE });

  return {
    scene, frame: frame.value, hall, air, wick, spells,
    /* the light of a hit, for whoever paints the two it falls on: where it is, how much of it is left, from 1 to 0, how far it goes in metres, and its colour */
    get spark() { return flare.visible && !flareU.uGlint.value ? { at: flareU.uAt.value, left: 1 - flareU.uK.value, far: flareU.uSize.value * 0.62, color: flareU.uCol.value } : null; },
    /* leaves an image of the figure where it now stands */
    ghost(fighter, color, life = 0.3, bright = 1) {
      const set = (ghosts[fighter.key] ??= haunt(fighter)), g = set.reduce((a, b) => (b.life < a.life ? b : a));
      for (const { o, m, loose } of g.parts) {
        m.matrixWorld.copy(o.matrixWorld);
        if (o.isSkinnedMesh) { m.bindMatrixInverse.copy(o.bindMatrixInverse); still.call(m.skeleton); }
        if (loose) for (const k of ["position", "normal"]) { m.geometry.attributes[k].array.set(o.geometry.attributes[k].array); m.geometry.attributes[k].needsUpdate = true; }
      }
      for (const m of g.ms) m.uniforms.uCol.value.set(color).multiplyScalar(bright);
      g.life = g.max = life; g.group.visible = true;
    },
    streak(from, to, color) { lineU.uFrom.value = from; lineU.uTo.value = to; lineU.uCol.value.set(color); lineU.uK.value = 0; lines.visible = true; },
    /* dust from a foot at a point on the floor, thrown mostly one way along x */
    puff(x, z, way = 0, n = 10) {
      for (const d of dust) {
        if (n <= 0) break;
        if (d.life > 0) continue;
        n--;
        d.p.set(x + (Math.random() - 0.5) * 0.25, 0.05 + Math.random() * 0.08, z + (Math.random() - 0.5) * 0.4);
        d.v.set(way * (0.6 + Math.random() * 1.9) + (Math.random() - 0.5) * 1.6, 0.25 + Math.random() * 0.7, (Math.random() - 0.5) * 1.2);
        d.p.applyMatrix4(frame.value); { const l = d.v.length(); d.v.transformDirection(frame.value).multiplyScalar(l); }
        d.life = d.max = 0.4 + Math.random() * 0.45; d.size = 0.22 + Math.random() * 0.3;
      }
    },
    /* head: where it passes behind; side: 1 if it should run to the right */
    lightning(head, color, seconds, side, back = 0.75) { headAt.copy(head); behind = back; boltU.uCol.value.set(color); boltU.uLen.value = seconds; boltU.uSide.value = side; boltU.uT.value = 0; bolt.visible = true; },
    /* builds and shows all that is only seen in a fight, once, behind the
       loading screen, or the first blow would stutter while it is made */
    ready(fighters) { for (const f of fighters) for (const g of (ghosts[f.key] ??= haunt(f))) g.group.visible = true; bolt.visible = lines.visible = trail.visible = flare.visible = wake.visible = true; spells.ready(); },
    calm() { bolt.visible = lines.visible = flare.visible = wake.visible = false; for (const g of Object.values(ghosts).flat()) { g.life = 0; g.group.visible = false; } for (const d of dust) d.life = 0; spells.calm(); },
    /* for a new battle: that, and what is left of the last weapon's ribbon and the last sparks */
    clear() { this.calm(); owner = null; trail.visible = false; for (const s of sp) s.life = 0; },
    trail(fighter, color, gain = 1) { owner = fighter; letGo = false; past.length = 0; rp.fill(0); trailU.uCol.value.set(color); trailU.uGain.value = gain; trail.visible = true; },
    endTrail() { letGo = true; },
    wake(from, to, color, gain = 1) { waning = false; wakeU.uFrom.value.copy(from); wakeU.uTo.value.copy(to); wakeU.uCol.value.set(color); wakeU.uGain.value = gain; wake.visible = true; },
    endWake() { waning = true; },
    /* slash: whether there is a cut to be seen in it */
    burst(at, dir, { n = 34, crit = false, rot = 0.6, slash = true } = {}) {
      let k = 0;
      for (const s of sp) {
        if (k >= n) break;
        if (s.life > 0) continue;
        k++;
        s.p.copy(at);
        s.v.copy(dir).multiplyScalar(1.5 + Math.random() * 4).add(A.set((Math.random() - 0.5) * 5, Math.random() * 4.2, (Math.random() - 0.5) * 5));
        s.life = s.max = 0.25 + Math.random() * 0.5;
      }
      if (!slash) return;
      flareU.uAt.value.copy(at); flareU.uCol.value.set(crit ? 0xffa060 : 0xffe2b8); flareU.uSize.value = crit ? 3.4 : 2.2; flareU.uRot.value = rot; flareU.uK.value = BEGIN; flareU.uGlint.value = 0; flareU.uSeed.value = Math.floor(Math.random() * 97); edge = null;
      flare.visible = true;
    },
    /* light catching a blade, a part k of the way from one point on it to another */
    glint(from, to, k, color, size) { edge = [from.clone(), to.clone()]; flareU.uAt.value.lerpVectors(from, to, k); flareU.uCol.value.set(color); flareU.uSize.value = size; flareU.uK.value = 0; flareU.uGlint.value = 1; flare.visible = true; },
    step(dt, now) {
      time.value = now;
      if (trail.visible && !owner) trail.visible = false;      // it was only shown by ready()
      if (trail.visible) {
        const now = owner.reach.map((p) => new THREE.Vector3(...p).applyMatrix4(owner.blade.matrixWorld));
        for (const q of past) q.age += dt;
        // a frame in which it hardly moved would put a corner in the curve
        if (past.length > 1 && now[1].distanceTo(past[1].at[1]) < 0.02) past.shift();
        bearing(owner.blade, is);
        const last = past[0];
        if (last) {
          was.invert().premultiply(is); if (was.w < 0) was.set(-was.x, -was.y, -was.z, -was.w);
          const angle = 2 * Math.acos(Math.min(1, was.w)), n = Math.max(1, Math.ceil(angle / 0.12));
          axis.set(was.x, was.y, was.z).normalize();
          for (let i = 1; i < n; i++) past.unshift({ at: now.map((q, e) => round(last.at[e], q, angle, i / n)), age: last.age * (1 - i / n) });
        }
        past.unshift({ at: now, age: 0 }); was.copy(is);
        while (past.length > 2 && past[past.length - 1].age > PAST) past.pop();
        if (past.length > 1) curves.forEach((c, e) => {
          c.points = past.map((q) => q.at[e]);
          for (let i = 0; i < LEN; i++) { c.getPoint(i / (LEN - 1), A); rp.set([A.x, A.y, A.z], i * 6 + e * 3); }
        });
        if (letGo) { trailU.uGain.value *= Math.exp(-dt * 18); if (trailU.uGain.value < 0.01) trail.visible = false; }
        ribbon.attributes.position.needsUpdate = true;
      }
      if (waning && wake.visible) { wakeU.uGain.value *= Math.exp(-dt * 11); wakeU.uFrom.value.lerp(wakeU.uTo.value, 1 - Math.exp(-dt * 7)); if (wakeU.uGain.value < 0.01) wake.visible = false; }
      spells.step(dt);
      const floor = frame.value.elements[13];
      sp.forEach((s, i) => {
        if (s.life > 0) { s.life -= dt; s.v.y -= 9 * dt; s.v.multiplyScalar(1 - 1.6 * dt); s.p.addScaledVector(s.v, dt); if (s.p.y < floor + 0.02) { s.p.y = floor + 0.02; s.v.y *= -0.4; } }
        sa.set([s.p.x, s.p.y, s.p.z], i * 3); B.copy(s.p).addScaledVector(s.v, -0.035); sb.set([B.x, B.y, B.z], i * 3); sl[i] = Math.max(0, s.life / s.max);
      });
      for (const k of ["aA", "aB", "aL"]) sg.attributes[k].needsUpdate = true;
      for (const g of Object.values(ghosts).flat()) if (g.group.visible) { g.life -= dt; const k = Math.max(0, g.life / g.max); for (const m of g.ms) m.uniforms.uK.value = k * k; if (k <= 0) g.group.visible = false; }
      if (lines.visible) { lineU.uK.value += dt * 2.6; if (lineU.uK.value >= 1) lines.visible = false; }
      if (bolt.visible) { boltU.uT.value += dt; if (boltU.uT.value >= boltU.uLen.value) bolt.visible = false; }
      dust.forEach((d, i) => {
        if (d.life > 0) { d.life -= dt; d.v.multiplyScalar(1 - 4.5 * dt); d.p.addScaledVector(d.v, dt); }
        const k = Math.max(0, d.life / d.max);
        da.set([d.p.x, d.p.y, d.p.z, k > 0 ? d.size * (1.9 - k) : 0], i * 4); db.set([k * k, i / DU], i * 2);
      });
      dg.attributes.aP.needsUpdate = dg.attributes.aK.needsUpdate = true;
      if (flare.visible) { flareU.uK.value += dt * 4.5; if (flareU.uK.value >= 1) flare.visible = false; }
    },
  };
}
