/* the light of a spell, drawn over the painted frame like the rest of fx.js:
   a flame that can lie in a hand or fly, what it does where it strikes,
   sparks that drift about, and the light that comes down on someone who is healed.

   Fire is painted here and not glowing gas. It has three flat tones with an
   edge between them, as in the old films, and its tongues are redrawn twelve
   times a second. */

import * as THREE from "three";

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { clamp, lerp, smoothstep } = THREE.MathUtils;
const FIRE = `
  // from the cool edge of it, 0, to the heart, 1
  vec3 fire(float h){ float w = .05; vec3 c = vec3(1.5,.16,.03)*smoothstep(0.,w,h);
    c = mix(c, vec3(3.4,.95,.13), smoothstep(.2,.2+w,h)); c = mix(c, vec3(4.6,2.6,.62), smoothstep(.46,.46+w,h)); return mix(c, vec3(5.2,4.6,3.1), smoothstep(.76,.76+w,h)); }`;
const MOTES = 200;

export function createSpells({ mat, quad, put, SOFT, NOISE }) {
  const plane = () => new THREE.PlaneGeometry(1, 1);

  /* a flame: a ball of it at uAt, its tongues trailing off along uTail, which is as long as they are */
  const flameU = () => ({ uAt: { value: V() }, uTail: { value: V(0, 0.2, 0) }, uSize: { value: 0.1 }, uGain: { value: 0 } });
  const flames = [flameU(), flameU()].map((uniforms) => put(plane(), mat({      // two of them, for one may still be on its way when the next is lit
    uniforms,
    vertexShader: `uniform vec3 uAt, uTail; uniform float uSize; varying vec2 vP; varying float vZ, vL; void main(){
      vec4 a = viewMatrix*vec4(uAt,1.), t = viewMatrix*vec4(uTail,0.); vec2 d = length(t.xy)>1e-4 ? normalize(t.xy) : vec2(0.,1.); vL = length(t.xy)/uSize;
      vP = vec2(position.x*5., mix(-2.5, 2.5+vL, position.y+.5)); vZ = -a.z - .25; a.xy += (d*vP.y + vec2(d.y,-d.x)*vP.x)*uSize; gl_Position = projectionMatrix*a; }`,
    fragmentShader: `precision highp float; varying vec2 vP; varying float vL; uniform float uTime, uGain; ${SOFT} ${NOISE} ${FIRE}
      void main(){ float t = floor(uTime*12.)/12.; vec2 p = vP; float up = max(0., p.y);
        p.x += (noise(vec2(p.y*1.1-t*7., 3.))-.5)*.9*smoothstep(0.,1.6,up);
        float n = noise(vec2(p.x*2.1, p.y*1.25-t*8.))*.6+noise(vec2(p.x*4.6+9., p.y*2.6-t*13.))*.4, w = 1.-up/(1.+vL);
        float r = p.y < 0. ? length(p) : abs(p.x)/max(w*.95+.05,.001) + smoothstep(.55,1.,1.-w)*.6;
        float h = 1.-r + (n-.5)*mix(.35, 1.5, smoothstep(0., 1.4, up)); float g = length(vec2(vP.x, vP.y-min(max(vP.y,0.),vL*.5)));
        vec3 c = (w > 0. ? fire(h)*step(0.,h) : vec3(0.)) + vec3(1.,.34,.07)*.55*exp(-g*g*.85);
        gl_FragColor = vec4(c*uGain*clear(.12),1.); }`,
  })));

  /* where it strikes: tongues that shoot out all round, and are gone from the middle outward */
  const blastU = { uAt: { value: V() }, uSize: { value: 1 }, uK: { value: 1 }, uSeed: { value: 0 } };
  const blast = put(plane(), mat({
    uniforms: blastU,
    vertexShader: `uniform vec3 uAt; uniform float uSize; varying vec2 vP; varying float vZ; void main(){ vP = position.xy*2.; vec4 m = viewMatrix*vec4(uAt,1.); vZ = -m.z - .7; m.xy += vP*uSize; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `precision highp float; varying vec2 vP; uniform float uK, uSeed; ${SOFT} ${NOISE} ${FIRE}
      void main(){ float k = 1.-pow(1.-uK,2.6), r = length(vP), an = atan(vP.y, vP.x), s = floor(uK*9.)*.37+uSeed;
        // how far out it has come this way round: a dozen tongues, no two alike
        float n = noise(vec2(cos(an)*2.6+s, sin(an)*2.6+s*.4))*.6 + noise(vec2(cos(an)*7.-s, sin(an)*7.+uSeed))*.4, far = k*(.34+.72*n*n*1.7) + .04*vP.y*uK;
        float gone = smoothstep(.25,1.,uK)*1.05*(.35+.8*noise(vP*5.+s));      // and is eaten away again
        float h = (1.-r/max(far,.001))*1.1*(1.-uK*.6)*(.72+.5*noise(vP*7.+s*2.)) - gone;
        vec3 c = fire(h)*step(0.,h)*.55 + vec3(1.,.36,.09)*exp(-r*r*5.)*.6*pow(1.-uK,2.)*smoothstep(1.,.5,r);
        gl_FragColor = vec4(c*clear(.3),1.); }`,
  }));

  /* a point that shines: a coal that has caught, as a star of four rays, or a crystal that has woken, which is round, with a wreath of fine ones that turns slowly */
  const haloU = { uAt: { value: V() }, uSize: { value: 1 }, uGain: { value: 0 }, uCol: { value: new THREE.Color() }, uRound: { value: 0 } };
  const halo = put(plane(), mat({
    uniforms: haloU,
    vertexShader: `uniform vec3 uAt; uniform float uSize; varying vec2 vP; varying float vZ; void main(){ vP = position.xy*2.; vec4 m = viewMatrix*vec4(uAt,1.); vZ = -m.z - .15; m.xy += vP*uSize; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `precision highp float; varying vec2 vP; uniform float uGain, uTime, uRound; uniform vec3 uCol; ${SOFT}
      void main(){ float r = length(vP), a = .9+.1*sin(uTime*9.); vec2 q = abs(vP); float an = atan(vP.y, vP.x) + uTime*.35, s = sin(an*5.5), far = .5+.22*sin(an*2.+uTime*1.7)+.16*sin(an*3.-uTime*2.3);
        float ray = uRound > .5 ? exp(-s*s*r*r*160.)*smoothstep(far,far*.15,r)*.7*smoothstep(.02,.1,r)
          : max(0.,1.-q.x*1.1)*exp(-q.y*mix(26.,70.,q.x)) + .8*max(0.,1.-q.y*1.1)*exp(-q.x*mix(26.,70.,q.y));
        gl_FragColor = vec4((uCol*(exp(-r*r*9.)*.8+ray*.75)*smoothstep(1.,.6,r) + vec3(1.)*exp(-r*r*140.)*1.6)*uGain*a*clear(.1),1.); }`,
  }));

  /* and what it does where it goes into the ground at the feet of someone who is healed: it spreads in rings, as if laid with a brush that runs dry, and fine strokes
     of it rise about them */
  const graceU = { uAt: { value: V() }, uK: { value: 1 }, uCol: { value: new THREE.Color() }, uWide: { value: 1 } };
  const rise = put(plane(), mat({
    uniforms: graceU,
    vertexShader: `uniform vec3 uAt; uniform float uWide; varying vec2 vP; varying float vZ; void main(){ vP = vec2(position.x*2., position.y+.5); vec4 m = viewMatrix*vec4(uAt,1.); vec3 up = (viewMatrix*vec4(0.,1.,0.,0.)).xyz; vZ = -m.z - .35; m.xyz += up*vP.y*2.3 + vec3(vP.x*.72*uWide,0.,0.); gl_Position = projectionMatrix*m; }`,
    fragmentShader: `precision highp float; varying vec2 vP; uniform float uK, uTime; uniform vec3 uCol; ${SOFT} ${NOISE}
      float strokes(float n, float seed){ float x = (vP.x*.5+.5)*n, id = floor(x), a = hash(vec2(id,seed)), b = hash(vec2(id,seed+3.)), v = fract(b*7.-uTime*(.55+.5*a)+vP.y*(.9+.5*b));
        float w = (.05+.12*b)*smoothstep(0.,.6,v)*smoothstep(1.,.78,v), soft = min(.2,fwidth(x)); return step(.42,a)*smoothstep(w+soft,w-soft,abs(fract(x)-.3-.4*a))*smoothstep(0.,.5,v); }
      void main(){ float x = abs(vP.x), y = vP.y, on = smoothstep(0.,.18,uK)*smoothstep(1.,.45,uK), body = smoothstep(1.,.3,x);
        float up = smoothstep(0.,.04,y)*smoothstep(.98,.3,y);
        gl_FragColor = vec4((mix(uCol,vec3(1.),.45)*(strokes(17.,1.)+.6*strokes(29.,5.))*.85*up*mix(.2,1.,smoothstep(.12,.5,x)) + uCol*body*.16*smoothstep(.75,0.,y))*body*on*clear(.3),1.); }`,
  }));
  const rings = put(plane().rotateX(-Math.PI / 2), mat({
    uniforms: graceU,
    vertexShader: `uniform vec3 uAt; uniform float uWide; varying vec2 vP; varying float vZ; void main(){ vP = position.xz*2.; vec4 m = viewMatrix*vec4(uAt+vec3(position.x*3.6,.03,position.z*3.6)*vec3(uWide,1.,uWide),1.); vZ = -m.z - .25; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `precision highp float; varying vec2 vP; uniform float uK; uniform vec3 uCol; ${SOFT} ${NOISE}
      float r, thick, dry;
      float ring(float k){ if (k <= 0. || k >= 1.) return 0.; float at = (1.-pow(1.-k,2.))*.92, w = (.07*(1.-k)+.01)*thick, d = abs(r-at);
        return (smoothstep(w,w-.012,d)*.45+smoothstep(w*.45,w*.45-.012,d)*.75)*smoothstep(k*1.05-.25,k*1.05-.1,dry)*(1.-k*k) + .22*smoothstep(at,at*.2,r)*(1.-k)*(1.-k); }
      void main(){ float l = length(vP); vec2 a = vP/max(l,1e-3); r = l+(noise(vP*4.)-.5)*.03; thick = .35+1.1*noise(a*1.7+3.); dry = .6*noise(a*4.+vec2(r*3.,7.))+.4*noise(a*13.+vec2(r*26.,1.));
        gl_FragColor = vec4(mix(uCol,vec3(1.),.12)*1.35*(ring(uK*1.7)+.8*ring(uK*1.7-.3)+.5*ring(uK*1.7-.62))*clear(.2),1.); }`,
  }));

  /* Strands of light on their way somewhere, laid down as with a broad brush: white along the middle, then the colour of it, then a thin wash, and dry bristle
     marks where they end. Each is a strip that is turned to the lens. Where they are is up to whoever weaves them, see weave() */
  const STRANDS = 3, PIECES = 64, row = PIECES + 1, along = [], index = [], ribbon = new THREE.BufferGeometry();
  for (let s = 0; s < STRANDS; s++) for (let i = 0; i < row; i++) { along.push(i / PIECES, 1, s, i / PIECES, -1, s); if (i) { const b = (s * row + i) * 2; index.push(b - 2, b - 1, b, b, b - 1, b + 1); } }
  const [laid, goes] = ["position", "aGoes"].map((n) => { const a = new THREE.BufferAttribute(new Float32Array(STRANDS * row * 6), 3).setUsage(THREE.DynamicDrawUsage); ribbon.setAttribute(n, a); return a; });
  ribbon.setAttribute("aAlong", new THREE.Float32BufferAttribute(along, 3)); ribbon.setIndex(index);
  const strandsU = { uWide: { value: 0.05 }, uThin: { value: V(1, 0.6, 0.6) }, uGain: { value: 0 }, uFrom: { value: new THREE.Color() }, uTo: { value: new THREE.Color() } };
  const strands = put(ribbon, mat({
    side: THREE.DoubleSide, uniforms: strandsU,
    vertexShader: `attribute vec3 aGoes, aAlong; uniform float uWide; uniform vec3 uThin; varying vec3 vA; varying float vZ;
      void main(){ vA = aAlong; vec4 m = viewMatrix*vec4(position,1.); vec2 d = (viewMatrix*vec4(aGoes,0.)).xy; float l = length(d); d = l > 1e-5 ? d/l : vec2(0.,1.); int k = int(aAlong.z+.5);
        float w = uWide*(k == 0 ? uThin.x : k == 1 ? uThin.y : uThin.z)*pow(aAlong.x,.6)*(1.-.8*smoothstep(.86,1.,aAlong.x)); m.xy += vec2(-d.y,d.x)*aAlong.y*w; vZ = -m.z - .06; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `precision highp float; varying vec3 vA; uniform float uGain, uTime; uniform vec3 uFrom, uTo; ${SOFT} ${NOISE}
      void main(){ float u = vA.x, v = abs(vA.y), old = 1.-u, soft = max(fwidth(vA.y)*1.4,.05);
        float dry = .55*noise(vec2(u*5.-uTime*2., vA.y*3.+vA.z*7.))+.45*noise(vec2(u*11.-uTime*3., vA.y*9.+vA.z*5.)), left = smoothstep(-.06,.06,dry-(old*1.02-.2));
        float body = 1.-smoothstep(1.-soft*2.,1.,v), mid = 1.-smoothstep(.6-soft,.6+soft,v), heart = 1.-smoothstep(.24-soft,.24+soft,v);
        vec3 c = mix(uFrom,uTo,u); gl_FragColor = vec4((c*(.22*body+.5*mid)+mix(c,vec3(1.),.75)*heart*(.35+1.1*u))*left*smoothstep(0.,.12,u)*uGain*clear(.16),1.); }`,
  }));
  const went = V(), was = V();

  /* sparks and motes. Each goes its own way: up on the heat, down on its weight, or to a point it is sent to */
  const motes = Array.from({ length: MOTES }, () => ({ p: V(), v: V(), from: V(), by: V(), to: null, life: 0, max: 1, lift: 0, drag: 1, size: 0.02, col: new THREE.Color(), wait: 0, sway: 0 }));
  const pa = new Float32Array(MOTES * 4), ca = new Float32Array(MOTES * 3), g = quad(MOTES, {});
  g.setAttribute("aP", new THREE.InstancedBufferAttribute(pa, 4)); g.setAttribute("aC", new THREE.InstancedBufferAttribute(ca, 3));
  put(g, mat({
    vertexShader: `attribute vec4 aP; attribute vec3 aC; varying vec2 vUv; varying vec3 vC; varying float vZ; void main(){ vUv = uv-.5; vC = aC; vec4 m = viewMatrix*vec4(aP.xyz,1.); vZ = -m.z - .1; m.xy += position.xy*aP.w*3.; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `precision highp float; varying vec2 vUv; varying vec3 vC; ${SOFT} void main(){ float r = length(vUv)*6.; gl_FragColor = vec4(vC*(smoothstep(1.,.7,r)*1.6 + .3*exp(-r*r*.55)*smoothstep(3.,2.,r))*clear(.05),1.); }`,
  }));
  const rnd = (a = 1) => (Math.random() - 0.5) * 2 * a, at = V();
  let next = 0;
  /* n of them from a point. spread: how far about it they begin. v: which way they go, wild: and how much each of them does otherwise.
     to: a point they all go to instead, over an arc, and are there when their life is up */
  const scatter = (from, { n = 10, spread = 0.05, v = null, wild = 0.6, lift = 1.2, drag = 1.4, life = 0.7, size = 0.016, color = 0xff8a3a, bright = 2.4, late = 0, to = null, sway = 0 } = {}) => {
    for (let i = 0; i < n; i++) {
      const m = motes[next = (next + 1) % MOTES];
      m.p.copy(from).add(at.set(rnd(spread), rnd(spread), rnd(spread)));
      m.v.set(rnd(wild), rnd(wild), rnd(wild)); if (v) m.v.addScaledVector(v, 0.5 + Math.random() * 0.8);
      m.lift = lift; m.drag = drag; m.wait = Math.random() * late; m.sway = sway * (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 0.8);
      m.life = m.max = life * (to ? 1 : 0.55 + Math.random() * 0.75); m.size = size * (0.55 + Math.random() * 0.8);
      m.col.set(color).multiplyScalar(bright * (0.7 + Math.random() * 0.5));
      m.to = to ? to.clone().add(at.set(rnd(spread * 2), rnd(spread * 4), rnd(spread * 2))) : null;
      if (to) { m.from.copy(m.p); m.by.copy(m.p).lerp(m.to, 0.4).add(at.set(rnd(0.35), 0.35 + Math.random() * 0.5, rnd(0.35))); }
    }
  };
  let blastFor = 0.5, graceFor = 1, seed = 0;
  const all = [...flames, blast, halo, rise, rings, strands], out = () => { for (const o of all) o.visible = false; };
  out();
  for (const o of [...flames, halo]) o.renderOrder = 6;      // over the lightning before a critical blow, for the hand that holds them is in front of it

  return {
    scatter,
    /* the flame, wherever it is now: how large, how bright, and tail, the way its tongues go. n: which of the two */
    flame(p, size, tail, gain = 1, n = 0) { const o = flames[n], { uAt, uSize, uTail, uGain } = o.material.uniforms; uAt.value.copy(p); uSize.value = Math.max(1e-3, size); uTail.value.copy(tail); uGain.value = gain; o.visible = size > 0.001 && gain > 0; },
    douse(n = 0) { flames[n].visible = false; },
    blast(p, size, seconds = 0.5) { blastU.uAt.value.copy(p); blastU.uSize.value = size; blastU.uK.value = 0; blastU.uSeed.value = (seed += 3.7); blastFor = seconds; blast.visible = true; },
    halo(p, size, color, gain, round = false) { haloU.uRound.value = round ? 1 : 0; haloU.uAt.value.copy(p); haloU.uSize.value = size; haloU.uCol.value.set(color); haloU.uGain.value = gain; halo.visible = gain > 0.004; },
    /* three strands, wherever they are now. place(strand, along, out) says where, from the end of one, 0, to its head, 1. wide: metres to either side, thin: how much of
       that each strand has. from and to: its colour at the end and at the head. gain 0 puts it out */
    weave(place, { wide = 0.05, thin = [1, 0.6, 0.6], from, to = from, gain = 1 }) {
      strands.visible = gain > 0.004;
      if (!strands.visible) return;
      strandsU.uWide.value = wide; strandsU.uThin.value.fromArray(thin); strandsU.uGain.value = gain; strandsU.uFrom.value.set(from); strandsU.uTo.value.set(to);
      for (let s = 0, k = 0; s < STRANDS; s++) for (let i = 0; i <= PIECES; i++, k += 2) {
        place(s, i / PIECES, at); went.subVectors(at, was); was.copy(at);
        for (const j of [k, k + 1]) { laid.setXYZ(j, at.x, at.y, at.z); goes.setXYZ(j, went.x, went.y, went.z); if (i === 1) goes.setXYZ(j - 2, went.x, went.y, went.z); }
      }
      laid.needsUpdate = goes.needsUpdate = true;
    },
    grace(p, color, seconds, wide = 1) { graceU.uAt.value.copy(p); graceU.uCol.value.set(color); graceU.uWide.value = wide; graceU.uK.value = 0; graceFor = seconds; rise.visible = rings.visible = true; },
    ready() { for (const o of all) o.visible = true; },
    calm() { out(); for (const m of motes) m.life = 0; },
    step(dt) {
      if (blast.visible && (blastU.uK.value += dt / blastFor) >= 1) blast.visible = false;
      if (rings.visible && (graceU.uK.value += dt / graceFor) >= 1) rise.visible = rings.visible = false;
      motes.forEach((m, i) => {
        let k = 0;
        if (m.life > 0) {
          if (m.wait > 0) m.wait -= dt;
          else {
            m.life -= dt;
            const t = clamp(1 - m.life / m.max, 0, 1);
            if (m.to) { const e = t * t * (3 - 2 * t), a = lerp(t, e, 0.6); m.p.copy(m.from).multiplyScalar((1 - a) * (1 - a)).addScaledVector(m.by, 2 * a * (1 - a)).addScaledVector(m.to, a * a); k = smoothstep(t, 0, 0.15) * (1 - 0.6 * smoothstep(t, 0.85, 1)); }
            else {
              m.v.y += m.lift * dt; m.v.multiplyScalar(Math.max(0, 1 - m.drag * dt)); m.p.addScaledVector(m.v, dt);
              if (m.sway) { const c = Math.cos(m.sway * dt), s = Math.sin(m.sway * dt), { x, z } = m.v; m.v.x = x * c - z * s; m.v.z = x * s + z * c; }
              k = smoothstep(t, 0, 0.08) * (1 - t) ** 0.7;
            }
          }
        }
        pa.set([m.p.x, m.p.y, m.p.z, k > 0 ? m.size * (0.4 + 0.6 * k) : 0], i * 4); ca.set([m.col.r * k, m.col.g * k, m.col.b * k], i * 3);
      });
      g.attributes.aP.needsUpdate = g.attributes.aC.needsUpdate = true;
    },
  };
}
