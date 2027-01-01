// Chooses the guests of whole months. The rules of a day are those of the game (quests/day-planner.js); here they only get
// what a calendar knows more than a game: days that are already fixed, before and after. Nothing in here needs a page,
// only DayPlanner has to be there.
import { addDays, datesFrom, daysBetween } from './plan-dates.js';

// The same seed always gives the same numbers between 0 and 1.
function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let mixed = state;
    mixed = Math.imul(mixed ^ (mixed >>> 15), mixed | 1);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), mixed | 61);
    const positive = (mixed ^ (mixed >>> 14)) >>> 0;
    return positive / 4294967296;
  };
}

// In the plan the king always says yes, so every visit is followed by the next one.
class CalendarPlanner extends DayPlanner {
  // Some guests only make sense when something has happened in a kingdom, so they are only chosen by hand.
  buildDay(day, away) {
    const conditional = this.members.filter((id) => this.settingsOf(id).needs);
    return super.buildDay(day, [...away, ...conditional]);
  }

  playDay(day, ids) {
    ids.forEach((id) => this.markPlanned(id, day));
    ids.forEach((id) => this.record(id, day, true));
  }
}

// guests: Map of id -> { days, visits, needs }
// days: { date: [id, ...] } everything that is known already
// dates: the days to choose guests for; what "days" says about them only means that other people should come now
// Returns { date: [id, ...] } for these dates.
export function generatePlan({ guests, days, dates, seed }) {
  if (dates.length === 0) return {};
  const wanted = new Set(dates);
  const known = knownDays(days, guests);
  const fixedDates = Object.keys(known).filter((date) => !wanted.has(date));
  const allDates = [...fixedDates, ...dates].sort();
  const [firstDate] = allDates;
  const lastWanted = [...dates].sort().at(-1);
  const calendar = datesFrom(firstDate, daysBetween(firstDate, lastWanted) + 1);
  const settingsOf = (id) => guests.get(id);
  const random = seededRandom(seed);
  const planner = new CalendarPlanner([...guests.keys()], settingsOf, random);
  const plan = {};
  calendar.forEach((date, i) => {
    const day = i + 1;
    const present = known[date] ?? [];
    if (!wanted.has(date)) {
      planner.playDay(day, present);
      return;
    }
    const tooSoon = expectedSoonAfter(date, known, wanted);
    const chosen = chooseDay(planner, day, [[...tooSoon, ...present], tooSoon, []]);
    planner.playDay(day, chosen);
    plan[date] = chosen;
  });
  return plan;
}

// Without people whom the game does not know any more.
function knownDays(days, guests) {
  const cleaned = Object.entries(days).map(([date, ids]) => {
    const known = ids.filter((id) => guests.has(id));
    return [date, known];
  });
  return Object.fromEntries(cleaned);
}

// The guests of the fixed days that follow soon. The planner looks back by itself, but it cannot know the days that come later.
function expectedSoonAfter(date, known, wanted) {
  const nextDates = datesFrom(addDays(date, 1), GUEST_SETTINGS.leastRest - 1);
  const fixedDates = nextDates.filter((other) => !wanted.has(other));
  return fixedDates.flatMap((other) => known[other] ?? []);
}

// "wishes" are lists of those who should stay away, from strict to modest. Takes the strictest one that still gives a whole day.
function chooseDay(planner, day, wishes) {
  const choose = (away) => {
    planner.forgetAfter(day - 1, day);
    return planner.buildDay(day, away);
  };
  const days = wishes.map(choose);
  const chosen = days.find((ids) => ids.length === planner.dayLength) ?? days.at(-1);
  planner.forgetAfter(day - 1, day);
  return chosen;
}
