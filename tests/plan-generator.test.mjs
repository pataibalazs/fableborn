// The rules of a month, checked with many seeds: node --test tests/
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadGame } from './load-game.mjs';

const run = loadGame({ without: ['src/day-plan.js'] });

// As on the page, where the scripts of the game are loaded first.
globalThis.DayPlanner = run('DayPlanner');
globalThis.GUEST_SETTINGS = run('GUEST_SETTINGS');
const { addDays, datesFrom, daysBetween, weekdayOf } = await import('../src/admin/plan-dates.js');
const { generatePlan } = await import('../src/admin/plan-generator.js');
const { remarksOn } = await import('../src/admin/plan-summary.js');
const guests = run('new GuestBook().guests');
const FIRST = '2026-05-01';
const plain = (value) => JSON.parse(JSON.stringify(value)); // objects of the other context are not "strictly equal"
const generate = (options) => plain(generatePlan({ guests, days: {}, ...options }));

const { guestsPerDay: DAY_LENGTH, leastRest: LEAST_REST } = run('GUEST_SETTINGS');
const isOfToday = (id) => guests.get(id).comesToCourt;

// A whole day of guests of today.
function checkDay(ids, date) {
  assert.equal(ids.length, DAY_LENGTH, date);
  assert.ok(ids.every(isOfToday), `somebody of long ago on ${date}`);
  assert.equal(new Set(ids).size, ids.length, `somebody twice on ${date}`);
}

function visitsIn(plan) {
  const visits = new Map();
  Object.keys(plan).sort().forEach((date) => {
    plan[date].forEach((id) => {
      const dates = visits.get(id) ?? [];
      visits.set(id, [...dates, date]);
    });
  });
  return visits;
}

// They can come back sooner than they would like to, but nobody twice within three days.
function checkRests(plan) {
  visitsIn(plan).forEach((dates, id) => {
    dates.slice(1).forEach((date, i) => {
      const gap = daysBetween(dates[i], date);
      assert.ok(gap >= LEAST_REST, `${id} came again after ${gap} days, on ${date}`);
    });
  });
}

test('the rules hold for a year, with 40 seeds', () => {
  const dates = datesFrom(FIRST, 365);
  for (let seed = 1; seed <= 40; seed += 1) {
    const plan = generate({ dates, seed });
    assert.equal(Object.keys(plan).length, 365);
    Object.entries(plan).forEach(([date, ids]) => checkDay(ids, date));
    checkRests(plan);
  }
});

test('month after month, as the page does it: each one only knows the 31 days before it', () => {
  for (let seed = 1; seed <= 60; seed += 1) {
    const plan = {};
    for (let month = 0; month < 12; month += 1) {
      const first = addDays(FIRST, month * 30);
      const known = Object.fromEntries(Object.entries(plan).filter(([date]) => date >= addDays(first, -31)));
      const part = generate({ dates: datesFrom(first, 30), days: known, seed: seed * 100 + month });
      Object.assign(plan, part);
    }
    Object.entries(plan).forEach(([date, ids]) => checkDay(ids, date));
    checkRests(plan);
  }
});

test('the admin page finds nothing unusual in generated months', () => {
  for (let seed = 1; seed <= 20; seed += 1) {
    const days = {};
    for (let month = 0; month < 4; month += 1) {
      const first = addDays(FIRST, month * 30);
      const known = Object.fromEntries(Object.entries(days).filter(([date]) => date >= addDays(first, -31)));
      Object.assign(days, generate({ dates: datesFrom(first, 30), days: known, seed: seed * 100 + month }));
    }
    const board = { days, guestsOn: (date) => days[date] ?? [] };
    Object.keys(days).forEach((date) => assert.deepEqual(remarksOn(date, board, guests), [], date));
  }
});

test('stories go on: whoever has more to tell comes back soon after his days', (context) => {
  const lateness = [];
  let lost = 0;
  for (let seed = 1; seed <= 20; seed += 1) {
    const plan = generate({ dates: datesFrom(FIRST, 60), seed });
    visitsIn(plan).forEach((dates, id) => {
      const { days, visits, kind } = guests.get(id);
      const isLongEnough = daysBetween(dates[0], addDays(FIRST, 59)) > days + 15;
      if (visits.length < 2 || kind === 'once' || !isLongEnough) return;
      if (dates.length === 1) lost += 1;
      else lateness.push(daysBetween(dates[0], dates[1]) - days);
    });
  }
  const average = lateness.reduce((sum, days) => sum + days, 0) / lateness.length;
  context.diagnostic(`on average ${average.toFixed(1)} days after the earliest day; ${lost} of ${lateness.length + lost} not in time`);
});

test('nobody comes more often than every second day, and everybody of today comes who may be seen in the first month', () => {
  const firstDays = run('GUEST_SETTINGS').firstDays;
  const isOfFirstMonth = (id) => isOfToday(id) && (firstDays[id] ?? 1) <= 30;
  for (let seed = 1; seed <= 40; seed += 1) {
    const plan = generate({ dates: datesFrom(FIRST, 30), seed });
    assert.equal(visitsIn(plan).size, [...guests.keys()].filter(isOfFirstMonth).length);
    visitsIn(plan).forEach((dates, id) => {
      assert.ok(dates.length <= 15, `${id}: ${dates.length} visits in a month`);
    });
  }
});

test('the same seed gives the same month, another seed another one', () => {
  const dates = datesFrom(FIRST, 30);
  assert.deepEqual(generate({ dates, seed: 5 }), generate({ dates, seed: 5 }));
  assert.notDeepEqual(generate({ dates, seed: 5 }), generate({ dates, seed: 6 }));
});

test('fixed days stay out of it, and the days around them respect them', () => {
  let visitCount = 0;
  const inARow = [];
  for (let seed = 1; seed <= 60; seed += 1) {
    const all = datesFrom(FIRST, 30);
    const month = generate({ dates: all, seed });
    const again = all.filter((_, i) => i % 3 !== 0);
    const part = generate({ dates: again, days: month, seed: seed + 1000 });
    assert.deepEqual(Object.keys(part).sort(), again);
    const whole = { ...month, ...part };
    Object.entries(whole).forEach(([date, ids]) => checkDay(ids, date));
    visitsIn(whole).forEach((dates, id) => dates.slice(1).forEach((date, i) => {
      visitCount += 1;
      if (daysBetween(dates[i], date) < LEAST_REST) inARow.push(id);
    }));
  }
  // between two fixed days there are sometimes too few others
  assert.ok(inARow.length <= visitCount * 0.01, `${inARow.length} of ${visitCount} too soon`);
});

test('one day again: nobody who is there the day before or after', () => {
  for (let seed = 1; seed <= 100; seed += 1) {
    const month = generate({ dates: datesFrom(FIRST, 30), seed });
    const date = addDays(FIRST, seed % 30);
    const { [date]: ids } = generate({ dates: [date], days: month, seed: seed + 500 });
    checkDay(ids, date);
    const neighbours = [addDays(date, -1), addDays(date, 1)].flatMap((other) => month[other] ?? []);
    ids.forEach((id) => assert.ok(!neighbours.includes(id), `${id} on ${date}`));
  }
});

test('unknown people in an old plan do no harm', () => {
  const days = { [FIRST]: ['nobody-knows-me', 'chestnut'] };
  const plan = generate({ dates: [addDays(FIRST, 1)], days, seed: 3 });
  checkDay(plan[addDays(FIRST, 1)], 'second day');
  assert.ok(!plan[addDays(FIRST, 1)].includes('chestnut'));
});

test('a year takes less than a second', () => {
  const begin = performance.now();
  generate({ dates: datesFrom(FIRST, 365), seed: 1 });
  assert.ok(performance.now() - begin < 1000);
});

test('dates: month ends, leap years, summer time and weekdays', () => {
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(daysBetween('2026-03-28', '2026-03-30'), 2);
  assert.equal(weekdayOf('2026-12-24'), 3); // Thursday
});
