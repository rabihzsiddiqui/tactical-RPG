/* how somebody walks who has a third of his life left, or less: he limps, and
   comes on all the same. One of his legs is hurt. He drops on to it, over to
   that side, and is off it again as quickly as he can, and then takes his time
   on the good one, so the beat of it is short and long, short and long. But
   his head stays up, his eyes are on the enemy, and what he fights with is
   before him, ready. Nobody is to look at him and think he is done.

   It is a clip like any other, "Limp", made from his own walk while the game
   loads, see tires() in idle.js. It takes as long as that walk does and covers
   as much ground, so whoever leads him somewhere need not know of it. Only
   when his feet come down is another matter, see when(). */

const TURN = Math.PI * 2;
const ease = (a, b, t) => { const k = Math.min(1, Math.max(0, (t - a) / (b - a))); return k * k * (3 - 2 * k); };
/* comes up from a to b, and is gone again by c, in a round that goes on for ever. All of them from -0.5 to 1 */
const swell = (h, a, b, c) => { let most = 0; for (const t of [h - 1, h, h + 1]) most = Math.max(most, t < b ? ease(a, b, t) : 1 - ease(b, c, t)); return most; };

/* hurt: the leg it is. beat: how much quicker he is off it than off the other, from 0. sinks: how far his hips go down on it, metres, and rises: how
   far they come up over the good one. leans, nods: how far he goes over to that side with it, and forward, radians. aside: how far his hips keep
   away from it, metres, so that the drop shows from both sides on the map. drags: how far short of its height
   that foot stays on its way through, metres. out: how far it is turned out, and round: how far out to the side it swings, for a leg that does not bend.
   short: how much shorter the step is that he takes with it. toes: how far he keeps its heel off the ground, radians. shakes: how much that knee trembles, metres. bent: how each of his bones is bent all the while. add: what else he does,
   h of the way round from when the hurt foot comes down, d being 1 when he is right down on it, and through when that one comes by the other. arms: as in worn.js */
export const LIMP = {
  // his left arm to his side, and the point of his sword at whoever is next
  kaelen: {
    hurt: "l", beat: 0.5, sinks: 0.06, rises: 0.012, leans: 0.15, nods: 0.1, aside: 0.12, drags: 0.05, out: 0.25, short: 0.07,
    bent: { spine_01: [0.1, 0, -0.03], spine_02: [0.06, 0, -0.03], spine_03: [0.02, -0.08, 0], neck_01: [-0.14, 0.05, 0.03] },
    arms: {
      l: { on: "spine_02", at: [-0.02, 0.06, 0.17], fingers: [-1, 0.05, 0], thumb: [0, 1, 0.1], curl: [0.25, 0.35, 0.25], elbow: [1, -0.6, 0.2] },
      r: { upper: [0.6, -1, 0.35], fore: [0.2, 0, 1], blade: [0.05, 0.5, 1], edge: [0, -1, 0.5] },
    },
    map: { arms: { l: { on: "spine_02", at: [0.06, 0.02, 0.22], fingers: [-1, 0.05, 0], thumb: [0, 1, 0.1], curl: [0.25, 0.35, 0.25], elbow: [1, -0.6, 0.2] }, r: { upper: [0.9, -0.8, 0.5], fore: [0.35, 0.1, 1], blade: [0.12, 0.6, 1], edge: [0.1, -1, 0.6] } } },
  },
  // the knee in there will not bend any more. He throws the whole leg round and brings it down, with the axe up over his shoulder
  garrick: {
    hurt: "r", beat: 0.45, sinks: 0.05, rises: 0.02, leans: 0.13, nods: 0.12, aside: 0.16, drags: 0.02, out: 0.3, round: 0.1, short: 0.04,
    bent: { spine_01: [0.14, 0, 0], spine_02: [0.04, 0, 0], spine_03: [0.04, 0.05, 0], neck_01: [-0.2, 0, 0] },
    add: (h, d, through) => ({ pelvis: [0, 0, -0.07 * through], spine_01: [0, 0, -0.08 * through], neck_01: [0, 0, 0.1 * through], upperarm_l: [0.1 * d, 0, 0], upperarm_r: [0.05 * d, 0, 0] }),
    arms: {
      l: { upper: [0.6, -1, 0.35], fore: [0.1, -0.35, 1], thumb: [-0.5, 0.8, 0.2] },
      r: { upper: [1, -0.6, 0.15], fore: [0.3, 1, 0.35], blade: [0.3, 1, -0.3], edge: [0.2, 0.3, 1] },
    },
    map: { arms: { l: { upper: [0.9, -1, 0.3], fore: [0.25, -0.3, 1], thumb: [-0.5, 0.8, 0.2] }, r: { upper: [1, -0.35, 0.1], fore: [0.35, 1, 0.3], blade: [0.35, 1, -0.35], edge: [0.2, 0.3, 1] } } },
  },
  // a hundredweight of plate on one good leg. He goes down behind his shield with every other step, and comes up with it again
  bram: {
    hurt: "l", beat: 0.4, sinks: 0.085, rises: 0.015, leans: 0.1, nods: 0.15, aside: 0.15, drags: 0.06, out: 0.35, short: 0.06,
    bent: { pelvis: [0.02, 0, 0], spine_01: [0.12, 0, 0], spine_02: [0.05, 0, 0], neck_01: [-0.16, 0, 0] },
    add: (h, d) => ({ upperarm_l: [0.1 * d, 0, 0], lowerarm_l: [0.06 * d, 0, 0], upperarm_r: [0.06 * d, 0, 0], hand_r: [0.08 * d, 0, 0] }),
    arms: {
      l: { upper: [0.45, -0.85, 0.6], fore: [-0.2, 0.1, 1], thumb: [-0.05, 1, -0.2] },
      r: { upper: [0.8, -1, -0.3], fore: [0.35, -0.2, 1], blade: [0.1, 0.75, 0.75], edge: [0, -1, 1] },
    },
    map: { arms: { l: { upper: [0.6, -0.8, 0.6], fore: [-0.1, 0.15, 1], thumb: [-0.05, 1, -0.2] }, r: { upper: [1, -0.8, -0.25], fore: [0.55, -0.05, 1], blade: [0.15, 0.8, 0.7], edge: [0, -0.7, 0.8] } } },
  },
  // she takes it on her toes and is off again, her bow up before her and her hand by the arrows
  nessa: {
    hurt: "r", beat: 0.6, sinks: 0.03, rises: 0.03, leans: 0.12, nods: 0.08, aside: 0.11, drags: 0.02, out: 0.15, short: 0.1, toes: 0.45,
    bent: { spine_01: [0.08, 0, 0], spine_02: [0.03, 0, 0], neck_01: [-0.08, 0, 0] },
    add: (h, d) => ({ upperarm_l: [0.08 * d, 0, 0], upperarm_r: [-0.1 * d, 0, 0] }),
    arms: {
      l: { upper: [0.4, -0.7, 0.8], fore: [-0.05, -0.1, 1], blade: [-0.15, 1, 0.3], edge: [0, -0.3, 1] },
      r: { upper: [0.45, -1, -0.45], fore: [0.3, -0.9, 0.5], thumb: [-0.7, 0.3, 0.6] },
    },
    map: { arms: { l: { upper: [0.55, -0.7, 0.8], fore: [0, 0, 1], blade: [0.15, 1, 0.25], edge: [0, -0.25, 1] }, r: { upper: [0.8, -1, -0.4], fore: [0.5, -0.9, 0.45], thumb: [-0.7, 0.3, 0.6] } } },
  },
  // she reels at it, from the one side to the other, and it is only the fire in front of her that goes straight ahead
  ilya: {
    hurt: "l", beat: 0.45, sinks: 0.045, rises: 0.012, leans: 0.2, nods: 0.05, aside: 0.12, drags: 0.04, out: 0.15, short: 0.08,
    bent: { spine_01: [0.05, 0, 0.04], spine_02: [0.03, 0, 0.03], neck_01: [-0.06, 0, -0.04] },
    add: (h, d) => ({ spine_03: [0, 0.1 * d, 0], upperarm_l: [0, 0, 0.1 * d] }),
    arms: {
      l: { upper: [0.45, -0.75, 0.75], fore: [0.05, 0.1, 1], blade: [0.05, 1, 0.45], edge: [0, -0.45, 1] },
      r: { on: "spine_01", at: [0.05, 0.08, 0.13], fingers: [1, 0.1, 0.05], thumb: [0, 1, 0.1], curl: [0.2, 0.3, 0.25], elbow: [1, -0.5, 0.1] },
    },
    map: { arms: { l: { upper: [0.8, -0.55, 0.8], fore: [0.2, 0.25, 1], blade: [0.2, 1, 0.45], edge: [0, -0.45, 1] }, r: { on: "spine_01", at: [0.04, 0.08, 0.15], fingers: [1, 0.1, 0.05], thumb: [0, 1, 0.1], curl: [0.2, 0.3, 0.25], elbow: [1, -0.5, 0.1] } } },
  },
  // small steps, as quick as she can, and both hands on her staff
  mira: {
    hurt: "l", beat: 0.5, sinks: 0.045, rises: 0.01, leans: 0.12, nods: 0.08, aside: 0.1, drags: 0.04, out: 0.15, short: 0.12,
    bent: { spine_01: [0.1, 0, 0], spine_02: [0.04, 0, 0], spine_03: [0, -0.18, 0], neck_01: [-0.1, 0.18, 0] },
    arms: {
      l: { haft: -0.25, elbow: [1, -0.8, 0] },
      r: { upper: [0.35, -1, 0.25], fore: [-0.35, 0.2, 1], blade: [0.12, 1, 0.3], edge: [0, -0.3, 1] },
    },
    map: { arms: { l: { haft: -0.25, elbow: [1, -0.8, 0] }, r: { upper: [0.65, -0.9, 0.3], fore: [-0.2, 0.25, 1], blade: [0.2, 1, 0.3], edge: [0, -0.3, 1] } } },
  },
  // broad and rolling as ever, only that the deck now has a list to it. Both hands on the axe
  doran: {
    hurt: "r", beat: 0.45, sinks: 0.055, rises: 0.015, leans: 0.2, nods: 0.08, aside: 0.15, drags: 0.05, out: 0.3, short: 0.06,
    bent: { spine_01: [0.12, 0, 0], spine_02: [0.04, 0, 0], spine_03: [0, -0.1, 0], neck_01: [-0.12, 0.1, 0] },
    arms: {
      l: { haft: 0.3, elbow: [1, -0.8, 0.1] },
      r: { upper: [0.4, -1, 0.05], fore: [-0.25, -0.25, 1], blade: [-0.55, 0.7, 0.65], edge: [0.1, -0.7, 0.8] },
    },
    map: { arms: { l: { haft: 0.32, elbow: [1, -0.8, 0.1] }, r: { upper: [0.7, -1, 0.2], fore: [-0.1, -0.25, 1], blade: [-0.55, 0.65, 0.7], edge: [0.1, -0.75, 0.8] } } },
  },
  // his knee gives, and gives again, and he looks out over the rim of his shield all the same
  soldier: {
    hurt: "l", beat: 0.45, sinks: 0.065, rises: 0.01, leans: 0.1, nods: 0.08, aside: 0.13, drags: 0.05, out: 0.2, short: 0.08, shakes: 0.022,
    bent: { spine_01: [0.12, 0, 0], spine_02: [0.05, 0, 0], spine_03: [0.04, 0, 0], neck_01: [-0.16, 0, 0] },
    add: (h, d) => ({ upperarm_l: [-0.05 * d, 0, 0], hand_r: [0.05 * d, 0, 0] }),
    arms: {
      l: { upper: [0.4, -0.65, 0.75], fore: [-0.25, 0.35, 1], thumb: [-0.05, 1, -0.3] },
      r: { upper: [0.8, -1, -0.35], fore: [0.3, -0.1, 1], blade: [0.05, 0.6, 0.9], edge: [0, -0.9, 0.6] },
    },
    map: { arms: { l: { upper: [0.5, -0.6, 0.75], fore: [-0.15, 0.35, 1], thumb: [-0.05, 1, -0.3] }, r: { upper: [1, -0.75, -0.3], fore: [0.5, 0, 1], blade: [0.12, 0.65, 0.85], edge: [0, -0.85, 0.65] } } },
  },
  // low, and without a sound. He has the leg by the thigh and hauls it after him, and from there up nothing of him moves but forward
  sniper: {
    hurt: "r", beat: 0.4, sinks: 0.04, rises: 0, leans: 0.06, nods: 0.05, aside: 0.08, drags: 0.09, out: 0.35, short: 0.16,
    bent: { pelvis: [0.06, 0, 0], spine_01: [0.16, 0, 0.04], spine_02: [0.08, 0, 0.02], neck_01: [-0.24, 0, -0.03] },
    arms: {
      l: { upper: [0.5, -0.8, 0.65], fore: [0.1, -0.1, 1], blade: [-0.55, 0.8, 0.45], edge: [0, -0.45, 0.8] },
      r: { on: "thigh_r", at: [-0.03, 0.23, -0.1], fingers: [0.35, 1, 0], thumb: [1, -0.35, 0], curl: [0.3, 0.45, 0.35], elbow: [1, 0.2, 0.1] },
    },
    map: { arms: { l: { upper: [0.75, -0.6, 0.75], fore: [0.2, 0.05, 1], blade: [-0.6, 0.8, 0.5], edge: [0, -0.5, 0.8] }, r: { on: "thigh_r", at: [-0.03, 0.22, -0.13], fingers: [0.35, 1, 0], thumb: [1, -0.35, 0], curl: [0.3, 0.45, 0.35], elbow: [1, 0.1, -0.1] } } },
  },
  // he makes a strut of it. A hand to his ribs, his chin up, and his sword out to the side for anyone who would like to try
  mercenary: {
    hurt: "r", beat: 0.45, sinks: 0.05, rises: 0.015, leans: 0.19, nods: 0.02, aside: 0.15, drags: 0.04, out: 0.3, short: 0.05,
    bent: { pelvis: [-0.03, 0, 0], spine_01: [-0.03, 0, 0], spine_03: [-0.05, 0.1, 0], neck_01: [0.04, -0.06, 0.06] },
    add: (h, d) => ({ pelvis: [0, 0.08 * d, 0], upperarm_r: [0.06 * d, 0, 0], hand_r: [0.1 * d, 0, 0] }),
    arms: {
      l: { on: "spine_01", at: [0.11, 0.12, 0.14], fingers: [-0.85, -0.1, 0.4], thumb: [0.1, 1, 0.1], curl: [0.2, 0.3, 0.25], elbow: [0.8, -1, -0.3] },
      r: { upper: [0.75, -1, 0.05], fore: [0.65, -0.5, 0.8], blade: [0.35, 0.1, 1], edge: [0.2, -1, 0] },
    },
    map: { arms: { l: { on: "spine_01", at: [0.11, 0.13, 0.15], fingers: [-0.85, -0.1, 0.4], thumb: [0.1, 1, 0.1], curl: [0.2, 0.3, 0.25], elbow: [0.8, -1, -0.3] }, r: { upper: [1, -0.7, 0.1], fore: [0.85, -0.2, 0.8], blade: [0.5, 0.25, 1], edge: [0.2, -1, 0.1] } } },
  },
  // from the one side all the way over to the other, an arm round his belly and the axe out wide
  brigand: {
    hurt: "l", beat: 0.4, sinks: 0.07, rises: 0.015, leans: 0.17, nods: 0.1, aside: 0.18, drags: 0.04, out: 0.35, short: 0.05,
    bent: { spine_01: [0.06, 0, 0], spine_02: [0.03, 0, 0], neck_01: [-0.08, 0, 0] },
    add: (h, d) => ({ upperarm_r: [0.08 * d, 0, 0.06 * d], hand_r: [0.1 * d, 0, 0] }),
    arms: {
      l: { on: "spine_01", at: [-0.02, 0.03, 0.25], fingers: [-1, -0.05, 0], thumb: [0, 1, 0.1], curl: [0.25, 0.3, 0.2], elbow: [1, -0.4, 0.3] },
      r: { upper: [1, -0.8, 0.1], fore: [0.7, 0.1, 0.8], blade: [0.5, 0.9, 0.5], edge: [0, -0.5, 0.9] },
    },
    map: { arms: { l: { on: "spine_01", at: [0.02, 0.05, 0.26], fingers: [-1, -0.05, 0], thumb: [0, 1, 0.1], curl: [0.25, 0.3, 0.2], elbow: [1, -0.4, 0.3] }, r: { upper: [1, -0.5, 0.15], fore: [0.8, 0.25, 0.8], blade: [0.6, 0.9, 0.5], edge: [0, -0.5, 0.9] } } },
  },
  // he hops along on the good one, doubled up, a hand out before him and the axe by his ear, where nobody will see it coming
  brigand2: {
    hurt: "l", beat: 0.65, sinks: 0.025, rises: 0.045, leans: 0.12, nods: 0.1, aside: 0.12, drags: 0, out: 0.1, short: 0.12, toes: 0.5,
    bent: { pelvis: [0.05, 0, 0], spine_01: [0.2, 0, 0], spine_02: [0.1, 0, 0], spine_03: [0.08, 0, 0], neck_01: [-0.34, 0, 0] },
    add: (h, d) => ({ upperarm_l: [0.12 * d, 0, 0], upperarm_r: [0.08 * d, 0, 0] }),
    arms: {
      l: { upper: [0.4, -0.8, 0.8], fore: [-0.1, 0.1, 1], thumb: [-0.7, 0.6, 0.2] },
      r: { upper: [1, -0.6, 0.1], fore: [0.1, 1, 0.45], blade: [0.2, 0.8, -0.55], edge: [0.1, 0.55, 0.8] },
    },
    map: { arms: { l: { upper: [0.5, -0.7, 0.85], fore: [0, 0.15, 1], thumb: [-0.7, 0.6, 0.2] }, r: { upper: [1, -0.4, 0.1], fore: [0.25, 1, 0.4], blade: [0.3, 0.8, -0.5], edge: [0.1, 0.55, 0.8] } } },
  },
};

const ALL = ["pelvis", "spine_01", "spine_02", "spine_03", "neck_01"], NONE = [0, 0, 0], plus = (a, b) => a.map((v, i) => v + b[i]);
/* From over the map, where he is small, it is the drop that tells. If he leaned over as far there as he does in a fight, away from us, that would lift his
   head in the picture by as much as he goes down */
const MAP = { sinks: 3, leans: 0.3, nods: 0, aside: 1 }, FIGHT = { sinks: 1, leans: 1, nods: 1, aside: 0.4 };

/* the row of somebody as overlay() in idle.js and arms() in worn.js have it, on the map or in a fight. s goes from 0, when his left foot comes down */
export function limpBy(key, where) {
  const { map, bent = {}, add, arms, hurt, sinks, rises = 0, leans, nods, drags, out, round = 0, short, toes = 0, shakes = 0, aside, ...row } = LIMP[key], more = where === "map" ? MAP : FIGHT, left = hurt === "l", S = left ? 1 : -1;
  const from = (s) => (((left ? s : s - 0.5) % 1) + 1) % 1, down = (h) => swell(h, -0.06, 0.13, 0.42), up = (h) => swell(h, 0.42, 0.68, 0.96), falls = more.sinks, over = more.leans * leans * -S, bows = more.nods * nods;
  const foot = (s) => {
    const h = from(s), through = swell(h, 0.58, 0.8, 1), ahead = swell(h, 0.72, 0.98, 1.3);
    return [S * (0.02 + round * through), short * ahead, S * out, -drags * through, 0.25 * through - toes * swell(h, -0.12, 0.1, 0.6)];
  };
  return {
    knees: 0.8, ...row, feet: { [hurt]: foot }, arms: { ...arms, ...(where === "map" ? map?.arms : null) },
    hips: (s) => { const h = from(s), d = down(h), u = up(h); return [-S * (more.aside * aside * d + 0.01 * u), -0.03 * d, falls * (rises * u - sinks * d + shakes * d * Math.sin(h * 6 * TURN))]; },
    add: (s) => {
      const h = from(s), d = down(h), u = up(h), late = down(h - 0.06), own = add?.(h, d, swell(h, 0.58, 0.8, 1)) ?? {}, went = {
        pelvis: [0.02 * d, 0, 0.3 * over * d], spine_01: [0.4 * bows * d, 0, over * (0.45 * d - 0.1 * u)], spine_02: [0.3 * bows * late, 0, 0.3 * over * late], spine_03: [0.3 * bows * late, 0, 0.25 * over * late], neck_01: [-0.8 * bows * late, 0, -0.75 * over * late],
      };
      return Object.fromEntries([...new Set([...ALL, ...Object.keys(own)])].map((n) => [n, plus(plus(went[n] ?? NONE, bent[n] ?? NONE), own[n] ?? NONE)]));
    },
  };
}

/* how far he is in his steps at some moment of the clip, both from 0 to 1, and the other way about: at which moment he is that far */
const warp = ({ hurt, beat }) => { const c = hurt === "l" ? 0.2 : 0.7, by = beat / TURN; return (u) => u + by * (Math.sin((u - c) * TURN) + Math.sin(c * TURN)); };
export const steps = (key) => warp(LIMP[key]);
export function when(key, step) {
  const at = steps(key), whole = Math.floor(step);
  let a = 0, b = 1;
  for (let i = 0; i < 24; i++) { const c = (a + b) / 2; if (at(c) < step - whole) a = c; else b = c; }
  return whole + (a + b) / 2;
}
