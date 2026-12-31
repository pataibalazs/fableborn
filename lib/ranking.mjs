// Two rankings: who has most people, and who has most gold. The numbers are those of the kingdoms on the server (kingdom.mjs), and
// every kingdom that began in the game of now is shown, under the name that its player gave it. The server counts them with the rules of
// the game itself, so nobody has to judge them. The rankings of the first game and of 2.0 are closed and can still be looked at. The numbers
// of the first game came from browsers, and ranking-rules.mjs has said which of them can be real.
import { change, readMark, requireDatabase, switchFrom } from './ideas.mjs';
import { HttpError, json } from './http.mjs';
import { RANKED_GAME } from './kingdom.mjs';
import { judge } from './ranking-rules.mjs';

const PLACES_SHOWN = 10;
const FOR_EVERYBODY = 'public, max-age=0, s-maxage=30'; // Vercel asks us at most twice a minute, however many are looking

// ---- judging
async function findNotes(database, player, now) {
  const { isKnown, notes, wasMarked } = await database.call('find_ranking_notes', { player: player.id });
  if (isKnown) return notes;
  return wasMarked ? { proof: null, markedAt: now } : null;
}

// How the numbers in the ranking of the first game came to be. Nothing calls it while the game runs, but it has to stay as long as that ranking is
// shown: with it every place there can be checked against the old save. Null when something goes wrong.
export async function judgeSave(database, player, save, now = Date.now()) {
  try {
    const notes = await findNotes(database, player, now);
    return judge({ ...save, notes, now, accountSince: player.createdAt });
  } catch (error) {
    console.error('Judging a kingdom failed:', error.message);
    return null;
  }
}

// ---- reading. With ?me the answer is for one player and never kept anywhere; without it, it is the same for everybody.
export async function readRankings(request, { database, visitor }) {
  requireDatabase(database);
  const url = new URL(request.url);
  const isPersonal = url.searchParams.has('me');
  const player = isPersonal ? await visitor.findPlayer() : null;
  const isAdmin = player?.isAdmin ?? false;
  const wanted = { this_game: RANKED_GAME, reader: player?.id ?? null, with_hidden: isAdmin, most: PLACES_SHOWN };
  const rankings = await database.call('find_game_rankings', wanted);
  return json(rankings, isPersonal ? {} : { cacheControl: FOR_EVERYBODY });
}

// For admins, against bad names. They know a player only by the name of the kingdom.
export async function hideRanked(request, services) {
  const body = await readMark(request, services);
  const isName = typeof body.name === 'string' && body.name.length > 0;
  if (!isName) throw new HttpError(400, 'The name is missing');
  const values = { wanted_name: body.name, hidden: switchFrom(body.isHidden) };
  await change(services.database, 'hide_kingdom', values);
  return json({ hidden: values.hidden });
}
