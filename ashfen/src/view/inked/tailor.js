/* one of the workers of tailors.js. It builds figures nobody will ever see,
   for the sake of what is left on the tape. See remake/tape.js */

import { loadWardrobe } from "../../remake/fighter.js";
import { cut, record } from "../../remake/tape.js";
import { Figure } from "./figure.js";
import { ready } from "./light.js";

const kit = Promise.all([loadWardrobe(), ready]);
onmessage = async ({ data: { key, small } }) => {
  try {
    const [k] = await kit;
    record();
    new Figure(k, key);
    const [tape, hand] = await cut(small);
    postMessage({ key, tape }, hand);
  } catch (e) { postMessage({ key, error: String(e?.stack ?? e) }); }
};
