/* who is in the picture. A dozen people stand on the board, and a fight shows
   two of them. The rest used to be drawn all the same, each of them four times
   a frame: for the picture, for its lines and for the shadows of the moon and
   the lamp. And their hair and their capes blew about where nobody saw it.

   So every frame everyone is asked three things. Whether he is anywhere near
   the picture, or his shadow is: if not he dozes, and nothing about him is
   worked out until he is wanted again. Whether he is in it, and is drawn. And
   for each light, whether the shadow it throws of him falls into it, because
   someone behind the camera can still darken the ground before it.

   He is taken for a ball each time, and a shadow for a ball drawn out along
   the light, so what is left out is certain not to be missed. */

import * as THREE from "three";

const ROOM = 2.2;           // metres from his middle that nobody reaches past while he stands or walks, whatever he carries
const SOON = 1.2;           // and how much sooner than that he is woken, so that he is already moving when he comes in
const BELOW = 1.6;          // how far under his feet the ground may lie that his shadow falls on: down in the river
const LOW = 0.05;           // a light that comes in flatter than this throws a shadow without an end

/* afar: the land, which throws its shadow in one piece as well, see afar.js */
export function createSight(scene, lights, cast, afar) {
  const view = new THREE.Frustum(), m = new THREE.Matrix4(), end = new THREE.Vector3(), wide = new THREE.Sphere();
  let on = false;

  /* whether a ball at c, and everything between it and another at e, is outside the picture. r and s: how large they are */
  const misses = (c, r, e, s) => view.planes.some((p) => p.distanceToPoint(c) < -r && p.distanceToPoint(e) < -s);
  /* puts end where the shadow of a ball ends, and says how large it is there */
  const reach = (light, { center: c, radius: r }) => {
    end.subVectors(light.target.position, light.position).normalize();
    if (light.isDirectionalLight) { end.multiplyScalar((2 * r + BELOW) / Math.max(LOW, -end.y)).add(c); return r; }
    // from a lamp it widens, as far as the lamp goes
    const far = light.shadow.camera.far / Math.max(r, end.subVectors(c, light.position).length());
    end.multiplyScalar(far).add(light.position);
    return r * Math.max(1, far);
  };
  const darkens = (light, ball) => {
    if (!light.intensity || !light.shadow.getFrustum().intersectsSphere(ball)) return false;
    const s = reach(light, ball);
    return !misses(ball.center, ball.radius, end, s);
  };

  /* three.js comes to each light in turn, and just before it draws what that one sees, only those are left standing whose shadow counts */
  for (const light of lights) {
    const { shadow } = light, was = shadow.updateMatrices;
    shadow.updateMatrices = function (l) {
      was.call(this, l);
      for (const v of cast) v.shaded(!on || (!v.dozing && darkens(light, v.ball)));
      afar.dark = true;
    };
  }
  scene.onAfterRender = () => { for (const v of cast) v.shown(!on || v.seen); afar.dark = false; };

  return {
    /* off, everyone is drawn: for what is drawn ahead of time, and the portraits */
    set on(is) { on = is; if (!is) for (const v of cast) { v.seen = true; v.rouse(); v.shown(true); } },
    aim(camera) { view.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth); },
    /* whether he has to be moved in this frame. The lights are where they were in the last one, which is near enough for that */
    wants(v) {
      if (v.busy || v.fallen || v.picked) return true;
      wide.center.copy(v.fighter.root.position).y += 1; wide.radius = ROOM + SOON;
      return view.intersectsSphere(wide) || lights.some((l) => darkens(l, wide));
    },
    /* and once everyone has been moved, who is drawn */
    sort() {
      for (const v of cast) {
        if (!v.dozing && v.moved) v.measure();
        v.seen = !v.dozing && ((v.fighter.archery && v.busy) || view.intersectsBox(v.hull));      // an arrow is the archer's until it lands, a long way off
        v.shown(v.seen);
      }
    },
  };
}
