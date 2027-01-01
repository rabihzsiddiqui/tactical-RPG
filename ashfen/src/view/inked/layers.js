/* the pictures on the figures' armour and clothes once more, small, as the
   layers of one stack. A shader can only be handed a few pictures at a time,
   but any number of layers, so whatever is drawn with a stack can be drawn in
   one go. On the map nobody is large enough to need more than this.

   They are scaled down by the graphics card, from the pictures it has got
   already, just before they are first needed. */

import * as THREE from "three";

export const FINE = 256;                                // dots across each

const pictures = [], stack = { value: null };           // stack: the uniform
export const layers = stack;
export function layerOf(picture) {
  const i = pictures.indexOf(picture);
  return i < 0 ? pictures.push(picture) - 1 : i;
}

let target = null, done = 0, whose = null;
export function press(renderer) {
  if (done === pictures.length && whose === renderer) return;
  target?.dispose(); whose = renderer;
  target = new THREE.WebGLArrayRenderTarget(FINE, FINE, pictures.length, { colorSpace: THREE.SRGBColorSpace, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, anisotropy: 4 });
  target.texture.wrapS = target.texture.wrapT = THREE.RepeatWrapping;
  const { texture } = target, scene = new THREE.Scene(), eye = new THREE.Camera(), was = renderer.getRenderTarget();
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, uniforms: { uPicture: { value: null } },
    vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }",
    fragmentShader: "varying vec2 vUv; uniform sampler2D uPicture; void main(){ gl_FragColor = vec4(texture2D(uPicture, vUv).rgb, 1.); }",
  }));
  sheet.frustumCulled = false; scene.add(sheet);
  renderer.initRenderTarget(target);
  pictures.forEach((picture, i) => {
    texture.generateMipmaps = i === pictures.length - 1;      // the smaller sizes are made for all of them at once
    sheet.material.uniforms.uPicture.value = picture;
    renderer.setRenderTarget(target, i); renderer.render(scene, eye);
  });
  renderer.setRenderTarget(was);
  sheet.geometry.dispose(); sheet.material.dispose();
  stack.value = texture; done = pictures.length;
}
