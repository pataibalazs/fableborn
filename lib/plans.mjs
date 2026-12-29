// Which guests come on which date. Only an admin can read and write it. For the players the server calls the guests of today itself, see
// kingdom.mjs, and nobody hears of them before they stand in the queue.
import { HttpError, isObject, json, readJsonObject, requireSameOrigin } from './http.mjs';

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const GUEST_PATTERN = /^[a-z0-9-]{1,60}$/;
const MAX_GUESTS = 12;
const MAX_DAYS = 62;
const DAY_LENGTH = 24 * 60 * 60 * 1000; // milliseconds

// The moment at which a date begins in UTC, or an error for dates such as 2026-02-30.
function startOf(date) {
  const isText = typeof date === 'string' && DATE_PATTERN.test(date);
  const start = isText ? Date.parse(`${date}T00:00:00Z`) : NaN;
  const isReal = !Number.isNaN(start) && dateOf(start) === date;
  if (!isReal) throw new HttpError(400, 'A date must look like 2026-01-31');
  return start;
}

function dateOf(time) {
  const text = new Date(time).toISOString();
  return text.slice(0, 10);
}

export async function readPlans(request, { database, visitor }) {
  await visitor.requireAdmin();
  const url = new URL(request.url);
  const from = url.searchParams.get('from');
  const to = url.searchParams.get('to');
  const length = (startOf(to) - startOf(from)) / DAY_LENGTH + 1;
  if (length < 1) throw new HttpError(400, 'The last day is before the first one');
  if (length > MAX_DAYS) throw new HttpError(400, `At most ${MAX_DAYS} days can be asked for`);
  const days = await database.call('find_day_plans', { first_day: from, last_day: to });
  return json({ days });
}

function checkGuests(guests) {
  if (guests === null) return;
  if (!Array.isArray(guests)) throw new HttpError(400, 'The guests of a day must be a list or null');
  if (guests.length > MAX_GUESTS) throw new HttpError(400, `At most ${MAX_GUESTS} guests can come on one day`);
  const areNames = guests.every((guest) => typeof guest === 'string' && GUEST_PATTERN.test(guest));
  if (!areNames) throw new HttpError(400, 'A guest has a wrong name');
  const names = new Set(guests);
  if (names.size !== guests.length) throw new HttpError(400, 'Nobody can come twice on the same day');
}

function checkDays(days) {
  if (!isObject(days)) throw new HttpError(400, 'days must be an object');
  const entries = Object.entries(days);
  if (entries.length > MAX_DAYS) throw new HttpError(400, `At most ${MAX_DAYS} days can be saved at once`);
  entries.forEach(([date, guests]) => {
    startOf(date);
    checkGuests(guests);
  });
  return entries;
}

export async function writePlans(request, { config, database, visitor }) {
  requireSameOrigin(request, config.appOrigin);
  await visitor.requireAdmin();
  const body = await readJsonObject(request);
  const entries = checkDays(body.days);
  const plans = entries.map(([date, guests]) => [date, guests?.length ? guests : null]); // nobody on the list means no plan
  const days = Object.fromEntries(plans);
  await database.call('write_day_plans', { days });
  return json({ saved: entries.length });
}
