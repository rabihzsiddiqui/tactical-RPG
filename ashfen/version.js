/* the remake's version number, such as 2.36. The original game is version 1
   and the remake is version 2. After the point stands how many updates have
   gone into it, as a plain count: 2.9 is followed by 2.10.

   Nobody raises it by hand. An update is a pull request merged into the
   remake, and the merges are in the history, so they are counted there each
   time the game is built or started. COUNTED says how many there were at one
   merge, and every later one adds one. Work that is not merged yet has the
   number that comes next, with "preview" after it.

   vite.config.js hands the number to the page, where ui/Version.jsx shows it. */

import { execFileSync } from "node:child_process";

const SERIES = 2;
/* pull requests 1 to 35. Some of those came in along with another one and
   have no merge of their own in the history, so it cannot be counted from none */
const COUNTED = { updates: 35, at: "5275b6161d2ebf4d6b3b0cdcf0f60b9109f7a50f" };
const REPO = "https://github.com/rabihzsiddiqui/tactical-RPG";

/* what GitHub calls the commit it merges a pull request with, squashed or not */
const MERGE = /^Merge pull request #(\d+) |\(#(\d+)\)$/;
const merged = (title) => { const m = MERGE.exec(title); return m && (m[1] ?? m[2]); };

/* `since` holds the titles of all commits after COUNTED.at, the newest first */
export function numbered(since) {
  const updates = COUNTED.updates + new Set(since.map(merged).filter(Boolean)).size;
  return since.length && !merged(since[0]) ? `${SERIES}.${updates + 1} preview` : `${SERIES}.${updates}`;
}

/* safe.directory, because a build machine may run this as someone else than whoever cloned it */
const git = (...args) => execFileSync("git", ["-c", "safe.directory=*", ...args],
  { cwd: import.meta.dirname, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 30000 }).trim();

export function version() {
  try {
    /* a build machine clones no more than the last few commits (Vercel ten), and keeps no address to get the others from */
    if (git("rev-parse", "--is-shallow-repository") === "true") {
      try { git("fetch", "--unshallow", "--no-tags", "--no-write-fetch-head", REPO, git("rev-parse", "HEAD")); } catch { /* count what there is, then */ }
    }
    return numbered(git("log", "--format=%s", `${COUNTED.at}..HEAD`).split("\n").filter(Boolean));
  } catch {
    return `${SERIES}.${COUNTED.updates}+`;      // no history here at all: this many at least
  }
}
