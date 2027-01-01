import { describe, test, expect } from "vitest";
import { numbered } from "./version.js";

const merge = (n) => `Merge pull request #${n} from rabihzsiddiqui/claude/project-thread-abc123`;

describe("the version number", () => {
  test("is where the count begins as long as nothing is new", () => {
    expect(numbered([])).toBe("2.35");
  });

  test("goes up by one with every update merged, whatever its number and order", () => {
    expect(numbered([merge(36), "Units step aside", "Walk round them"])).toBe("2.36");
    expect(numbered([merge(36), merge(41), "One thing", "Another"])).toBe("2.37");
    expect(numbered(["Lower the victory sound (#42)", merge(36)])).toBe("2.37");
  });

  test("is a plain count, so it goes past ten and past a hundred", () => {
    const upTo = (n) => Array.from({ length: n }, (_, i) => merge(36 + n - i));
    expect(numbered(upTo(5))).toBe("2.40");
    expect(numbered(upTo(65))).toBe("2.100");
  });

  test("is the next one, and says so, for work that is not merged yet", () => {
    expect(numbered(["Show the version"])).toBe("2.36 preview");
    expect(numbered(["Show the version", "Count it", merge(36)])).toBe("2.37 preview");
  });

  test("does not count what a branch brings in from the others while it is worked on", () => {
    expect(numbered(["Merge remote-tracking branch 'origin/claude/a' into claude/b", "Smooth teeth (PR 26) for all"])).toBe("2.36 preview");
  });
});
