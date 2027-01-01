/* the wind over all of it. There is only one: it blows the way the ash
   drifts, and whatever stirs in it asks here, grass, trees, hair and cloth,
   and the lines it draws in the air, see gale.js.

   It comes in gusts that roll over the land, one after the other, so what
   stands further along the way leans a moment later. A point is given in
   tiles, as the board has them, for then a gust is at the same place on the
   map and in the fight that comes out of it. */

import * as THREE from "three";

export const WIND = new THREE.Vector3(0.95, 0, 0.31);      // which way, and how far a flake of ash goes in a second

const long = Math.hypot(WIND.x, WIND.z), wx = WIND.x / long, wz = WIND.z / long;
export const WAY = new THREE.Vector3(wx, 0, wz);           // the same, as a direction
const { sin, min, max } = Math;

/* the time, for shaders. look.js moves it */
export const air = { uTime: { value: 0 } };

/* how hard it blows at a point, from 0, a lull, to 1. The one below is the same in the shaders' own words */
export function gust(x, z, t = air.uTime.value) {
  const u = x * wx + z * wz, v = z * wx - x * wz;
  const k = 0.5 + 0.3 * sin(u * 0.9 - t * 1.1 + 0.8 * sin(v * 0.7 + t * 0.13)) + 0.27 * sin(u * 0.37 - t * 0.43 + 1.3 * sin(v * 0.31 - t * 0.07) + 2) + 0.1 * sin(u * 4.3 - t * 3.7 + 1.7 * sin(v * 2.1 + t * 0.3));
  const g = min(1, max(0, k));
  return g * g * (3 - 2 * g);
}

/* gustAt: the above. windAt: the same as a push over the ground, x and z.
   swayed: where a point of something that grows is, with the wind in it. stir
   says how it takes it: x and z of its root, how far the point leans in a full
   gust, in the units of p, and how much it flutters on top of that, 0 to 1. A
   mesh without stir stays as it is */
export const WINDY = `
  const vec2 WAY = vec2(${wx.toFixed(5)}, ${wz.toFixed(5)});
  float gustAt(vec2 p, float t){
    float u = dot(p, WAY), v = p.y*WAY.x - p.x*WAY.y;
    float k = .5 + .3*sin(u*.9 - t*1.1 + .8*sin(v*.7 + t*.13)) + .27*sin(u*.37 - t*.43 + 1.3*sin(v*.31 - t*.07) + 2.) + .1*sin(u*4.3 - t*3.7 + 1.7*sin(v*2.1 + t*.3));
    return smoothstep(0., 1., k); }
  vec2 windAt(vec2 p, float t){ return WAY*gustAt(p, t); }
  vec3 swayed(vec3 p, vec4 stir, float t){
    if (stir.z == 0.) return p;
    float g = gustAt(stir.xy, t), own = dot(stir.xy, vec2(3.1, 5.7));
    float lean = .12 + .88*g + .16*(.35 + g)*sin(t*2.1 + own);                    // it swings back a little too far
    float shiver = stir.w*(.25 + .75*g)*sin(t*5.3 + own + dot(p, vec3(23., 17., 29.)));
    vec2 by = (WAY*(lean + .3*shiver) + vec2(-WAY.y, WAY.x)*.35*shiver)*stir.z;
    return p + vec3(by.x, -.3*lean*stir.z, by.y); }`;
