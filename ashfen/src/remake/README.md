# The remake

One battle, Kaelen against Garrick, drawn in a dark fantasy style: inked figures
over a painted backdrop, moonlight behind and candlelight in front.

It is a second page beside the game. `src/core` is used exactly as it stands, so
the odds, damage and order of blows are the real ones. The game imports from this
folder in one place only: the test battle at `/?duel` borrows the fighters,
see `src/view/inked`.

```sh
cd ashfen
npm install
npm run dev     # then open http://localhost:5173/remake.html
```

Add `?quality=low` for a slow machine. The scene also lowers its own resolution
if it cannot keep up.

## Where things are

| File | Does |
| --- | --- |
| `main.jsx`, `remake.css` | the page: title, HUD, victory and defeat |
| `duel.js` | turns the events from `src/core/game.js` into swordplay, and picks the camera shots |
| `track.js` | a smooth line through a few set moments, for moves posed by hand, such as the dash back |
| `stage.js` | renderer, lights, camera, frame loop, HUD portraits |
| `paint.js` | the passes that make it look painted: ink outlines on everything but loose hair, brush filter, bloom, colour |
| `ink.js` | the material every figure wears |
| `fighter.js` | a character: body, face, hair, armour, cloth, animation. `WARDROBE` is where a new one goes |
| `armour.js` | plate, helm, sword and axe, built from code and moulded to the body |
| `bram.js` | Bram: his face, beard and cropped hair, his plate, lance, shield and helmet. He fights in the test battle only |
| `nessa.js` | Nessa: her face, scarf, hood and mantle, her tunic and jerkin, bow, quiver and arm guard. So far she is on her reference sheet only |
| `mercenary.js` | the Mercenary: his face with the cut on it, close beard and combed back hair, his coat, shoulder plates and longsword. He fights in the test battle only |
| `rough.js` | what the axe fighters share: bare arms muscle by muscle, sleeveless tunic, belts, boots, beards, long hair, pelts and an axe |
| `doran.js` | Doran: his face and red beard, tied back hair, shoulder guards, bracers, the hide about his hips and his axe. He fights in the test battle only |
| `brigands.js` | the two Brigands, `brigand` heavy and bald and `brigand2` thin and long haired, each with his own chipped and rusted axe. They fight in the test battle only |
| `fullplate.js` | Kaelen's harness and circlet, after his character sheet |
| `face.js` | his head, sculpted from solid forms after the sheet, once for each expression in `MOODS`. Only colour is painted on it; its lines come from `paint.js` |
| `bearing.js` | which way a bone is turned in the world, without the figure's stretch getting into it |
| `feet.js` | keeps boots and weapons on the floor and out of it, whatever the clip does, and holds a foot on its print while someone kicks off it |
| `hair.js` | collar-length hair: each lock is grown from the scalp, then sways and streams as a small chain. `crop()` is for hair too short to move |
| `cloth.js` | capes and coat skirts |
| `tail.js` | the long point of a hood |
| `ornament.js` | the gilt scrollwork on armour, cloth, floor and HUD |
| `keep.js`, `backdrop.js`, `fx.js` | the ruined keep, the sky and city, flames, sparks, afterimages and lightning |

Models, animation and the sound of a critical are credited in `public/remake/CREDITS.md`.
