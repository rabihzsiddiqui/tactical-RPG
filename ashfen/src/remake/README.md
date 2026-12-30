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
| `ash.js` | how a beaten unit goes: he falls to ash and the wind takes it. Any figure in ink can |
| `wind.js` | the one wind that all of it goes by: which way, its gusts, and how plants bend in them |
| `fighter.js` | a character: body, face, hair, armour, cloth, animation. `WARDROBE` is where a new one goes |
| `armour.js` | plate, sword and axe, built from code and moulded to the body |
| `garrick.js` | Garrick: his horned helm, black plate, spiked shoulders, the pelt round his neck and his torn cape |
| `bram.js` | Bram: his face, beard and cropped hair, his plate, lance, shield and helmet. He fights in the test battle only |
| `nessa.js` | Nessa: her face and tied hair, her breastplate, laced waist and long coat, bow, quiver and arm guard. She fights in the test battle only |
| `archery.js` | what makes a bow work: the string that follows the hand, the limbs that bend after it, the arrows, an archer's poses, and what keeps the drawing arm out of the body |
| `ilya.js` | Ilya: her face, ears and circlet, her coat of petals and the robe under it, and the branch that holds her fire. She fights in the test battle only |
| `mira.js` | Mira: her face, the scarf and the long cloth wound over it, coat, tunic, vials, satchel and staff. She heals in the test battle only |
| `robes.js` | what Ilya and Mira are both dressed with: a long skirt that stays on their legs when they fall, the skirts of a coat over it, wide sleeves, a sash's hanging ends, cloth over the shoulders, and what hangs from the head |
| `tresses.js` | hair down to the waist |
| `spells.js` | the light of magic: a flame, a burst of fire, sparks and motes, and the ring and shafts of a healing. `fx.js` has it as `fx.spells` |
| `soldier.js` | The Soldier: his face, stubble and cropped hair, his kettle hat, mail and quilted tunic, chest plate, spear and round shield |
| `sniper.js` | The Sniper: his hood and face veil, ragged mantle, the iron on his bow arm, buckled coat, bow and quiver. He shoots as Nessa does |
| `mercenary.js` | the Mercenary: his clean shaven face with the cut on it and combed back hair, his coat, shoulder plates and longsword. He fights in the test battle only |
| `rough.js` | what the axe fighters share: bare arms muscle by muscle, sleeveless tunic, belts, beards, long hair, pelts and an axe |
| `doran.js` | Doran: his square face and red chops, tied back hair, shoulder guards, bracers, the hide about his hips and his axe. He fights in the test battle only |
| `brigands.js` | the two Brigands, `brigand` heavy and bald and `brigand2` thin and long haired, each with his own chipped and rusted axe. They fight in the test battle only |
| `fullplate.js` | Kaelen's harness and circlet, after his character sheet |
| `harness.js` | plate for Bram and Garrick, cut to their own bodies: chest, collar, hip plates that go with the thigh, arms and legs |
| `bespoke.js` | boots, leg wraps and straps cut to whoever wears them, and how such a piece is laid on his own body |
| `face.js` | his head, sculpted from solid forms after the sheet, once for each expression in `MOODS`. The outlines round it come from `paint.js` |
| `drawn.js` | what is painted on everyone's face, the way the cels of an old fantasy film are: one shade with a hard edge, eyes, lashes, brows and the strokes of the pen. `hand` in a character's file says which of those they have |
| `teeth.js` | teeth in a rage and in a shout: one smooth band for everybody, no tooth told from the next |
| `fair.js`, `brute.js` | what only a woman has painted on her face, and what only a brute has: stubble, a snout, bad teeth |
| `features.js` | what the shape of a face is given with: how broad it is, its profile, jaw, nose and the back of the skull, and `eyes()`, which makes an eye open, shut and angry from a few numbers. Everyone but Kaelen is made with it |
| `ear.js` | an ear as one is built, hollow, ridge and rim. Everyone has a pair, and Ilya's are long |
| `growth.js` | where hair that is cropped or combed back grows: its hairline, and how locks are combed over the skin inside it |
| `anatomy.js` | gives a figure a body of its own once it is dressed: moves its joints and draws every point of it over again, what is worn as well. What is cut to that body already stays as it is |
| `bodies.js` | everyone's body in numbers, for `anatomy.js`: where the joints are and how full each side of the trunk, legs and arms is. Kaelen has the kit's own |
| `bearing.js` | which way a bone is turned in the world, without the figure's stretch getting into it |
| `feet.js` | keeps boots and weapons on the floor and out of it, whatever the clip does, holds a foot on its print while someone kicks off it, and has whoever lunges on a slope or on stairs come down on the ground that is there |
| `hair.js` | collar-length hair: each lock is grown from the scalp, then sways and streams as a small chain. `crop()` is for hair too short to move |
| `cloth.js` | capes and coat skirts |
| `drapery.js` | the folds painted into everyone's clothes: hanging cloth, a tunic drawn in by a belt, sleeves and boots, shawls, and seams |
| `tail.js` | something long and narrow that hangs from a head and swings: a chain of points, and a skin over it |
| `ponytail.js` | hair tied at the back of the head, laid round such a chain lock by lock |
| `ornament.js` | the gilt scrollwork on armour, cloth, floor and HUD |
| `keep.js`, `backdrop.js`, `fx.js` | the ruined keep, the sky and city, flames, sparks, afterimages and lightning |

Models, animation and the sound of a critical are credited in `public/remake/CREDITS.md`.
