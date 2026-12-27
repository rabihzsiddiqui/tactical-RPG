/* The Mercenary's reference sheet: which pictures, and where each goes on the
   page. He himself is in src/remake/mercenary.js */

const { PI } = Math;

export const PAGE = [3200, 1800];
const TURNED = -0.8;     // he idles with his body turned this far to his left
const arms = (thumb) => { const arm = { upper: [0.42, -1, -0.02], fore: [0.24, -1, 0.2], thumb }; return { twist: 0, l: arm, r: arm }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const whole = { turned: TURNED, span: 2.12, at: [0, 0.965, 0], steps: 60, pose: PALMS_IN, weapon: false };
const head = { turned: TURNED, bone: "Head", at: [0, -0.035, 0], span: 0.54, weapon: false, only: ["Head", "neck_01"] };
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { turned: TURNED, pose: PALMS_BACK, weapon: false, ...o }];

export const SHOTS = [
  [20, 30, 640, 1340, { ...whole, yaw: TURNED + 0.05 }],
  [660, 30, 620, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.02, 0.965, 0], from: -1, shade: false }],
  [1280, 30, 620, 1340, { ...whole, yaw: TURNED + PI, at: [0.04, 0.965, 0], shade: false }],
  [1905, 40, 430, 560, { ...head, yaw: TURNED - 0.6 }],
  [2335, 40, 430, 560, { ...head, yaw: TURNED }],
  [2765, 40, 430, 560, { ...head, yaw: TURNED - 0.6, mood: "fierce" }],
  [1920, 640, 480, 700, { ...head, yaw: TURNED - PI / 2, span: 0.62, at: [0.02, -0.03, 0] }],
  [2440, 700, 700, 560, { gear: "plate", turn: [0.12, 0.35, 0], at: [0.01, -0.01, 0], span: 0.33 }],
  [2190, 1440, 1000, 330, { gear: "sword", turn: [0, 1.07, PI / 2, "ZYX"], at: [-0.435, 0, 0], span: 0.402 }],

  swatch(0, { at: [0.225, 0.455, 0], span: 0.18 }),                           // the hem of the coat, with its thorns
  swatch(1, { at: [0.02, 1.27, 0], span: 0.22 }),                        // the leather on his chest and its buckles
  swatch(2, { at: [0.2, 1.555, 0], span: 0.17 }),                         // a shoulder plate and its silver edge
  swatch(3, { at: [0.29, 1.285, 0], span: 0.12 }),                           // a sleeve, rolled up over his arm
  swatch(4, { gear: "sword", turn: [0, 1.07, PI / 2, "ZYX"], at: [0.03, 0, 0], span: 0.098 }),      // the grip
  swatch(5, { bone: "Head", at: [0.035, 0.06, 0], span: 0.15, yaw: TURNED - PI / 2 }),      // his hair
];
