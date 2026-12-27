/* Doran's reference sheet: which pictures, and where each goes on the page. He
   himself is in src/remake/doran.js */

const { PI } = Math;

export const PAGE = [3200, 1800];
const TURNED = 0.5;
const arms = (thumb) => { const arm = { upper: [0.46, -1, -0.02], fore: [0.24, -1, 0.2], thumb }; return { twist: 0, l: arm, r: arm }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const whole = { span: 2.12, at: [0, 0.965, 0], steps: 60, pose: PALMS_IN, weapon: false };
const head = { bone: "Head", at: [0, 0.02, 0], span: 0.45, weapon: false, only: ["Head", "neck_01"], keep: ({ color }) => !["fefefe", "43200f", "55301d"].includes(color) };      // without the edge of his tunic and what shows in it
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { pose: PALMS_BACK, weapon: false, ...o }];
const axe = [0, PI / 2, PI / 2, "ZYX"];

export const SHOTS = [
  [20, 30, 640, 1340, { ...whole, yaw: TURNED + 0.05 }],
  [660, 30, 620, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.02, 0.965, 0], from: -1 }],
  [1280, 30, 620, 1340, { ...whole, yaw: TURNED + PI, at: [0.04, 0.965, 0], shade: false }],
  [1905, 40, 430, 560, { ...head, yaw: TURNED - 0.6 }],
  [2335, 40, 430, 560, { ...head, yaw: TURNED }],
  [2765, 40, 430, 560, { ...head, yaw: TURNED - 0.6, mood: "fierce" }],
  [1920, 640, 620, 700, { gear: "guard", turn: [0.1, -0.35, 0], at: [0.02, 0, 0], span: 0.36 }],
  [2580, 640, 560, 700, { gear: "bracer", turn: [0.1, -0.75, -0.1], at: [0, 0, 0], span: 0.24 }],
  [2190, 1400, 1000, 380, { gear: "axe", turn: axe, at: [-0.2, 0.065, 0], span: 0.345 }],

  swatch(0, { at: [0.15, 0.665, 0], span: 0.2 }),                 // the russet cloth, and the vine along its hem
  swatch(1, { gear: "guard", turn: [0.2, -0.5, 0], at: [0.0, 0.03, 0], span: 0.13 }),        // the tooled leather
  swatch(2, { at: [-0.01, 1.185, 0], span: 0.17 }),             // bronze, at his belt
  swatch(3, { at: [-0.02, 0.91, 0], span: 0.24 }),                 // the fur
  swatch(4, { gear: "axe", turn: axe, at: [-0.5, 0.115, 0], span: 0.15 }),                  // iron, with vines along the edge
  swatch(5, { bone: "Head", at: [0, 0.12, 0], span: 0.15, yaw: TURNED - PI / 2 }),      // his hair
];
