/* Kaelen's sheet: every picture on it, as [left, top, width, height, how it is
   taken]. What can be said of a picture is listed at shot() in sheet.js */

const { PI } = Math;
export const PAGE = [3200, 1800];

const TURNED = 0.5;      // he idles with his body turned this far to his right
const arms = (thumb) => { const arm = { upper: [0.42, -1, -0.05], fore: [0.28, -1, 0.22], thumb }; return { twist: 0, l: arm, r: arm }; };
const PALMS_IN = arms([-0.3, 0, 1]), PALMS_BACK = arms([-1, 0, 0.5]), KNUCKLES = arms([-1, 0, -0.25]);

const whole = { span: 2.12, at: [0, 0.965, 0], steps: 150 };
const bare = { pose: PALMS_IN, weapon: false };
const head = { bone: "Head", at: [0, -0.035, 0], span: 0.54, weapon: false, only: ["Head", "neck_01", "spine_03"], keep: ({ bone, gorget }) => bone !== "spine_03" || gorget };
const hand = ["thumb", "index", "middle", "ring", "pinky"].flatMap((n) => ["01", "02", "03", "04_leaf"].map((k) => `${n}_${k}_l`));
const arm = { pose: KNUCKLES, weapon: false, only: ["clavicle_l", "upperarm_l", "lowerarm_l", "hand_l", ...hand], keep: ({ bone, color }) => bone !== "clavicle_l" || color === "4c689a" || color === "c4933c" };      // of the shoulder only the plate and its gold edge

const SWATCH = 330, GAP = 28;
const swatch = (i, o) => [50 + i * (SWATCH + GAP), 1430, SWATCH, SWATCH, { pose: PALMS_BACK, weapon: false, ...o }];

export const SHOTS = [
  [34, 30, 540, 1340, { ...whole, yaw: TURNED + 0.08, at: [-0.015, 0.965, 0] }],
  [580, 30, 600, 1340, { ...whole, ...bare, yaw: TURNED - PI / 2, at: [0.075, 0.965, 0] }],
  [1180, 30, 505, 1340, { ...whole, ...bare, yaw: TURNED + PI, at: [0.022, 0.965, 0] }],
  [1685, 30, 505, 1340, { ...whole, ...bare, yaw: TURNED + PI, at: [0.022, 0.965, 0], cape: false }],

  [2200, 40, 490, 600, { ...head, yaw: TURNED + 0.6 }],
  // the wall shows through a gap behind his neck, and under his ear it would pass for an earring
  [2690, 40, 490, 600, { ...head, yaw: TURNED - PI / 2, at: [0.03, -0.035, 0], fill: [448, 404, 48, 46] }],
  [2200, 690, 490, 600, { ...head, yaw: TURNED }],
  [2700, 660, 480, 800, { ...arm, span: 0.98, at: [0.17, 1.28, 0], yaw: TURNED - 0.6 }],
  [2190, 1460, 1000, 310, { sword: true, at: [-0.43, 0, 0], span: 0.385 }],

  swatch(0, { at: [-0.075, 1.44, 0], span: 0.22 }),                      // the tulip on his breast
  swatch(1, { at: [0.11, 1.5, 0], span: 0.24 }),                         // a shoulder plate
  swatch(2, { at: [0.115, 0.42, 0], span: 0.2 }),                        // vines down a greave
  swatch(3, { at: [-0.09, 0.46, 0], span: 0.36, yaw: TURNED + PI }),     // the hem of his cape
  swatch(4, { at: [0, 1.135, 0], span: 0.18, capeOnly: true, power: 120 }),      // and its lining
  swatch(5, { bone: "Head", at: [-0.01, 0.05, 0], span: 0.14, yaw: TURNED + PI }),      // his hair
];
