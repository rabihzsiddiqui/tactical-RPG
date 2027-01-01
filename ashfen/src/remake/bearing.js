/* which way a thing is turned in the world. The rig is stretched, so the
   matrix of a bone is skewed as well as turned, and three.js, asked for the
   turn in a skewed matrix, answers a little wrong, and with a jump when the
   bone passes certain ways round. The turns of everything it hangs from, one
   after the other, have no stretch in them and give it as it is. */
export function bearing(o, out) {
  out.copy(o.quaternion);
  for (let p = o.parent; p; p = p.parent) out.premultiply(p.quaternion);
  return out;
}
