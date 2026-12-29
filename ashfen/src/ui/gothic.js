/* the dress of the inked battle's HUD, /?duel: dark fantasy, in place of the
   plain panels of the original game. The panels, their places, their sizes
   and what they say are the components' own; this lays old gilt scrollwork
   (gilt.js) round them, brocade behind them, vellum under the manual, and
   draws the bars and the cursor like the ones on the map.

   It is one style sheet, added to App.jsx's style block after all the others.
   In the original game it is empty. Nothing in it moves unless the panel
   itself does, there is no blur, and no picture is fetched: a panel is
   painted once when it opens, and the map behind it goes on as before. */

import { C, SERIF, INKED, LIFE, SCRIM_RGB, rgba } from "./theme.js";
import { LIFE_CSS } from "./Life.jsx";
import { MENDED_CSS } from "./Mended.jsx";
import { GILT, BLOOD, BALM, INK, CUT, IN, FRAME, frame, PLATE_CUT, PLATE_IN, PLATE, plate, STUD_CUT, STUD, studded, CREST, crest, KNOT, knot, CLOTH, brocade, sprig, gem } from "./gilt.js";

/* the ornament is drawn at twice the size it is worn at */
const half = (v) => v / 2 + "px";
/* where a border-image is cut, as a part of its picture, however fine that is */
const cut = (v, of) => (v / of * 100).toFixed(3) + "%";
const [LIGHT, MID, DEEP] = GILT;

const PANELS = ":is(.uhud, .fcast, .amenu, .pm-panel, .wtri-more, .lvup, .end-panel, .bhud-frame)";
const PLATES = ":is(.rbtn, .pm-open, .zoom)";
const VELLUM = "#cbb78d";

/* every piece of ornament there is, by the name the sheet below calls it */
const ornaments = () => ({
  frame: frame(GILT), "frame-lost": frame(BLOOD), stud: studded(GILT), crest: crest(GILT), "crest-lost": crest(BLOOD), knot: knot(GILT),
  plate: plate(GILT, ["rgba(38,30,57,0.95)", "rgba(12,9,20,0.95)"]), "plate-lit": plate(GILT, ["rgba(122,86,38,0.97)", "rgba(56,36,17,0.97)"]),
  cloth: brocade("rgba(176,156,220,0.075)"), sprig: sprig(GILT, BALM), gem: gem(BALM, GILT),
});
const named = (list) => Object.entries(list).map(([name, url]) => `--${name}: ${url};`).join(" ");

const css = () => `
  .inked { ${named(ornaments())} --hairline: linear-gradient(to right, ${rgba(MID, 0)}, ${rgba(MID, 0.7)} 18%, ${rgba(MID, 0.7)} 82%, ${rgba(MID, 0)});
    scrollbar-color: ${MID} transparent; }

  /* ---- panels: brocade on the night, in a frame that runs along their edge */
  .inked ${PANELS} { border: 1px solid transparent; outline: none;
    background: var(--cloth) 50% 0 / ${half(CLOTH[0])} ${half(CLOTH[1])}, linear-gradient(rgba(33,26,51,0.94), rgba(11,8,18,0.96));
    border-image: var(--frame) ${cut(CUT, FRAME)} / ${half(CUT)} / ${half(IN)};
    box-shadow: 0 5px 16px rgba(3,2,8,0.6), inset 0 0 26px rgba(3,2,8,0.6); }
  /* a little more room than the plain panels have, for the corners' scrolls */
  .inked .uhud { padding: 13px 14px 14px; }
  .inked .fcast { width: 266px; padding: 14px; }
  .inked .lvup { width: 260px; padding: 18px 16px 15px; }
  .inked .bhud-frame { border-image-width: 28px; border-image-outset: 5.7px; }
  .inked .uhud:is(:hover, :focus-visible) { filter: brightness(1.14); }
  .inked .end-panel.lost { border-image-source: var(--frame-lost); }

  /* what stands over the head of a panel that is there to be celebrated, or mourned */
  .inked :is(.lvup, .end-panel) { position: relative; }
  .inked :is(.lvup, .end-panel)::before, .inked .crest { content: ""; display: block; width: ${CREST[0] * 0.62}px; height: ${CREST[1] * 0.62}px;
    background: var(--crest) 0 0 / 100% 100%; }
  .inked :is(.lvup, .end-panel)::before { position: absolute; left: 50%; top: 0; transform: translate(-50%, -52%); }
  .inked .end-panel::before { width: ${CREST[0] * 0.8}px; height: ${CREST[1] * 0.8}px; }
  .inked .end-panel.lost::before { background-image: var(--crest-lost); }
  .inked .crest { margin: 10px auto 0; }

  /* ---- between two rows */
  .inked .knot { height: 11px; margin: 4px 0 2px; background: var(--knot) 50% 50% / ${half(KNOT[0])} ${half(KNOT[1])} no-repeat,
    linear-gradient(to right, ${rgba(MID, 0)}, ${rgba(LIGHT, 0.75)} 90%, ${rgba(LIGHT, 0)} 90%) 0 50% / calc(50% - 12px) 1px no-repeat,
    linear-gradient(to left, ${rgba(MID, 0)}, ${rgba(LIGHT, 0.75)} 90%, ${rgba(LIGHT, 0)} 90%) 100% 50% / calc(50% - 12px) 1px no-repeat; }
  .inked .pm-rule.knot { margin: -4px 16px 0; }
  .inked .hair { height: 1px; margin: 6px 0; background: var(--hairline); opacity: 0.6; }
  .inked .end-rule { height: 11px; margin: 10px 12px 8px; background: none; }
  .inked .end-rule i { width: 7px; height: 7px; }
  .inked .end-rule::before { background: linear-gradient(to right, transparent, var(--end-accent)); }
  .inked .end-rule::after { background: linear-gradient(to left, transparent, var(--end-accent)); }

  /* ---- names and headings: beaten metal, light above and deep below */
  .inked .metal { color: transparent !important; background: linear-gradient(#f6ead0 0 46%, #dcc48c 54%, #a98148 86%); -webkit-background-clip: text; background-clip: text;
    filter: drop-shadow(0 1px 0 ${INK}) drop-shadow(0 0 2px rgba(5,3,8,0.7)); }
  .inked .lost .metal { background-image: linear-gradient(#f7d5c8 0 46%, #dd8272 54%, #9c3436 88%); }

  /* ---- buttons: a plate with hollowed corners */
  .inked ${PLATES} { background: none; border: 1px solid transparent; outline: none;
    border-image: var(--plate) ${cut(PLATE_CUT, PLATE)} fill / ${half(PLATE_CUT)} / ${half(PLATE_IN)}; text-shadow: 0 1px 1px ${INK}; }
  .inked :is(.rbtn.strong, .rbtn[aria-pressed="true"]) { border-image-source: var(--plate-lit); color: #f7ebcf; }
  .inked :is(.rbtn, .pm-open):is(:hover, :focus-visible) { color: #fff3d6; filter: brightness(1.28); }
  .inked :is(.rbtn, .pm-open):active { filter: brightness(0.85); }
  .inked .rbtn:disabled { opacity: 0.4; }
  .inked .rbtn.small { min-height: 40px; padding: 0 16px; font-size: 11.5px; letter-spacing: 0.1em; }
  .inked .tbtns .rbtn { padding: 0 13px; font-size: 11px; letter-spacing: 0.07em; }
  .inked .zoom button:not(:disabled):is(:hover, :focus-visible) { color: ${LIGHT}; }
  .inked .zoom-rule { background: var(--hairline); }

  /* ---- a face in its window, on its side's colour */
  .inked .face { border: 1px solid transparent; border-image: var(--stud) ${cut(STUD_CUT, STUD)} / ${half(STUD_CUT)} / 3px; }
  .inked .face.player { background: radial-gradient(circle at 50% 38%, #4a78b8, #24416f 52%, #101d38); }
  .inked .face.enemy { background: radial-gradient(circle at 50% 38%, #a8403c, #641820 52%, #290a12); }
  .inked .face::after { content: ""; position: absolute; inset: 0; box-shadow: inset 0 0 9px rgba(5,3,8,0.75); }
  ${LIFE_CSS}
  ${MENDED_CSS}

  /* ---- the cursor of the menus: a spearhead, and the row lit from it */
  .inked .pm-bar { border-left: none; background: linear-gradient(to right, ${rgba(C.gold, 0.8)}, ${rgba(C.gold, 0)} 85%) 0 0 / 100% 1px no-repeat,
    linear-gradient(to right, ${rgba(C.gold, 0.8)}, ${rgba(C.gold, 0)} 85%) 0 100% / 100% 1px no-repeat, linear-gradient(to right, ${rgba(C.gold, 0.3)}, ${rgba(C.gold, 0.06)} 70%, ${rgba(C.gold, 0)}); }
  .inked .pm-bar::before, .inked .amenu-row::before { content: ""; position: absolute; left: -5px; top: 50%; width: 17px; height: 12px; transform: translateY(-50%);
    background: linear-gradient(${LIGHT} 0 50%, ${MID} 50%); clip-path: polygon(0 50%, 2px 36%, 7px 40%, 5px 0, 100% 50%, 5px 100%, 7px 60%, 2px 64%); }
  .inked .amenu-row { position: relative; padding-left: 16px; border-left: none; }
  .inked .amenu-row::before { left: -3px; opacity: 0; }
  .inked .amenu-row:not(:disabled):is(:hover, :focus-visible)::before { opacity: 1; }
  .inked .pm-log div { border-bottom-color: ${rgba(MID, 0.3)}; }

  /* ---- sliders: the bar's own shape, and a cut stone to pull */
  .inked .vol::-webkit-slider-runnable-track { height: 9px; border: none; background: linear-gradient(${LIFE.none}, ${LIFE.none}) padding-box, linear-gradient(${LIGHT}, ${DEEP}); border: 1px solid transparent; background-origin: border-box;
    clip-path: none; border-radius: 5px; }
  .inked .vol::-webkit-slider-thumb { width: 13px; height: 19px; margin-top: -6px; background: linear-gradient(to right, ${LIGHT} 50%, ${MID} 50%); clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%); }
  .inked .vol::-moz-range-track { height: 9px; background: ${LIFE.none}; border: 1px solid ${MID}; border-radius: 5px; }
  .inked .vol::-moz-range-thumb { width: 13px; height: 19px; background: linear-gradient(to right, ${LIGHT} 50%, ${MID} 50%); clip-path: polygon(50% 0, 100% 50%, 50% 100%, 0 50%); }

  /* ---- over the map */
  .inked .fhud-name::after { content: ""; position: absolute; left: calc(12px + var(--in-l)); top: calc(56px + var(--in-t)); width: 246px; height: 9px;
    background: linear-gradient(${LIGHT} 0 50%, ${MID} 50%) 0 0 / 9px 9px no-repeat, linear-gradient(to right, ${LIGHT}, ${rgba(MID, 0.8)} 45%, ${rgba(MID, 0)}) 100% 50% / calc(100% - 4px) 1px no-repeat;
    clip-path: polygon(0 50%, 4.5px 0, 9px 44%, 100% 44%, 100% 56%, 9px 56%, 4.5px 100%); }
  /* the unit panel's own frame takes its place */
  .inked .fhud-name::after { transition: opacity 160ms; }
  .inked .hud:has(.uhud:not(.off)) .fhud-name::after { opacity: 0; }
  .inked .fhud-hint span { background: var(--hairline) 0 0 / 100% 1px no-repeat, var(--hairline) 0 100% / 100% 1px no-repeat,
    linear-gradient(to right, rgba(${SCRIM_RGB},0), rgba(${SCRIM_RGB},0.8) 18%, rgba(${SCRIM_RGB},0.8) 82%, rgba(${SCRIM_RGB},0)); }

  /* ---- the banner a phase begins with */
  .banner { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; gap: 14px; --deep: #14233f; --light: #23416f; }
  .banner.enemy { --deep: #3d0d16; --light: #6f1b24; }
  .banner-cloth, .banner-cloth::before, .banner-cloth::after { position: absolute; clip-path: polygon(0 50%, 9% 0, 91% 0, 100% 50%, 91% 100%, 9% 100%); }
  .banner-cloth { inset: 0; background: ${INK}; }
  .banner-cloth::before { content: ""; inset: 2px 4px; background: linear-gradient(${LIGHT}, ${MID} 50%, ${DEEP}); }
  .banner-cloth::after { content: ""; inset: 4px 10px; background: var(--cloth) 50% 50% / ${half(CLOTH[0])} ${half(CLOTH[1])}, linear-gradient(var(--light) 0 48%, var(--deep) 48%); }
  .banner > span { position: relative; }
  .banner-scroll { flex: 0 1 ${CREST[0] * 0.42}px; height: ${CREST[1] * 0.42}px; background: var(--crest) 50% 50% / contain no-repeat; }

  /* ---- numbers off a blow: an ink line round them, on one stroke of a blade */
  .inked .float { text-shadow: ${[[-1.5, 0], [1.5, 0], [0, -1.5], [0, 1.5], [-1.1, -1.1], [1.1, -1.1], [-1.1, 1.1], [1.1, 1.1], [0, 3]].map(([x, y]) => `${x}px ${y}px 0 ${INK}`).join(", ")}; }
  .inked .float::before { width: 5em; height: 0.95em; border-radius: 0; transform: translate(-50%, -50%) rotate(-9deg); background: linear-gradient(#c93237 0 50%, #7a141e 50%);
    clip-path: polygon(0 58%, 24% 24%, 50% 3%, 70% 0, 88% 18%, 100% 30%, 86% 48%, 72% 82%, 52% 100%, 27% 88%); }
  .inked .float.crit { color: #f8e7b4; }
  .inked .float.crit::before { width: 6em; height: 1.2em; background: linear-gradient(#e3b256 0 26%, #b3262f 26% 60%, #650f1a 60%); }

  /* ---- the manual and the first card: a page of vellum, with its headings in red */
  .inked .vellum { position: relative; color: ${C.ink}; border: 1px solid transparent; border-image: var(--frame) ${cut(CUT, FRAME)} / ${half(CUT)} / ${half(IN)};
    background: radial-gradient(ellipse at 50% 45%, rgba(236,220,180,0.7), rgba(203,183,141,0) 55%), radial-gradient(ellipse at 50% 50%, rgba(92,60,28,0) 58%, rgba(92,60,28,0.55) 108%),
      radial-gradient(circle at 12% 88%, rgba(120,82,40,0.28), rgba(120,82,40,0) 26%), radial-gradient(circle at 91% 17%, rgba(120,82,40,0.24), rgba(120,82,40,0) 22%), ${VELLUM};
    box-shadow: 0 8px 26px rgba(3,2,8,0.7), inset 0 0 0 5px rgba(70,44,20,0.16), inset 0 0 18px rgba(70,44,20,0.4); }
  .inked .vellum { scrollbar-color: ${rgba("#5b3d1c", 0.8)} transparent; }
  .rubric { margin-bottom: 7px; padding-bottom: 4px; border-bottom: 1px solid ${rgba("#7a1a22", 0.4)}; font-family: ${SERIF}; font-weight: 600; font-size: 10px; letter-spacing: 0.18em; text-transform: uppercase; color: #7a1a22; }
  .inked .page-head { padding: 16px 20px 10px !important; border-bottom-width: 1px !important; border-color: ${rgba(C.ink, 0.55)} !important; }
  .inked .page-body { padding: 14px 20px 16px !important; }
  .inked .page-foot { padding: 10px 20px 14px !important; border-color: ${rgba(C.ink, 0.35)} !important; }
  .inked :is(.page-x, .page-tab, .rbtn.penned) { font-family: ${SERIF}; color: ${C.ink}; text-shadow: none; background: none; border: 1px solid ${rgba(C.ink, 0.65)}; border-image: none;
    cursor: pointer; touch-action: manipulation; -webkit-tap-highlight-color: transparent; user-select: none; }
  .inked .page-x { padding: 8px 11px; min-height: 36px; font-size: 15px; line-height: 1; }
  .inked .page-tab { padding: 7px 9px; min-height: 32px; font-size: 10px; letter-spacing: 0.1em; color: ${C.inkSoft}; border-color: ${rgba(C.ink, 0.35)}; }
  .inked .page-tab[aria-pressed="true"] { color: #f3e4c6; background: linear-gradient(#8f2630 0 50%, #6c1720 50%); border-color: #3c0a11; }
  .inked :is(.page-x, .page-tab, .rbtn.penned):is(:hover, :focus-visible) { border-color: #7a1a22; color: #7a1a22; filter: none; }
  .inked .page-tab[aria-pressed="true"]:is(:hover, :focus-visible) { color: #fff3d6; }

  /* ---- the title card */
  .inked .nightfall { background: var(--cloth) 50% 50% / ${CLOTH[0]}px ${CLOTH[1]}px, radial-gradient(ellipse at 50% 42%, #2a2042, #110c1d 58%, #060409); }
  .inked .nightfall::before { content: ""; position: absolute; inset: 14px; pointer-events: none; border: 1px solid transparent; border-image: var(--frame) ${cut(CUT, FRAME)} / ${CUT * 0.75}px / 0; }
  .inked .tbar-way { height: 9px; border-radius: 0; clip-path: polygon(0 50%, 5px 0, calc(100% - 5px) 0, 100% 50%, calc(100% - 5px) 100%, 5px 100%); background: ${rgba(MID, 0.45)}; }
  .inked .tbar-done { background: linear-gradient(${LIGHT} 0 52%, ${MID} 52%); }

  .inked .bhud { padding-left: 14px; padding-right: 14px; }
  .inked .bhud-flat::before { content: ""; position: absolute; left: 50%; top: 50%; width: ${half(KNOT[0])}; height: ${half(KNOT[1])}; transform: translate(-50%, -50%) rotate(90deg);
    background: var(--knot) 0 0 / 100% 100%; }

  @container (max-width: 599px) {
    .inked .pm-layout { gap: 14px; }
    .banner-scroll { display: none !important; }
  }
  /* Options whole, without scrolling, in a window as low as a wide screen's */
  @container (min-width: 600px) {
    .inked .pm-opts .pm-row { min-height: 39px !important; }
  }
  @container hud (max-width: 760px) and (min-width: 600px) {
    .inked .pm-opts .pm-row, .inked .pm-opts .pm-row * { letter-spacing: 0.06em !important; }
  }
`;

export const GOTHIC_CSS = INKED ? css() : "";

/* the ornament as pictures of its own size in place of drawings, which a
   browser would draw again, line by line, for every panel that opens. Done
   once, behind the title card. Until then, and where it does not work out,
   the drawings stand in for them. */
const FINE = 2;                  // dots for each unit of a drawing: enough for a 4K window, or a phone's screen
let kept = null;                 // the pictures, so that none of them has to be decoded twice
export async function bake() {
  if (!INKED || kept) return;
  kept = [];
  const done = {};
  await Promise.all(Object.entries(ornaments()).map(async ([name, url]) => {
    const drawn = new Image(), src = url.slice(5, -2);
    drawn.src = src;
    await drawn.decode();
    const c = document.createElement("canvas");
    c.width = drawn.naturalWidth * FINE; c.height = drawn.naturalHeight * FINE;
    c.getContext("2d").drawImage(drawn, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r)), pic = new Image();
    pic.src = URL.createObjectURL(blob);
    await pic.decode();
    kept.push(pic);
    done[name] = `url("${pic.src}")`;
  }));
  const sheet = document.createElement("style");
  sheet.textContent = `.inked.inked { ${named(done)} }`;
  document.head.append(sheet);
}
