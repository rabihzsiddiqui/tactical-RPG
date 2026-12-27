/* The thin Brigand's reference sheet: which pictures, and where each goes on
   the page. He himself is in src/remake/brigands.js */

import { brigand2 } from "../../src/remake/brigands.js";

const { PI } = Math;

export const PAGE = [3200, 1800];
const TURNED = -brigand2.stance.turn;
const arms = (thumb) => { const arm = { upper: [0.6, -1, -0.02], fore: [0.24, -1, 0.2], thumb }; return { twist: 0, l: arm, r: arm }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]);
const whole = { turned: TURNED, span: 2.16, at: [0, 0.985, 0], steps: 60, pose: PALMS_IN, weapon: false };
const head = { turned: TURNED, bone: "Head", at: [0, -0.05, 0], span: 0.6, weapon: false, only: ["Head", "neck_01"], keep: ({ color }) => !["fefefe", "2c0b10", "4f141a"].includes(color) };      // without the edge of his tunic and what shows in it
const SWATCH = 330, GAP = 28, swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { turned: TURNED, pose: PALMS_BACK, weapon: false, ...o }];
const axe = [0, PI / 2, PI / 2, "ZYX"];

export const SHOTS = [
  [20, 30, 640, 1340, { ...whole, yaw: TURNED + 0.05 }],
  [660, 30, 620, 1340, { ...whole, yaw: TURNED - PI / 2, at: [0.02, 0.985, 0], from: -1 }],
  [1280, 30, 620, 1340, { ...whole, yaw: TURNED + PI, at: [0.04, 0.985, 0], shade: false }],
  [1905, 30, 430, 620, { ...head, yaw: TURNED - 0.65, at: [0.03, -0.05, 0] }],
  [2335, 30, 430, 620, { ...head, yaw: TURNED }],
  [2765, 30, 430, 620, { ...head, yaw: TURNED + 0.5, mood: "fierce" }],
  [1960, 640, 560, 700, { gear: "fur", turn: [0.15, -0.5, 0], at: [0, -0.02, 0], span: 0.5 }],
  [2560, 640, 600, 700, { ...head, yaw: TURNED - PI / 2, span: 0.68, at: [0.03, -0.1, 0] }],
  [2190, 1400, 1000, 380, { gear: "axe", turn: axe, at: [-0.225, 0.035, 0], span: 0.375 }],

  swatch(0, { at: [0.17, 0.83, 0], span: 0.24 }),             // the crimson cloth, torn and fraying
  swatch(1, { at: [0.2, 1.56, 0], span: 0.2 }),             // the fur
  swatch(2, { at: [0.06, 1.2, 0], span: 0.17 }),                  // the rope
  swatch(3, { at: [0.33, 1.2, 0], span: 0.19 }),                // the leather round his arms
  swatch(4, { gear: "axe", turn: axe, at: [-0.575, 0.06, 0], span: 0.12 }),                  // rust
  swatch(5, { bone: "Head", at: [-0.09, 0.0, 0], span: 0.19, yaw: TURNED + 0.3 }),      // his hair
];
