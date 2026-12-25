/* light and loose matter, drawn over the painted frame: candle flames,
   falling ash, embers, ground mist, sword trails and sparks. None of it
   writes depth; each material reads the scene's depth and fades itself out
   behind things, softly, so mist does not end in a line on a pillar. */

import * as THREE from "three";
import { seeded } from "./ornament.js";

const SOFT = `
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

export function createFx(depth, flames) {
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
  const put = (g, m) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; scene.add(o); return o; };

  /* flames: a teardrop that leans and licks, and a wide faint glow */
  put(quad(flames.length, { aPos: [flames.flatMap((f) => [f.x, f.y, f.z]), 3], aSeed: [flames.map((_, i) => i * 1.7), 1] }), mat({
    vertexShader: `attribute vec3 aPos; attribute float aSeed; varying vec2 vUv; varying float vZ, vS;
      void main(){ vUv = uv; vS = aSeed; vec4 mv = viewMatrix*vec4(aPos + vec3(0.,.035,0.),1.); vZ = -mv.z - .1; mv.xy += position.xy*vec2(.5,.5); gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vS; uniform float uTime; ${SOFT} ${NOISE}
      void main(){ vec2 p = (vUv-.5)*.5; float t = uTime*5.+vS*9.;
        float fl = .82+.18*noise(vec2(t,vS)); p.x += (noise(vec2(t*.6,vS+3.))-.5)*.035*smoothstep(-.02,.08,p.y);
        float y = (p.y+.030)/(.105*fl); float w = .0165*sqrt(max(0.,y))*(1.-y)*2.3;
        float body = smoothstep(w, w*.35, abs(p.x))*step(0.,y)*step(y,1.);
        vec3 c = mix(vec3(3.4,1.15,.22), vec3(4.6,3.1,1.35), smoothstep(.95,.1,y))*body;
        float r = length(p); c += vec3(1.,.38,.09)*(.0011/(r*r+.0035))*fl*smoothstep(.25,.05,r)*.55;
        gl_FragColor = vec4(c*clear(.05),1.); }`,
  }));

  /* ash and embers share one drift: down and across for ash, up for embers */
  const rnd = seeded(2), N = 520, seeds = [], kinds = [];
  for (let i = 0; i < N; i++) { seeds.push(rnd(), rnd(), rnd()); kinds.push(i < 130 ? 1 : 0); }
  put(quad(N, { aSeed: [seeds, 3], aKind: [kinds, 1] }), mat({
    blending: THREE.NormalBlending,
    vertexShader: `attribute vec3 aSeed; attribute float aKind; uniform float uTime; varying vec2 vUv; varying float vZ, vK, vA;
      void main(){ vUv = uv; vK = aKind; vec3 box = vec3(20.,7.5,13.); float s = .6+aSeed.x*.8;
        vec3 v = mix(vec3(.55,-.34,.12), vec3(.75,.62,.10), aKind)*s;
        vec3 p = mod(aSeed*box + v*uTime + vec3(sin(uTime*.9+aSeed.y*40.),cos(uTime*.7+aSeed.z*40.),0.)*.22, box);
        vA = smoothstep(0.,1.,p.y)*smoothstep(7.5,6.,p.y);
        p += vec3(-10.,-.2,-6.2); vec4 mv = viewMatrix*vec4(p,1.); vZ = -mv.z; vA *= smoothstep(.8,2.2,vZ);
        float a = uTime*(1.+aSeed.z*2.)+aSeed.y*6.; float size = mix(.030,.021,aKind)*(.6+aSeed.y);
        vec2 q = position.xy*vec2(1.,.45+.55*abs(sin(a))); q = mat2(cos(a),sin(a),-sin(a),cos(a))*q;
        mv.xy += q*size; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying float vK, vA; uniform float uTime; ${SOFT}
      void main(){ float r = length(vUv-.5)*2.; float a = smoothstep(1.,.4,r)*vA*clear(.05);
        vec3 c = mix(vec3(.30,.27,.26), vec3(4.4,1.15,.18), vK); gl_FragColor = vec4(c, a*mix(.7,1.,vK)); }`,
  }));

  /* mist lying on the floor and between the piers */
  const cards = [[0, 0.55, -4.0, 22, 2.3, 0.34], [2, 0.42, -2.3, 20, 1.5, 0.17], [-1, 0.36, 2.2, 22, 1.3, 0.13], [4, 1.6, -7.5, 30, 5, 0.3]];
  for (const [x, y, z, w, h, a] of cards) {
    const m = put(new THREE.PlaneGeometry(w, h), mat({
      blending: THREE.NormalBlending, uniforms: { uA: { value: a }, uO: { value: z } },
      vertexShader: `varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 mv = modelViewMatrix*vec4(position,1.); vZ = -mv.z; gl_Position = projectionMatrix*mv; }`,
      fragmentShader: `precision highp float; varying vec2 vUv; uniform float uTime, uA, uO; ${SOFT} ${NOISE}
        void main(){ vec2 p = vUv*vec2(9.,2.2)+vec2(uTime*.07+uO,0.); float n = noise(p+noise(p*2.1+uTime*.05))*.6+noise(p*2.7)*.3;
          float a = uA*smoothstep(.12,.75,n)*smoothstep(0.,.25,vUv.x)*smoothstep(1.,.75,vUv.x)*smoothstep(1.,.25,vUv.y)*smoothstep(0.,.1,vUv.y);
          vec3 c = mix(vec3(.075,.10,.13), vec3(.17,.075,.045), smoothstep(.45,1.,vUv.x)); gl_FragColor = vec4(c, a*clear(.9)); }`,
    }));
    m.position.set(x, y, z);
  }

  /* one weapon's ribbon at a time: a strip through the last few places the
     edge has been. A fast swing covers a quarter circle between frames, so
     the strip is a smooth curve through those places, not a line between
     them. */
  const PAST = 7, LEN = 56, past = [], curves = [new THREE.CatmullRomCurve3(), new THREE.CatmullRomCurve3()], ribbon = new THREE.BufferGeometry(), rp = new Float32Array(LEN * 6), ru = [], ri = [];
  for (let i = 0; i < LEN; i++) { ru.push(i / (LEN - 1), 0, i / (LEN - 1), 1); if (i) ri.push(i * 2 - 2, i * 2 - 1, i * 2, i * 2, i * 2 - 1, i * 2 + 1); }
  ribbon.setAttribute("position", new THREE.BufferAttribute(rp, 3));
  ribbon.setAttribute("uv", new THREE.Float32BufferAttribute(ru, 2));
  ribbon.setIndex(ri);
  const trailU = { uCol: { value: new THREE.Color() }, uGain: { value: 0 } };
  const trail = put(ribbon, mat({
    side: THREE.DoubleSide, uniforms: trailU,
    vertexShader: `varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 mv = viewMatrix*vec4(position,1.); vZ = -mv.z; gl_Position = projectionMatrix*mv; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; uniform vec3 uCol; uniform float uGain; ${SOFT} ${NOISE}
      // a crescent: full at the blade, thinning to the line of the tip, and breaking up into dry bristle marks as it goes
      void main(){ float age = vUv.x, body = smoothstep(mix(.25,1.,sqrt(age)), 1.02, vUv.y);
        float bristle = smoothstep(age*.75, age*.75+.3, .5*noise(vec2(age*5., vUv.y*34.))+.5*noise(vec2(age*9.+7., vUv.y*90.)));
        float a = (1.-age)*(body*bristle*.9 + smoothstep(.93,1.,vUv.y)*(1.-age)*1.6);
        gl_FragColor = vec4(uCol*a*uGain*clear(.1),1.); }`,
  }));
  trail.visible = false;
  let owner = null, fading = 0;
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

  /* the flare on contact: a slash of light across the wound */
  const flareU = { uK: { value: 1 }, uCol: { value: new THREE.Color() }, uRot: { value: 0 }, uSize: { value: 1 }, uAt: { value: new THREE.Vector3() } };
  const flare = put(new THREE.PlaneGeometry(1, 1), mat({
    uniforms: flareU,
    vertexShader: `uniform vec3 uAt; uniform float uSize, uRot; varying vec2 vUv; varying float vZ; void main(){ vUv = uv; vec4 m = viewMatrix*vec4(uAt,1.); vZ = 0.; float c=cos(uRot), s=sin(uRot);
      m.xy += mat2(c,s,-s,c)*position.xy*uSize; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; uniform float uK; uniform vec3 uCol; ${NOISE} void main(){ vec2 p = (vUv-.5)*2.; float k = 1.-uK;
      float line = smoothstep(.055*k,0.,abs(p.y)*(1.+abs(p.x)*2.))*smoothstep(1.,.2,abs(p.x)); float r = length(p);
      float an = atan(p.y,p.x); float rays = pow(noise(vec2(an*5.,1.)),3.)*smoothstep(.9*(.4+uK),.0,r)*1.6;
      gl_FragColor = vec4(uCol*(line*3.4+rays*k*.55+exp(-r*r*26.)*k*.7)*k,1.); }`,
  }));
  flare.visible = false;

  return {
    scene,
    trail(fighter, color, gain = 1) { owner = fighter; past.length = 0; rp.fill(0); fading = 1; trailU.uCol.value.set(color); trailU.uGain.value = gain; trail.visible = true; },
    endTrail() { owner = null; },
    burst(at, dir, { n = 34, crit = false, rot = 0.6 } = {}) {
      let k = 0;
      for (const s of sp) {
        if (k >= n) break;
        if (s.life > 0) continue;
        k++;
        s.p.copy(at);
        s.v.copy(dir).multiplyScalar(1.5 + Math.random() * 4).add(A.set((Math.random() - 0.5) * 5, Math.random() * 4.2, (Math.random() - 0.5) * 5));
        s.life = s.max = 0.25 + Math.random() * 0.5;
      }
      flareU.uAt.value.copy(at); flareU.uCol.value.set(crit ? 0xffa060 : 0xffe2b8); flareU.uSize.value = crit ? 3.2 : 1.9; flareU.uRot.value = rot; flareU.uK.value = 0;
      flare.visible = true;
    },
    step(dt, now) {
      time.value = now;
      if (trail.visible) {
        if (owner) {
          const w = owner.weapon.matrixWorld;
          past.unshift([new THREE.Vector3(0, owner.reach.base, 0).applyMatrix4(w), new THREE.Vector3(0, owner.reach.tip, 0).applyMatrix4(w)]);
          past.length = Math.min(past.length, PAST);
          if (past.length > 1) curves.forEach((c, e) => {
            c.points = past.map((q) => q[e]);
            for (let i = 0; i < LEN; i++) { c.getPoint(i / (LEN - 1), A); rp.set([A.x, A.y, A.z], i * 6 + e * 3); }
          });
        } else { fading -= dt * 5; trailU.uGain.value *= Math.max(0, 1 - dt * 9); if (fading <= 0) trail.visible = false; }
        ribbon.attributes.position.needsUpdate = true;
      }
      sp.forEach((s, i) => {
        if (s.life > 0) { s.life -= dt; s.v.y -= 9 * dt; s.v.multiplyScalar(1 - 1.6 * dt); s.p.addScaledVector(s.v, dt); if (s.p.y < 0.02) { s.p.y = 0.02; s.v.y *= -0.4; } }
        sa.set([s.p.x, s.p.y, s.p.z], i * 3); B.copy(s.p).addScaledVector(s.v, -0.035); sb.set([B.x, B.y, B.z], i * 3); sl[i] = Math.max(0, s.life / s.max);
      });
      for (const k of ["aA", "aB", "aL"]) sg.attributes[k].needsUpdate = true;
      if (flare.visible) { flareU.uK.value += dt * 4.5; if (flareU.uK.value >= 1) flare.visible = false; }
    },
  };
}
