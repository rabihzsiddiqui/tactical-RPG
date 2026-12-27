/* The heavy Brigand's reference sheet: which pictures, and where each goes on
   the page. He himself is in src/remake/brigands.js */

import { brigand } from "../../src/remake/brigands.js";

const { PI } = Math;

export const PAGE = [3200, 1800];
const TURNED = -brigand.stance.turn;
const arms = (thumb) => { const arm = { upper: [0.6, -1, -0.02], fore: [0.24, -1, 0.2], thumb }; return { twist: 0, l: arm, r: arm }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const whole = { turned: TURNED, span: 2.12, at: [0, 0.965, 0], steps: 60, pose: PALMS_IN, weapon: false };
const head = { turned: TURNED, bone: "Head", at: [0, 0.01, 0], span: 0.47, weapon: false, only: ["Head", "neck_01"], keep: ({ color }) => !["fefefe", "2c0b10", "4f141a"].includes(color) };      // without the edge of his tunic and what shows in it
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { turned: TURNED, pose: PALMS_BACK, weapon: false, ...o }];
const axe = [0, PI / 2, PI / 2, "ZYX"];

export const SHOTS = [
  [20, 30, 640, 1340, { ...whole, yaw: TURNED + 0.05 }],
  [660, 30, 620, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.02, 0.965, 0], from: -1 }],
  [1280, 30, 620, 1340, { ...whole, yaw: TURNED + PI, at: [0.04, 0.965, 0], shade: false }],
  [1905, 40, 430, 560, { ...head, yaw: TURNED - 0.6 }],
  [2335, 40, 430, 560, { ...head, yaw: TURNED }],
  [2765, 40, 430, 560, { ...head, yaw: TURNED - 0.6, mood: "fierce" }],
  [1920, 700, 740, 560, { gear: "belt", turn: [0.3, 0.35, 0], at: [0, 0, 0], span: 0.46 }],
  [2700, 640, 460, 700, { gear: "bracer", turn: [0.12, -0.9, -0.1], at: [0, 0, 0], span: 0.24 }],
  [2190, 1400, 1000, 380, { gear: "axe", turn: axe, at: [-0.175, 0.055, 0], span: 0.345 }],

  swatch(0, { at: [0.17, 0.52, 0], span: 0.22 }),             // the crimson cloth, torn and fraying
  swatch(1, { at: [-0.12, 0.925, 0], span: 0.17 }),             // the leather, and the nails in it
  swatch(2, { gear: "axe", turn: axe, at: [-0.46, 0.11, 0], span: 0.15 }),                  // rust
  swatch(3, { yaw: TURNED - PI / 2, at: [0.0, 0.71, 0], span: 0.19, shade: false }),                // where it has been patched
  swatch(4, { at: [0.267, 0.27, 0], span: 0.2 }),                  // the rags round his boots
  swatch(5, { bone: "Head", at: [0.0, -0.045, 0], span: 0.17, yaw: TURNED - 0.5 }),      // his beard
];
