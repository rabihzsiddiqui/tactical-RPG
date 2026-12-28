/* shared presentation tokens for the ui layer */

/* the text face, for every label, number and sentence (see the @font-face
   in index.css). Labels are this, uppercased and tracked out. The inked
   test battle, /?duel, sets --text-face to a face of its own, .inked in
   index.css; nothing else does, so everywhere else this is Spectral. */
export const SERIF = "var(--text-face, Spectral, Georgia, 'Iowan Old Style', 'Times New Roman', serif)";
/* the display face, for the phase banner and anything else that wants
   carved capitals. The web font behind it is subset to uppercase (see the
   @font-face in index.css), so only set this on text that is uppercased,
   by textTransform or by being written that way. Lowercase would silently
   fall through to the next face in the stack. --display-face is the inked
   battle's, as above. */
export const DISPLAY = "var(--display-face, Cinzel, 'Trajan Pro', Optima, Georgia, serif)";

/* whether this is the inked test battle, /?duel. Its panels are the original
   game's, laid out alike, in another dress: the colours below, and for the
   rest gothic.js. */
export const INKED = typeof location !== "undefined" && new URLSearchParams(location.search).has("duel");

const DAY = {
  parch: "#e9e0c8", parchDim: "#d8ccae", ink: "#221c12", inkSoft: "#5c5140",
  rule: "#b3a586", blue: "#2f5d8c", blueLite: "#7fb0e8", red: "#9d2f33",
  redLite: "#e0868a", gold: "#c8a04a", green: "#5f8a4a", table: "#0c0f16",
  /* the scene's own two, for the bursts behind the rising numbers: the
     enemy health bar's red in view/scene.js and the staff heal's tint on
     its target in view/attacks.js */
  hurt: "#d94f45", mend: "#5fd07a",
};
/* the same by night: bone for what is read, old gilt, and a dark that leans to violet, as the night over the pass does */
const NIGHT = {
  parch: "#ece1ca", parchDim: "#c6b999", ink: "#1c130c", inkSoft: "#4a3924",
  rule: "#998b6d", blue: "#2a4c7e", blueLite: "#93c0f4", red: "#8a2029",
  redLite: "#ee8d7b", gold: "#d2ae66", green: "#7cc98a", table: "#0b0912",
  hurt: "#b3262f", mend: "#7cc98a",
};
export const C = INKED ? NIGHT : DAY;
/* a health bar's two tones by night, light above and deep below, on the panels and under the figures on the map (view/inked/bars.js) */
export const LIFE = { player: ["#9cc6f6", "#3f74c4"], enemy: ["#f08a72", "#a82a30"], mend: ["#a5e0a8", "#3f8a58"], lost: "#dbccaa", none: "#08070c" };
/* and how they run down after a blow, in ms: the life itself drops, what it
   lost stays there pale, and then runs out, however much it was. A blow has
   to be over with before the next one lands, so all of it is 0.3 s. */
export const DRAIN = { falls: 90, stays: 120, runs: 180 };

/* a theme colour at some alpha, so every tint on a dark panel is one of C's */
export const rgba = (hex, a) =>
  `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${a})`;

/* the dark scrim the phase banner and the pause menu lay over the map, and
   the ramp both fade it by: [fraction of the ramp back from its inner edge,
   fraction of full alpha]. PhaseBanner.jsx explains the shape. */
export const SCRIM_RGB = INKED ? "7,5,13" : "10,12,18";
export const SCRIM_RAMP = [[1, 1], [0.65, 0.7], [0.38, 0.4], [0.16, 0.15], [0, 0]];

/* the phase banner's full on-screen lifetime (enter + hold + exit). audio.js
   times the first "Player Phase" banner's music cue off this same number, so
   the sting-to-music handoff stays in sync with what's actually on screen. */
export const PHASE_BANNER_MS = 1500;
