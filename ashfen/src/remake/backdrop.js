/* what is behind the fight: a painted sky, the burning mountain, and a
   ruined city in silhouette. All of it is a matte painting on a sphere and
   three flat cards, and paint.js brushes it with the rest. */

import * as THREE from "three";
import { seeded, canvas, texture } from "./ornament.js";

const SKY_VERT = `varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`;
const SKY_FRAG = `
  precision highp float; varying vec3 vD; uniform float uTime; uniform vec3 uMoon; uniform vec2 uFire;
  float hash(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    return mix(mix(hash(i),hash(i+vec2(1,0)),f.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x), f.y); }
  float fbm(vec2 p){ float a=.5, s=0.; for(int i=0;i<6;i++){ s+=a*noise(p); p=mat2(1.6,1.2,-1.2,1.6)*p; a*=.5; } return s; }
  void main(){
    vec3 d = normalize(vD);
    float az = atan(d.x, -d.z), h = d.y;
    vec3 c = mix(vec3(.046,.034,.038), vec3(.008,.015,.026), smoothstep(-.02,.55,h));
    // clouds stretched toward the horizon, turned over by a slow wind
    vec2 p = vec2(az*2.3, h*5.2/(1.+h*1.3)) + vec2(uTime*.006, 0.);
    float warp = fbm(p*1.3 + 7.);
    float cl = fbm(p*1.7 + warp*1.6);
    float cl2 = fbm(p*1.7 + warp*1.6 + vec2(.10,-.07));      // the same cloud a step toward the moon
    float body = smoothstep(.36,.72,cl);
    float md = max(dot(d,uMoon),0.);
    float side = clamp((cl-cl2)*5.+.35,0.,1.);
    vec3 cold = vec3(.13,.215,.27), dark = vec3(.011,.012,.020);
    vec3 cloud = mix(dark, cold, side*(.18+.95*pow(md,7.)));
    // the mountain lights the cloud above it from underneath
    float fire = exp(-pow((az-uFire.x)*1.6,2.) - pow(max(h-uFire.y,0.)*3.6,1.4));
    cloud += vec3(.50,.085,.018)*fire*(.18+.75*side)*smoothstep(.3,.8,cl);
    c = mix(c, cloud, body*.93);
    c += vec3(.30,.055,.012)*fire*fire*.32;
    // the moon, veiled
    float disc = smoothstep(.99600,.99618,md);
    float seas = fbm(d.xy*26.+3.)*.45+.62;
    c = mix(c, vec3(1.05,1.10,1.02)*seas*1.15, disc*(1.-body*.55));
    c += vec3(.30,.42,.48)*(pow(md,260.)*.45 + pow(md,34.)*.13);
    c = mix(c, vec3(.060,.040,.042), (1.-smoothstep(-.03,.16,h))*.8);
    gl_FragColor = vec4(c,1.);
  }`;

/* one tower: a shaft, a corbelled gallery, a steep cone with a few
   pinnacles, and lancet windows, some of them lit */
function tower(x, cx, base, w, h, rnd, lit) {
  const top = base - h;
  x.fillRect(cx - w / 2, top, w, h);
  x.fillRect(cx - w * 0.62, top - w * 0.1, w * 1.24, w * 0.24);
  for (let i = 0; i < 5; i++) x.fillRect(cx - w * 0.62 + i * w * 0.27, top - w * 0.24, w * 0.15, w * 0.18);
  const roof = w * (1.7 + rnd() * 1.6);
  if (rnd() > 0.22) {
    x.beginPath(); x.moveTo(cx - w * 0.6, top - w * 0.08);
    x.quadraticCurveTo(cx - w * 0.1, top - roof * 0.45, cx, top - roof - w * 0.4);
    x.quadraticCurveTo(cx + w * 0.1, top - roof * 0.45, cx + w * 0.6, top - w * 0.08); x.fill();
    for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * w * 0.62, top + w * 0.1); x.lineTo(cx + s * w * 0.5, top - w * 0.95); x.lineTo(cx + s * w * 0.38, top + w * 0.1); x.fill(); }
  } else { // broken open
    x.beginPath(); x.moveTo(cx - w / 2, top + 2);
    for (let i = 0; i <= 6; i++) x.lineTo(cx - w / 2 + (i / 6) * w, top - rnd() * w * 0.9);
    x.lineTo(cx + w / 2, top + 2); x.fill();
  }
  const keep = x.fillStyle;
  for (let y = top + w * 0.7; y < base - w; y += w * (0.8 + rnd() * 0.5)) {
    if (rnd() < 0.45) continue;
    const ww = w * 0.13, wh = w * 0.4, wx = cx + (rnd() - 0.5) * w * 0.45;
    x.fillStyle = rnd() < lit ? "#ffb054" : "rgba(0,0,0,0.5)";
    x.beginPath(); x.moveTo(wx - ww, y + wh); x.lineTo(wx - ww, y); x.quadraticCurveTo(wx - ww * 0.5, y - wh * 0.42, wx, y - wh * 0.6);
    x.quadraticCurveTo(wx + ww * 0.5, y - wh * 0.42, wx + ww, y); x.lineTo(wx + ww, y + wh); x.fill();
  }
  x.fillStyle = keep;
}

/* open: from where to where across it nothing runs between the towers */
function city({ w = 2048, h = 768, tint, foot, seed, towers, lit, tall, open = [0, 0] }) {
  const rnd = seeded(seed);
  return texture(canvas(w, h, (x) => {
    const g = x.createLinearGradient(0, h * 0.1, 0, h);
    g.addColorStop(0, tint); g.addColorStop(1, foot);
    x.fillStyle = g;
    // the crag it stands on
    x.beginPath(); x.moveTo(0, h);
    let y = h * 0.86;
    const ridge = [];
    for (let i = 0; i <= 64; i++) { const u = i / 64; y = h * (0.88 - 0.24 * Math.pow(Math.sin(u * Math.PI), 1.6)) + (rnd() - 0.5) * 34; ridge.push(y); x.lineTo(u * w, y); }
    x.lineTo(w, h); x.fill();
    for (let i = 0; i < towers; i++) {
      const u = 0.13 + 0.74 * ((i + rnd() * 0.8) / towers), mid = 1 - Math.abs(u - 0.5) * 1.7;
      const b = ridge[Math.round(u * 64)] + 26;
      const tw = 20 + rnd() * 34 * (0.5 + mid);
      tower(x, u * w, b, tw, (60 + rnd() * 160) * tall * (0.35 + mid), rnd, lit);
      if (rnd() > 0.45 && !(u > open[0] && u < open[1])) { // a flying buttress down to a pier of its own
        const x0 = u * w, y0 = b - 84 * tall, x1 = x0 + 84, y1 = b - 40 * tall;
        x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.lineTo(x1 + 9, y1 - 26); x.lineTo(x1 + 18, y1); x.lineTo(x1 + 18, b + 40); x.lineTo(x1, b + 40);
        x.lineTo(x1, y1 + 34); x.quadraticCurveTo(x0 + 62, y0 + 34, x0, y0 + 30); x.fill();
      }
    }
  }));
}

function volcano() {
  const w = 2048, h = 900, rnd = seeded(77);
  return texture(canvas(w, h, (x) => {
    const g = x.createLinearGradient(0, 120, 0, h);
    g.addColorStop(0, "#2b1a1c"); g.addColorStop(0.5, "#171219"); g.addColorStop(1, "#1f1617");
    x.fillStyle = g;
    const L = [], R = [];
    for (let i = 0; i <= 40; i++) {
      const t = i / 40, spread = 90 + Math.pow(t, 1.75) * 900;
      L.push([w / 2 - spread + (rnd() - 0.5) * 26 * t - 20, 130 + t * (h - 130)]);
      R.push([w / 2 + spread + (rnd() - 0.5) * 26 * t, 118 + t * (h - 118)]);
    }
    x.beginPath(); x.moveTo(...L[0]);
    L.forEach((p) => x.lineTo(...p)); [...R].reverse().forEach((p) => x.lineTo(...p));
    x.lineTo(w / 2 + 30, 150); x.lineTo(w / 2 - 40, 156); x.fill();
    // gullies
    for (let i = 0; i < 70; i++) {
      const u = rnd() * 2 - 1; let px = w / 2 + u * 80, py = 150 + rnd() * 120;
      x.strokeStyle = rnd() > 0.4 ? "rgba(0,0,0,0.35)" : "rgba(120,70,60,0.13)"; x.lineWidth = 2 + rnd() * 7;
      x.beginPath(); x.moveTo(px, py);
      for (let k = 0; k < 12; k++) { py += 30 + rnd() * 40; px += u * (14 + k * 9) + (rnd() - 0.5) * 24; x.lineTo(px, py); }
      x.stroke();
    }
    // lava, in three runs, each drawn wide and dim and then thin and hot
    for (const [dx, n, wd] of [[-14, 15, 1], [30, 11, 0.7], [-60, 9, 0.6]]) {
      const pts = []; let px = w / 2 + dx, py = 140;
      for (let k = 0; k < n; k++) { pts.push([px, py]); py += 26 + rnd() * 26; px += dx * 0.32 + (rnd() - 0.5) * 34; }
      for (const [lw, col] of [[46, "rgba(150,22,6,0.16)"], [20, "rgba(196,40,8,0.40)"], [8, "rgba(244,96,20,0.9)"], [2.6, "#ffd07a"]]) {
        x.strokeStyle = col; x.lineCap = x.lineJoin = "round";
        for (let k = 1; k < pts.length; k++) { x.lineWidth = lw * wd * (1 - (k / pts.length) * 0.75); x.beginPath(); x.moveTo(...pts[k - 1]); x.lineTo(...pts[k]); x.stroke(); }
      }
    }
    const m = x.createRadialGradient(w / 2, 140, 0, w / 2, 140, 120);
    m.addColorStop(0, "rgba(255,170,70,0.95)"); m.addColorStop(0.35, "rgba(240,70,16,0.5)"); m.addColorStop(1, "rgba(200,30,6,0)");
    x.globalCompositeOperation = "source-atop"; x.fillStyle = m; x.fillRect(0, 0, w, h);
  }));
}

/* the moon in the painting hangs low, where the wide shot sees it through
   the arches behind Kaelen. The light it throws comes from higher up. */
const MOON = new THREE.Vector3(Math.sin(-0.2), 0.135, -Math.cos(0.2)).normalize();

export function createBackdrop(scene) {
  const uniforms = { uTime: { value: 0 }, uMoon: { value: MOON }, uFire: { value: new THREE.Vector2(0.42, 0.16) } };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(90, 48, 32), new THREE.ShaderMaterial({ vertexShader: SKY_VERT, fragmentShader: SKY_FRAG, uniforms, side: THREE.BackSide, depthWrite: false }));
  dome.renderOrder = -10;
  scene.add(dome);
  const card = (map, w, h, x, y, z, gain = 1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, transparent: true, fog: false, depthWrite: false, color: new THREE.Color(gain, gain, gain) }));
    m.position.set(x, y, z);
    m.lookAt(0, y, 6);
    scene.add(m);
    return m;
  };
  card(volcano(), 74, 32, 31, 9.5, -70, 1.25).renderOrder = -9;
  // Kaelen's head is against the moon in the wide shot, and a buttress there looked like hair standing out from it
  card(city({ tint: "#18232c", foot: "#2c2426", seed: 12, towers: 21, lit: 0.10, tall: 1.5, open: [0.5, 0.7] }), 74, 28, -24, 7.5, -58, 0.72).renderOrder = -8;
  card(city({ tint: "#0e131b", foot: "#241a1c", seed: 41, towers: 13, lit: 0.22, tall: 1.05 }), 50, 19, 13, 1.2, -40, 0.8).renderOrder = -7;
  return { step(t) { uniforms.uTime.value = t; } };
}
