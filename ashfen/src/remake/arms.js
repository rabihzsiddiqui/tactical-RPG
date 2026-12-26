/* Where Kaelen's arms go once a blow has landed, until he stands at home
   again; hold() in fighter.js has how a pose is written. The stock clips end
   their swings with the sword flung round behind him, edge first, so that the
   edge looks away from the enemy. Here he turns his wrist over instead and
   finishes with the edge still toward the enemy, and it stays there on the
   way home. Used by duel.js and by view/inked/moves.js. */
import { track, tracks } from "./track.js";

/* the way a blow ends: in is how long he takes to get there from the moment
   it lands, ms */
export const FINISH = {
  // out of the level one: sword arm out to the side, blade up
  wide: { in: 170, pose: { twist: 0, l: { upper: [0.6, -0.7, -0.3], fore: [0.2, -0.45, 0.9], thumb: [-0.6, 0.8, 0] }, r: { upper: [0.8, -0.75, 0.05], fore: [0.42, -0.1, 0.9], blade: [0.3, 0.85, 0.42], edge: [0, -0.45, 0.9] } } },
  // out of the rising cut: blade upright before him
  high: { in: 180, pose: { twist: 0, l: { upper: [0.45, -0.85, -0.2], fore: [0.1, -0.5, 1], thumb: [-0.6, 0.8, 0] }, r: { upper: [0.6, -0.85, 0.05], fore: [0.12, 0.35, 0.95], blade: [0.15, 1, -0.1], edge: [0, 0.1, 1] } } },
  // out of the great falling one: arm and blade held out low
  low: { in: 150, pose: { twist: 0, l: { upper: [0.75, -0.3, -0.6], fore: [0.5, 0.1, -0.7], thumb: [-0.3, 0.8, 0] }, r: { upper: [0.25, -0.75, 0.7], fore: [0.12, -0.5, 0.85], blade: [0.1, 0.05, 1], edge: [0, -1, 0.05] } } },
};

/* the way home, for dashBack(): his arms and his blade are left behind,
   toward the enemy, and come down last, with a flick. from is the pose the
   blow ended in, if it had one of its own. Returns the pose at a time t */
export function homeward({ T1, T2, T3, T4, T5 }, from) {
  const fly = T3 - T2, rise = T5 - T4, ends = [[T4 + rise * 0.3, 1], [T5, 0]];
  const on = track(from.on ? [[0, from.on], ...ends] : [[0, 0], [T2 + 50, 1], ...ends]);
  const pose = tracks([
    from.on ? [T1, { twist: from.twist, l: from.l, r: from.r }]
      : [T1, { twist: 0, l: { upper: [0.4, -0.9, 0.5], fore: [0.1, -0.5, 1], thumb: [-0.6, 0.8, 0] }, r: { upper: [0.4, -1, 0.1], fore: [0.2, -0.8, 0.6], blade: [0.12, -0.5, 1], edge: [0, -1, -0.4] } }],
    [T2 + fly * 0.35, { twist: -0.24, l: { upper: [0.5, -0.65, 0.6], fore: [0.15, -0.12, 1], thumb: [-0.6, 0.8, 0] }, r: { upper: [0.5, -1, 0.2], fore: [0.25, -0.35, 1], blade: [0.2, 0.25, 1], edge: [0, -1, 0.2] } }],
    [T3 + 20, { twist: -0.2, l: { upper: [0.5, -0.8, 0.35], fore: [0.18, -0.35, 1], thumb: [-0.6, 0.8, 0] }, r: { upper: [0.5, -1, 0.1], fore: [0.3, -0.15, 1], blade: [0.25, 0.75, 1], edge: [0, -1, 0.7] } }],
    [T4, { twist: -0.04, l: { upper: [0.4, -1, 0.05], fore: [0.15, -0.8, 0.7], thumb: [-0.6, 0.6, 0.3] }, r: { upper: [0.5, -1, -0.05], fore: [0.3, -0.45, 0.9], blade: [0.28, 0.5, 1], edge: [0, -1, 0.4] } }],
    [T4 + rise * 0.4, { twist: 0.03, l: { upper: [0.3, -1, -0.12], fore: [0.12, -1, 0.35], thumb: [-0.6, 0.4, 0.6] }, r: { upper: [0.4, -1, -0.15], fore: [0.25, -1, 0.3], blade: [0.2, -0.62, 1], edge: [0, -1, -0.5] } }],
  ]);
  return (t) => ({ on: on(t), ...pose(t) });
}
