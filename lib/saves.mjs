// The door through which the pages of the first game saved. It is closed: the server counts every kingdom itself, see kingdom.mjs. A
// page of the first game can stay open for days, and it would save its old kingdom over everything that was done since. So nothing that
// it sends is kept or even read, and it always hears of a kingdom that a newer game has saved. Every page from then stops at that and
// asks no more; it does not begin again with the first day either. The status says that the
// session has ended: before the next night such a page asks who is here, and because the player still is, it loads itself again and is
// the new game. So nobody plays on for days in vain.
import { json } from './http.mjs';

const NEWER_VERSION = 3; // the pages of the first game know only 2, see SAVE_VERSION in src/save.js
const CLOSED = { kingdom: { version: NEWER_VERSION, day: 1 }, savedAt: 1 };

export async function readSave() {
  return json(CLOSED, { status: 401 });
}

export async function refuseSave() {
  return json({ error: 'The game has changed. Please load the page again.', ...CLOSED }, { status: 401 });
}
