/* how each of them gets out of the way of a blow, and how they come back to
   where they stood.

   Whatever they do, their weight goes first and their feet follow it. Out of
   the way it is the head and the chest that go, then the hips, and the foot in
   front is the last to leave the floor. On the way back they lean into it and
   push off, the heel of the hind foot comes up, and only then does it come
   through under them for the first step.

   Times are in ms from the moment the blow would have landed. Places are as in
   struck.js: x away from the enemy, y up, z off to their own left, in metres
   from where they stood. */

import { track, tracks } from "../../remake/track.js";

const smooth = (t, a, b) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
const lerp = (a, b, k) => a + (b - a) * k;

/* A pose of all that is above the hips, laid over the way they stand, in radians. lean: from the hips, forward. back: [bent forward, turned to
   the open side, over to the side they go to]. The open side is the one of the hind foot. head: [down, over]. It stays on the enemy by itself.
   arm, off: the one with the weapon and the other: [forward and up, out, elbow bent]. yaw: how far all of them is turned to the open side */
const pose = ({ lean = 0, back = [0, 0, 0], head = [0, 0], arm = [0, 0, 0], off = [0, 0, 0], yaw = 0 } = {}) => ({ lean, back, head, arm, off, yaw });
const STILL = pose();

/* go: how they get away. "step": a long step back, the front foot dragged after it. "hop": off the floor with both. "reel": two short ones,
   caught at the last moment. "spin": once all the way round.
   far: how far that is. high: how high the hop. sink: how low they come down.
   wait: when they set out again, and ms: how long until they are there. home: how. "walk": two steps, the hind foot first. "tread": the same,
   for someone heavy. "dash": low, in one go. "bound": a single leap. "shuffle": twice the front foot and the hind one after it, as soldiers
   are taught to. "patter": four little ones.
   The rest are poses: out: as the blow goes by. down: when they have come down. low: a moment later, in their knees. eye: before they set out
   again. push: as they do. pass: halfway. there: as they arrive. flick: whatever they add to that */
export const DODGE = {
  // he turns his shoulder, lets it go by, and walks back as if he had been going to anyway
  kaelen: {
    go: "step", far: 0.95, high: 0.05, sink: 0.13, wait: 330, home: "walk", ms: 640,
    out: { lean: -0.12, back: [-0.2, 0.25, 0.12], head: [0.16, 0.1], arm: [-0.35, 0.35, -0.15], off: [0.15, 0.3, 0.25], yaw: 0.85 },
    down: { lean: -0.02, back: [-0.08, 0.3, 0.08], head: [0.14, 0.05], arm: [-0.55, 0.45, -0.2], off: [0.1, 0.35, 0.2], yaw: 1 },
    low: { lean: 0.08, back: [0.1, 0.25, 0], head: [0.05, 0], arm: [-0.5, 0.4, -0.15], off: [0, 0.2, 0.1], yaw: 0.95 },
    push: { lean: 0.12, back: [0.08, 0.15, 0], head: [-0.05, 0], arm: [-0.3, 0.6, -0.1], off: [-0.1, 0.1, 0.1], yaw: 0.65 },
    pass: { lean: 0.05, back: [0.02, -0.06, 0], head: [0, 0], arm: [0, 0.32, 0], off: [-0.25, 0.08, 0.1], yaw: 0.25 },
    there: { lean: 0, back: [0.03, 0.06, 0], head: [0.03, 0], arm: [-0.12, 0.1, 0], off: [0.1, 0.05, 0.1], yaw: 0 },
  },
  // down behind his shield, and back up behind it
  bram: {
    go: "step", far: 0.95, high: 0.03, sink: 0.19, wait: 430, home: "tread", ms: 740,
    out: { lean: -0.16, back: [-0.18, 0.2, 0.1], head: [0.22, 0], arm: [-0.3, 0.25, 0], off: [0.3, 0, 0.1], yaw: 0.3 },
    down: { lean: 0.02, back: [0.1, 0.2, 0], head: [0.1, 0], arm: [-0.35, 0.3, 0], off: [0.35, 0, 0.1], yaw: 0.35 },
    low: { lean: 0.16, back: [0.24, 0.12, 0], head: [-0.18, 0], arm: [-0.2, 0.25, 0], off: [0.2, 0, 0.1], yaw: 0.3 },
    push: { lean: 0.2, back: [0.16, 0.05, 0], head: [-0.2, 0], arm: [-0.15, 0.2, 0], off: [0.15, 0, 0.05], yaw: 0.2 },
    pass: { lean: 0.1, back: [0.06, -0.12, 0.05], head: [-0.05, 0], arm: [0.05, 0.12, 0], off: [0.1, 0, 0], yaw: 0.05 },
    there: { lean: 0.06, back: [0.12, 0.05, 0], head: [-0.08, 0], arm: [-0.05, 0.1, 0], off: [-0.12, 0, 0] },
  },
  // he does not hurry. One stride, his shoulders swung out of its way, and two to take the ground back
  garrick: {
    go: "step", far: 0.95, high: 0.05, sink: 0.15, wait: 420, home: "tread", ms: 820,
    out: { lean: -0.14, back: [-0.26, 0.4, 0.16], head: [0.2, 0.1], arm: [-0.15, 0.25, 0], off: [0.35, 0.6, -0.1], yaw: 0.6 },
    down: { lean: -0.04, back: [-0.1, 0.4, 0.08], head: [0.1, 0.08], arm: [-0.3, 0.3, 0], off: [0.15, 0.6, 0], yaw: 0.7 },
    low: { lean: 0.1, back: [0.16, 0.25, 0], head: [-0.05, 0], arm: [-0.15, 0.2, 0], off: [-0.2, 0.35, 0.15], yaw: 0.6 },
    push: { lean: 0.16, back: [0.16, 0.05, 0], head: [-0.1, 0], arm: [0, 0.12, 0], off: [-0.35, 0.25, 0.25], yaw: 0.4 },
    pass: { lean: 0.08, back: [0.05, -0.2, 0.06], head: [0, 0], arm: [0.1, 0.1, 0], off: [-0.2, 0.2, 0.1], yaw: 0.1 },
    there: { lean: 0.05, back: [0.12, 0.12, -0.04], head: [0, -0.12], arm: [-0.05, 0.1, 0], off: [0.2, 0.15, 0.1] },
  },
  // behind first and belly in, with the axe up out of the way, as one jumps back from a log that rolls
  doran: {
    go: "hop", far: 1, high: 0.11, sink: 0.19, wait: 430, home: "shuffle", ms: 720,
    out: { lean: 0.26, back: [0.06, 0, 0.05], head: [-0.25, 0], arm: [0.25, 0.05, -0.1], off: [0.25, 0.05, -0.1], yaw: 0.05 },
    down: { lean: 0.22, back: [0.1, 0.1, 0.04], head: [-0.25, 0], arm: [0.15, 0.05, 0], off: [0.15, 0.05, 0], yaw: 0.15 },
    low: { lean: 0.14, back: [0.2, 0.1, 0], head: [-0.2, 0], arm: [0, 0.05, 0], off: [0, 0.05, 0], yaw: 0.2 },
    push: { lean: 0.16, back: [0.12, 0, 0], head: [-0.15, 0], yaw: 0.15 },
    pass: { lean: 0.08, back: [0.05, -0.06, 0.03], head: [-0.05, 0], yaw: 0.05 },
    there: { lean: 0.03, back: [-0.06, 0.05, -0.03], head: [0.04, -0.06], arm: [0.08, 0.02, 0.05], off: [0.08, 0.02, 0.05] },
  },
  // off both feet, side on, and down without a sound
  nessa: {
    go: "hop", far: 1.05, high: 0.24, sink: 0.2, wait: 350, home: "bound", ms: 520,
    out: { lean: -0.05, back: [-0.12, 0.3, 0.16], head: [0.15, 0.1], arm: [0.25, 0.35, -0.2], off: [-0.4, 0.75, -0.1], yaw: 0.8 },
    down: { lean: 0.08, back: [0.1, 0.35, 0.1], head: [0, 0.08], arm: [0.1, 0.4, -0.2], off: [-0.5, 0.9, -0.2], yaw: 0.95 },
    low: { lean: 0.22, back: [0.24, 0.25, 0], head: [-0.2, 0], arm: [-0.15, 0.3, 0], off: [-0.45, 0.6, 0], yaw: 0.8 },
    push: { lean: 0.26, back: [0.18, 0.1, 0], head: [-0.25, 0], arm: [-0.3, 0.2, 0], off: [-0.5, 0.35, 0.1], yaw: 0.45 },
    pass: { lean: 0.06, back: [-0.08, 0, 0], head: [0, 0], arm: [0.15, 0.25, 0], off: [0.25, 0.4, 0.1], yaw: 0.1 },
    there: { lean: 0.06, back: [0.14, 0.04, 0], head: [-0.06, 0], arm: [-0.05, 0.08, 0], off: [-0.1, 0.12, 0.1] },
  },
  // once round, with her robe and her hair flying out, and back at her leisure
  ilya: {
    go: "spin", far: 0.95, high: 0.05, sink: 0.1, wait: 400, home: "walk", ms: 700,
    out: { lean: -0.05, back: [-0.14, 0.2, 0.05], head: [0.08, 0], arm: [0.25, 0.4, -0.2], off: [0.1, 0.6, -0.2] },
    down: { lean: 0, back: [-0.1, 0.15, 0], head: [0.05, 0.1], arm: [0.2, 0.55, -0.3], off: [0, 0.8, -0.3] },
    low: { lean: 0.04, back: [0.02, 0.1, 0], head: [0, 0.14], arm: [0.1, 0.4, -0.2], off: [-0.1, 0.6, -0.1] },
    push: { lean: 0.08, back: [0.05, 0.05, 0], head: [0, 0.08], arm: [0, 0.2, 0], off: [-0.15, 0.35, 0] },
    pass: { lean: 0.03, back: [0, -0.05, 0], head: [-0.04, 0], arm: [0, 0.08, 0], off: [-0.05, 0.2, 0.1] },
    there: { back: [-0.04, 0, 0], head: [-0.05, -0.08], off: [0.1, 0.08, 0.1] },
  },
  // she shies from it, with the staff held to her, and has to hurry back
  mira: {
    go: "reel", far: 0.95, high: 0.07, sink: 0.14, wait: 460, home: "patter", ms: 700,
    out: { lean: -0.12, back: [-0.1, 0.1, 0.1], head: [0.32, 0.12], arm: [0.25, -0.05, 0.45], off: [0.55, 0.1, 0.5], yaw: 0.35 },
    down: { lean: -0.1, back: [0.06, 0.15, 0.06], head: [0.3, 0.1], arm: [0.25, -0.05, 0.45], off: [0.6, 0.15, 0.55], yaw: 0.45 },
    low: { lean: 0.06, back: [0.26, 0.1, 0], head: [0.05, 0], arm: [0.15, 0, 0.35], off: [0.35, 0.1, 0.45], yaw: 0.35 },
    eye: { lean: 0.02, back: [0.14, 0.05, 0], head: [-0.1, -0.1], arm: [0.1, 0, 0.25], off: [0.3, 0.05, 0.4], yaw: 0.25 },
    push: { lean: 0.16, back: [0.1, 0, 0], head: [-0.12, 0], arm: [0.05, 0, 0.15], off: [0.1, 0.1, 0.3], yaw: 0.15 },
    pass: { lean: 0.12, back: [0.05, -0.05, 0], head: [-0.05, 0], off: [-0.1, 0.15, 0.25] },
    there: { lean: 0.02, back: [0.12, 0, 0], head: [0.1, 0], off: [0.15, 0.05, 0.2] },
  },
  // as he was taught, only that his helmet comes after him
  soldier: {
    go: "hop", far: 0.95, high: 0.13, sink: 0.18, wait: 400, home: "shuffle", ms: 640,
    out: { lean: -0.12, back: [-0.12, 0.15, 0.08], head: [0.3, 0], arm: [-0.2, 0.3, 0], off: [0.35, 0.05, 0.1], yaw: 0.3 },
    down: { lean: 0.06, back: [0.18, 0.15, 0], head: [0.28, 0], arm: [-0.25, 0.3, 0], off: [0.3, 0, 0.15], yaw: 0.35 },
    low: { lean: 0.16, back: [0.24, 0.1, 0], head: [-0.25, 0.08], arm: [-0.15, 0.2, 0], off: [0.2, 0, 0.1], yaw: 0.3 },
    eye: { lean: 0.12, back: [0.18, 0.08, 0], head: [-0.05, -0.1], arm: [-0.1, 0.15, 0], off: [0.15, 0, 0.1], yaw: 0.25 },
    push: { lean: 0.18, back: [0.14, 0.04, 0], head: [-0.15, 0], arm: [-0.1, 0.15, 0], off: [0.15, 0, 0.05], yaw: 0.2 },
    pass: { lean: 0.12, back: [0.08, 0, 0], head: [-0.08, 0], arm: [-0.05, 0.1, 0], off: [0.1, 0, 0], yaw: 0.1 },
    there: { lean: 0.05, back: [0.1, 0, 0], head: [0.14, 0], off: [-0.05, 0, 0] },
  },
  // down under it rather than away from it, and up again slowly
  sniper: {
    go: "step", far: 0.95, high: 0.03, sink: 0.34, wait: 420, home: "walk", ms: 720,
    out: { lean: 0.1, back: [0.12, 0.4, 0.2], head: [-0.2, 0.1], arm: [0.1, 0.4, -0.15], off: [-0.4, 0.55, 0], yaw: 0.7 },
    down: { lean: 0.28, back: [0.22, 0.4, 0.1], head: [-0.35, 0.05], arm: [0.05, 0.5, -0.2], off: [-0.55, 0.65, 0], yaw: 0.9 },
    low: { lean: 0.32, back: [0.26, 0.35, 0], head: [-0.4, 0], arm: [0, 0.45, -0.15], off: [-0.5, 0.5, 0], yaw: 0.85 },
    push: { lean: 0.32, back: [0.18, 0.2, 0], head: [-0.35, 0], arm: [-0.05, 0.3, 0], off: [-0.35, 0.3, 0.05], yaw: 0.6 },
    pass: { lean: 0.2, back: [0.1, 0, 0], head: [-0.2, 0], arm: [0, 0.15, 0], off: [-0.1, 0.15, 0.1], yaw: 0.25 },
    there: { lean: 0.05, back: [0.02, 0.04, 0], head: [-0.05, 0], off: [0.05, 0.05, 0.05] },
  },
  // he bends back and looks at it as it goes over him
  mercenary: {
    go: "step", far: 0.92, high: 0.04, sink: 0.2, wait: 400, home: "walk", ms: 760,
    out: { lean: -0.42, back: [-0.55, 0.2, 0.1], head: [0.55, 0], arm: [-0.3, 0.5, -0.2], off: [-0.5, 0.75, -0.3], yaw: 0.35 },
    down: { lean: -0.4, back: [-0.6, 0.2, 0.12], head: [0.6, 0.12], arm: [-0.4, 0.6, -0.2], off: [-0.6, 0.85, -0.3], yaw: 0.45 },
    low: { lean: -0.15, back: [-0.25, 0.15, 0.1], head: [0.3, 0.2], arm: [-0.3, 0.4, 0], off: [-0.4, 0.55, 0], yaw: 0.45 },
    eye: { lean: 0.04, back: [0.06, 0.1, 0.04], head: [0, 0.24], arm: [-0.2, 0.3, 0], off: [-0.25, 0.35, 0.1], yaw: 0.4 },
    push: { lean: 0.08, back: [0.05, 0.1, 0], head: [-0.05, 0.2], arm: [-0.15, 0.2, 0], off: [-0.2, 0.25, 0.1], yaw: 0.35 },
    pass: { lean: 0.04, back: [-0.04, -0.14, -0.06], head: [-0.04, 0.12], arm: [0.15, 0.1, 0], off: [-0.25, 0.2, 0.1], yaw: 0.15 },
    there: { back: [-0.05, 0.08, 0.04], head: [-0.03, 0.12], arm: [-0.1, 0.08, 0], off: [0.15, 0.1, 0.1] },
  },
  // he all but goes over, with his arms out to both sides, and stamps back angry
  brigand: {
    go: "reel", far: 0.92, high: 0.05, sink: 0.14, wait: 440, home: "tread", ms: 720,
    out: { lean: -0.2, back: [-0.2, 0, 0.1], head: [0.35, 0], arm: [0.4, 0.6, -0.1], off: [0.7, 0.8, -0.2], yaw: 0.1 },
    down: { lean: -0.26, back: [-0.28, -0.1, -0.12], head: [0.4, 0], arm: [0.7, 0.8, -0.2], off: [0.3, 0.95, -0.3], yaw: 0.05 },
    low: { lean: 0.04, back: [0.2, 0.1, 0.1], head: [0, 0], arm: [0.1, 0.6, 0], off: [0.5, 0.7, -0.1], yaw: 0.15 },
    eye: { lean: 0.14, back: [0.3, 0, 0], head: [-0.25, 0], arm: [0, 0.35, 0.1], off: [0, 0.4, 0.25], yaw: 0.15 },
    push: { lean: 0.22, back: [0.24, -0.1, 0], head: [-0.25, 0], arm: [-0.1, 0.35, 0.1], off: [-0.1, 0.4, 0.3], yaw: 0.15 },
    pass: { lean: 0.12, back: [0.1, 0.16, 0.08], head: [-0.1, 0], arm: [0.1, 0.35, 0.1], off: [-0.3, 0.4, 0.3], yaw: 0.05 },
    there: { lean: 0.08, back: [0.18, -0.08, -0.05], head: [-0.1, 0], arm: [0, 0.3, 0], off: [0.15, 0.3, 0.2] },
  },
  // all of him at once, down on a hand like a cat, and back before it is cold
  brigand2: {
    go: "hop", far: 1.05, high: 0.22, sink: 0.4, wait: 330, home: "dash", ms: 430,
    out: { lean: -0.05, back: [-0.15, 0.2, 0.2], head: [0.2, 0], arm: [0.7, 0.5, -0.2], off: [0.8, 0.8, -0.2], yaw: 0.4 },
    down: { lean: 0.4, back: [0.35, 0.2, 0.05], head: [-0.4, 0], arm: [0.2, 0.7, -0.1], off: [0.5, 0.35, -0.3], yaw: 0.5 },
    low: { lean: 0.55, back: [0.45, 0.1, 0], head: [-0.6, 0], arm: [-0.35, 0.65, 0], off: [0.35, 0.2, -0.4], yaw: 0.45 },
    push: { lean: 0.6, back: [0.3, 0, 0], head: [-0.6, 0], arm: [-0.5, 0.4, 0], off: [-0.3, 0.3, 0], yaw: 0.25 },
    pass: { lean: 0.4, back: [0.15, -0.1, 0], head: [-0.4, 0], arm: [-0.2, 0.3, 0], off: [-0.4, 0.35, 0.1], yaw: 0.05 },
    there: { lean: -0.02, back: [-0.1, 0.1, 0], head: [0.05, 0], arm: [0.25, 0.25, 0], off: [0.2, 0.3, 0] },
  },
};

/* A foot, from step to step: { off, on: when it leaves the floor and when it is down again, x, z: where that is, high: how high it goes,
   toe: how far its heel is up by the time it leaves, set: and how it comes down, more than nought on its toes and less on its heel }.
   Its heel comes up first, while it still stands there. was: where it is to begin with, if that is not on its print */
const ROLL = 95, FLAT = 80;
const foot = (steps, was) => (t, out) => {
  out.x = was ? was.x : 0; out.z = was ? was.z : 0; out.y = out.tip = 0;
  steps.forEach(({ off, on, x, z = 0, high, toe = 0.5, set = 0 }, i) => {
    const before = i ? steps[i - 1].on : -Infinity, roll = Math.min(ROLL, Math.max(1, off - before));
    if (t < off) { if (t > off - roll) out.tip = Math.max(out.tip, toe * smooth(t, off - roll, off)); return; }
    const k = Math.min(1, (t - off) / (on - off)), e = high ? smooth(k, 0, 1) : 1 - (1 - k) ** 2;
    out.x = lerp(out.x, x, e); out.z = lerp(out.z, z, e);
    if (k < 1) { out.y = high * Math.sin(Math.PI * k ** 0.85); out.tip = lerp(toe, set, smooth(k, 0.1, 1)) * (high ? 1 : 1 - k); }
    else { out.y = 0; out.tip = high ? set * (1 - smooth(t, on, on + FLAT)) : 0; }
    out.y += Math.max(0, -out.tip) * 0.12;      // with his toes up it is the heel that is on the floor
  });
  if (out.tip > 0 && out.y > 0) out.y += out.tip * 0.07;      // and with his heel up his toes hang lower than the rest of it
  if (was?.y) { const left = 1 - smooth(t, steps[0].off - 200, steps[0].off - 110); out.y += was.y * left; out.tip += was.tip * left; }
  return out;
};

/* the way there. a: when it begins, g: how far. Gives back the steps of the hind foot and of the front one, his hips: x as a part of g, and y, and when he is down */
const GO = {
  step: (a, g, { high, sink }) => ({
    hind: [{ off: a + 45, on: 15, x: 1.08, high: high + 0.03, toe: 0.25, set: 0.5 }], fore: [{ off: -80, on: 125, x: 0.95, high, toe: 0.75, set: 0.35 }],
    x: [[a + 50, 0.07], [-90, 0.5], [-15, 0.83], [80, 0.97], [220, 1]], y: [[a + 60, -0.07], [-40, -0.05], [120, -sink * 0.8], [230, -sink]], land: 60, dust: [[15, 0, 9], [125, 1, 7]],
  }),
  hop: (a, g, { high, sink }) => ({
    hind: [{ off: a + 75, on: 70, x: 1.06, high: high + 0.04, toe: 0.7, set: 0.6 }], fore: [{ off: a + 95, on: 125, x: 0.92, high: high * 1.35, toe: 0.9, set: 0.45 }],
    x: [[a + 55, 0.08], [a + 100, 0.24], [-15, 0.83], [80, 0.97], [210, 1]], y: [[a + 60, -0.075], [-30, high * 0.55], [70, -0.05], [190, -sink]], land: 70, dust: [[a + 85, 1, 9, -1], [70, 0, 10], [125, 1, 8]],
  }),
  reel: (a, g, { high, sink }) => ({
    hind: [{ off: a + 40, on: a + 145, x: 0.52, high, toe: 0.4, set: 0.5 }, { off: 5, on: 115, x: 1.12, high, toe: 0.5, set: 0.4 }], fore: [{ off: a + 110, on: 0, x: 0.56, high: high * 1.1, toe: 0.7, set: 0.4 }, { off: 65, on: 200, x: 0.95, high: high * 0.8, toe: 0.7, set: 0.3 }],
    x: [[a + 50, 0.08], [-90, 0.5], [-15, 0.8], [100, 0.98], [230, 1.06], [340, 1]], y: [[a + 60, -0.06], [-60, -0.03], [60, -0.03], [140, -0.05], [260, -sink], [360, -sink * 0.7]], land: 120, dust: [[a + 145, 0, 6], [0, 1, 5], [115, 0, 9], [200, 1, 6]],
  }),
};
/* and back. w: when his weight sets out, n: how long it takes until he is there. His hips as a part of the way that is left */
const HOME = {
  walk: (w, n, { sink }) => ({
    hind: [{ off: w + n * 0.17, on: w + n * 0.53, x: 0, high: 0.1, toe: 0.75, set: -0.22 }], fore: [{ off: w + n * 0.55, on: w + n * 0.93, x: 0, high: 0.09, toe: 0.7, set: -0.18 }],
    x: [[w, 1], [w + n * 0.17, 0.87], [w + n * 0.53, 0.46], [w + n * 0.9, 0.07], [w + n, 0]], y: [[w, -sink * 0.92], [w + n * 0.33, -0.035], [w + n * 0.53, -0.075], [w + n * 0.72, -0.02], [w + n * 0.95, -0.06]], dust: [],
  }),
  tread: (w, n, { sink }) => ({
    hind: [{ off: w + n * 0.18, on: w + n * 0.52, x: 0, high: 0.15, toe: 0.7, set: -0.25 }], fore: [{ off: w + n * 0.58, on: w + n * 0.92, x: 0, high: 0.13, toe: 0.65, set: -0.2 }],
    x: [[w, 1], [w + n * 0.18, 0.86], [w + n * 0.52, 0.45], [w + n * 0.62, 0.35], [w + n * 0.93, 0.02], [w + n * 1.06, -0.03]], y: [[w, -sink * 0.95], [w + n * 0.36, -0.03], [w + n * 0.6, -0.12], [w + n * 0.78, -0.03], [w + n, -0.12]], dust: [[w + n * 0.52, 0, 8, -1], [w + n * 0.92, 1, 10, -1]],
  }),
  dash: (w, n) => ({
    hind: [{ off: w + n * 0.2, on: w + n * 0.56, x: 0, high: 0.13, toe: 0.95, set: 0.3 }], fore: [{ off: w + n * 0.34, on: w + n * 0.84, x: 0, high: 0.17, toe: 0.9, set: 0.15 }],
    x: [[w, 1], [w + n * 0.2, 0.84], [w + n * 0.56, 0.3], [w + n * 0.86, -0.04], [w + n, -0.09]], y: [[w, -0.32], [w + n * 0.3, -0.2], [w + n * 0.6, -0.12], [w + n * 0.95, -0.2]], dust: [[w + n * 0.2, 0, 9, 1], [w + n * 0.56, 0, 6, -1], [w + n * 0.84, 1, 11, -1]], fast: true,
  }),
  bound: (w, n) => ({
    fore: [{ off: w + n * 0.2, on: w + n * 0.66, x: 0, high: 0.24, toe: 0.7, set: 0.45 }], hind: [{ off: w + n * 0.32, on: w + n * 0.8, x: 0, high: 0.2, toe: 0.95, set: 0.4 }],
    x: [[w, 1], [w + n * 0.2, 0.86], [w + n * 0.35, 0.62], [w + n * 0.66, 0.16], [w + n * 0.85, -0.01], [w + n, -0.03]], y: [[w - 40, -0.2], [w + n * 0.14, -0.17], [w + n * 0.34, 0.03], [w + n * 0.5, 0.09], [w + n * 0.68, -0.01], [w + n * 0.92, -0.13]], dust: [[w + n * 0.32, 0, 8, 1], [w + n * 0.66, 1, 6, -1], [w + n * 0.8, 0, 5, -1]],
  }),
  shuffle: (w, n, { sink }) => ({
    fore: [{ off: w + n * 0.13, on: w + n * 0.36, x: 0.5, high: 0.08, toe: 0.45, set: 0 }, { off: w + n * 0.57, on: w + n * 0.8, x: 0, high: 0.08, toe: 0.45, set: 0 }], hind: [{ off: w + n * 0.29, on: w + n * 0.5, x: 0.5, high: 0.06, toe: 0.75, set: 0.3 }, { off: w + n * 0.73, on: w + n * 0.95, x: 0, high: 0.06, toe: 0.75, set: 0.3 }],
    x: [[w, 1], [w + n * 0.13, 0.9], [w + n * 0.36, 0.54], [w + n * 0.5, 0.45], [w + n * 0.59, 0.37], [w + n * 0.82, 0.04], [w + n, 0]], y: [[w, -sink * 0.9], [w + n * 0.25, -0.05], [w + n * 0.46, -0.12], [w + n * 0.68, -0.04], [w + n * 0.92, -0.1]], dust: [[w + n * 0.36, 1, 5, -1], [w + n * 0.8, 1, 6, -1]],
  }),
  patter: (w, n, { sink }) => ({
    hind: [{ off: w + n * 0.12, on: w + n * 0.34, x: 0.45, high: 0.08, toe: 0.7, set: 0.1 }, { off: w + n * 0.55, on: w + n * 0.77, x: 0, high: 0.07, toe: 0.7, set: 0.1 }], fore: [{ off: w + n * 0.33, on: w + n * 0.56, x: 0.4, high: 0.08, toe: 0.7, set: 0.1 }, { off: w + n * 0.76, on: w + n * 0.97, x: 0, high: 0.06, toe: 0.6, set: 0 }],
    x: [[w, 1], [w + n * 0.12, 0.9], [w + n * 0.34, 0.62], [w + n * 0.56, 0.35], [w + n * 0.77, 0.1], [w + n * 0.97, 0]], y: [[w, -sink * 0.6], [w + n * 0.23, -0.02], [w + n * 0.34, -0.05], [w + n * 0.45, -0.02], [w + n * 0.56, -0.05], [w + n * 0.67, -0.015], [w + n * 0.8, -0.04]], dust: [],
  }),
};
/* something shot or thrown, from two tiles off: one foot goes out to the side and he is over it and under what comes, with the other leg stretched
   out behind him, and pushes himself back up off it. Only that one foot leaves the floor */
const ASIDE = { reach: 0.62, sink: 0.24, wait: 300, ms: 430 };
/* once round, in the air: between these two her feet go round her hips, tucked in under her robe */
const SPIN = { off: 60, on: 205 };

/* Everything about it, for struck.js to play. from: how he stands as it begins: x, y, z, yaw. was: where his feet are by then. o: how far he has
   been driven back. lead: how long before the blow lands it begins. room: how far he can go, near: how far at the most, for a second one in a row.
   aside: to which side of him he goes, which is the one away from the lens, side: how far, and feet: how much of that is for the hind foot and for the front one. prints, hips, hind: as in Rooted */
export function away(key, { from, was, o, lead, room, near = 9, aside, side, feet: [far, close], prints, hips, hind }) {
  const row = DODGE[key], a = -lead, g = Math.min(row.far, near, room), spun = row.go === "spin", go = GO[spun ? "step" : row.go](a, g, row), w = row.wait, n = row.ms, home = HOME[row.home](w, n, row), end = w + n + 260, mid = side * 0.8;
  const there = (s, z) => ({ ...s, x: o + g * s.x, z }), back = (s, z) => ({ ...s, x: (o + g) * s.x, z: s.x ? z * s.x : 0 }), steps = [];
  steps[hind] = [...go.hind.map((s) => there(s, far)), ...home.hind.map((s) => back(s, far))]; steps[1 - hind] = [...go.fore.map((s) => there(s, close)), ...home.fore.map((s) => back(s, close))];
  const x = track([[a, from.x], ...go.x.map(([t, v]) => [t, o + g * v]), ...home.x.map(([t, v]) => [t, (o + g) * v]), [end, 0]]);
  const y = track([[a, from.y], ...go.y, ...home.y, [end, 0]]), z = track([[a, from.z], [40, mid], [w, mid], [w + n * 0.9, 0], [end, 0]]);
  const at = { out: 0, down: go.land + 40, low: 240, eye: w - 60, push: w + n * 0.18, pass: w + n * 0.52, there: w + n * 0.95 };
  const over = tracks([[a, STILL], ...Object.keys(at).filter((k) => row[k]).map((k) => [at[k], pose(row[k])]), [end, STILL]]);
  /* she comes round to where she was, and that is nought again */
  const open = hind ? -1 : 1, shows = open === aside ? 0.55 : 1;      // not all the way round when that is away from the lens, or there is only his back to see
  const turn = track([[a + 15, 0], [a + 70, 0.05], [0, 0.45], [SPIN.on + 20, 1.02], [w - 40, 1]]), unwind = track([[a, from.yaw], [a + 150, 0]]);
  const yaw = (t) => (spun ? open * (t < w - 40 ? turn(t) * Math.PI * 2 : 0) : open * shows * over(t).yaw) + unwind(t);
  let feet = steps.map((s, i) => foot(s, was[i]));
  if (spun) feet = feet.map((go, i) => {
    const f = hips.x - prints[i].x, l = prints[i].z - hips.z;      // how far it is ahead of her hips, and to her left
    return (t, out) => {
      go(t, out);
      const k = smooth(t, a + SPIN.off - 10, a + SPIN.off + 90) * (1 - smooth(t, SPIN.on - 100, SPIN.on)), r = yaw(t), tuck = 0.62;
      if (!k) return out;
      const F = (f * Math.cos(r) - l * Math.sin(r)) * tuck, L = (f * Math.sin(r) + l * Math.cos(r)) * tuck;
      out.x = lerp(out.x, hips.x + x(t) - F - prints[i].x, k); out.z = lerp(out.z, hips.z + z(t) + L - prints[i].z, k); out.y = lerp(out.y, 0.05 + 0.04 * i, k); out.tip = lerp(out.tip, 0.7, k);
      return out;
    };
  });
  return {
    end, there: 250, home: w, went: o + g, feet, yaw, open: open * shows, hips: (t) => ({ x: x(t), y: y(t), z: z(t) }), pose: over,
    dust: [...go.dust, ...home.dust].map(([t, i, k, to = 1]) => [t, i ? 1 - hind : hind, to, k]).sort((p, q) => p[0] - q[0]),
    dash: home.fast ? [w + n * 0.12, n * 0.7] : null,
    bent: (t) => smooth(t, a, a + 70) * (1 - smooth(t, w + n * 0.6, w + n)),
  };
}
export function under(key, { from, was, o, lead, room, aside, hind }) {
  const row = DODGE[key], a = -lead, { reach, sink, wait: w, ms: n } = ASIDE, g = Math.min(0.16, room), out = aside > 0 ? 0 : 1, end = w + n + 220, much = 0.8 + 0.6 * row.sink, open = hind ? -1 : 1;
  const steps = []; steps[out] = [{ off: a + 45, on: 10, x: o + g * 0.6, z: aside * reach * much, high: 0.07, toe: 0.4, set: 0.1 }, { off: w + n * 0.24, on: w + n * 0.86, x: 0, z: 0, high: 0.08, toe: 0.6, set: 0.1 }]; steps[1 - out] = o ? [{ off: w + n * 0.5, on: w + n, x: 0, z: 0, high: 0.07, toe: 0.5, set: 0 }] : [];
  const x = track([[a, from.x], [0, o + g], [w, o + g], [w + n * 0.8, 0], [end, 0]]), low = sink * (0.75 + row.sink), y = track([[a, from.y], [-40, -low * 0.6], [90, -low], [w, -low * 0.85], [w + n * 0.55, -0.05], [w + n, -0.03], [end, 0]]);
  const z = track([[a, from.z], [a + 50, from.z + aside * 0.07], [0, aside * 0.42 * much], [90, aside * 0.47 * much], [w, aside * 0.44 * much], [w + n * 0.24, aside * 0.34 * much], [w + n * 0.86, -aside * 0.02], [end, 0]]);
  /* over to that side with his head well out of it, and his arms out to keep him there */
  const e = pose({ lean: 0.14, back: [0.2, 0, 0.62], head: [-0.1, -0.35], arm: [...row.out.arm], off: [0.1, 0.6, 0.2] }), d = pose({ lean: 0.16, back: [0.24, 0, 0.5], head: [-0.2, -0.3], arm: [...(row.low ?? row.down).arm], off: [0, 0.5, 0.3] }), h = pose({ lean: 0.08, back: [0.08, 0, -0.1], off: [-0.05, 0.2, 0.1] });
  const over = tracks([[a, STILL], [-20, e], [90, e], [w - 30, d], [w + n * 0.55, h], [end, STILL]]), unwind = track([[a, from.yaw], [a + 150, 0]]);
  return {
    end, there: 200, home: w, went: o + g, feet: steps.map((s, i) => foot(s, was[i])), yaw: unwind, open, hips: (t) => ({ x: x(t), y: y(t), z: z(t) }), pose: over,
    dust: [[10, out, 1, 8], [w + n * 0.24, out, 1, 5]], dash: null, bent: (t) => smooth(t, a, a + 70) * (1 - smooth(t, w + n * 0.5, w + n)),
  };
}
