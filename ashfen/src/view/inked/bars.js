/* how much life each of them has left, on the map: a slim strip under his
   feet that runs out to a point at both ends, in an ink line. Blue for the
   company and red for the others, as on the panels.

   What a blow has taken stays there for a moment, pale, and then runs out.
   He comes back from the fight with it, so that it is seen on the map who has
   lost how much.

   One mesh and one call each. scene.js puts it in its place and says how full
   it is, the way it does with the first figures' bars. */

import * as THREE from "three";
import { HP_BAR_W } from "../meshes.js";
import { BAR_LAYER } from "./paper.js";
import { LIFE } from "../../ui/theme.js";

const WIDE = 0.6, HIGH = 0.15;                 // of the strip and the line round it, in tiles
const STAYS = 40, RUNS = 120;                  // ms what is lost can be seen for, and takes to run out, however much it is. Half of what it takes on the panels (Life.jsx), where it has been seen by the time he is back
const plane = new THREE.PlaneGeometry(WIDE, HIGH);

export function createBar(team) {
  const [light, deep] = LIFE[team] ?? LIFE.enemy, uHp = { value: 1 }, uWas = { value: 1 };
  const m = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { uHp, uWas, uLight: { value: new THREE.Color(light) }, uDeep: { value: new THREE.Color(deep) } },
    vertexShader: `varying vec2 vAt; void main(){ vAt = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`,
    fragmentShader: `precision highp float; varying vec2 vAt; uniform float uHp, uWas; uniform vec3 uLight, uDeep;
      void main(){
        const float W = ${(WIDE / 2 - 0.02).toFixed(3)}, H = .036;
        float dot1 = fwidth(vAt.y), ink = max(.02, dot1*1.1), high = max(H, dot1*1.6);
        float d = min(high - abs(vAt.y), (W - abs(vAt.x) - abs(vAt.y))*.7);      // how far inside the strip this is
        float on = smoothstep(-dot1*.5, dot1*.5, d), line = smoothstep(-ink - dot1*.5, -ink + dot1*.5, d), k = (vAt.x + vAt.y*.6)/(2.*W) + .5, w = fwidth(k);
        vec3 full = mix(uDeep, uLight, smoothstep(-dot1, dot1, vAt.y + high*.15));
        vec3 col = mix(vec3(.030,.026,.046), vec3(.86,.80,.66), 1. - smoothstep(uWas - w, uWas + w, k)); col = mix(col, full, 1. - smoothstep(uHp - w, uHp + w, k));
        gl_FragColor = vec4(mix(vec3(.008,.006,.012), col, on), line*mix(.8, 1., on)); }`,
  }));
  m.renderOrder = 10; m.layers.set(BAR_LAYER);
  let since = 0, from = 1;       // ms since the last blow, and how far the pale part reached then
  return {
    group: m,
    /* scene.js gives the width of what is left */
    fill: { scale: { set x(v) { const hp = v / HP_BAR_W; if (hp < uHp.value - 1e-4) { since = 0; from = uWas.value; } uHp.value = hp; if (hp > uWas.value) uWas.value = hp; }, get x() { return uHp.value * HP_BAR_W; } } },
    /* while the map is to be seen, dt in seconds */
    step(dt) {
      if (uWas.value <= uHp.value) return;
      since += dt * 1000;
      const k = Math.min(1, Math.max(0, since - STAYS) / RUNS);
      uWas.value = k < 1 ? from + (uHp.value - from) * k * k : uHp.value;
    },
  };
}
