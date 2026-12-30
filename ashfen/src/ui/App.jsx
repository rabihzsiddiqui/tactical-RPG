/* SECTION 9: react ui overlay */

import { useRef, useEffect, useReducer, useState, useCallback } from "react";
import { mountScene, newGame, RES } from "../view/scene.js";
import {
  unlockAudio, preloadAudio, setMusicEnabled, setMusicTrack, restartAudio, playHelpOpen, playHelp,
  setMusicVolume, setSfxVolume, setRemakeMusic, DEFAULT_MUSIC_VOLUME, DEFAULT_SFX_VOLUME, DEFAULT_MUSIC_TRACK,
  playActionSelect, playMenu, playDrag, wakeAudio,
} from "../view/audio.js";
import { forecastOf, healAmount } from "../core/combat.js";
import { LEVEL_NAME } from "../core/map.js";
import { C, SERIF, INKED, PHASE_BANNER_MS } from "./theme.js";
import { GOTHIC_CSS, bake } from "./gothic.js";
import { Card, Eyebrow, Pill, Btn, RuleBtn, RULE_BTN_CSS } from "./primitives.jsx";
import UnitHud, { UNIT_HUD_CSS } from "./UnitHud.jsx";
import ZoomButtons, { ZOOM_CSS } from "./ZoomButtons.jsx";
import Forecast, { FORECAST_CSS } from "./Forecast.jsx";
import BattleHud, { BATTLE_HUD_CSS } from "./BattleHud.jsx";
import ActionMenu, { ACTION_MENU_CSS } from "./ActionMenu.jsx";
import Floaters, { FLOATER_CSS } from "./Floaters.jsx";
import LevelUp, { LEVEL_UP_CSS } from "./LevelUp.jsx";
import EndScreen, { END_CSS } from "./EndScreen.jsx";
import OnboardingCard from "./OnboardingCard.jsx";
import TitleCard, { TITLE_CSS } from "./TitleCard.jsx";
import PhaseBanner from "./PhaseBanner.jsx";
import PauseMenu, { MenuButton, MENU_CSS } from "./PauseMenu.jsx";
import HelpOverlay from "./HelpOverlay.jsx";
import HudLayer, { useHudScale, HUD_SIZES, HUD_MEDIUM, HUD_LAYER_CSS } from "./HudLayer.jsx";
import FieldHud, { FIELD_HUD_CSS } from "./FieldHud.jsx";
import Curtain, { CURTAIN_CSS, DOWN_MS, UP_MS } from "./Curtain.jsx";
import WeaponTriangle, { TRIANGLE_CSS } from "./WeaponTriangle.jsx";
import { VERSION_CSS } from "./Version.jsx";
import { hintFor } from "./hint.js";
import { CAN_FILL, fill, screenSize, useFilled } from "./fullscreen.js";

const ONBOARD_KEY = "tactical-rpg-onboarded";
/* the attack cut-in is on unless the player has switched it off. Persisted,
   unlike the music toggles, because turning it off is as much an
   accessibility choice (camera motion) as a taste one, and it should not
   come back on every launch of the installed app. */
const CINEMATICS_KEY = "tactical-rpg-cinematics";
/* the post pass outlines. Persisted the same way: off is also the cheaper
   setting, and a phone that needs it should not lose it on relaunch. */
const OUTLINES_KEY = "tactical-rpg-outlines";
/* whether the weapon triangle stands on the map, in the full window */
const TRIANGLE_KEY = "tactical-rpg-triangle";
/* how large the HUD is in the full window, one of HUD_SIZES by name */
const HUD_SIZE_KEY = "tactical-rpg-hud-size";
/* how finely the inked look is drawn, one of GRAPHICS, and whether it is
   optimized before every visit. See view/inked/finish.js and look.js */
const GRAPHICS_KEY = "tactical-rpg-graphics";
const GRAPHICS = ["Auto", "High", "Medium", "Low"];
const OPTIMIZE_KEY = "tactical-rpg-optimize";
const SPEED_KEY = "tactical-rpg-speed";      // whether the line of view/speed.js is shown
/* whether the full window's game takes the whole screen on Begin. It does unless that was switched off */
const FULLSCREEN_KEY = "tactical-rpg-fullscreen";
/* /?duel is the test battle for the inked look: whoever has been made for it, on the
   same map, drawn by view/inked. Without it the game is what it always was, and none
   of that code is fetched. */
const DUEL = INKED;
if (DUEL) setRemakeMusic();
/* the test battle's map has the whole window, with FieldHud.jsx over it in
   place of the header, the cards and the row of buttons. The original game
   keeps its frame. */
const FULL = DUEL;
/* how much of the wait on the title card goes to making the figures, the rest being for getting ready to draw them */
const FIGURES = 0.65;
/* until what was last rendered has been on the screen for a moment */
const shown = () => new Promise((r) => { requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(r, 60))); setTimeout(r, 400); });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/* the camera a fresh board opens on. Pitch and yaw never change now; a
   drag pans instead (see the pan section in scene.js). The dev
   reference-pose key snaps back to it. */
const CAM_HOME = { pitch: 48, yaw: 0, fov: 30, zoom: 12, panX: 0, panZ: 0 };
/* dev builds only: fixed shots for graphics work, so screenshots from one
   session line up with the next. Clear of "?" and "h" below and the
   manual's Escape. The cut-in lives in scene.js as apiRef.refCutIn. */
const DEV_KEYS = { pose: "p", cutIn: "c" };
if (import.meta.env.DEV) {
  console.info(`dev keys: "${DEV_KEYS.pose}" reference pose, "${DEV_KEYS.cutIn}" reference cut-in (press again to release)`);
}

export default function App() {
  const mountRef = useRef(null);
  const menuRef = useRef(null);
  const forecastRef = useRef(null);
  const apiRef = useRef({});
  const gs = useRef(null);
  if (!gs.current) gs.current = newGame({ duel: DUEL });
  const g = gs.current;

  const [, tick] = useReducer((n) => n + 1, 0);
  const [floats, setFloats] = useState([]);
  const [cam, setCam] = useState(() => ({
    ...CAM_HOME, res: RES.length - 1, post: true, levels: 32,
    cinematics: typeof localStorage === "undefined" || localStorage.getItem(CINEMATICS_KEY) !== "0",
    outlines: typeof localStorage === "undefined" || localStorage.getItem(OUTLINES_KEY) !== "0",
    graphics: GRAPHICS.find((name) => typeof localStorage !== "undefined" && name === localStorage.getItem(GRAPHICS_KEY)) ?? GRAPHICS[0],
    speed: typeof localStorage !== "undefined" && localStorage.getItem(SPEED_KEY) === "1",
  }));
  const camRef = useRef(cam);
  camRef.current = cam;
  const [resetKey, setResetKey] = useState(0);
  const [onboarded, setOnboarded] = useState(
    () => typeof localStorage !== "undefined" && localStorage.getItem(ONBOARD_KEY) === "1"
  );
  const [began, setBegan] = useState(false);
  /* whether to optimize first every time, and how far along it is today */
  const [optimizeOn, setOptimizeOn] = useState(() => typeof localStorage !== "undefined" && localStorage.getItem(OPTIMIZE_KEY) === "1");
  const [optimized, setOptimized] = useState("no");     // or "busy", or "done"
  const [tuned, setTuned] = useState(0);                // while it is "busy", how far along it is, 0 to 1
  const filled = useFilled();
  const starting = useRef(false);
  /* the curtain over the full window while a battle begins again, "down" or "up", and null while there is none. See restart() */
  const [curtain, setCurtain] = useState(null);
  const restarting = useRef(false);
  const boardReady = useRef(null);                      // what is told that the board can be drawn
  const [asked, setAsked] = useState(false);            // by the button on the title card, which then says how it went
  const [bannerCleared, setBannerCleared] = useState(false);
  const [paused, setPaused] = useState(false);
  const [musicOn, setMusicOn] = useState(true);
  const [track, setTrack] = useState(DEFAULT_MUSIC_TRACK);
  /* mirrors of the two gain buses in audio.js, kept here only so the sliders
     have something to render. audio.js stays the source of truth for the
     level itself. */
  const [musicVol, setMusicVol] = useState(DEFAULT_MUSIC_VOLUME);
  const [sfxVol, setSfxVol] = useState(DEFAULT_SFX_VOLUME);
  /* null when closed, otherwise the tab id the manual should open on, so
     a button can drop the reader straight into the section it's about */
  const [help, setHelp] = useState(null);
  /* the weapon triangle on the map, and whether its detail is open */
  const [triangle, setTriangle] = useState(() => typeof localStorage === "undefined" || localStorage.getItem(TRIANGLE_KEY) !== "0");
  const [triOpen, setTriOpen] = useState(false);
  /* how large the HUD is: the setting, and what it comes to in this window */
  const [hudSize, setHudSize] = useState(() => {
    const i = typeof localStorage === "undefined" ? -1 : HUD_SIZES.findIndex(([name]) => name === localStorage.getItem(HUD_SIZE_KEY));
    return i < 0 ? HUD_MEDIUM : i;
  });
  const hud = useHudScale(hudSize);
  const hudRef = useRef(1);
  hudRef.current = FULL ? hud : 1;
  /* the open menu's key handler, see the keydown effect below */
  const menuKeys = useRef(null);

  /* fetch and decode the music and SFX behind the title card, so Begin
     can start the track the instant it's pressed */
  useEffect(() => { preloadAudio(); }, []);
  useEffect(() => { bake().catch(console.error); }, []);

  /* the inked look, once its figures are made. False while it is not wanted.
     `loaded` is how far along all of it is, for the title card, and null once
     there is nothing left to wait for: after the figures the scene still has
     a good deal to make ready before it can be drawn without a hitch. */
  const [look, setLook] = useState(DUEL ? null : false);
  const [loaded, setLoaded] = useState(DUEL ? 0 : null);
  useEffect(() => {
    if (!DUEL) return;
    let gone = false;
    import("../view/inked/look.js")
      .then(async (m) => { await m.loadLook(gs.current.units, (k) => !gone && setLoaded(k * FIGURES)); if (!gone) setLook(m); })
      .catch((e) => { console.error(e); if (!gone) setLoaded(-1); });
    return () => { gone = true; };
  }, []);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount || look === null) return;
    const unmount = mountScene({ mount, menuRef, forecastRef, hudRef, g, camRef, setCam, setFloats, tick, apiRef, createLook: look ? look.createLook : undefined, easel: look ? look.easel : undefined,
      onReady: (k) => { setLoaded((was) => (was === null || k === 1 ? null : FIGURES + (1 - FIGURES) * k)); if (k === 1) boardReady.current?.(); } });
    tick();      // apiRef is another one now, and after a restart the buttons still hold the last one
    return unmount;
  }, [resetKey, look]);

  /* every way into and out of the manual routes through these two, so the
     overlay's sounds are decided in one place: HelpPage.wav on the way in,
     Help.wav on the way out (the tab switches inside it play Help.wav too,
     see HelpOverlay.jsx). Lifecycle effects were the other option, but
     StrictMode remounts them in dev and would double up the sound. */
  const openHelp = useCallback((tab = "basics") => {
    playHelpOpen();
    setHelp(tab);
  }, []);
  const closeHelp = useCallback(() => {
    playHelp();
    setHelp(null);
  }, []);
  /* the menu plays its own way out (see PauseMenu.jsx) and calls closeMenu
     when the animation is done. Stable, since the menu waits on it. */
  const openMenu = useCallback(() => {
    playMenu();
    setPaused(true);
  }, []);
  const closeMenu = useCallback(() => setPaused(false), []);
  const flipTriangle = useCallback(() => {
    playDrag();
    setTriOpen((o) => !o);
  }, []);

  /* the one keydown listener. "?" (or "h") toggles the manual anywhere in
     the app. Escape goes to whatever is on top: the manual closes itself
     (HelpOverlay listens for its own Escape, so this steps aside while it
     is open), then the open menu takes Escape, the arrows and Enter through
     menuKeys, then the weapon triangle's detail closes, and with nothing
     open Escape opens the menu. The map itself is
     pointer-only, so none of this collides with a game input. This reads
     `help` and `paused` and re-binds on them rather than using updaters:
     an updater is the wrong place to fire a sound, since StrictMode runs
     updaters twice in dev and the sting would double. */
  useEffect(() => {
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key === "?" || e.key === "h" || e.key === "H") {
        e.preventDefault();
        if (help) closeHelp();
        else openHelp();
        return;
      }
      if (help || curtain === "down") return;
      if (paused) menuKeys.current?.(e);
      else if (e.key === "Escape" && !e.repeat && began && g.status === "playing") {
        e.preventDefault();
        if (triOpen && triangle && !g.cutIn) flipTriangle();
        else openMenu();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [help, openHelp, closeHelp, curtain, paused, began, g, openMenu, triOpen, triangle, flipTriangle]);

  /* see DEV_KEYS. The pan is in the camera fields too, so restoring them
     is the whole reference pose. */
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    function onKey(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      const k = e.key.toLowerCase();
      if (k === DEV_KEYS.pose) setCam((c) => ({ ...c, ...CAM_HOME }));
      else if (k === DEV_KEYS.cutIn) apiRef.current.refCutIn?.();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  /* mirrors onBegin below: same manual first "Player Phase" banner (the
     event stream itself only emits that banner when returning from an
     enemy phase, not for a turn-1 start), same audio reset. restartAudio
     forces the track back to the default and replays the unlock sequence, so
     a restarted run sounds exactly like a fresh one.

     In the full window nearly all there is to see is the board, and a
     fresh one takes a moment to be there. So a curtain comes down first,
     the boards change behind it, and the banner and its sting wait until it
     goes up. The original game does all of it at once, in the click. */
  async function restart() {
    if (restarting.current) return;
    restarting.current = true;
    playActionSelect();
    if (FULL) { setCurtain("down"); await shown(); await wait(DOWN_MS); }
    gs.current = newGame({ duel: DUEL });
    setFloats([]);
    /* the menu can be open when the battle ends, since the enemy phase
       plays on behind it, and it would reopen over the new board */
    setPaused(false);
    const board = FULL && new Promise((r) => { boardReady.current = r; });
    setResetKey((k) => k + 1);
    if (FULL) { await board; await shown(); }
    gs.current.banner = { text: "Player Phase", side: "player", n: 0 };
    tick();
    restartAudio();
    setTrack(DEFAULT_MUSIC_TRACK);
    if (FULL) { setCurtain("up"); await wait(UP_MS); setCurtain(null); }
    restarting.current = false;
  }
  function dismissOnboarding() {
    playActionSelect();
    localStorage.setItem(ONBOARD_KEY, "1");
    setOnboarded(true);
  }
  /* the onboarding card's second button. The few lines it shows are the
     short version, this is the long one. Dismisses the card too, so the
     reader lands on the board once they close the manual. */
  /* dismisses without the select sound: openHelp's own HelpPage.wav is the
     cue for this button, and playing both would stack them. */
  function openFullGuide() {
    localStorage.setItem(ONBOARD_KEY, "1");
    setOnboarded(true);
    openHelp();
  }
  function toggleMusic() {
    setMusicOn((on) => { setMusicEnabled(!on); return !on; });
  }
  /* reads `cam` from the closure rather than inside the updater so the
     localStorage write is not a side effect of a function React may call
     twice in StrictMode */
  function toggleCinematics() {
    const on = !cam.cinematics;
    localStorage.setItem(CINEMATICS_KEY, on ? "1" : "0");
    setCam((c) => ({ ...c, cinematics: on }));
  }
  function toggleOutlines() {
    const on = !cam.outlines;
    localStorage.setItem(OUTLINES_KEY, on ? "1" : "0");
    setCam((c) => ({ ...c, outlines: on }));
  }
  function nextGraphics() {
    const name = GRAPHICS[(GRAPHICS.indexOf(cam.graphics) + 1) % GRAPHICS.length];
    localStorage.setItem(GRAPHICS_KEY, name);
    setCam((c) => ({ ...c, graphics: name }));
  }
  function toggleSpeed() {
    const on = !cam.speed;
    localStorage.setItem(SPEED_KEY, on ? "1" : "0");
    setCam((c) => ({ ...c, speed: on }));
  }
  async function optimize(again = false) {
    if (optimized !== "no") return;
    setTuned(0);
    setOptimized("busy");
    await shown();            // the press has to show before the work begins, for that leaves the page little time
    // for the size it will be played at
    const size = !began && fills() ? screenSize() : undefined;
    try { await apiRef.current.optimize(size, setTuned, again); } catch (e) { console.error(e); }
    setOptimized("done");
  }
  const fills = () => FULL && CAN_FILL && localStorage.getItem(FULLSCREEN_KEY) !== "0";
  function toggleFullscreen() {
    localStorage.setItem(FULLSCREEN_KEY, filled ? "0" : "1");
    fill(!filled);
  }
  /* the button on the title card and the switch in Options: whoever wants
     it once is taken to want it every time, until it is switched off */
  function setOptimizing(on) {
    localStorage.setItem(OPTIMIZE_KEY, on ? "1" : "0");
    setOptimizeOn(on);
    if (on) optimize(true);
  }
  function nextHudSize() {
    const i = (hudSize + 1) % HUD_SIZES.length;
    localStorage.setItem(HUD_SIZE_KEY, HUD_SIZES[i][0]);
    setHudSize(i);
  }
  function toggleTriangle() {
    localStorage.setItem(TRIANGLE_KEY, triangle ? "0" : "1");
    setTriangle(!triangle);
  }
  function changeMusicVol(v) {
    setMusicVol(v);
    setMusicVolume(v);
  }
  function changeSfxVol(v) {
    setSfxVol(v);
    setSfxVolume(v);
  }
  function chooseTrack(name) {
    setTrack(name);
    setMusicTrack(name);
  }
  /* g and tick are stable regardless of whether mountScene's effect has run
     yet, unlike apiRef.current, which this click predates (it's the very
     first interaction of the session, before any canvas tap has forced a
     re-render), so this can't route through the api object the way the
     in-game buttons do. */
  async function onBegin() {
    if (starting.current) return;
    starting.current = true;
    unlockAudio();
    if (fills()) await fill(true);
    if (FULL && optimizeOn) await optimize();
    g.banner = { text: "Player Phase", side: "player", n: g.banner.n + 1 };
    tick();
    setBegan(true);
    // the onboarding card is a full opaque overlay above the banner
    // (z-index 40 vs 25), so hold it off until the banner's actually cleared,
    // or it would cover the very first thing this fix was meant to show
    setTimeout(() => setBannerCleared(true), PHASE_BANNER_MS);
  }

  /* ------------------------------- UI layer ------------------------------ */

  const api = apiRef.current;
  const sel = g.sel;
  const selUnit = sel ? g.units.find((u) => u.id === sel.id) : null;
  const inspected = g.inspect ? g.units.find((u) => u.id === g.inspect) : null;
  const fc = g.forecast
    ? (() => {
        const a = g.units.find((u) => u.id === g.forecast.attackerId);
        const d = g.units.find((u) => u.id === g.forecast.targetId);
        if (!a || !d) return null;
        if (g.forecast.heal) return { a, d, heal: healAmount(a, d) };
        // `from` is the tile he will strike from, when he has yet to walk there
        return { a, d, f: forecastOf(g.forecast.from ? { ...a, ...g.forecast.from } : a, d) };
      })()
    : null;
  /* the unit panel's unit, while the map is the thing being looked at: not
     through a cut-in (the battle HUD has it), the forecast (which takes
     the panel's place), the menu or the end screen */
  const hudUnit = began && !paused && !g.cutIn && !fc && g.status === "playing" && inspected && inspected.hp > 0
    ? inspected : null;
  const foesLeft = g.units.filter((u) => u.team === "enemy" && u.hp > 0).length;
  const hint = hintFor(g);
  const nudge = g.tutorial && g.phase === "player" && g.status === "playing";
  /* the full window's HUD makes way for a fight, the menu and the end */
  const hudOff = !began || paused || !!g.cutIn || g.status !== "playing";

  return (
    /* installed as a PWA, index.html asks for viewport-fit=cover and a
       black-translucent status bar, which puts the page *under* the status
       bar and the home indicator rather than below them. Nothing was paying
       that back, so on an iPad the header row sat beneath the clock in both
       orientations. This is the plain 12px of the old p-3 plus whatever the
       device reserves on each edge, which is 0 on hardware without insets.
       Landscape needs the left and right values too: iPads inset those.
       In the full window the map runs under all of it, and it is the panels
       over the map that keep clear, see FIELD_HUD_CSS. */
    <div style={FULL ? {
      background: C.table, color: C.parch, fontFamily: SERIF, position: "fixed", inset: 0, overflow: "hidden",
    } : {
      background: C.table, color: C.parch, fontFamily: SERIF,
      overflowX: "hidden", minHeight: "100vh",
      paddingTop: "calc(env(safe-area-inset-top, 0px) + 12px)",
      paddingRight: "calc(env(safe-area-inset-right, 0px) + 12px)",
      paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 12px)",
      paddingLeft: "calc(env(safe-area-inset-left, 0px) + 12px)",
    }} className={"w-full ashfen" + (DUEL ? " inked" : "") + (FULL ? " full" : "")}>
      <style>{`
        /* height of the map viewport, shared by the canvas and every overlay
           sized to it. Phones and small tablets keep the old value so the
           cards below the map stay within a thumb's reach. From 1024px up
           the map grows with the window instead: 250px is the header, the
           hint line, the button row and the page padding, so the viewport
           takes whatever is left and the page still fits one screen. The
           62vw term is for a tall narrow window, an iPad held upright: a
           portrait map only wastes the height it gains. */
        .ashfen { --view-h: min(58vh, 430px); }
        @media (min-width: 1024px) {
          .ashfen { --view-h: clamp(430px, min(calc(100vh - 250px), 62vw), 880px); }
        }
        @keyframes bannerIn { 0%{transform:translateX(-40px) scale(0.94);opacity:0}
          100%{transform:translateX(0) scale(1);opacity:1} }
        @keyframes bannerOut { 0%{transform:translateX(0) scale(1);opacity:1}
          100%{transform:translateX(40px) scale(0.94);opacity:0} }
        @keyframes scrimIn { 0%{opacity:0} 100%{opacity:1} }
        @keyframes scrimOut { 0%{opacity:1} 100%{opacity:0} }
        @keyframes popIn { 0%{transform:scale(.9);opacity:0} 100%{transform:scale(1);opacity:1} }
        @keyframes hintPulse { 0%,100%{opacity:1} 50%{opacity:0.45} }
        ${MENU_CSS}
        ${UNIT_HUD_CSS}
        ${FORECAST_CSS}
        ${BATTLE_HUD_CSS}
        ${RULE_BTN_CSS}
        ${ACTION_MENU_CSS}
        ${FLOATER_CSS}
        ${LEVEL_UP_CSS}
        ${END_CSS}
        ${TITLE_CSS}
        ${ZOOM_CSS}
        ${FULL ? HUD_LAYER_CSS + TRIANGLE_CSS + FIELD_HUD_CSS + CURTAIN_CSS + VERSION_CSS + GOTHIC_CSS : ""}
      `}</style>

      {curtain && <Curtain way={curtain} />}

      <HudLayer on={FULL} scale={hud} above>
        {!began && <TitleCard onBegin={onBegin} onHelp={() => openHelp()} loading={loaded}
          optimize={FULL ? { state: optimized, at: tuned, always: optimizeOn && !asked, on: () => { wakeAudio(); playActionSelect(); setAsked(true); setOptimizing(true); } } : null} />}
        {help && <HelpOverlay startTab={help} onClose={closeHelp} full={FULL} />}
      </HudLayer>

      <div className="mx-auto" style={{ maxWidth: FULL ? "none" : "min(100%, 1440px)" }}>
        {!FULL && <div className="flex items-end justify-between flex-wrap gap-2 mb-2">
          <div>
            <div style={{ fontFamily: SERIF, fontSize: 10, letterSpacing: "0.22em", color: C.gold }}>
              ROUT THE ENEMY COMPANY
            </div>
            <div className="flex items-baseline gap-2">
              <div style={{ fontSize: 21 }}>{LEVEL_NAME}</div>
              <div style={{ fontFamily: SERIF, fontSize: 9, letterSpacing: "0.2em", color: C.rule }}>
                LEVEL
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2" style={{ fontFamily: SERIF, fontSize: 11 }}>
            <Pill k="Turn" v={String(g.turn)} />
            <Pill k="Phase" v={g.phase === "player" ? "Player" : "Enemy"}
              tone={g.phase === "player" ? C.blueLite : C.redLite} />
            <Pill k="Foes" v={String(foesLeft)} />
          </div>
        </div>}

        <div className="flex flex-col lg:flex-row gap-3 items-start">
          {/* ---- viewport with html overlays ---- */}
          <div className="relative" style={FULL ? { width: "100%", height: "var(--view-h)" } : { flex: "1 1 560px", minWidth: 280 }}>
            <div
              ref={mountRef}
              style={{
                width: "100%", height: "var(--view-h)", minHeight: 220,
                border: FULL ? "none" : "2px solid #2f3746", background: FULL ? C.table : "#9fc3d8", overflow: "hidden", touchAction: "none",
              }}
            />

            {/* hint line: always names the next action; HTML, never inside the
                render buffer. In the full window FieldHud has it */}
            {!FULL && <div style={{
              fontFamily: SERIF, fontSize: 12, letterSpacing: "0.04em", textAlign: "center",
              padding: "6px 4px", color: nudge ? C.gold : C.parchDim,
              animation: nudge ? "hintPulse 1.1s ease-in-out infinite" : "none",
            }}>
              {hint}
            </div>}

            <HudLayer on={FULL} scale={hud}>
              {FULL && <FieldHud g={g} hint={hint} nudge={nudge} off={hudOff} onDanger={api.toggleDanger} onAuto={api.toggleAuto} />}
              {FULL && triangle && (
                <WeaponTriangle eye={fc ? fc.a : hudUnit || selUnit} foe={fc ? fc.d : null} lord={g.units.find((u) => u.lord)} units={g.units}
                  open={triOpen} off={hudOff} onToggle={flipTriangle} onManual={() => openHelp("combat")} />
              )}

              {bannerCleared && !onboarded && (
                <OnboardingCard onDismiss={dismissOnboarding} onFullGuide={openFullGuide} />
              )}

              {/* damage and heal numbers, see Floaters.jsx */}
              <Floaters floats={floats} />

              <ActionMenu menuRef={menuRef} sel={sel} selUnit={selUnit} api={api} />

              {/* battle forecast, over the enemy it is about (scene.js places
                  it), and the battle HUD's starting box on Attack. See Forecast.jsx */}
              <Forecast fc={fc} boxRef={forecastRef} into={!!g.cutIn} walks={!!g.forecast?.from}
                onAttack={api.confirmAttack} onHeal={api.confirmHeal} onCancel={api.cancelForecast} />

              {/* battle HUD: sits along the bottom edge of the canvas for the
                  length of a cut-in. Above the damage numbers, below the
                  forecast and the level-up card, which can pop mid-exchange */}
              {g.cutIn && (
                <div className="absolute flex items-end justify-center"
                  style={{ top: 0, left: 0, right: 0, height: "var(--view-h)", paddingBottom: "calc(8px + var(--in-b, 0px))", zIndex: 20, pointerEvents: "none" }}>
                  <BattleHud cut={g.cutIn} units={g.units} />
                </div>
              )}

              {/* unit panel, top left, level with the Menu button, see UnitHud.jsx */}
              <UnitHud u={hudUnit} />

              {/* phase banner */}
              {g.banner.n >= 0 && (
                <PhaseBanner key={g.banner.n} side={g.banner.side} text={g.banner.text}
                  top="calc(var(--view-h) * 0.44)" full={FULL} />
              )}

              {/* level up, see LevelUp.jsx */}
              <LevelUp lv={g.levelUp} units={g.units} />

              {/* end screen, see EndScreen.jsx */}
              {g.status !== "playing" && <EndScreen g={g} onRestart={restart} />}

              {/* the menu, over the map: its button in the top-right corner and
                  the overlay itself at zIndex 50, above everything else on the
                  map and below the title card and the manual. See PauseMenu.jsx.
                  Gated on status==="playing" so it can't get stuck open (or
                  reachable) behind the end screen. */}
              {began && g.status === "playing" && !paused && <MenuButton on={openMenu} />}
              {/* zoom, bottom right. Not through a cut-in, which the director
                  frames on its own and the battle HUD spans; see ZoomButtons.jsx */}
              {began && g.status === "playing" && !paused && !g.cutIn && <ZoomButtons api={api} zoom={cam.zoom} />}
              {paused && g.status === "playing" && (
                <PauseMenu
                  onClosed={closeMenu} keysRef={menuKeys} helpOpen={!!help}
                  api={api} g={g} cam={cam} setCam={setCam} RES={RES}
                  onToggleCinematics={toggleCinematics}
                  onToggleOutlines={toggleOutlines}
                  full={FULL} triangle={triangle} onToggleTriangle={toggleTriangle}
                  hudSize={HUD_SIZES[hudSize][0]} hudScale={hud} onHudSize={nextHudSize}
                  canFill={CAN_FILL} filled={filled} onFullscreen={toggleFullscreen}
                  onGraphics={nextGraphics} onSpeed={toggleSpeed} optimizeOn={optimizeOn} optimizing={optimized === "busy"} onOptimize={() => setOptimizing(!optimizeOn)}
                  musicOn={musicOn} onToggleMusic={toggleMusic}
                  track={track} onSetTrack={chooseTrack}
                  onHelp={() => openHelp()}
                  musicVol={musicVol} onSetMusicVol={changeMusicVol}
                  sfxVol={sfxVol} onSetSfxVol={changeSfxVol}
                />
              )}
            </HudLayer>

            {/* the under-map row: the threat range, auto battle and the
                manual, each one tap from the board. End turn and the
                settings live in the menu. FieldHud has them in the full window */}
            {!FULL && <div className="mt-2">
              <div className="flex flex-wrap gap-2">
                {/* wide enough for either label, so Help holds still on a toggle */}
                <RuleBtn on={api.toggleDanger} active={g.danger} style={{ minWidth: 142 }}>
                  {g.danger ? "Hide threat" : "Show threat"}
                </RuleBtn>
                {/* the same toggle as the menu's Auto battle; see runAuto in scene.js */}
                <RuleBtn on={api.toggleAuto} active={g.auto} style={{ minWidth: 142 }}>
                  {g.auto ? "Stop auto" : "Auto battle"}
                </RuleBtn>
                <RuleBtn on={() => openHelp()}>Help</RuleBtn>
              </div>
            </div>}
          </div>

          {/* ---- side panels ---- in the full window the orders are in the
              manual, the triangle is on the map and the log is in the menu */}
          {!FULL && <div className="flex flex-col gap-3" style={{ flex: "0 0 268px", width: "100%", maxWidth: 300 }}>
            <Card>
              <Eyebrow>Orders</Eyebrow>
              <p style={{ color: C.inkSoft, fontSize: 13, margin: "4px 0 0" }}>
                Tap a unit to see its movement in blue and its reach in red. Tap a tile to
                move, then pick an action. Zoom with the buttons at the map&rsquo;s bottom
                right, or scroll, then drag to look around.
              </p>
              <div className="mt-2">
                <Btn light on={() => openHelp()}>New here? Read the manual</Btn>
              </div>
            </Card>

            <Card>
              <Eyebrow>Weapon triangle</Eyebrow>
              <div style={{ fontFamily: SERIF, fontSize: 12, color: C.ink, lineHeight: 1.8 }}>
                <div>Sword &rarr; beats &rarr; Axe</div>
                <div>Axe &rarr; beats &rarr; Lance</div>
                <div>Lance &rarr; beats &rarr; Sword</div>
                <div style={{ color: C.inkSoft, marginTop: 4 }}>
                  Advantage gives +1 damage and +15 hit. Tomes hit Res and ignore terrain cover.
                </div>
                <button onClick={() => openHelp("combat")} style={{
                  fontFamily: SERIF, fontSize: 10, letterSpacing: "0.1em", marginTop: 6, padding: 0,
                  background: "transparent", color: C.inkSoft, border: "none",
                  borderBottom: "1px solid " + C.rule, cursor: "pointer",
                }}>HOW COMBAT WORKS &rarr;</button>
              </div>
            </Card>

            <Card>
              <Eyebrow>Field log</Eyebrow>
              <div style={{ fontFamily: SERIF, fontSize: 11, color: C.inkSoft, maxHeight: 110, overflowY: "auto" }}>
                {g.log.map((l, i) => (
                  <div key={i} style={{ padding: "2px 0", borderBottom: "1px dotted " + C.rule }}>{l}</div>
                ))}
              </div>
            </Card>
          </div>}
        </div>
      </div>
    </div>
  );
}
