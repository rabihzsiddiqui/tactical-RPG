/* how a unit stands about on the map. The guard it stands in in a fight was
   made for a tall body with long legs. On a short thick one with a big head
   it looks cramped: the hind leg and the back of the armour push through the
   cape. So each has an idle of its own there, drawn for its chibi build: Kaelen
   upright and light, rocking on his feet, Garrick planted wide, heaving
   with every breath, Bram square and steady, his lance stood beside him like a
   post, putting his weight on the one leg and then on the other, the Soldier
   propped on his spear and half asleep on his feet, the Sniper dead still but
   for his head, which turns slowly as he looks for someone, the Mercenary
   lounging, one hand on his hip and the flat of his sword bouncing on his shoulder.
   Doran weighs the head of his axe in his palm. The heavy Brigand rocks on wide
   legs and laughs at something, the thin one stoops with his arms hanging, and
   cannot keep still.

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
/* the Soldier's long watch: he sinks slowly onto his spear until his chin is nearly on his chest, is up again with a start, and looks to the one side and the other */
const { smoothstep } = THREE.MathUtils;
const nod = (s) => smoothstep(s, 0.02, 0.52) * (1 - smoothstep(s, 0.56, 0.64));
const peer = (s) => smoothstep(s, 0.6, 0.68) * (1 - smoothstep(s, 0.72, 0.82) * 2) + smoothstep(s, 0.72, 0.82) * smoothstep(s, 0.88, 0.99);
/* the Sniper keeps so still that only his head is seen to move, slowly round to the one side, where it stays, and round to the other */
const watch = (s) => smoothstep(s, 0.14, 0.27) - 2 * smoothstep(s, 0.46, 0.66) + smoothstep(s, 0.86, 0.99);
/* he lifts the blade off his shoulder and lets it drop back, twice, and then leaves it there for the rest of the round */
const tap = (s) => { const t = s * 6; return t > 1 && t < 3 ? Math.sin((t % 1) * Math.PI) ** 2 : 0; };
/* and Doran the head of his axe into his palm, three times a round */
const pat = (s) => { const t = (s * 3) % 1; return t < 0.45 ? Math.sin((t / 0.45) * Math.PI) ** 1.5 : 0; };
/* a laugh, that shakes him for a third of the round and dies away */
const laugh = (s) => { const t = (s - 0.45) / 0.35; return t > 0 && t < 1 ? Math.sin(t * Math.PI) * Math.sin(t * Math.PI * 12) : 0; };
/* there and back in quick jerks: at one side, at the other, and still in between */
const jerk = (s, late = 0) => { const t = (((s - late) % 1) + 1) % 1; return ease(0.1, 0.16, t) - ease(0.3, 0.36, t) - ease(0.55, 0.6, t) + ease(0.84, 0.92, t); };
const ease = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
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
  soldier: {
    from: "Idle_Loop", turn: 0.2, rounds: 2,
    hips: (s) => [-0.03 - 0.01 * nod(s), 0, -0.012 - 0.016 * nod(s)],
    add: (s) => ({
      spine_01: [0.02 + 0.04 * nod(s), 0, 0.05 + 0.02 * nod(s)], spine_03: [0.02 + 0.07 * nod(s) - 0.02 * wave(s, 2, 0.2), 0.05, 0.03],
      upperarm_l: [0.03 * wave(s, 2, 0.25), 0, 0], upperarm_r: [-0.06 * nod(s), 0, 0],
      neck_01: [0.04 + 0.2 * nod(s), 0.24 * peer(s), 0.03],
    }),
    arm: {
      upperarm_r: [0.2008, 0.2222, -0.496, -0.815], lowerarm_r: [0.6705, 0.1665, 0.1582, 0.7055], hand_r: [-0.0706, 0.1821, 0.2906, 0.9367],
      upperarm_l: [-0.2161, 0.6287, -0.5866, 0.4625], lowerarm_l: [0.1829, -0.1059, -0.0198, 0.9772], hand_l: [0, -0.1077, 0, 0.9942],
    },
  },
  sniper: {
    from: "Idle_Loop", turn: -0.22, rounds: 2,
    hips: (s) => [0.006 * watch(s), 0, -0.004 * dip(s, 2)],
    add: (s) => ({ spine_03: [0.02 + 0.015 * wave(s, 2), 0.06 * watch(s - 0.02), 0], neck_01: [0.03, 0.42 * watch(s), 0.05 * watch(s)] }),
    arm: {
      upperarm_l: [-0.326, 0.4678, -0.5382, 0.6206], lowerarm_l: [0.2641, -0.0834, -0.0229, 0.9606], hand_l: [0.3403, -0.1011, -0.0262, 0.9345],
      upperarm_r: [-0.1962, 0.7151, -0.6655, -0.0851], lowerarm_r: [0.1555, 0.0533, 0.0084, 0.9864], hand_r: [0, 0.054, 0, 0.9985],
    },
  },
  mercenary: {
    from: "Idle_Loop", turn: 0.2, rounds: 2,
    hips: (s) => [-0.026 - 0.016 * wave(s), 0, -0.02 * dip(s, 1)],
    add: (s) => ({
      spine_01: [-0.05 + 0.02 * dip(s, 2), 0.05 * wave(s), 0.07 + 0.05 * wave(s)], spine_03: [-0.06 - 0.04 * wave(s, 2, 0.2), 0.05 * wave(s, 1, 0.1), -0.05 - 0.03 * wave(s)],
      upperarm_l: [0.03 * wave(s, 2, 0.25), 0, 0], upperarm_r: [0.03 * wave(s, 2, 0.25), 0, 0], hand_r: [0.13 * tap(s), 0, 0],
      neck_01: [0.03 * wave(s, 2, 0.3), 0.14 * wave(s, 1, 0.2), 0.05 + 0.04 * wave(s, 1, 0.15)],
    }),
    arm: {
      upperarm_r: [-0.356, -0.3517, 0.5561, 0.6636], lowerarm_r: [0.8991, 0.0969, 0.2539, 0.3431], hand_r: [-0.121, 0.2686, 0.042, 0.9547],
      upperarm_l: [-0.0139, 0.8447, -0.5134, 0.1504], lowerarm_l: [0.4684, 0.323, 0.1891, 0.8003], hand_l: [0, 0.3743, 0, 0.9273],
    },
  },
  doran: {
    from: "Idle_Loop", turn: -0.2, rounds: 2,
    hips: (s) => [0.012 * wave(s), 0, -0.018 * dip(s, 2)],
    add: (s) => ({
      spine_01: [0.02 + 0.015 * dip(s, 2), 0, -0.03 * wave(s)], spine_03: [-0.03 - 0.045 * wave(s, 2, 0.2), 0.04 * wave(s, 1, 0.1), 0.02 * wave(s)],
      hand_r: [0, 0, 0.42 * pat(s)], lowerarm_r: [0.08 * pat(s), 0, 0], lowerarm_l: [-0.1 * pat(s + 0.2), 0, 0],
      neck_01: [0.06 + 0.03 * wave(s, 2, 0.3), 0, 0.02 * wave(s)],
      thigh_l: [0, 0, -0.07], foot_l: [0, 0, 0.07], thigh_r: [0, 0, 0.07], foot_r: [0, 0, -0.07],
    }),
    arm: {
      upperarm_r: [-0.1646, 0.6771, -0.7011, -0.151], lowerarm_r: [0.3537, -0.3093, -0.1252, 0.8738], hand_r: [0.0989, -0.15, -0.6476, 0.7405],
      upperarm_l: [0.2306, -0.5605, 0.6273, -0.489], lowerarm_l: [0.4182, -0.1041, -0.0483, 0.9011], hand_l: [0, -0.1147, 0, 0.9934],
    },
  },
  brigand: {
    from: "Idle_Loop", turn: 0.15, rounds: 2,
    hips: (s) => [0.03 * wave(s), 0, -0.03 - 0.012 * dip(s, 2) + 0.006 * laugh(s)],
    add: (s) => ({
      spine_01: [-0.08 + 0.015 * dip(s, 2), 0.03 * wave(s), -0.08 * wave(s)], spine_02: [-0.02 - 0.02 * laugh(s), 0, 0.02 * wave(s)], spine_03: [0.02 - 0.05 * wave(s, 2, 0.2) - 0.035 * laugh(s), 0.04 * wave(s, 1, 0.1), 0.05 * wave(s, 1, 0.04)],
      upperarm_l: [0.03 * wave(s, 2, 0.25), 0, 0], upperarm_r: [0.03 * laugh(s), 0, 0], hand_r: [0.05 * laugh(s - 0.02), 0, 0],
      neck_01: [-0.05 * dip(s, 1) + 0.05 * laugh(s), 0, 0.05 * wave(s, 1, 0.1)],
      thigh_l: [0, 0, -0.17], foot_l: [0, 0, 0.17], thigh_r: [0, 0, 0.17], foot_r: [0, 0, -0.17],
    }),
    arm: {
      upperarm_r: [0.353, 0.3398, -0.585, -0.6463], lowerarm_r: [0.8898, 0.1079, 0.2777, 0.3457], hand_r: [-0.1497, 0.2883, 0.0808, 0.9423],
      upperarm_l: [-0.0483, 0.7985, -0.5485, 0.2433], lowerarm_l: [0.4597, 0.3117, 0.1763, 0.8127], hand_l: [0, 0.3581, 0, 0.9337],
    },
  },
  brigand2: {
    from: "Idle_Loop", turn: 0.12, rounds: 1,
    hips: (s) => [0.014 * jerk(s), 0.01, -0.05 - 0.016 * dip(s, 3)],
    add: (s) => ({
      spine_01: [0.13 + 0.02 * dip(s, 3), 0.07 * jerk(s, 0.02), -0.04 * jerk(s)], spine_02: [0.08, 0, 0], spine_03: [0.1 - 0.04 * wave(s, 3, 0.2), 0.08 * jerk(s, 0.03), 0.03 * jerk(s, 0.02)],
      upperarm_l: [0.05 * wave(s, 1, 0.1), 0, 0.03 * jerk(s, 0.06)], upperarm_r: [0.04 * wave(s, 1, 0.35), 0, 0.03 * jerk(s, 0.06)], hand_r: [0.05 * wave(s, 1, 0.5), 0.08 * jerk(s, 0.08), 0],
      neck_01: [-0.08, 0.2 * jerk(s), 0.1 * jerk(s, 0.02)],
      thigh_l: [0, 0, -0.08], foot_l: [0, 0, 0.08], thigh_r: [0, 0, 0.08], foot_r: [0, 0, -0.08],
    }),
    arm: {
      upperarm_r: [-0.155, 0.6044, -0.7326, -0.2719], lowerarm_r: [0.1125, 0.1735, 0.02, 0.9782], hand_r: [-0.1909, 0.1631, 0.0733, 0.9652],
      upperarm_l: [0.0284, 0.5909, -0.7003, 0.3995], lowerarm_l: [0.1014, -0.1115, -0.0114, 0.9885], hand_l: [0, -0.1121, 0, 0.9937],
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
