/* the ground they fight on: the terrace of a ruined keep. A paved floor on
   the same one-unit grid the rules use, and behind it an arcade of pointed
   arches, fallen in on the side toward the mountain. */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { seeded, canvas, texture, crest, brocade } from "./ornament.js";
import { horn } from "./armour.js";
import { burnish } from "./matter.js";

/* the size of one tile of the board, in metres. Figures are 1.9 tall. */
export const TILE = 1.55;

/* height to normal map */
function bump(c, strength) {
  const w = c.width, h = c.height, src = c.getContext("2d").getImageData(0, 0, w, h).data;
  return texture(canvas(w, h, (x) => {
    const out = x.createImageData(w, h);
    const H = (i, j) => src[(((j + h) % h) * w + ((i + w) % w)) * 4];
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const dx = (H(i - 1, j) - H(i + 1, j)) * strength, dy = (H(i, j + 1) - H(i, j - 1)) * strength;
      const l = Math.hypot(dx, dy, 255), k = (j * w + i) * 4;
      out.data[k] = 128 + (dx / l) * 127; out.data[k + 1] = 128 + (dy / l) * 127; out.data[k + 2] = (255 / l) * 255; out.data[k + 3] = 255;
    }
    x.putImageData(out, 0, 0);
  }), { srgb: false, repeat: true });
}

function speckle(x, w, h, rnd, n, a) {
  for (let i = 0; i < n; i++) {
    const r = 1 + rnd() * rnd() * 26;
    x.fillStyle = rnd() > 0.5 ? `rgba(255,245,230,${a * rnd()})` : `rgba(0,0,0,${a * 1.4 * rnd()})`;
    x.beginPath(); x.ellipse(rnd() * w, rnd() * h, r, r * (0.4 + rnd() * 0.6), rnd() * 3, 0, 7); x.fill();
  }
}
function cracks(x, w, h, rnd, n, col) {
  x.strokeStyle = col;
  for (let i = 0; i < n; i++) {
    let px = rnd() * w, py = rnd() * h, a = rnd() * 6.3;
    x.lineWidth = 0.8 + rnd() * 2;
    x.beginPath(); x.moveTo(px, py);
    for (let k = 0; k < 7 + rnd() * 9; k++) { a += (rnd() - 0.5) * 1.3; px += Math.cos(a) * 16; py += Math.sin(a) * 16; x.lineTo(px, py); }
    x.stroke();
  }
}

/* coursed ashlar: the colour, and the height the normals come from */
function masonry() {
  const S = 1024, ROWS = 8, layer = (height) => canvas(S, S, (x) => {
    const rnd = seeded(9);
    x.fillStyle = height ? "#222" : "#1d1a1b"; x.fillRect(0, 0, S, S);
    const rh = S / ROWS;
    for (let r = 0; r < ROWS; r++) {
      let u = -rnd() * 160;
      while (u < S) {
        const bw = 150 + rnd() * 150, v = rnd();
        x.fillStyle = height ? `rgb(${150 + v * 70},0,0)`.replace(/,0,0/, `,${150 + v * 70 | 0},${150 + v * 70 | 0}`) : `hsl(${22 + rnd() * 24},${7 + rnd() * 7}%,${25 + v * 13}%)`;
        x.beginPath(); x.roundRect(u + 4, r * rh + 4, bw - 8, rh - 8, 9); x.fill();
        u += bw;
      }
    }
    const r2 = seeded(3);
    speckle(x, S, S, r2, 1500, height ? 0.22 : 0.12);
    cracks(x, S, S, r2, 26, height ? "rgba(0,0,0,0.6)" : "rgba(0,0,0,0.5)");
  });
  const c = layer(false), hgt = layer(true);
  return { map: texture(c, { repeat: true }), normalMap: bump(hgt, 2.6) };
}

/* the paving: dark and light marble by turns, a worn gilt inlay, and a
   crest set where the two of them meet. The dark stones have kept more of
   their polish than the light ones, the middle of a stone is walked smoother
   than its edge, and the joints are chalk: that is the third sheet, which
   goes in the green of a roughness map and can be a quarter of the size */
function paving(cols, rows) {
  const T = 170, w = cols * T, h = rows * T;
  const polish = canvas(w >> 2, h >> 2, (x) => {
    const rnd = seeded(77), q = T / 4, grey = (v) => `rgb(0,${v * 255 | 0},0)`;
    x.fillStyle = grey(0.95); x.fillRect(0, 0, w, h);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = ((r + c) % 2 ? 0.26 : 0.56) + rnd() * 0.08, g = x.createRadialGradient((c + 0.5) * q, (r + 0.5) * q, q * 0.1, (c + 0.5) * q, (r + 0.5) * q, q * 0.72);
      g.addColorStop(0, grey(v)); g.addColorStop(0.7, grey(v + 0.05)); g.addColorStop(1, grey(v + 0.2));
      x.fillStyle = g; x.fillRect(c * q + 1, r * q + 1, q - 2, q - 2);
    }
    for (let i = 0; i < 260; i++) {      // scuffs and dust
      const R = 3 + rnd() * rnd() * 26, px = rnd() * w / 4, py = rnd() * h / 4, a = 0.1 + rnd() * 0.3;
      x.fillStyle = `rgba(0,${rnd() > 0.3 ? 210 : 70},0,${a})`; x.beginPath(); x.ellipse(px, py, R, R * (0.25 + rnd() * 0.5), rnd() * 3, 0, 7); x.fill();
    }
  });
  const layer = (height) => canvas(w, h, (x) => {
    const rnd = seeded(21);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const v = rnd(), dark = (r + c) % 2;
      x.fillStyle = "#0b090a"; x.fillRect(c * T, r * T, T, T);
      if (height) { const g = 165 + (v * 50 | 0); x.fillStyle = `rgb(${g},${g},${g})`; }
      else x.fillStyle = dark ? `hsl(${345 + v * 20},12%,${11 + v * 4}%)` : `hsl(${26 + v * 12},${12 + v * 5}%,${30 + v * 9}%)`;
      x.beginPath(); x.roundRect(c * T + 3, r * T + 3, T - 6, T - 6, 5); x.fill();
      if (!height) {
        // veins
        x.save(); x.beginPath(); x.rect(c * T + 3, r * T + 3, T - 6, T - 6); x.clip();
        for (let k = 0; k < 5; k++) { x.strokeStyle = dark ? "rgba(190,150,140,0.10)" : "rgba(40,20,20,0.20)"; x.lineWidth = 0.6 + rnd() * 2; x.beginPath(); let px = c * T + rnd() * T, py = r * T; x.moveTo(px, py); while (py < r * T + T) { px += (rnd() - 0.5) * 50; py += 20 + rnd() * 20; x.lineTo(px, py); } x.stroke(); }
        x.restore();
        x.strokeStyle = x.fillStyle = dark ? "rgba(168,122,58,0.42)" : "rgba(70,38,26,0.55)";
        x.lineWidth = 2; x.strokeRect(c * T + 15, r * T + 15, T - 30, T - 30);
        if (dark && rnd() > 0.25) crest(x, c * T + T / 2, r * T + T * 0.56, T * 0.17);
      }
    }
    const r2 = seeded(5);
    if (!height) for (let i = 0; i < 90; i++) { // wear, soot and blown ash
      const px = r2() * w, py = r2() * h, R = 40 + r2() * 150, g = x.createRadialGradient(px, py, 0, px, py, R);
      const col = r2() > 0.45 ? "18,12,12" : "128,116,108";
      g.addColorStop(0, `rgba(${col},${0.13 + r2() * 0.2})`); g.addColorStop(1, `rgba(${col},0)`);
      x.fillStyle = g; x.fillRect(px - R, py - R, R * 2, R * 2);
    }
    speckle(x, w, h, r2, 2200, height ? 0.2 : 0.09);
    cracks(x, w, h, r2, 60, "rgba(0,0,0,0.7)");
  });
  const c = layer(false);
  return { map: texture(c), normalMap: bump(layer(true), 2.2), roughnessMap: texture(polish, { srgb: false }) };
}

/* half the outline of a pointed arch, from the springing to the point:
   the arc of a circle centred beyond the far jamb */
function lancet(half, from = 1, n = 18) {
  const R = half * 2 * 1.08, cx = half - R, pts = [], end = Math.acos(-cx / R);
  for (let i = 0; i <= n; i++) { const a = (end * i) / n; pts.push([(cx + Math.cos(a) * R) * from, Math.sin(a) * R]); }
  return pts;
}

function archRing(half, thick, depth, bevel) {
  const s = new THREE.Shape(), o = lancet(half + thick), i = lancet(half);
  s.moveTo(o[0][0], 0);
  o.forEach((p) => s.lineTo(...p));
  [...o].reverse().forEach(([x, y]) => s.lineTo(-x, y));
  s.lineTo(-i[0][0], 0);
  i.forEach(([x, y]) => s.lineTo(-x, y));
  [...i].reverse().forEach((p) => s.lineTo(...p));
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2, curveSegments: 6 });
  g.translate(0, 0, -depth / 2);
  return g;
}

/* uvs by world position, picking the plane each face looks along, so one
   sheet of masonry runs across every piece at one scale */
function boxUV(g, m, scale = 0.32) {
  g = g.index ? g.toNonIndexed() : g;
  if (m) g.applyMatrix4(m);
  g.computeVertexNormals();
  const P = g.attributes.position, N = g.attributes.normal, uv = [];
  for (let i = 0; i < P.count; i++) {
    const nx = Math.abs(N.getX(i)), ny = Math.abs(N.getY(i)), nz = Math.abs(N.getZ(i));
    if (ny > nx && ny > nz) uv.push(P.getX(i) * scale, P.getZ(i) * scale);
    else if (nx > nz) uv.push(P.getZ(i) * scale, P.getY(i) * scale);
    else uv.push(P.getX(i) * scale, P.getY(i) * scale);
  }
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export async function createKeep(scene) {
  const stone = masonry();
  const wall = burnish(new THREE.MeshStandardMaterial({ ...stone, roughness: 0.92, normalScale: new THREE.Vector2(1.2, 1.2), color: 0xb9aca6 }), 0.5);
  const add = (g, mat = wall, cast = true) => { const m = new THREE.Mesh(g, mat); m.castShadow = cast; m.receiveShadow = true; scene.add(m); return m; };
  const M = (x, y, z, ry = 0) => new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
  const rnd = seeded(8);

  /* floor */
  const cols = 14, rows = 8;
  const pave = paving(cols, rows);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(cols * TILE, rows * TILE), burnish(new THREE.MeshStandardMaterial({ ...pave, roughness: 1, normalScale: new THREE.Vector2(0.9, 0.9) }), 0.12));
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(TILE / 2, 0, 0.6);
  floor.receiveShadow = true;
  // and once more towards the camera, for a phone held upright, which has to stand a long way back
  const near = floor.clone();
  near.position.z += rows * TILE;
  scene.add(floor, near);
  // the step it ends on, and the parapet wall under the arcade
  add(boxUV(new THREE.BoxGeometry(cols * TILE + 2, 0.5, 1.6), M(0, 0.02, -5.35)));

  /* the arcade */
  const BAY = 3.5, HALF = 1.28, SPRING = 3.15, Z = -5.3;
  const xs = [-3, -2, -1, 0, 1, 2, 3].map((i) => i * BAY - 0.35);
  const profile = (r, h) => [[r * 1.55, 0], [r * 1.55, 0.16], [r * 1.35, 0.2], [r * 1.42, 0.3], [r * 1.1, 0.4], [r, 0.48], [r, h - 0.44], [r * 1.12, h - 0.4], [r * 1.02, h - 0.34], [r * 1.35, h - 0.14], [r * 1.6, h - 0.08], [r * 1.6, h]].map((p) => new THREE.Vector2(...p));
  const pier = (x, h, broken) => {
    const core = new THREE.LatheGeometry(broken ? profile(0.3, 9).slice(0, 7).map((p, i) => (i === 6 ? new THREE.Vector2(p.x, h) : p)) : profile(0.3, h), 12);
    add(boxUV(core, M(x, 0.26, Z)));
    for (const [dx, dz] of [[0.36, 0.16], [-0.36, 0.16], [0.18, 0.36], [-0.18, 0.36]]) {
      const hh = broken ? h * (0.7 + rnd() * 0.35) : h;
      add(boxUV(new THREE.LatheGeometry(broken ? [new THREE.Vector2(0.17, 0), new THREE.Vector2(0.17, 0.2), new THREE.Vector2(0.1, 0.34), new THREE.Vector2(0.1, hh)] : profile(0.105, h), 9), M(x + dx, 0.26, Z + dz)));
    }
  };
  const FALLEN = 5; // piers from here to the right are stumps, open to the mountain
  xs.forEach((x, i) => pier(x, i >= FALLEN ? [1.9, 1.05][i - FALLEN] : SPRING, i >= FALLEN));
  for (let i = 0; i + 1 < FALLEN; i++) {
    const x = (xs[i] + xs[i + 1]) / 2;
    add(boxUV(archRing(HALF, 0.17, 0.95, 0.05), M(x, SPRING + 0.26, Z)));
    add(boxUV(archRing(HALF - 0.13, 0.12, 0.55, 0.035), M(x, SPRING + 0.26, Z)));
    add(boxUV(archRing(HALF + 0.17, 0.09, 1.12, 0.03), M(x, SPRING + 0.26, Z)));
    // tracery: two small lancets and a pierced rosette over them
    const thin = (g, px, py) => add(boxUV(g, M(x + px, SPRING + 0.26 + py, Z)));
    if (i !== 2) {
      for (const s of [1, -1]) thin(archRing(0.5, 0.06, 0.16, 0.018), s * 0.57, -0.1);
      thin(new THREE.TorusGeometry(0.42, 0.052, 7, 28), 0, 1.32);
      for (let k = 0; k < 6; k++) { const a = (k / 6) * Math.PI * 2; thin(new THREE.TorusGeometry(0.145, 0.03, 6, 14), Math.cos(a) * 0.235, 1.32 + Math.sin(a) * 0.235); }
      thin(boxUV(new THREE.CylinderGeometry(0.05, 0.05, SPRING + 0.2, 8)), 0, -SPRING / 2);
    }
  }
  /* the wall over the arches, its top broken into steps that climb down
     toward the fallen side */
  {
    const s = new THREE.Shape(), L = xs[0] - 1.2, R = xs[FALLEN - 1] + 0.42, y0 = SPRING + 0.26;
    s.moveTo(L, y0); s.lineTo(L, 9.4);
    let px = L, py = 9.2;
    while (px < R - 0.5) { px += 0.35 + rnd() * 0.75; s.lineTo(Math.min(px, R), py); const t = (px - L) / (R - L); py = 9.3 - Math.pow(t, 2.6) * 4.0 + (rnd() - 0.5) * 0.7; s.lineTo(Math.min(px, R), py); }
    s.lineTo(R, y0);
    // back along the bottom edge, up and over each arch
    for (let i = FALLEN - 2; i >= 0; i--) {
      const x = (xs[i] + xs[i + 1]) / 2, o = lancet(HALF + 0.1);
      o.forEach(([a, b]) => s.lineTo(x + a, y0 + b));
      [...o].reverse().forEach(([a, b]) => s.lineTo(x - a, y0 + b));
    }
    add(boxUV(new THREE.ExtrudeGeometry(s, { depth: 0.62, bevelEnabled: false }), M(0, 0, Z - 0.31)));
    // a string course, and hanging arches under it
    add(boxUV(new THREE.BoxGeometry(R - L - 3.2, 0.16, 0.86), M((L + R) / 2 - 1.6, 6.55, Z)));
    for (let x = L + 0.4; x < R - 3.6; x += 0.62) add(boxUV(archRing(0.2, 0.06, 0.12, 0.015), M(x, 6.02, Z + 0.36)));
  }
  // the springing of the arch that fell
  {
    const g = archRing(HALF, 0.17, 0.95, 0.05), P = g.attributes.position, keep = [], uv = g.attributes.uv;
    for (let i = 0; i < P.count; i += 3) { const cx = (P.getX(i) + P.getX(i + 1) + P.getX(i + 2)) / 3, cy = (P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3; if (cx < -0.55 && cy < 1.35 + Math.sin(cx * 40) * 0.12) keep.push(i, i + 1, i + 2); }
    const q = new THREE.BufferGeometry();
    q.setAttribute("position", new THREE.Float32BufferAttribute(keep.flatMap((i) => [P.getX(i), P.getY(i), P.getZ(i)]), 3));
    q.setAttribute("uv", new THREE.Float32BufferAttribute(keep.flatMap((i) => [uv.getX(i), uv.getY(i)]), 2));
    add(boxUV(q, M((xs[FALLEN - 1] + xs[FALLEN]) / 2, SPRING + 0.26, Z)), burnish(new THREE.MeshStandardMaterial().copy(wall), 0.5)).material.side = THREE.DoubleSide;
  }

  /* rubble, thickest under the gap */
  for (let i = 0; i < 64; i++) {
    const near = i < 40, sz = 0.07 + rnd() * rnd() * (near ? 0.62 : 0.22);
    const g = new THREE.DodecahedronGeometry(sz, 0), P = g.attributes.position;
    for (let k = 0; k < P.count; k++) P.setXYZ(k, P.getX(k) * 1.25, P.getY(k) * 0.8, P.getZ(k));
    const x = near ? 5.6 + (rnd() - 0.25) * 6 : -9 + rnd() * 18, z = near ? -4.4 + rnd() * rnd() * 2.6 - 0.5 : -4.35 + rnd() * 0.5;
    add(boxUV(g, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rnd() * 3, rnd() * 3, rnd() * 3)).setPosition(x, sz * 0.45, z), 0.5));
  }
  // a fallen drum and a capital lying on its side
  add(boxUV(new THREE.CylinderGeometry(0.33, 0.33, 1.5, 14), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.12, 0.5, Math.PI / 2)).setPosition(6.4, 0.34, -2.9)));
  add(boxUV(new THREE.LatheGeometry(profile(0.27, 0.9).slice(6), 12), new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(1.9, 0.2, 0.7)).setPosition(4.6, 0.5, -3.5)));

  /* thorns, up the piers and over the stumps */
  const thorn = burnish(new THREE.MeshStandardMaterial({ color: 0x1b1114, roughness: 0.6 }));
  const spines = [];
  const vine = (x, z, h, turns, r, w) => {
    const pts = [], a0 = rnd() * 6;
    for (let i = 0; i <= 26; i++) { const t = i / 26, a = a0 + t * turns * Math.PI * 2; const R = r * (1 + (rnd() - 0.5) * 0.35); pts.push(new THREE.Vector3(x + Math.cos(a) * R, 0.05 + t * h, z + Math.sin(a) * R)); }
    const g = horn(pts, w, w * 0.25, 130);
    add(g, thorn);
    const c = new THREE.CatmullRomCurve3(pts);
    for (let k = 0; k < h * 13; k++) { const p = c.getPointAt(rnd()); spines.push([p, new THREE.Vector3(p.x - x, (rnd() - 0.2) * 0.5, p.z - z).normalize()]); }
  };
  xs.forEach((x, i) => { const h = i >= FALLEN ? 1.8 : 2.2 + rnd() * 2.6; vine(x, Z + 0.12, h, 1.1 + rnd(), 0.52, 0.034); vine(x, Z + 0.12, h * 0.75, -1.3 - rnd(), 0.55, 0.024); });
  for (let i = 0; i < 9; i++) { const x = -8 + rnd() * 17; const pts = []; for (let k = 0; k <= 8; k++) pts.push(new THREE.Vector3(x + k * 0.3 + rnd() * 0.12, 0.06 + Math.abs(Math.sin(k * 1.1 + i)) * 0.36, Z + 0.95 + rnd() * 0.25)); add(horn(pts, 0.024, 0.006, 50), thorn); const c = new THREE.CatmullRomCurve3(pts); for (let k = 0; k < 16; k++) spines.push([c.getPointAt(rnd()), new THREE.Vector3(rnd() - 0.5, rnd(), rnd() - 0.2).normalize()]); }
  const spine = new THREE.InstancedMesh(new THREE.ConeGeometry(0.014, 0.1, 5).translate(0, 0.05, 0), thorn, spines.length);
  const q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), mm = new THREE.Matrix4();
  spines.forEach(([p, d], i) => spine.setMatrixAt(i, mm.compose(p, q.setFromUnitVectors(up, d), one)));
  spine.castShadow = true;
  scene.add(spine);

  /* banners between the piers, torn, stirred in the vertex stage */
  const wave = { value: 0 };
  const bannerMat = new THREE.MeshStandardMaterial({ map: brocade({ field: "#5c0d14", field2: "#22060a", torn: 9, seed: 6 }), alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.8 });
  bannerMat.onBeforeCompile = (sh) => {
    sh.uniforms.uWave = wave;
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nuniform float uWave;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n float hang = 1.-uv.y; transformed.z += hang*(sin(uWave*1.3+uv.y*5.+position.x*2.+modelMatrix[3][0])*.13 + .10); transformed.x += hang*sin(uWave*.8+uv.y*3.)*.05;");
  };
  burnish(bannerMat);
  const rod = burnish(new THREE.MeshStandardMaterial({ color: 0x6b4a22, roughness: 0.4, metalness: 0.6 }));
  for (const [i, len] of [[0, 3.1], [1, 3.5], [3, 3.0]]) {
    const b = new THREE.Mesh(new THREE.PlaneGeometry(1.05, len, 10, 30), bannerMat);
    b.position.set(xs[i + 0] + 0.0, 5.95 - len / 2, Z + 0.62);
    b.castShadow = true;
    scene.add(b);
    add(new THREE.CylinderGeometry(0.028, 0.028, 1.35, 8).rotateZ(Math.PI / 2).translate(xs[i], 5.97, Z + 0.62), rod);
  }

  /* candles: iron stands, and drifts of them along the step */
  const flames = [];
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const stand = (await loader.loadAsync("/remake/candlestick.glb")).scene;
  stand.traverse((o) => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; if (!o.material.userData.burnt) { burnish(o.material); o.material.userData.burnt = true; } } });
  const box = new THREE.Box3().setFromObject(stand), size = box.getSize(new THREE.Vector3());
  for (const [x, z, ry] of [[-3.55, -3.5, 0.3], [2.65, -3.75, 1.2], [-6.9, -3.2, 2]]) {
    const s = stand.clone();
    s.scale.setScalar(1.62 / size.y);
    s.position.set(x, 0, z);
    s.rotation.y = ry;
    scene.add(s);
    s.updateMatrixWorld(true);
    flames.push(...standFlames(s));
  }
  const wax = burnish(new THREE.MeshStandardMaterial({ color: 0xcdb891, roughness: 0.45, emissive: 0x6a2c08, emissiveIntensity: 0.5 }));
  const sticks = [];
  const drift = (cx, cz, n, spread, y = 0) => { for (let i = 0; i < n; i++) { const a = rnd() * 6.3, r = Math.sqrt(rnd()) * spread, h = 0.07 + rnd() * 0.27; sticks.push([cx + Math.cos(a) * r, y, cz + Math.sin(a) * r * 0.45, h]); } };
  drift(-1.65, -4.32, 17, 0.62); drift(-5.4, -4.3, 15, 0.7); drift(1.9, -4.35, 13, 0.5); drift(-8.8, -4.25, 12, 0.7); drift(4.0, -4.25, 6, 0.35);
  const candle = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.027, 0.036, 1, 9).translate(0, 0.5, 0), wax, sticks.length);
  sticks.forEach(([x, y, z, h], i) => { const f = 0.8 + rnd() * 0.7; candle.setMatrixAt(i, mm.compose(new THREE.Vector3(x, y, z), q.identity(), new THREE.Vector3(f, h, f))); flames.push(new THREE.Vector3(x, y + h, z)); });
  candle.receiveShadow = true;
  scene.add(candle);

  return { flames, floor: [floor, near], step(t) { wave.value = t; } };
}

/* where the wicks are: the highest point over each cup of the stand */
function standFlames(s) {
  const tops = [], v = new THREE.Vector3();
  s.traverse((o) => {
    if (!o.isMesh) return;
    const P = o.geometry.attributes.position;
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld);
      const near = tops.find((t) => Math.hypot(t.x - v.x, t.z - v.z) < 0.09);
      if (!near) tops.push(v.clone()); else if (v.y > near.y) near.copy(v);
    }
  });
  const hi = Math.max(...tops.map((t) => t.y));
  return tops.filter((t) => t.y > hi - 0.22);
}
