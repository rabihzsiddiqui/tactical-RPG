import { wep } from "../core/combat.js";
import { K } from "../core/util.js";

/* whether the unit that is picked could walk up to somebody and act on them this turn, for tapping them does both at once */
function inReach({ units, sel }) {
  const u = units.find((z) => z.id === sel.id), heals = !!wep(u).staff;
  const some = units.some((o) => o.hp > 0 && o.id !== u.id && sel.atk.has(K(o.x, o.y)) && (heals ? o.team === u.team && o.hp < o.maxHp : o.team !== u.team));
  return some && (heals ? "an ally to heal" : "an enemy to attack");
}

/* one line of text that always names the next action, driven by game
   state. Never returns empty. See PROJECT_PLAN.md's P1 section for the
   state-to-text mapping this implements. */
export function hintFor(g) {
  if (g.status !== "playing") {
    return g.status === "win"
      ? "Victory. Press Restart to play again."
      : "Defeat. Press Restart to try again.";
  }
  if (g.phase === "enemy") return "Enemy phase.";
  if (g.auto) return "Auto battle is playing your turn.";
  if (g.forecast) {
    return g.forecast.heal ? "Heal to commit, or Back to reconsider." : "Attack to commit, or Back to reconsider.";
  }
  if (g.sel) {
    if (g.sel.mode === "target") return "Tap a red enemy to see the forecast.";
    if (g.sel.mode === "targetHeal") return "Tap a green ally to see the heal.";
    if (g.sel.mode === "going") return "On the way.";
    if (g.sel.mode === "action") return "Choose an action.";
    const who = inReach(g);
    return who ? `Tap blue to move, or ${who}.` : "Tap blue to move.";
  }
  const allActed = g.units
    .filter((u) => u.team === "player" && u.hp > 0)
    .every((u) => u.acted);
  return allActed ? "Press End Turn." : "Tap one of your blue units.";
}
