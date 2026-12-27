/* how a unit stands about on the map. The guard it stands in in a fight was
   made for a tall body with long legs. On a short thick one with a big head
   it looks cramped: the hind leg and the back of the armour push through the
   cape. So each has an idle of its own there, drawn for its chibi build: Kaelen
   upright and light, rocking on his feet, Garrick planted wide, heaving
   with every breath, Bram square and steady, his lance stood beside him like a
   post, putting his weight on the one leg and then on the other.

   There is still only one clip. It has two sets of values, the map's and the
   fight's, and to() mixes them, so a unit goes from the one way of standing
   to the other as it changes build; see proportions.js. */

import * as THREE from "three";

const FPS = 30;
const EULER = new THREE.Euler(), Q = () => new THREE.Quaternion();
const turnBy = (x, y, z) => Q().setFromEuler(EULER.set(x, y, z, "YXZ"));

/* from: the stock idle it is drawn over. turn: how far he is turned from
   whoever he faces. rounds: how many times the fight's idle goes round in one
   round of this. The rest is set in turn(s), where s goes from 0 to 1 in one
   round: what is added to a bone, as [lean forward, twist, tip sideways] in
   radians, and hips, how he shifts them, [across, back, up] in metres. At AT
   he stands his tallest, for that is when his feet are measured. arm: how he
   holds his arms, for someone who does not hold them there as he does in the
   fight */
const AT = 0.32;
const wave = (s, n = 1, late = 0) => Math.sin((s * n - late) * Math.PI * 2), dip = (s, n) => (1 - Math.cos(s * n * Math.PI * 2)) / 2;
const MAP = {
  kaelen: {
    from: "Idle_Loop", turn: -0.22, rounds: 1,
    hips: (s) => [0.016 * wave(s), 0, -0.03 * dip(s, 2)],
    add: (s) => ({
      spine_01: [0.03 * dip(s, 2), 0.05 * wave(s), -0.05 * wave(s)], spine_03: [-0.05 - 0.05 * wave(s, 2, 0.15), 0.04 * wave(s, 1, 0.08), 0.03 * wave(s)],
      upperarm_l: [0.05 * wave(s, 2, 0.2), 0, 0], upperarm_r: [0.06 * wave(s, 2, 0.25), 0, 0], hand_r: [0.07 * wave(s, 2, 0.35), 0, 0],
      neck_01: [0.03 * wave(s, 2, 0.3), 0, 0.03 * wave(s, 1, 0.1)],
    }),
  },
  garrick: {
    from: "Idle_Loop", turn: -0.1, rounds: 2,
    hips: (s) => [0.01 * wave(s), 0, -0.022 * dip(s, 1)],
    add: (s) => ({
      spine_01: [0.06 + 0.03 * dip(s, 1), 0, 0.02 * wave(s)], spine_02: [0.05 - 0.05 * wave(s, 1, 0.2), 0, 0], spine_03: [0.04 - 0.08 * wave(s, 1, 0.25), 0.03 * wave(s), 0],
      upperarm_l: [0.04 * wave(s, 1, 0.3), 0, 0], upperarm_r: [-0.35 + 0.05 * wave(s, 1, 0.3), 0.5, 0], hand_r: [0.3, 0.25, 0],      // the axe out to his side, clear of the big helm
      neck_01: [0.05 * wave(s, 1, 0.4), 0, 0],
      thigh_l: [0, 0, -0.13], foot_l: [0, 0, 0.13], thigh_r: [0, 0, 0.13], foot_r: [0, 0, -0.13],
    }),
  },
  bram: {
    from: "Idle_Loop", turn: -0.22, rounds: 2,
    hips: (s) => [0.024 * wave(s), 0, -0.014 * dip(s, 2)],
    add: (s) => ({
      spine_01: [0.02 + 0.02 * dip(s, 2), 0, -0.06 * wave(s)], spine_02: [-0.03 * wave(s, 2, 0.18), 0, 0.02 * wave(s)], spine_03: [-0.03 - 0.05 * wave(s, 2, 0.2), 0.05 * wave(s, 1, 0.1), 0.04 * wave(s)],
      upperarm_l: [0.05 * wave(s, 2, 0.28), 0, 0], upperarm_r: [0.03 * wave(s, 2, 0.28), 0, 0],
      neck_01: [0.04 * wave(s, 2, 0.35), 0.1 * wave(s, 1, 0.22), 0.02 * wave(s)],
      thigh_l: [0, 0, -0.06], foot_l: [0, 0, 0.06], thigh_r: [0, 0, 0.06], foot_r: [0, 0, -0.06],
    }),
    arm: {
      upperarm_r: [0.151, 0.4505, -0.6076, -0.6365], lowerarm_r: [0.4915, 0.068, 0.0385, 0.8674], hand_r: [0.3142, 0.2027, 0.3887, 0.8421],
      upperarm_l: [-0.1918, 0.6624, -0.5313, 0.492], lowerarm_l: [0.7819, -0.0493, -0.0623, 0.6183], hand_l: [0, -0.0795, 0, 0.9968],
    },
  },
  nessa: {
    from: "Idle_Loop", turn: -0.22, rounds: 1,
    hips: (s) => [0.012 * wave(s), 0, -0.02 * dip(s, 2)],
    add: (s) => ({
      spine_01: [0.02 * dip(s, 2), 0.04 * wave(s), -0.04 * wave(s)], spine_03: [-0.04 - 0.04 * wave(s, 2, 0.15), 0.04 * wave(s, 1, 0.08), 0.03 * wave(s)],
      neck_01: [0.03 * wave(s, 2, 0.3), 0.06 * wave(s, 1, 0.2), 0.02 * wave(s, 1, 0.1)],
      upperarm_l: [0.04 * wave(s, 2, 0.22), 0, 0], upperarm_r: [0.05 * wave(s, 2, 0.25), 0, 0], hand_l: [0.05 * wave(s, 2, 0.35), 0, 0],
    }),
    arm: {
      upperarm_l: [-0.3338, 0.465, -0.5113, 0.641], lowerarm_l: [0.3291, -0.1319, -0.0465, 0.9339], hand_l: [0.2882, -0.1635, -0.0649, 0.9413],
      upperarm_r: [-0.1999, 0.7036, -0.6634, -0.1579], lowerarm_r: [0.2254, 0.0568, 0.0132, 0.9725], hand_r: [0, 0.0583, 0, 0.9983],
    },
  },
  /* her weight goes slowly round from the one foot to the other, and the hand that holds nothing plays over the air as over a flame */
  ilya: {
    from: "Idle_Loop", turn: -0.22, rounds: 2,
    hips: (s) => [0.02 * wave(s), 0.012 * wave(s, 1, 0.25), -0.016 * dip(s, 2)],
    add: (s) => ({
      spine_01: [0.015 * dip(s, 2), 0.05 * wave(s, 1, 0.1), -0.05 * wave(s)], spine_03: [-0.04 - 0.035 * wave(s, 2, 0.15), 0.05 * wave(s, 1, 0.2), 0.035 * wave(s)],
      neck_01: [0.03 * wave(s, 2, 0.3), 0.05 * wave(s, 1, 0.3), 0.045 * wave(s, 1, 0.12)],
      upperarm_l: [0.03 * wave(s, 2, 0.25), 0, 0], upperarm_r: [0.07 * wave(s, 2, 0.3), 0, 0], lowerarm_r: [0.12 * wave(s, 2, 0.4), 0, 0], hand_r: [0.2 * wave(s, 2, 0.5), 0.1 * wave(s, 1, 0.3), 0],
    }),
    /* ilya */ arm: {
      upperarm_l: [-0.4546, 0.2381, -0.3216, 0.7958], lowerarm_l: [0.5968, -0.1055, -0.0796, 0.7914], hand_l: [0.0042, -0.1192, -0.2637, 0.9572],
      upperarm_r: [-0.0883, 0.6466, -0.7043, -0.2793], lowerarm_r: [0.2312, 0.0095, 0.0022, 0.9729], hand_r: [0, 0.0097, 0, 1],
    },
  },
  /* she leans on her staff a little, and looks about her for whoever needs her */
  mira: {
    from: "Idle_Loop", turn: -0.18, rounds: 2,
    hips: (s) => [-0.012 + 0.01 * wave(s), 0, -0.018 * dip(s, 2)],
    add: (s) => ({
      spine_01: [0.03 + 0.015 * dip(s, 2), 0, 0.03 + 0.025 * wave(s)], spine_03: [-0.03 - 0.045 * wave(s, 2, 0.18), 0.03 * wave(s, 1, 0.1), -0.03 * wave(s)],
      neck_01: [0.03 * wave(s, 2, 0.35), 0.16 * wave(s, 1, 0.22), 0.02 * wave(s)],
      upperarm_l: [0.04 * wave(s, 2, 0.28), 0, 0], upperarm_r: [0.02 * wave(s, 2, 0.28), 0, 0],
    }),
    /* mira */ arm: {
      upperarm_l: [-0.1713, 0.6471, -0.6236, 0.4039], lowerarm_l: [0.4257, -0.0371, -0.0175, 0.904], hand_l: [0, -0.041, 0, 0.9992],
      upperarm_r: [0.1859, 0.41, -0.6694, -0.591], lowerarm_r: [0.5672, 0.0743, 0.0515, 0.8186], hand_r: [0.0537, 0.0922, 0.3617, 0.9262],
    },
  },
};

/* a clip's value at one time, for a bone */
const reader = (clip) => {
  const read = Object.fromEntries(clip.tracks.map((t) => [t.name, [t.createInterpolant(), t.times[t.times.length - 1]]]));
  return (name, time) => { const [r, end] = read[name] ?? []; return r ? Array.from(r.evaluate(Math.min(time, end))) : null; };
};

/* a row like those above, drawn over its stock idle. For each track of the
   fight's stance it gives back that track's values on the map; the sword arm
   keeps to the grip it has in the fight */
const ARM = new Set(["upperarm_r", "lowerarm_r", "hand_r"]);
function draw(fighter, M, long, times) {
  const under = fighter.kit.clips[M.from], stock = reader(under), real = reader(fighter.clips.Stance), aside = Q().setFromAxisAngle(new THREE.Vector3(0, 0, 1), M.turn), q = Q();
  const moves = times.map((t) => { const s = ((t - AT) / long + 1) % 1; return { hips: M.hips(s), add: Object.fromEntries(Object.entries(M.add(s)).map(([b, v]) => [b, turnBy(...v)])) }; });
  return ({ name }) => {
    const [bone, what] = name.split("."), out = [];
    times.forEach((t, i) => {
      const own = M.arm?.[bone] ?? fighter.grip?.[bone], v = what === "quaternion" && own ? [...own] : ARM.has(bone) ? real(name, 0) : stock(name, (t / long) * under.duration) ?? real(name, 0);
      if (what === "position" && bone === "pelvis") moves[i].hips.forEach((d, a) => { v[a] += d; });
      if (what === "quaternion") {
        q.fromArray(v);
        if (bone === "pelvis") q.premultiply(aside);
        if (moves[i].add[bone]) q.multiply(moves[i].add[bone]);
        q.toArray(v);
        if (i && v.reduce((a, x, k) => a + x * out[out.length - 4 + k], 0) < 0) v.forEach((x, k) => { v[k] = -x; });
      }
      out.push(...v);
    });
    return out;
  };
}
const ticks = (long) => { const n = Math.round(long * FPS); return Array.from({ length: n + 1 }, (_, i) => (i / n) * long); };

/* another way of standing that is only ever seen on the map, as a clip of its own */
export function mapClip(fighter, name, M) {
  const long = fighter.clips.Stance.duration * M.rounds, times = ticks(long), values = draw(fighter, M, long, times);
  fighter.clips[name] = new THREE.AnimationClip(name, long, fighter.clips.Stance.tracks.map((was) => new was.constructor(was.name, times, values(was))));
}

export class Idle {
  /* takes the place of the fighter's own stance, which is what it is at 1 */
  constructor(fighter) {
    const M = MAP[fighter.key], fight = fighter.clips.Stance, long = fight.duration * M.rounds, times = ticks(long), real = reader(fight), map = draw(fighter, M, long, times);
    this.parts = [];
    const tracks = fight.tracks.map((was) => {
      const what = was.name.split(".")[1], one = times.flatMap((t) => real(was.name, t % fight.duration || (t && fight.duration))), other = map(was);
      // the shorter way round from the one to the other
      if (what === "quaternion") for (let i = 0; i < one.length; i += 4) if (one[i] * other[i] + one[i + 1] * other[i + 1] + one[i + 2] * other[i + 2] + one[i + 3] * other[i + 3] < 0) for (let k = i; k < i + 4; k++) other[k] = -other[k];
      const track = new was.constructor(was.name, times, one);
      this.parts.push({ values: track.values, real: Float32Array.from(one), map: Float32Array.from(other), turns: what === "quaternion" });
      return track;
    });
    fighter.clips.Stance = new THREE.AnimationClip("Stance", long, tracks);
    this.k = 1;
  }

  /* 0 is how he stands on the map, 1 in a fight */
  to(k) {
    if (k === this.k) return;
    this.k = k;
    for (const { values, real, map, turns } of this.parts) {
      for (let i = 0; i < values.length; i++) values[i] = map[i] + (real[i] - map[i]) * k;
      if (turns) for (let i = 0; i < values.length; i += 4) { const l = Math.hypot(values[i], values[i + 1], values[i + 2], values[i + 3]); for (let j = i; j < i + 4; j++) values[j] /= l; }
    }
  }
}
