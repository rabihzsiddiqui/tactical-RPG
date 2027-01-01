/* how much life each of them has left, on the map: a slim strip under his
   feet that runs out to a point at both ends, in an ink line. Blue for the
   company and red for the others, as on the panels.

   It never moves: what a blow takes is seen on the panel of the fight
   (Life.jsx), and here he has what is left as soon as the map is back.

   One mesh and one call each. scene.js puts it in its place and says how full
   it is, the way it does with the first figures' bars. */

import * as THREE from "three";
import { HP_BAR_W } from "../meshes.js";
import { BAR_LAYER } from "./paper.js";
import { LIFE } from "../../ui/theme.js";

const WIDE = 0.6, HIGH = 0.15;                 // of the strip and the line round it, in tiles
const plane = new THREE.PlaneGeometry(WIDE, HIGH);

export function createBar(team) {
  const [light, deep] = LIFE[team] ?? LIFE.enemy, uHp = { value: 1 };
  const m = new THREE.Mesh(plane, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false,
    uniforms: { uHp, uLight: { value: new THREE.Color(light) }, uDeep: { value: new THREE.Color(deep) } },
    vertexShader: `varying vec2 vAt; void main(){ vAt = position.xy; gl_Position = projectionMatrix*modelViewMatrix*vec4(position, 1.); }`,
    fragmentShader: `precision highp float; varying vec2 vAt; uniform float uHp; uniform vec3 uLight, uDeep;
      void main(){
        const float W = ${(WIDE / 2 - 0.02).toFixed(3)}, H = .036;
        float dot1 = fwidth(vAt.y), ink = max(.02, dot1*1.1), high = max(H, dot1*1.6);
        float d = min(high - abs(vAt.y), (W - abs(vAt.x) - abs(vAt.y))*.7);      // how far inside the strip this is
        float on = smoothstep(-dot1*.5, dot1*.5, d), line = smoothstep(-ink - dot1*.5, -ink + dot1*.5, d), k = (vAt.x + vAt.y*.6)/(2.*W) + .5, w = fwidth(k);
        vec3 full = mix(uDeep, uLight, smoothstep(-dot1, dot1, vAt.y + high*.15));
        float gone = smoothstep(uHp - w, uHp + w, k); vec3 col = mix(full, mix(vec3(.86,.80,.66), vec3(.030,.026,.046), gone), gone);      // pale for a hair where it ends
        gl_FragColor = vec4(mix(vec3(.008,.006,.012), col, on), line*mix(.8, 1., on)); }`,
  }));
  m.renderOrder = 10; m.layers.set(BAR_LAYER);
  return {
    group: m,
    /* scene.js gives the width of what is left */
    fill: { scale: { set x(v) { uHp.value = v / HP_BAR_W; }, get x() { return uHp.value * HP_BAR_W; } } },
  };
}
