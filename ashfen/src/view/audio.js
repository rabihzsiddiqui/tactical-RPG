/* SECTION: audio engine: score playback, combat/UI SFX, and phase stingers.
   Lives in view/, not core/: it's presentation, same as scene.js's
   walkPath/lunge/flash. core/game.js never imports this.

   Music: three selectable tracks (MUSIC_TRACKS), cycled from the pause
   menu, raven first and by default. raven.mp3 plays 0:00-3:15 once, then
   loops 0:09-3:15. The file is cut to end at 3:15 exactly, so it decodes
   no more than it plays. prelude.mp3 plays start-to-finish once (0:00-4:51), then loops the
   2:39-4:51 section forever. That is native AudioBufferSourceNode behavior:
   loop=true with loopStart/loopEnd only kicks in once playback first
   reaches loopEnd, so a start offset before loopStart plays through as an
   intro exactly once. conquest.mp3 has no intro: loopStart 0/loopEnd 122
   means the whole 0:00-2:02 clip repeats from the first frame, via the
   same mechanism. Needs Web Audio (not <audio loop>) because <audio>'s
   loop points aren't sample-accurate and would click at the seam. Music
   stops outright on the "end" event (win or lose; see stopMusic and
   scene.js's playEvents) and restartAudio puts it back at the exact state
   unlockAudio starts it in (track forced back to the default, music and
   stinger together, the music fading in), so a restarted run sounds like a
   fresh one.

   SFX: unit selection plays a sourced stinger (unit.wav), not the earlier
   synthesized "sheath" sound (filtered noise "shing" + inharmonic metallic
   partials) it replaced. select.wav plays on every player-committed
   choice: picking a move-destination tile (commitMove) or clicking an
   enemy/ally directly to skip past it (the engageAttack/engageHeal
   click-to-engage bypass), picking an action-menu entry (Attack/Heal/
   Vulnerary/Wait), picking the target after Attack or Heal, confirming an
   attack from the forecast, and End Turn.
   Backing out of the action menu or the forecast (both routed through
   scene.js's backToMove) plays back.wav instead. Phase banners use their
   own sourced stingers, one per banner text (playerphase/enemyphase.wav;
   a Defeat banner has no stinger of its own; the loss itself is voiced by
   defeat.wav off the "end" event, below).
   Victory/Defeat no longer get a banner event at all (see game.js's
   checkEnd), so their sound plays from the "end" event instead (see
   scene.js's playEvents). The field manual has its own pair: HelpPage.wav
   when the overlay opens (App.jsx's openHelp, the single funnel every
   entry point goes through) and Help.wav for the smaller moves inside it,
   switching tabs and closing. ThreatCheck.wav plays on the Show/Hide threat
   toggle, fired from scene.js's toggleDanger so both buttons that reach it
   sound the same. Opening the manual from the title card is
   silent, since that click comes before unlockAudio and playSfx no-ops
   until the context exists. The rest of the combat SFX (crit/miss/no-damage/
   death/final-hit/level-up/heal, plus four interchangeable plain-attack-hit
   takes) are all sourced assets in public/audio/, decoded once and cached
   in sfxBuffers. The remake has its own for every weapon instead, in
   public/audio/weapons/ (WEAPONS, playSwing, playBlow).

   Levels: music and SFX run through two gain buses, and the pause menu's
   sliders move them (setMusicVolume/setSfxVolume). The music on/off toggle
   is separate and stops the source outright, so muting is not the same as
   dragging the music slider to zero. Neither the levels nor the toggle are
   persisted between sessions yet. */

import { clamp } from "../core/util.js";

const MUSIC_TRACKS = {
  raven: { url: "/audio/raven.mp3", loopStart: 9, loopEnd: 195 }, // 0:09-3:15
  prelude: { url: "/audio/prelude.mp3", loopStart: 159, loopEnd: 291 }, // 2:39-4:51
  conquest: { url: "/audio/conquest.mp3", loopStart: 0, loopEnd: 122 }, // 0:00-2:02
};
// the pause menu's Track option cycles these in order. The key doubles as
// its label there, uppercased by the menu's own styling.
export const MUSIC_TRACK_NAMES = Object.keys(MUSIC_TRACKS);
// the track a fresh session and every restart begin on
export let DEFAULT_MUSIC_TRACK = "raven";

/* the remake (/?duel and /remake.html) has Rabih's remix in conquest's place
   and begins on it. Each calls this once as it loads, before anything reads
   the default. The original game never does, so it keeps its own conquest
   and starts on raven.
   The remix plays 0:00-2:53 once, then loops 0:21-2:53: 76 bars at 120 beats
   a minute, from a chord back to the same chord in the same phrase. The last
   0.17s before the loop's end is faded into what comes before its start, so
   the seam is in the file, and these two times have to move with it. It has a
   file name of its own because the service worker keeps an .mp3 for good. */
export function setRemakeMusic() {
  MUSIC_TRACKS.conquest = { url: "/audio/conquest-remix.mp3", loopStart: 21.02, loopEnd: 173.008 };
  DEFAULT_MUSIC_TRACK = musicTrack = "conquest";
}
// seconds the music takes to rise from silence when a run starts, so raven's
// first hit (about 0.45s in) doesn't land at full level on the Begin click
const MUSIC_FADE_IN_S = 2;
/* where the pause menu's two sliders start. They are the defaults, not the
   current level: musicVolume/sfxVolume below hold that, and the sliders
   move them. Music went down to 0.3 for raven's loud opening and back to
   0.5 once the fade-in (MUSIC_FADE_IN_S) took the edge off it. */
export const DEFAULT_MUSIC_VOLUME = 0.5;
export const DEFAULT_SFX_VOLUME = 0.7;

const SFX_FILES = {
  critHit: "/audio/Critical Hit 1.wav",
  noDamage: "/audio/No Damage.wav",
  nextTurn: "/audio/Next Turn.wav",
  miss: "/audio/Attack Miss 1.wav",
  death: "/audio/Death.wav",
  finalHit: "/audio/Final Hit.wav",
  levelUp: "/audio/Level Up.wav",
  attackHit1: "/audio/Attack Hit 1.wav",
  attackHit2: "/audio/Attack Hit 2.wav",
  attackHit3: "/audio/Attack Hit 3.wav",
  attackHit4: "/audio/Attack Hit 4.wav",
  heal: "/audio/Heal.wav",
  playerPhase: "/audio/playerphase.wav",
  enemyPhase: "/audio/enemyphase.wav",
  victory: "/audio/victory.wav",
  unitSelect: "/audio/unit.wav",
  actionSelect: "/audio/select.wav",
  back: "/audio/back.wav",
  helpOpen: "/audio/HelpPage.wav",
  help: "/audio/Help.wav",
  threatCheck: "/audio/ThreatCheck.wav",
  menu: "/audio/Menu.wav",
  drag: "/audio/Drag.wav",
  zoomIn: "/audio/zoomin.wav",
  defeat: "/audio/defeat.wav",
};

/* the close-up on the face before a critical, which only the inked style
   has (/?duel and /remake.html), so the original game never fetches these.
   The buildup and the bolt are a file each, so that both go off with the
   picture even if it runs late, and because the time from the bolt to the
   blow is another for everyone. That blow is the weapon's own, see WEAPONS.
   They are mixed from recordings, see CREDITS.md in public/remake, and the
   bolt is cut to its three flares in closeUp() in inked/moves.js. */
const CRIT_FILES = {
  critCharge: "/audio/Crit Charge.wav",
  critLightning: "/audio/Crit Lightning.wav",
};

/* what every weapon sounds like, by its type in core/data.js. The inked style
   has these, and the original game keeps the hits above. Cut from film
   recordings, see the same CREDITS.md, and lossless, for an mp3 would begin
   a little late. hit: an ordinary blow, kill: one that fells whoever it was
   meant for, block: one that does no damage. swing: the weapon on its way,
   sweep: the same before a critical. Where a name ends in a number there are
   three of them, and take() picks one. Those that begin with bare are for
   whoever wears no plate: there the blade goes through cloth and leather, and
   no steel answers it. Fire is the same on everyone. */
const BLOWS = ["hit-1", "hit-2", "hit-3", "kill", "critical", "block"];
const BARE = ["bare-hit-1", "bare-hit-2", "bare-hit-3", "bare-kill", "bare-critical"];
const SWUNG = ["swing-1", "swing-2", "swing-3", "sweep", ...BLOWS, ...BARE];
const WEAPONS = {
  sword: SWUNG,
  lance: SWUNG,
  axe: SWUNG,
  bow: ["draw", "loose-1", "loose-2", "loose-3", "miss", ...BLOWS, ...BARE],
  anima: ["wake", "throw", "miss", ...BLOWS],
};
const PAST = ["miss-1", "miss-2", "miss-3"]; // a sword, a lance or an axe that goes by

// four interchangeable takes for a plain (non-crit) landed hit, picked at
// random each strike so normal attacks don't sound identical every time.
const ATTACK_HIT_NAMES = ["attackHit1", "attackHit2", "attackHit3", "attackHit4"];

let ctx = null;
let musicGain = null;
let sfxGain = null;
const sfxBuffers = {};
let sfxReady = null;
let critReady = null;
let weaponsReady = null;
const musicBuffers = {}; // keyed by MUSIC_TRACKS name, each a decode promise
let musicSource = null; // the currently-playing BufferSourceNode, if any
let musicTrack = DEFAULT_MUSIC_TRACK;
let musicVolume = DEFAULT_MUSIC_VOLUME;
let sfxVolume = DEFAULT_SFX_VOLUME;
let musicEnabled = true;
let musicStarted = false; // true once unlockAudio has started the first track
/* sits between the music source and musicGain. Only the fade-in moves it,
   so a fade never fights the slider, which moves musicGain. */
let musicFade = null;
// and between that and musicGain, for making way for a critical, see hush()
let musicHush = null;

function getContext() {
  if (!ctx) {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    musicGain = ctx.createGain();
    musicGain.gain.value = musicVolume;
    musicGain.connect(ctx.destination);
    musicFade = ctx.createGain();
    musicHush = ctx.createGain();
    musicFade.connect(musicHush).connect(musicGain);
    sfxGain = ctx.createGain();
    sfxGain.gain.value = sfxVolume;
    sfxGain.connect(ctx.destination);
  }
  return ctx;
}

const decodeAll = (c, files) => Promise.all(
  Object.entries(files).map(async ([name, url]) => {
    /* per-file catch on purpose. These share one Promise.all, so without
       it a single missing or undecodable asset rejects the lot: every
       SFX goes quiet and unlockAudio never reaches its music start,
       because it awaits this before playing anything. Swallowing the
       failure costs one sound instead of all of them, and playSfx
       already no-ops on a buffer that is not there. */
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status + " for " + url);
      const bytes = await res.arrayBuffer();
      sfxBuffers[name] = await c.decodeAudioData(bytes);
    } catch (err) {
      console.warn("sfx failed to load:", name, err);
    }
  })
);

const loadSfx = (c) => (sfxReady ??= decodeAll(c, SFX_FILES));
export const preloadCritical = () => (critReady ??= decodeAll(getContext(), CRIT_FILES));
// types: those of WEAPONS that are going to be used
export function preloadWeapons(types = Object.keys(WEAPONS)) {
  const file = (name) => [name, `/audio/weapons/${name}.flac`];
  return (weaponsReady ??= decodeAll(getContext(), Object.fromEntries([...PAST, ...types.flatMap((t) => WEAPONS[t].map((n) => `${t}-${n}`))].map(file))));
}

// gain defaults to 1 (the shared sfxGain level); pass a multiplier to trim
// one sound's volume without touching every other SFX on the same bus. rate
// is how fast it is played. What comes back is that trim, for a sound that is
// turned down while it plays.
function playSfx(name, gain = 1, rate = 1) {
  const buf = sfxBuffers[name];
  if (!ctx || !buf) return null; // not unlocked, or still decoding: skip rather than queue
  const src = ctx.createBufferSource(), trim = ctx.createGain();
  src.buffer = buf;
  src.playbackRate.value = rate;
  trim.gain.value = gain;
  src.connect(trim).connect(sfxGain);
  src.start(0);
  return trim;
}

export const playCritHit = () => playSfx("critHit");
export const playNoDamage = () => playSfx("noDamage");
export const playNextTurn = () => playSfx("nextTurn");
export const playMiss = () => playSfx("miss");
export const playDeath = () => playSfx("death");
export const playFinalHit = () => playSfx("finalHit");
export const playLevelUp = () => playSfx("levelUp");
export const playHeal = () => playSfx("heal");
export const playAttackHit = () =>
  playSfx(ATTACK_HIT_NAMES[Math.floor(Math.random() * ATTACK_HIT_NAMES.length)]);
export const playPlayerPhase = () => playSfx("playerPhase");
export const playEnemyPhase = () => playSfx("enemyPhase");
// victory.wav is recorded about 10 dB hotter than the other stingers. This
// brings it down to the loudness of the Player Phase one.
export const playVictory = () => playSfx("victory", 0.3);
export const playUnitSelect = () => playSfx("unitSelect");
export const playActionSelect = () => playSfx("actionSelect");
export const playBack = () => playSfx("back");
export const playHelpOpen = () => playSfx("helpOpen");
export const playHelp = () => playSfx("help");
export const playThreatCheck = () => playSfx("threatCheck");
export const playMenu = () => playSfx("menu");
export const playDrag = () => playSfx("drag");
export const playZoomIn = () => playSfx("zoomIn");
export const playDefeat = () => playSfx("defeat");
/* the buildup to that strike, which falls `lead` seconds from now. The file
   ends on it, so this starts as far in as it has to. A fight that sees a
   critical coming can start it before the close-up does: the close-up asks
   for it again, and that does nothing while it is still building. */
let chargedAt = 0;
export function playCritCharge(lead) {
  const buf = sfxBuffers.critCharge;
  if (!ctx || !buf || ctx.currentTime < chargedAt) return;
  chargedAt = ctx.currentTime + lead;
  const src = ctx.createBufferSource(), swell = ctx.createGain();
  src.buffer = buf;
  swell.gain.setValueAtTime(0, ctx.currentTime);
  swell.gain.linearRampToValueAtTime(1, ctx.currentTime + 0.05);
  src.connect(swell).connect(sfxGain);
  src.start(ctx.currentTime + Math.max(0, lead - buf.duration), Math.max(0, buf.duration - lead));
  hush(HUSHED, 0, 0.12);
  hush(1, lead + 2.5, 0.5, true);      // should the blow never come
}
/* the bolt and the blow both ring on for a second or two. Whichever comes
   next, what is left of the one before makes way for it: of the bolt when the
   weapon comes and then when it lands, and of that when a second critical
   follows on it. */
let ringing = null;
const yields = (level, slow) => ringing?.gain.setTargetAtTime(level, ctx.currentTime, slow);
function ring(name, gain, rate) {
  yields(0.2, 0.02);
  ringing = playSfx(name, gain, rate);
}
export const playCritLightning = () => ring("critLightning", 0.8);

/* one of the three takes of a sound, and never the same one twice running.
   No two are at quite the same pitch either */
const taken = {};
const take = (name) => `${name}-${(taken[name] = ((taken[name] ?? 0) + 1 + Math.floor(Math.random() * 2)) % 3) + 1}`;
const about = () => 0.97 + Math.random() * 0.06;

/* the weapon on its way, for a blow that lands `due` seconds from now. In the
   file that is LANDS seconds after it begins, so it starts later than this, or
   further in. */
const LANDS = { swing: 0.13, sweep: 0.16 };
export function playSwing(type, due, crit = false) {
  const kind = crit ? "sweep" : "swing", buf = sfxBuffers[crit ? `${type}-sweep` : take(`${type}-swing`)];
  if (!ctx || !buf) return;
  const src = ctx.createBufferSource(), wait = due - LANDS[kind];
  src.buffer = buf;
  src.connect(sfxGain);
  src.start(ctx.currentTime + Math.max(0, wait), Math.max(0, -wait));
  if (crit) yields(0.4, 0.06);
}
/* the blow itself, on the frame it lands, or goes by. A critical is the
   hardest thing in all of it, whether or not it kills, and the music comes back
   once it has been heard. bare: whoever is struck wears no plate. Until the
   weapons are there the game's own hits stand in for them. */
export function playBlow(type, { hit, dmg, crit, dead, bare }) {
  const on = bare && sfxBuffers[`${type}-bare-hit-1`] ? `${type}-bare` : type;
  const known = sfxBuffers[`${type}-hit-1`];
  if (type === "anima") aloft.shift()?.gain.setTargetAtTime(0, ctx.currentTime, hit ? 0.02 : 0.12);
  if (!hit) return known ? playSfx(sfxBuffers[`${type}-miss`] ? `${type}-miss` : take("miss"), 1, about()) : playMiss();
  if (crit) {
    if (sfxBuffers[`${on}-critical`]) ring(`${on}-critical`); else playCritHit();
    return hush(1, 0.5, 0.6);
  }
  if (!known) return dead ? playFinalHit() : dmg === 0 ? playNoDamage() : playAttackHit();
  return playSfx(dead ? `${on}-kill` : dmg === 0 ? `${type}-block` : take(`${on}-hit`), 1, about());
}
/* the music drops back while a critical builds up, to HUSHED of its level.
   Seconds from now, how slowly, and whether it is to follow on what has been
   asked for already or to take its place. */
const HUSHED = 0.35;
function hush(level, wait, slow, then = false) {
  const { gain } = musicHush, now = ctx.currentTime;
  if (!then) {
    const at = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(at, now);
  }
  gain.setTargetAtTime(level, now + wait, slow);
}
/* what a bow and a flame do before they strike: the string is drawn and let
   go, the fire wakes and is thrown. Before a critical all of it is louder. A
   flame roars on through the air until its blow takes that away, and there may
   be two of them on their way at once. */
export const playBowDraw = () => playSfx("bow-draw", 1, about());
export function playBowLoose(crit = false) {
  if (crit) yields(0.4, 0.06);
  playSfx(take("bow-loose"), crit ? 1.6 : 1, about());
}
const aloft = [];
export const playFlameWake = () => playSfx("anima-wake", 1, about());
export function playFlameThrown(crit = false) {
  if (crit) yields(0.4, 0.06);
  aloft.push(playSfx("anima-throw", crit ? 1.6 : 1, about()));
}

/* the pause menu's volume sliders, both taking 0 to 1. Safe to call before
   the audio context exists: the level is remembered here and getContext
   applies it when it builds the two buses. Dragging a slider fires these
   on every pointer move, so the change is ramped over ~15ms instead of
   assigned outright, which would step the gain and click. */
function rampGain(node, v) {
  if (node) node.gain.setTargetAtTime(v, ctx.currentTime, 0.015);
}
export function setMusicVolume(v) {
  musicVolume = clamp(v, 0, 1);
  rampGain(musicGain, musicVolume);
}
export function setSfxVolume(v) {
  sfxVolume = clamp(v, 0, 1);
  rampGain(sfxGain, sfxVolume);
}

/* caches the promise, not the decoded buffer, so a Begin click landing
   while preloadAudio's decode is still running waits on that decode
   instead of starting a second one. A failed load is dropped from the
   cache so the next play can retry it. */
function loadMusicBuffer(c, name) {
  if (!musicBuffers[name]) {
    musicBuffers[name] = fetch(MUSIC_TRACKS[name].url)
      .then((res) => res.arrayBuffer())
      .then((bytes) => c.decodeAudioData(bytes))
      .catch((err) => { delete musicBuffers[name]; throw err; });
  }
  return musicBuffers[name];
}

function stopMusicSource() {
  if (musicSource) {
    try { musicSource.stop(); } catch { /* already stopped */ }
    musicSource = null;
  }
}

/* (re)starts playback of the current track from its own beginning. Safe to
   call whenever the selected track or the on/off toggle changes, since it
   always tears down whatever was playing first, so there's never two tracks
   overlapping. No-ops if music is toggled off; the pause menu's "on" click
   calls this again to actually start it. musicPlayToken guards against two
   overlapping calls (e.g. a quick track switch before the first track's
   fetch/decode resolves) racing to decide which one actually starts.
   fadeIn is in seconds; 0 starts at full level, which is what a track
   switch or the music toggle wants. */
let musicPlayToken = 0;
async function playCurrentTrack(fadeIn = 0) {
  if (!musicEnabled) return;
  const token = ++musicPlayToken;
  const c = getContext();
  const track = musicTrack;
  const buf = await loadMusicBuffer(c, track);
  if (token !== musicPlayToken || !musicEnabled) return;
  stopMusicSource();
  const { loopStart, loopEnd } = MUSIC_TRACKS[track];
  const src = c.createBufferSource();
  src.buffer = buf;
  src.loop = true;
  src.loopStart = loopStart;
  src.loopEnd = loopEnd;
  src.connect(musicFade);
  const now = c.currentTime;
  musicFade.gain.cancelScheduledValues(now);
  musicFade.gain.setValueAtTime(fadeIn > 0 ? 0 : 1, now);
  if (fadeIn > 0) musicFade.gain.linearRampToValueAtTime(1, now + fadeIn);
  src.start(now, 0);
  musicSource = src;
}

/* pause menu calls, safe before unlockAudio's first start has fired:
   they just record the preference, and playCurrentTrack (invoked from
   that start) reads musicEnabled/musicTrack when it runs. */
export function setMusicEnabled(on) {
  musicEnabled = on;
  if (!musicStarted) return;
  if (on) playCurrentTrack();
  else { musicPlayToken++; stopMusicSource(); }
}

export function setMusicTrack(name) {
  if (!MUSIC_TRACKS[name] || name === musicTrack) return;
  musicTrack = name;
  if (musicStarted && musicEnabled) playCurrentTrack();
}

/* called on the win/lose "end" event (see scene.js's playEvents). Stops
   playback outright without touching musicEnabled, so a still-muted
   preference isn't silently flipped back on by this. */
export function stopMusic() {
  musicPlayToken++;
  stopMusicSource();
}

/* called once while the title card is up (App.jsx), so the default track
   and the SFX are fetched and decoded before Begin is pressed. Decoding
   needs a context, and a context made outside a user gesture starts
   suspended, which is fine: nothing plays until unlockAudio resumes it.
   Without this, the music's start would wait on decoding a multi-minute
   mp3 after the click. */
export function preloadAudio() {
  const c = getContext();
  loadSfx(c);
  loadMusicBuffer(c, musicTrack).catch(() => {});
}

/* a press on the title card that is not Begin, but has to be heard all the
   same: until the context has been resumed inside a gesture nothing is, and
   it used to be Begin alone that did it. The music waits for Begin as ever. */
export function wakeAudio() {
  const c = getContext();
  loadSfx(c);
  c.resume().catch(() => {});
}

/* browsers won't run audio before a user gesture, so this is called from
   the title card's Begin button (App.jsx), so this always runs inside a
   real user gesture (see wakeAudio for the other button there). That
   same click also sets the first "Player Phase" banner, so the stinger
   here is timed to land right as it appears (sfxReady is awaited first
   since decoding is async, but these are small local files so the wait is
   negligible). Music starts on the click too, not after the banner, and
   fades in over MUSIC_FADE_IN_S so the sting sits on top of it. It no
   longer waits on the SFX, so a slow SFX decode can't hold it back. */
export function unlockAudio() {
  const c = getContext();
  const ready = loadSfx(c);
  c.resume().then(async () => {
    musicStarted = true;
    playCurrentTrack(MUSIC_FADE_IN_S);
    await ready;
    playPlayerPhase();
  }).catch(() => {});
}

/* Restart's audio counterpart. App.jsx calls this alongside remaking the
   game state. The audio context is already unlocked and sfx already
   loaded by the time Restart is reachable (it only appears once the game
   has ended), so this skips straight to unlockAudio's tail: force the
   track back to the default (the actual "beginning", regardless of whatever
   was selected mid-run) and replay the same faded music and stinger as
   the very first game start. musicEnabled is left as the player set
   it, since restarting the run isn't the same as un-muting it. */
export function restartAudio() {
  musicTrack = DEFAULT_MUSIC_TRACK;
  musicStarted = true;
  playCurrentTrack(MUSIC_FADE_IN_S);
  playPlayerPhase();
}
