# Tactical RPG

A turn-based grid tactics game in the Fire Emblem tradition, built with React,
Three.js and Vite. Two companies of soldiers take turns moving across a tile
grid and fighting. Every attack is previewed before it is committed, terrain
changes the odds, and a fallen unit stays dead for the rest of the battle.

The title is a placeholder. The game currently ships with one level, **Ashfen
Pass**, and more are planned.

## Running it

```sh
cd ashfen
npm install
npm run dev      # dev server with hot reload
npm run build    # production build into ashfen/dist
npm run preview  # serve that build
npm test         # vitest, covering the combat and turn rules
npm run lint     # oxlint
```

## How to play

The game explains itself. The title card has a **How to play** button, the
button row under the map has **Help**, and the pause menu has **Field manual**.
Pressing `?` or `H` opens the same manual anywhere in the app, and `Esc` closes
it. It has five tabs:

| Tab | Covers |
| --- | --- |
| Basics | Win and loss conditions, the phase structure, a step-by-step first turn |
| Controls | Every tap, drag and button, including the click-to-engage shortcut |
| Combat | Reading a forecast, counterattacks, doubling, the weapon triangle, EXP |
| Terrain | Movement cost, Def and Avoid, and a table of every tile in the level |
| Glossary | Every abbreviation the HUD shows, from Mt and Avo to Rout and Phase |

The weapon and terrain tables in the manual are generated from the same modules
the rules run on, so they cannot drift out of date.

### The short version

Defeat every enemy unit to win. You lose if Kaelen, your Lord, is killed or your
whole company falls. Each turn you move and act with every one of your six
units, then end the turn and watch the enemy do the same. Tap a unit to see its
movement range in blue and its attack reach in red, tap a tile to move there,
then pick an action. Sword beats axe, axe beats lance, lance beats sword.

## Layout

```
ashfen/
  src/core/    rules: map, weapons, pathfinding, combat math, enemy AI, turn flow
  src/view/    three.js: scene, meshes, shaders, audio
  src/ui/      react overlay: HUD, action menu, forecast, field manual
  public/      icons and audio
ashfen-pass.jsx  the original single-file prototype, kept for reference
```

`src/core` imports nothing from Three.js. The rules are testable on their own
and the renderer is replaceable. `src/core/game.js` turns a decision into a new
state plus a list of events, and `src/view/scene.js` plays those events back
against the live scene. Tests live beside the modules they cover, in
`src/core/*.test.js`.

## The remake

`/remake.html` is an alternate version of the game in a dark fantasy style, one
battle scene so far. It reuses `src/core` and changes nothing in the original.
See `ashfen/src/remake/README.md`.

### The test battle

`/?duel` plays the real game, on the real map, with everyone who has been
made for it, in the remake's style: a painted map under the moon, with the ruined keep from the first duel on its ridge, the ruined city and the burning mountain
beyond it, and chibi units. Whoever attacks walks up to the other. While he
walks the camera falls to the two of them, the land spreads out to its real size
and they grow to their real proportions for the blows. Whoever else stands behind
them is still there, at the back of the picture. Nessa and the Sniper shoot from where they
stand, and the camera goes over to the other one with the arrow. Once the camera is back over
the map, whoever was beaten falls to ash where he lies and is gone.

```sh
cd ashfen
npm run dev     # then open http://localhost:5173/?duel
```

It has a Graphics setting in the menu's Options (Auto, High, Medium or Low). Auto
is always one of those three: High on a computer, Medium on a phone, and a lower
one only where the drawing is what is slow and the lower level gives at least a
quarter more frames. "Optimize first", on the title card and in Options, finds
that out before the battle by drawing a fight at each level out of sight; see
`rehearse()` in `src/view/inked/look.js` and `finish.js`.

Begin opens it fullscreen where the browser allows that. The Fullscreen switch in
Options turns that off, and the choice is remembered; see `src/ui/fullscreen.js`.

The drawing of it is in `ashfen/src/view/inked`, which `src/view/scene.js` uses
in place of its own meshes, camera moves and post pass. `look.js` lists what each
file there does. Without `?duel` none of it loads and the full roster plays as
before.

### The version number

The title card and the menu of `/?duel` show which version this is, such as 2.36.
Version 1 is the original game and version 2 the remake. The number after the point
counts the updates in it, so 2.9 is followed by 2.10. An update is a pull request
merged into the remake.

Nobody has to raise it. `ashfen/version.js` counts the merges in the git history
whenever the game is built or started. Work that is not merged yet has the number it
would get next, with "preview" after it.

## Renaming the game

`GAME_TITLE` in `ashfen/src/ui/meta.js` feeds the title card and the manual.
Three copies sit outside the bundle and need editing by hand:

- `ashfen/index.html`: the `<title>` tag and `apple-mobile-web-app-title`
- `ashfen/vite.config.js`: `name` and `short_name` in the PWA manifest
- `ashfen/package.json`: the `name` field

The level name is separate, in `LEVEL_NAME` in `ashfen/src/core/map.js`, next to
the map it belongs to. A second level goes there as a second map and name.
