/* the unevenness in all of the paint: a value for every point of a grid, and
   a soft passage from each to the next. The values are a sum over the place
   of the point, four of them for each time it is asked, and a sky or a meadow
   asks many times over for every dot on the screen.

   On a phone those sums are done once, here, and written into a small
   picture: a dot holds the values at its own corner and at the three beside
   it, so looking at one dot will do. The numbers are the same, so the paint
   lies as it does anywhere else, only that it all comes round again after
   SIZE steps. */

import * as THREE from "three";
import { LEAN } from "./lean.js";

const SIZE = 256;
const f = Math.fround, fract = (x) => f(x - Math.floor(x));

/* each way to get at the values: as the shader does it, and the same here, rounded as a graphics card rounds */
const HASH = {
  chalk: {
    glsl: "p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y);",
    at(x, y) { x = fract(f(x * f(123.34))); y = fract(f(y * f(456.21))); const d = f(f(x * f(x + f(45.32))) + f(y * f(y + f(45.32)))); return fract(f(f(x + d) * f(y + d))); },
  },
  sky: { glsl: "return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453);", at: (x, y) => fract(f(f(Math.sin(f(f(x * f(12.9898)) + f(y * f(78.233))))) * f(43758.5453))) },
  ink: { glsl: "return fract(sin(dot(p, vec2(41.3, 289.1)))*43758.5453);", at: (x, y) => fract(f(f(Math.sin(f(f(x * f(41.3)) + f(y * f(289.1))))) * f(43758.5453))) },
};

const made = {};
function picture(kind) {
  if (made[kind]) return made[kind];
  const one = new Uint8Array(SIZE * SIZE), data = new Uint8Array(SIZE * SIZE * 4), about = (i) => (i < SIZE / 2 ? i : i - SIZE);      // the middle of the map is at 0, and it goes both ways from there
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) one[y * SIZE + x] = Math.round(HASH[kind].at(about(x), about(y)) * 255);
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const r = (x + 1) % SIZE, u = (y + 1) % SIZE;
    data.set([one[y * SIZE + x], one[y * SIZE + r], one[u * SIZE + x], one[u * SIZE + r]], (y * SIZE + x) * 4);
  }
  const t = new THREE.DataTexture(data, SIZE, SIZE);
  t.needsUpdate = true;
  return (made[kind] = t);
}

/* for a shader: two functions, one by the name of hash and one by the name of noise. What is made with it wants grains(kind) among its uniforms */
export const grain = (kind, hash = "hash", noise = "noise") => `
  float ${hash}(vec2 p){ ${HASH[kind].glsl} }
  ${LEAN ? "uniform highp sampler2D uGrains;" : ""}
  float ${noise}(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
    ${LEAN ? `vec4 c = texelFetch(uGrains, ivec2(i) & ${SIZE - 1}, 0); return mix(mix(c.r,c.g,f.x), mix(c.b,c.a,f.x), f.y);`
    : `return mix(mix(${hash}(i),${hash}(i+vec2(1,0)),f.x), mix(${hash}(i+vec2(0,1)),${hash}(i+vec2(1,1)),f.x), f.y);`} }`;
export const grains = (kind) => (LEAN ? { uGrains: { value: picture(kind) } } : {});
