import { describe, it, expect } from "vitest";
import { GILT, BLOOD, BALM, frame, plate, studded, crest, knot, brocade, sprig, gem } from "./gilt.js";

/* a number that went wrong in a path makes a browser drop the whole of it without a word */
describe("the ornament of the HUD", () => {
  const pieces = { frame: frame(GILT), blood: frame(BLOOD), plate: plate(GILT, ["#222", "#111"]), stud: studded(GILT), crest: crest(GILT), knot: knot(GILT), cloth: brocade("#fff"), sprig: sprig(GILT, BALM), gem: gem(BALM, GILT) };
  for (const [name, url] of Object.entries(pieces)) {
    it(`draws a whole ${name}`, () => {
      const svg = decodeURIComponent(url.slice('url("data:image/svg+xml,'.length, -2));
      expect(svg).toMatch(/^<svg .*<\/svg>$/);
      expect(svg).not.toMatch(/NaN|undefined|Infinity/);
      expect(url).not.toMatch(/[#<>]/);      // each of them would end the address early
      expect(url.length).toBeLessThan(8000);
    });
  }
});
