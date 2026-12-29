# Models and animation in this folder

Everything in this folder is by [Quaternius](https://quaternius.com), released under
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). It is free for
any use, commercial included, and no credit is required. It is given anyway.

| File | From the pack |
| --- | --- |
| `ranger_m.glb` | Modular Character Outfits - Fantasy [Standard] |
| `moves_1.glb` | Universal Animation Library [Standard] |
| `moves_2.glb` | Universal Animation Library 2 [Standard] |
| `candlestick.glb` | Fantasy Props MegaKit [Standard] |

The files were fetched from two public GitHub copies of those packs,
`joega/check-and-conquer` and `Dallolz/moorfall-assets`.

**Changed here:** unused vertex data and animation tracks were dropped, textures
were shrunk and saved as WebP, and the meshes were compressed with meshopt.

The proportions in `src/remake/bodies.js` were measured on bodies made with
[MakeHuman](https://static.makehumancommunity.org/), whose base mesh and targets
are CC0 1.0 as well. The mesh itself is not in here.

Faces, armour, weapons, hair, capes, ornament, the keep, the sky and every effect are drawn
by the code in `src/remake`. No pictures or models from any other game or artist
are used.

## The buildup and the lightning of a critical

`public/audio/Crit Charge.wav` and `Crit Lightning.wav` are mixed from
recordings that are all [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)
too: roars, thunder, snapping twigs, cracking ice, a chop into wood, a hammer and
an electric arc by authors on [OpenGameArt](https://opengameart.org), and a
firework by [Freesound](https://freesound.org) authors through the
[FSD50K](https://zenodo.org/records/4060432) dataset, all fetched from the npm
package `game-sound-effects` 0.2; stones by [Kenney](https://www.kenney.nl) from
the npm package `@nice2dev/assets-audio` 1.1; and the concert bass drum of
[VSCO 2 Community Edition](https://github.com/sgossner/VSCO-2-CE) from the npm
package `@minicut/music-samples-2` 1.0. They were slowed down, layered and cut
to the timing of the close-up.

## The sounds of the weapons

Nearly everything in `public/audio/weapons/` is cut out of film recordings from the USC
Cinema and Sunset Editorial collections, which the
[USC Sound Effects Archive](https://archive.org/details/usc-sound-effect-archive)
on the Internet Archive gives away under
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/):

| Recordings | Of |
| --- | --- |
| [Red Library: Weapons Swords](https://archive.org/details/Red_Library_Weapons_Swords) | swings, cuts, stabs, plunges, steel on steel |
| [Red Library: Impacts](https://archive.org/details/Red_Library_Impacts) | an axe on a wooden door, thumps, sand bags |
| [SSE Library: WEAPONS](https://archive.org/details/SSE_Library_WEAPONS) | arrows shot, flying and striking, a machete in a door, a sword striking something large, a sword fight, a whip |
| [SSE Library: FIRE](https://archive.org/details/SSE_Library_FIRE) | flame throwers, gas jets, a torch, a fire bomb, fires burning |

Only the squelch in the blows on people without armor comes from elsewhere: it is by
an author on [OpenGameArt](https://opengameart.org), also CC0, from the npm package
`game-sound-effects` 0.2.

Single blows were cut out of them, layered, evened out and pressed together.
