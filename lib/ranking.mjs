// Two rankings: who has most people, and who has most gold. Every kingdom is shown under the name that its player gave it, and it goes on
// from one version of the game to the next. The numbers are those of the kingdoms on the server (kingdom.mjs). Whoever has not come back
// since the first game has the last ones from then: they came from browsers, and ranking-rules.mjs has said which of them can be real.
import { change, readMark, requireDatabase, switchFrom } from './ideas.mjs';
import { HttpError, json } from './http.mjs';
import { judge } from './ranking-rules.mjs';

const ROWS_ON_A_PAGE = 100;
const MOST_PAGES = 100;
const FOR_EVERYBODY = 'public, max-age=0, s-maxage=30'; // Vercel asks us at most twice a minute, however many are looking

// ---- judging
async function findNotes(database, player, now) {
  const { isKnown, notes, wasMarked } = await database.call('find_ranking_notes', { player: player.id });
  if (isKnown) return notes;
  return wasMarked ? { proof: null, markedAt: now } : null;
}

// How the numbers from the first game came to be. Nothing calls it while the game runs, but it has to stay as long as they are shown:
// with it every one of them can be checked against the old save. Null when something goes wrong.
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
  const page = pageFrom(url);
  const oneMore = page * ROWS_ON_A_PAGE + 1; // so we know whether there is another page
  const wanted = { reader: player?.id ?? null, with_hidden: isAdmin, most: oneMore };
  const { people, gold, firstGame, mine, hidden } = await database.call('find_kingdom_rankings', wanted);
  const everybodyByPeople = withFirstGame(people, firstGame.people);
  const everybodyByGold = withFirstGame(gold, firstGame.gold);
  const body = { page, people: pageOf(everybodyByPeople, page), gold: pageOf(everybodyByGold, page), mine, hidden };
  return json(body, isPersonal ? {} : { cacheControl: FOR_EVERYBODY });
}

function pageFrom(url) {
  const page = Number(url.searchParams.get('page') ?? 1);
  const isPage = Number.isInteger(page) && page >= 1 && page <= MOST_PAGES;
  if (!isPage) throw new HttpError(400, 'There is no such page');
  return page;
}

// Whoever began in the first game stands between the others, with the numbers that were judged then. Whoever has begun again since then has
// those of now.
function withFirstGame(list, older) {
  const names = new Set(list.map(({ name }) => name));
  const onlyThen = older.filter(({ name }) => !names.has(name));
  const countAhead = (others, entry) => others.filter((other) => byRank(other, entry) < 0).length;
  const ofNow = list.map((entry) => ({ ...entry, place: entry.place + countAhead(onlyThen, entry) }));
  const ofThen = onlyThen.map((entry) => ({ ...entry, place: 1 + countAhead([...list, ...onlyThen], entry) }));
  return [...ofNow, ...ofThen].sort((one, other) => one.place - other.place || one.name.localeCompare(other.name));
}

const byRank = (one, other) => other.amount - one.amount || one.day - other.day;

// "list" begins with the first place. The reader's own entry is always in it, also when it is further down.
function pageOf(list, page) {
  const end = page * ROWS_ON_A_PAGE;
  const entries = list.slice(end - ROWS_ON_A_PAGE, end);
  const own = list.find(({ isMine }) => isMine);
  const ownPage = own && Math.ceil(own.place / ROWS_ON_A_PAGE);
  return { entries, hasMore: list.length > end, own: own ? { place: own.place, page: ownPage } : null };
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
