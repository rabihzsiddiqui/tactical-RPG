# Reference sheets, drawn by the game

A page that draws one of the remake's 3D units as a reference sheet for an image generator: whole figures, heads, gear and close-ups, through the same paint, ink and paper passes as the battle. It is only served by the dev server and never built.

`npm run dev`, then open `/tools/sheet/`. When the title says "ready", save the picture. It is 3200 x 1800.

- `sheet.js` draws one picture at a time and lays them all on one page
- `kaelen.js` says which pictures, and where each goes
- `bram.js` does the same for Bram, opened with `/tools/sheet/?unit=bram`
- `nessa.js` for Nessa, `?unit=nessa`
- `ilya.js` for Ilya, `?unit=ilya`
- `mira.js` for Mira, `?unit=mira`
- `soldier.js` for the Soldier, `?unit=soldier`
- `sniper.js` for the Sniper, `?unit=sniper`
- `mercenary.js` does it for the Mercenary, opened with `/tools/sheet/?unit=mercenary`
- `doran.js` for Doran, `?unit=doran`
- `brigand.js` and `brigand2.js` for the heavy and the thin Brigand, `?unit=brigand` and `?unit=brigand2`

The units themselves are in `src/remake`.

`&shots=0,4` draws only those pictures of a sheet, which is quicker while something is being changed, and `&fine=1` draws them roughly in about half the time.

The light is one plain lamp from the upper left instead of candles, so that the colours read true.
