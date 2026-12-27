# Reference sheets, drawn by the game

A page that draws one of the remake's 3D units as a reference sheet for an image generator: whole figures, heads, gear and close-ups, through the same paint, ink and paper passes as the battle. It is only served by the dev server and never built.

`npm run dev`, then open `/tools/sheet/`. When the title says "ready", save the picture. It is 3200 x 1800.

- `sheet.js` draws one picture at a time and lays them all on one page
- `kaelen.js` says which pictures, and where each goes
- `bram.js` is Bram, opened with `/tools/sheet/?unit=bram`: which pictures, and also the man himself, since he is not in the game yet. His head, hair, beard, plate, helmet, shield and lance are made here out of the same parts as Kaelen's

`&shots=0,4` draws only those pictures of a sheet, which is quicker while something is being changed.

The light is one plain lamp from the upper left instead of candles, so that the colours read true.
