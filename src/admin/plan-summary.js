// Adds up a month: who comes how often, who never does, and which days look unusual.
import { addDays } from './plan-dates.js';

// Short sentences about a day, nothing when it is like the days of the game. The admin may do all of this on purpose.
export function remarksOn(date, board, guests) {
  const ids = board.guestsOn(date);
  if (ids.length === 0) return [];
  const usual = GUEST_SETTINGS.guestsPerDay;
  const unknown = ids.filter((id) => !guests.has(id));
  const dayBefore = board.guestsOn(addDays(date, -1));
  const again = ids.filter((id) => dayBefore.includes(id) && guests.has(id));
  const remarks = [];
  if (ids.length < usual) remarks.push(`Csak ${ids.length} vendég, a játék kiegészíti`);
  if (ids.length > usual) remarks.push(`Sok: ${ids.length} vendég, csak az első ${usual} jön`);
  if (unknown.length > 0) remarks.push(`${unknown.length} ismeretlen vendég`);
  again.forEach((id) => remarks.push(`${guests.get(id).name} előző nap is jön`));
  return remarks;
}

export function countVisits(dates, board) {
  const counts = new Map();
  dates.forEach((date) => {
    board.guestsOn(date).forEach((id) => {
      const before = counts.get(id) ?? 0;
      counts.set(id, before + 1);
    });
  });
  return counts;
}

export function summaryOf(dates, board, guests) {
  const counts = countVisits(dates, board);
  const known = [...guests.values()];
  const byName = (one, other) => one.name.localeCompare(other.name);
  const byCount = (one, other) => counts.get(other.id) - counts.get(one.id) || byName(one, other);
  const coming = known.filter(({ id }) => counts.has(id)).sort(byCount);
  const missing = known.filter(({ id }) => !counts.has(id)).sort(byName);
  const unusual = dates
    .map((date) => ({ date, remarks: remarksOn(date, board, guests) }))
    .filter(({ remarks }) => remarks.length > 0);
  const emptyCount = dates.filter((date) => board.isEmpty(date)).length;
  return { counts, coming, missing, unusual, emptyCount };
}
