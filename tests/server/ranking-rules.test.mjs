// Which kingdoms are ranked: every one that was really played, and none that cannot have been.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { FIRST_NUMBERS } from '../../lib/ranking-first-numbers.mjs';
import { NINTH_NUMBERS } from '../../lib/ranking-ninth-numbers.mjs';
import { NUMBERS } from '../../lib/ranking-numbers.mjs';
import { mostArrivals } from '../../lib/town-growth.mjs';
import { FASTEST, GIFTS_HAVE_LIMIT, STEADY, TROUBLE, judge } from '../../lib/ranking-rules.mjs';
import { SECOND_NUMBERS } from '../../lib/ranking-second-numbers.mjs';
import { readNumbers, textOf } from '../../tools/ranking/write-numbers.mjs';
import { HonestPlayer, openGame } from './honest-player.mjs';

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const START = Date.UTC(2027, 0, 8, 9); // when only the game of today can be played, and all sailing counts

function begin(seed, values = {}) {
  const game = openGame(seed);
  return new HonestPlayer(game, { now: START, ...values });
}

function playUntil(player, day) {
  while (player.day < day) player.playDay();
}

const judgeNow = (player, notes = null, values = {}) => judge({ kingdom: player.save(), savedAt: player.now, notes, now: player.now, ...values });

function change(kingdom, edit) {
  const copy = structuredClone(kingdom);
  edit(copy);
  return copy;
}

// ---- the traps and quests of a rich king (src/late)
// Plays until such a story has begun: { player, notes } from the evening before.
function playUntilStory(seed, storyId) {
  const player = begin(seed);
  let notes = null;
  while (!(storyId in player.audience.late.begun)) {
    ({ notes } = judgeNow(player, notes));
    player.playDay();
    player.pass(11 * MINUTE);
  }
  return { player, notes };
}

test('a story that has begun before anybody of it was heard is no lie', () => {
  const player = begin(2);
  player.playDay();
  const kingdom = player.save();
  const begun = Object.values(kingdom.late.begun);
  const visits = Object.values(kingdom.guests.history).map(({ visitsDone }) => visitsDone);
  assert.ok(begun.length > 0, 'a story has begun on the second day');
  assert.ok(visits.reduce((sum, count) => sum + count, 0) <= kingdom.stories.answers);
  assert.equal(judgeNow(player).trouble, null);
});

test('the people of the secret group are believed when they come, also many days later, and only once', () => {
  const { player, notes } = playUntilStory(3, 'crown');
  const kingdom = player.save();
  const { left } = kingdom.late.running.crown;
  const isBelieved = (visitorId, gains) => {
    const later = change(kingdom, (copy) => {
      if (visitorId) copy.late.running.crown.left = left.filter((id) => id !== visitorId);
      Object.entries(gains).forEach(([key, amount]) => { copy.stock[key] += amount; });
      copy.stories.answers += 1;
    });
    const known = judgeNow(player, notes).notes;
    const now = player.now + 11 * MINUTE * 1000;
    return judge({ kingdom: later, savedAt: now, notes: known, now }).trouble === null;
  };
  assert.ok(left.includes('crown-goat') && left.includes('crown-sheep'));
  assert.equal(isBelieved('crown-goat', { people: 12 }), true, 'twelve in the family');
  assert.equal(isBelieved('crown-sheep', { gold: 50 }), true, 'a night for the sheep');
  assert.equal(isBelieved(null, { people: 12 }), false, 'they are still on their way');
  assert.equal(isBelieved('crown-goat', { people: 40 }), false, 'too many');
});

test('the prize of a quest is believed on the day on which it comes, and only once', () => {
  const player = begin(2);
  playUntil(player, 12);
  const withStory = change(player.save(), (copy) => {
    copy.late.running = { neighbour: {} };
    copy.late.begun = { neighbour: 1 };
  });
  const { again: prize } = NUMBERS.guests['late-neighbour'].gold;
  const ask = (kingdom, notes, minutes) => {
    const now = player.now + minutes * MINUTE * 1000;
    return judge({ kingdom, savedAt: now, notes, now });
  };
  const begun = ask(withStory, null, 0);
  const waiting = ask(change(withStory, (copy) => { copy.stories.answers += 1; }), begun.notes, 11);
  const paid = change(withStory, (copy) => {
    copy.late.running = {};
    copy.stock.gold += prize;
    copy.stories.answers += 1;
  });
  const first = ask(paid, waiting.notes, 22);
  const second = ask(change(paid, (copy) => { copy.stock.gold += prize; }), first.notes, 33);
  assert.deepEqual([begun.trouble, waiting.trouble, first.trouble, second.trouble], [null, null, null, TROUBLE.impossible]);
});

test('the numbers are those of the game (otherwise run: node tools/ranking/write-numbers.mjs)', async () => {
  const written = await readFile(new URL('../../lib/ranking-numbers.mjs', import.meta.url), 'utf8');
  const numbers = readNumbers();
  assert.equal(written, textOf(numbers));
});

test('a greedy but honest player is always ranked, with every save and with each one alone', () => {
  for (const seed of [1, 2, 3, 4, 5, 6]) {
    const player = begin(seed);
    let notes = null;
    while (player.day < 40) {
      player.playDay();
      if (player.day % 3 === 0) player.stayAway(8 * HOUR);
      if (player.day % 5 === 0) player.pass(20 * MINUTE);
      const result = judgeNow(player, notes);
      const alone = judgeNow(player);
      const { gold, people } = player.stock.amounts();
      assert.deepEqual([result.trouble, alone.trouble], [null, null], `seed ${seed}, day ${player.day}`);
      assert.deepEqual([result.gold, result.people, result.day], [Math.floor(gold), people, player.day]);
      notes = result.notes;
    }
  }
});

test('somebody who taps as fast as the game allows is ranked, and faster is not possible', () => {
  for (const seed of [1, 2, 3]) {
    const player = begin(seed, { pause: 0.5, night: 5.5 }); // about the fastest that was ever measured
    const first = judgeNow(player);
    let notes = first.notes;
    while (player.day < 150) {
      player.playDay();
      const next = judgeNow(player, notes);
      assert.equal(next.trouble, null, `seed ${seed}, day ${player.day}`);
      notes = next.notes;
      const isShort = player.day <= STEADY.days; // nobody keeps this up for longer without the server seeing it
      if (isShort) assert.equal(judgeNow(player, first.notes).trouble, null, `seed ${seed}, day ${player.day}, all at once`);
    }
  }
  const player = begin(4);
  const { notes } = judgeNow(player);
  player.pass(MINUTE);
  const isBelieved = (days, answers) => {
    const kingdom = change(player.save(), (copy) => { copy.day += days; copy.decisions = 0; copy.stories.answers += answers; });
    return judge({ kingdom, savedAt: player.now, notes, now: player.now }).trouble === null;
  };
  const mostNights = Math.floor((MINUTE + FASTEST.half) / (FASTEST.night + FASTEST.answer));
  assert.deepEqual([isBelieved(mostNights, mostNights), isBelieved(mostNights + 1, mostNights + 1)], [true, false]);
});

// ---- the people who come every evening by themselves
const mostArriving = (people) => mostArrivals(people, NUMBERS.growth);

test('in the happiest kingdom everybody who arrives is believed, with every save, with each one alone, and after many days', () => {
  for (const seed of [1, 2, 3, 4]) {
    const player = begin(seed, { happiest: 100 });
    const first = judgeNow(player);
    let notes = null;
    while (player.day < 60) {
      player.playDay();
      player.pass(11 * MINUTE); // so that every save becomes the one to compare with
      const results = [judgeNow(player, notes), judgeNow(player), judgeNow(player, first.notes)];
      const troubles = results.map(({ trouble }) => trouble);
      assert.deepEqual(troubles, [null, null, null], `seed ${seed}, day ${player.day}`);
      notes = results[0].notes;
    }
  }
});

test('of the people who arrive in the evenings as many are believed as the happiest kingdom can get, and hardly more', () => {
  for (const people of [15, 100, 1000, 50000]) {
    const player = begin(5, { says: () => false });
    player.playDay();
    const { notes } = judgeNow(player);
    notes.proof.facts.people = people; // as if there had been so many at the last good save
    const { left } = notes.proof;
    for (const nights of [1, 7, 30]) {
      const later = begin(5, { says: () => false });
      while (later.day < player.day + nights) later.playDay();
      const mornings = Array.from({ length: nights });
      const withArrivals = (crowd) => mornings.reduce((before) => before + mostArriving(before), crowd);
      const most = withArrivals(people);
      const isBelieved = (count) => {
        const kingdom = change(later.save(), (copy) => { copy.stock.people = count; });
        return judge({ kingdom, savedAt: later.now, notes, now: later.now }).trouble === null;
      };
      const others = left.people + (NUMBERS.mornings.people + NUMBERS.innPerDay) * nights; // presents of the morning, and the inn
      const mostWithOthers = withArrivals(people + others) + 1;
      assert.ok(isBelieved(most), `${people} people, ${nights} nights: ${most}`);
      assert.ok(!isBelieved(mostWithOthers), `${people} people, ${nights} nights: more than ${mostWithOthers}`);
    }
  }
});

test('without a night nobody arrives, and the same night does not bring people twice', () => {
  const player = begin(6, { says: () => false });
  while (player.day < 4) player.playDay();
  const { notes } = judgeNow(player);
  const arriving = mostArriving(player.stock.amounts().people);
  const { left } = notes.proof; // who can still come from the inn today
  const isBelieved = (more) => {
    const kingdom = change(player.save(), (copy) => { copy.stock.people += more; });
    return judge({ kingdom, savedAt: player.now, notes, now: player.now }).trouble === null;
  };
  assert.deepEqual([isBelieved(left.people), isBelieved(left.people + 1)], [true, false]);
  let last = notes;
  let taken = 0;
  player.playDay();
  for (let i = 0; i < 40; i += 1) {
    player.pass(11 * MINUTE);
    const lie = change(player.save(), (copy) => { copy.stock.people += taken + 1; });
    const result = judge({ kingdom: lie, savedAt: player.now, notes: last, now: player.now });
    if (result.trouble) break;
    taken += 1;
    last = result.notes;
  }
  assert.ok(taken <= left.people + arriving + NUMBERS.innPerDay + NUMBERS.mornings.people + 1, `${taken} people were invented in one night`);
});

test('the evening is believed with its tax and its new people, but only once a day', () => {
  for (const seed of [11, 12, 13]) {
    const player = begin(seed, { happiest: 100 });
    let { notes } = judgeNow(player);
    while (player.day < 30) {
      const wanted = player.audience.countOf(player.day);
      while (player.decisions < wanted) player.answerOne();
      player.receiveLateGifts();
      player.pass(11 * MINUTE);
      const evening = judgeNow(player, notes);
      assert.deepEqual([evening.trouble, judgeNow(player).trouble], [null, null], `seed ${seed}, evening ${player.day}`);
      player.sleep();
      player.pass(11 * MINUTE);
      const morning = judgeNow(player, evening.notes);
      assert.deepEqual([morning.trouble, judgeNow(player).trouble], [null, null], `seed ${seed}, morning ${player.day}`);
      notes = morning.notes;
    }
  }
  const poor = begin(14, { says: () => false });
  playUntil(poor, 5);
  const { notes } = judgeNow(poor);
  const lie = change(poor.save(), (copy) => { copy.stock.gold += NUMBERS.eveningTax + 1; });
  assert.equal(judge({ kingdom: lie, savedAt: poor.now, notes, now: poor.now }).trouble, TROUBLE.impossible);
});

test('in the older games never more people arrived than today, so a page that is still open there stays in the ranking', () => {
  const { peopleForOne, factor } = NINTH_NUMBERS.arrivals;
  for (let people = 0; people < 100000; people += 1) {
    const arrivedThen = Math.floor(factor * Math.sqrt(people / peopleForOne));
    assert.ok(arrivedThen <= mostArriving(people), `${people} people`);
  }
});

test('those who arrived pay taxes as well, also when they have left again', () => {
  let allTaxes = 0;
  for (const seed of [31, 32, 33]) {
    const isRich = ({ change: asked = {} }) => (asked.gold ?? 0) < 0;
    const player = begin(seed, { happiest: 100, says: (request) => isRich(request) || request.id === NUMBERS.taxes.collector });
    let notes = null;
    let taxes = 0;
    while (player.day < 60) {
      const isTaxDay = player.queue.some(({ id }) => id === NUMBERS.taxes.collector);
      if (isTaxDay) taxes += 1;
      player.playDay();
      if (player.day % 2 === 0) player.stock.changeTo({ ...player.stock.amounts(), people: 5 }); // they move away
      const result = judgeNow(player, notes);
      assert.deepEqual([result.trouble, judgeNow(player).trouble], [null, null], `seed ${seed}, day ${player.day}`);
      notes = result.notes;
    }
    allTaxes += taxes;
  }
  assert.ok(allTaxes > 9, `only ${allTaxes} taxes`);
});

const isSpender = ({ change = {}, mission }) => (change.gold ?? 0) < 0 || mission?.everyEvening?.gold < 0; // buys whatever the guests offer, and nothing brings gold but taxes

test('debts and taxes are part of an honest kingdom', { skip: openGame(1).realm ? false : 'this game has no debts' }, () => {
  let taxCount = 0;
  let debtCount = 0;
  for (const seed of [31, 32, 33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50]) {
    const says = (request, random) => request.id === 'tax-collector' || isSpender(request) || (seed % 2 === 0 && random() < 0.5);
    const player = begin(seed, { says, luck: 0 });
    let notes = null;
    while (player.day < 60) {
      const count = player.audience.countOf(player.day);
      while (player.decisions < count) {
        const isTax = player.queue[0].id === 'tax-collector';
        player.answerOne();
        taxCount += isTax ? 1 : 0;
        const { gold } = player.stock.amounts();
        debtCount += gold < 0 ? 1 : 0;
        if (seed % 3 === 0) player.pass(11 * MINUTE);
        const result = judgeNow(player, notes);
        assert.deepEqual([result.trouble, judgeNow(player).trouble], [null, null], `seed ${seed}, day ${player.day}, ${gold} gold`);
        assert.equal(result.gold, Math.floor(player.stock.amountOf('gold'))); // with a master, the ships pay in the meantime
        notes = result.notes;
      }
      player.playDay();
    }
  }
  assert.equal(taxCount > 20 && debtCount > 100, true, `${taxCount} taxes, ${debtCount} times in debt`);
});

// So only the presents and the inn bring people, and nothing else can hide a mistake.
function bringsNobody({ id, change: { people = 0 } = {} }) {
  const entries = [NUMBERS, SECOND_NUMBERS, FIRST_NUMBERS].map(({ guests }) => guests[id]);
  const everBrought = entries.some((guest) => guest?.people.visits.some((amount) => amount > 0));
  return people <= 0 && !everBrought;
}

// Made with HonestPlayer in the folders of the two older games: rich kingdoms and one in debt of each, and one that gets the same
// present several times every morning.
test('kingdoms that began in an older game stay in the ranking, and go on in the game of today', async () => {
  const text = await readFile(new URL('./older-kingdoms.json', import.meta.url), 'utf8');
  const olderKingdoms = JSON.parse(text);
  const openedAt = [Date.UTC(2026, 11, 26), Date.UTC(2026, 11, 30), START, Date.UTC(2027, 1, 1)];
  olderKingdoms.forEach(({ game: name, now: savedAt, kingdom }, i) => {
    openedAt.forEach((now) => {
      const label = `${name} game, day ${kingdom.day}`;
      const old = judge({ kingdom, savedAt, notes: null, now });
      assert.equal(old.trouble, null, label);
      const player = HonestPlayer.goOn(openGame(40 + i), structuredClone(kingdom), { now: savedAt, says: bringsNobody });
      player.stayAway((now - savedAt) / 1000);
      let { notes } = old;
      const check = () => {
        player.pass(11 * MINUTE); // so that every save becomes the one to compare with
        const result = judgeNow(player, notes);
        assert.deepEqual([result.trouble, judgeNow(player).trouble], [null, null], `${label}, now ${player.day}`);
        notes = result.notes;
      };
      while (player.day < kingdom.day + 12) {
        check();
        player.playDay();
        check();
      }
    });
  });
});

test('many days without a connection can be sent at once', () => {
  const player = begin(7);
  playUntil(player, 3);
  const { notes } = judgeNow(player);
  playUntil(player, 30);
  assert.equal(judgeNow(player, notes).trouble, null);
  const sentLater = player.now + 5 * 24 * HOUR * 1000;
  assert.equal(judgeNow(player, notes, { now: sentLater }).trouble, null);
});

test('another device: the kingdom that the player keeps is ranked, the older one as well', () => {
  const one = begin(8);
  const other = begin(9);
  playUntil(one, 12);
  playUntil(other, 6);
  const { notes } = judgeNow(one);
  assert.equal(judgeNow(other, notes, { isChosen: true }).trouble, null);
  assert.equal(judgeNow(other, notes).trouble, null, 'a new kingdom after "Start a new kingdom"');
});

test('a clock that is wrong does not hurt', () => {
  const player = begin(10);
  playUntil(player, 5);
  const inOneYear = player.now + 365 * 24 * HOUR * 1000;
  const { notes, trouble } = judgeNow(player, null, { savedAt: inOneYear });
  assert.equal(trouble, null);
  playUntil(player, 6);
  assert.equal(judgeNow(player, notes, { savedAt: 1 }).trouble, null);
});

test('eight hours without a connection come in one save, and the ranking believes it', () => {
  for (const seed of [71, 72, 73]) {
    const player = begin(seed, { pause: 4, night: 12 }); // 40 seconds for a day
    const accountSince = player.now;
    player.answerOne();
    const { notes } = judgeNow(player, null, { accountSince });
    const end = player.now + 8 * HOUR * 1000;
    while (player.now < end) player.playDay();
    const results = [judgeNow(player, notes, { accountSince }), judgeNow(player, null, { accountSince }), judgeNow(player, notes, { accountSince, isChosen: true })];
    const troubles = results.map(({ trouble }) => trouble);
    assert.deepEqual(troubles, [null, null, null], `seed ${seed}, day ${player.day}`);
  }
});

test('two devices of a new account: a fast player may keep either kingdom, also one that the server has never seen', () => {
  for (const seed of [74, 75]) {
    const values = { pause: 1.2, night: 8 }; // taps without reading much
    const one = begin(seed, values);
    const accountSince = one.now;
    let { notes } = judgeNow(one, null, { accountSince });
    while (one.day < 260) {
      one.playDay();
      const result = judgeNow(one, notes, { accountSince });
      assert.equal(result.trouble, null, `seed ${seed}, day ${one.day}`);
      notes = result.notes;
    }
    const other = begin(seed + 10, values);
    playUntil(other, 255);
    other.now = one.now;
    const kept = judgeNow(other, notes, { accountSince, isChosen: true });
    assert.equal(kept.trouble, null, 'the kingdom of the other device');
    const back = judgeNow(one, kept.notes, { accountSince, isChosen: true });
    assert.equal(back.trouble, null, 'and the first one again');
    one.playDay();
    assert.equal(judgeNow(one, back.notes, { accountSince }).trouble, null, 'and on with it');
  }
});

// ---- cheating
// The largest day that is believed at this moment, with one answer for every day.
function furthestDay(kingdom, notes, now, values = {}) {
  let believed = 1;
  let refused = 100000;
  while (refused - believed > 1) {
    const day = Math.floor((believed + refused) / 2);
    const lie = change(kingdom, (copy) => {
      copy.day = day;
      copy.decisions = 0;
      copy.stories.answers = day * 7;
    });
    const { trouble } = judge({ kingdom: lie, savedAt: now, notes, now, ...values });
    if (trouble === null) believed = day;
    else refused = day;
  }
  return believed;
}

test('nobody invents more days than there was time for since the account was made', () => {
  const player = begin(76);
  const kingdom = player.save();
  const accountSince = player.now;
  const after = (hours, values = {}) => furthestDay(kingdom, null, accountSince + hours * HOUR * 1000, { accountSince, ...values });
  assert.ok(after(1 / 60) < 15, `${after(1 / 60)} days after a minute`);
  assert.ok(after(1) < 160, `${after(1)} days after an hour`);
  assert.ok(after(24) < 1500, `${after(24)} days after a day`);
  assert.ok(after(96) < 3200, `${after(96)} days after four days`);
  assert.equal(after(1, { isChosen: true }), after(1), 'also not by choosing it');
});

test('an account from before everybody needed one keeps its kingdom, although that is older', () => {
  const accountSince = Date.UTC(2026, 11, 25, 20);
  const player = begin(77, { now: accountSince - 24 * HOUR * 1000 });
  playUntil(player, 40);
  player.now = accountSince + MINUTE * 1000;
  assert.equal(judgeNow(player, null, { accountSince }).trouble, null);
  assert.equal(judgeNow(player).trouble, null, 'and when nobody knows since when there is an account');
});

test('gold, people and days that were typed in are noticed in a kingdom that the server knows', () => {
  const player = begin(11);
  playUntil(player, 15);
  const { notes } = judgeNow(player);
  player.pass(MINUTE);
  const kingdom = player.save();
  const edits = [
    (copy) => { copy.stock.gold += 5000; },
    (copy) => { copy.fleet.gold += 5000; },
    (copy) => { copy.stock.people += 10; },
    (copy) => { copy.fleet.guests += 500; },
    (copy) => { copy.day += 50; },
    (copy) => { copy.day += 10; copy.stories.answers += 70; },
    (copy) => { copy.day += 20; copy.stories.answers += 20; copy.stock.people += 260; copy.decisions = 0; },
    (copy) => { copy.fleet.levels.sails = 9999; },
    (copy) => { copy.fleet.ships = Array(500).fill(copy.fleet.ships[0]); },
  ];
  edits.forEach((edit) => {
    const lie = change(kingdom, edit);
    const result = judge({ kingdom: lie, savedAt: player.now, notes, now: player.now });
    const { trouble, gold, people, day } = result;
    assert.deepEqual({ trouble, gold, people, day }, { trouble: TROUBLE.impossible, gold: null, people: null, day: null }, String(edit));
    assert.equal(result.notes, notes, 'it is compared with the last good save again');
  });
  assert.equal(judge({ kingdom, savedAt: player.now, notes, now: player.now }).trouble, null, 'the true kingdom still counts');
});

test('a penalty for a stopped mission can lead into debt, but only when there was such a mission', { skip: openGame(1).realm ? false : 'this game has no debts' }, () => {
  const player = begin(18, { says: (request) => !isSpender(request), luck: 0 });
  playUntil(player, 12);
  const withPenalty = (yeses) => change(player.save(), (copy) => {
    copy.queue[0] = { id: 'revenge-telon-pusk', isForced: true };
    copy.guests.history['telon-pusk'].visitsDone = yeses;
  });
  const afterTax = (notes, yeses) => {
    const kingdom = change(withPenalty(yeses), (copy) => { copy.stock.gold += 150; copy.queue[0] = { id: 'tax-collector', isForced: true }; });
    return judge({ kingdom, savedAt: player.now, notes, now: player.now }).trouble;
  };
  const judged = (yeses) => judge({ kingdom: withPenalty(yeses), savedAt: player.now, notes: null, now: player.now });
  const { notes: stopped, trouble } = judged(1);
  const { notes: neverBegan } = judged(0);
  player.pass(MINUTE);
  assert.equal(trouble, null);
  assert.equal(afterTax(stopped, 1), null);
  assert.equal(afterTax(neverBegan, 0), TROUBLE.impossible);
});

test('a tax is only believed when there were debts', { skip: openGame(1).realm ? false : 'this game has no debts' }, () => {
  const player = begin(18, { says: (request) => !isSpender(request), luck: 0 });
  playUntil(player, 12);
  const { notes } = judgeNow(player);
  player.pass(MINUTE);
  const richer = change(player.save(), (copy) => { copy.stock.gold += 150; });
  assert.equal(judge({ kingdom: richer, savedAt: player.now, notes, now: player.now }).trouble, TROUBLE.impossible);
  const expecting = change(richer, (copy) => { copy.queue[0] = { id: 'tax-collector', isForced: true }; });
  assert.equal(judge({ kingdom: expecting, savedAt: player.now, notes, now: player.now }).trouble, TROUBLE.impossible, 'not by naming the collector either');
  const deeper = change(player.save(), (copy) => { copy.stock.gold = -201; });
  assert.equal(judge({ kingdom: deeper, savedAt: player.now, notes, now: player.now }).trouble, TROUBLE.impossible, 'nobody can owe more');
});

test('a tax is as large as the debts allow, and no larger', { skip: openGame(1).realm ? false : 'this game has no debts' }, () => {
  const player = begin(19, { says: isSpender, luck: 0 });
  const isCollectorNext = () => player.queue[0].id === 'tax-collector';
  while (!isCollectorNext()) {
    if (player.decisions < player.audience.countOf(player.day)) player.answerOne();
    else player.sleep();
  }
  const { notes, trouble } = judgeNow(player);
  assert.equal(trouble, null);
  const { gold: owned } = player.stock.amounts();
  player.says = () => true;
  player.answerOne();
  const { gold } = player.stock.amounts();
  assert.equal(owned < 0 && gold > 0, true, `${owned} gold before the tax, ${gold} after it`);
  assert.equal(judgeNow(player, notes).trouble, null, 'the tax of the game');
  const richerBy = (more) => {
    const kingdom = change(player.save(), (copy) => { copy.stock.gold += more; });
    return judge({ kingdom, savedAt: player.now, notes, now: player.now }).trouble;
  };
  assert.equal(richerBy(300), TROUBLE.impossible);
  assert.equal(richerBy(1e11), TROUBLE.impossible);
});

// The harbour is gone, but older kingdoms that had it are still ranked: whatever their ships can have brought is believed.
const LAST = -1;
const { harbour: HARBOUR } = NUMBERS;
const goldPerHourOf = (ships, isWhole) => {
  const { plain, best } = HARBOUR.goldPerMinute[ships - 1];
  const perMinute = isWhole ? best.at(LAST).at(LAST) : plain[0][0];
  return perMinute * 60;
};
const withHarbour = (kingdom) => change(kingdom, (copy) => { copy.stories.facts.push(NUMBERS.facts.harbour); });
function withWholeFleet(kingdom) {
  const { costs } = HARBOUR;
  return change(withHarbour(kingdom), (copy) => {
    copy.stories.facts.push(...NUMBERS.facts.better);
    copy.fleet.ships = costs.ships.map(() => 0);
    copy.fleet.levels = { sails: costs.sails.length, hold: costs.hold.length, chest: costs.chest.length };
  });
}

test('the ships of a new account have sailed no longer than there is this account', () => {
  const player = begin(12);
  const kingdom = withWholeFleet(player.save());
  kingdom.stock.gold = 50000;
  const troubleSince = (accountSince) => judge({ kingdom, savedAt: player.now, notes: null, now: player.now, accountSince }).trouble;
  assert.equal(troubleSince(player.now - HOUR * 1000), TROUBLE.impossible, 'an account of one hour');
  assert.equal(troubleSince(null), null, 'the ships can have sailed since the first day of the game');
});

test('the crews rest, so waiting for some days is not worth much', () => {
  const player = begin(22, { says: () => true }); // with a few seeds (1 to 3 of 40) the kingdom may still get so much gold in another way
  playUntil(player, 14);
  const old = withHarbour(player.save());
  const { notes } = judge({ kingdom: old, savedAt: player.now, notes: null, now: player.now });
  const now = player.now + 72 * HOUR * 1000;
  const goldPerHour = goldPerHourOf(1, false);
  const waitedWith = (gold) => {
    const kingdom = change(old, (copy) => { copy.stock.gold += gold; });
    return judge({ kingdom, savedAt: now, notes, now }).trouble;
  };
  assert.equal(waitedWith(goldPerHour), null);
  assert.equal(waitedWith(goldPerHour * 72 * 0.3), TROUBLE.impossible);
});

test('a kingdom that nobody has seen before must be possible as well', () => {
  const player = begin(12);
  playUntil(player, 15);
  const kingdom = player.save();
  const edits = [
    (copy) => { copy.stock.gold += 1e6; },
    (copy) => { copy.stock.people += 700; },
    (copy) => { copy.day = 900; },
    (copy) => { copy.day = 100; copy.stock.people += 600; },
    (copy) => { copy.day = 1; },
    (copy) => { Object.values(copy.guests.history).forEach((past) => { past.visitsDone = 900; }); },
  ];
  edits.forEach((edit) => {
    const lie = change(kingdom, edit);
    assert.equal(judge({ kingdom: lie, savedAt: player.now, notes: null, now: player.now }).trouble, TROUBLE.impossible, String(edit));
  });
});

test('the time of the ships is used only once, however often somebody saves', () => {
  const player = begin(13);
  playUntil(player, 15);
  const start = player.now;
  let { notes } = judgeNow(player);
  const kingdom = player.save();
  const { gold } = kingdom.stock;
  let best = gold;
  for (let minute = 1; minute <= 120; minute += 1) {
    const now = start + minute * MINUTE * 1000;
    for (const step of [1000, 100, 10, 1]) {
      const lie = change(kingdom, (copy) => { copy.stock.gold = best + step; });
      const result = judge({ kingdom: lie, savedAt: now, notes, now });
      if (result.trouble === null) {
        best += step;
        notes = result.notes;
      }
    }
  }
  const { notes: firstNotes } = judgeNow({ save: () => kingdom, now: start });
  const lie = change(kingdom, (copy) => { copy.stock.gold = best * 1.2 + 60; });
  const atOnce = judge({ kingdom: lie, savedAt: start, notes: firstNotes, now: start + 120 * MINUTE * 1000 });
  assert.equal(atOnce.trouble, TROUBLE.impossible, 'many small lies give hardly more than a single one');
});

// Somebody who does not play, and only adds the same small amount every ten minutes.
function smallLies(kingdom, start, step, hours) {
  let { notes } = judge({ kingdom, savedAt: start, notes: null, now: start });
  const { gold: before } = kingdom.stock;
  let gold = before;
  for (let count = 1; count <= hours * 6; count += 1) {
    const now = start + count * 10 * MINUTE * 1000;
    const lie = change(kingdom, (copy) => { copy.stock.gold = gold + step; });
    const result = judge({ kingdom: lie, savedAt: now, notes, now });
    if (result.trouble === null) {
      gold += step;
      notes = result.notes;
    }
  }
  return gold - before;
}

test('many small lies bring hardly more than the crews can sail', () => {
  const player = begin(23);
  playUntil(player, 40);
  const kingdom = withWholeFleet(player.save());
  const hours = 72;
  const nights = hours * NUMBERS.harbour.sailing.perHour; // minutes
  const atOnce = 80; // minutes that can have been left from before, and the fish; they count only once
  const most = ((nights + atOnce) / 60) * goldPerHourOf(HARBOUR.costs.ships.length, true);
  for (const step of [1, 5, 10, 20, 32, 50]) {
    const gold = smallLies(kingdom, player.now, step, hours);
    assert.equal(gold <= most, true, `${gold} gold with steps of ${step}, and at most ${most} are possible`);
  }
});

// ---- the mark of the admin panel
test('the mark cannot be taken off, also not by calling the same kingdom a new one', () => {
  const player = begin(14);
  playUntil(player, 10);
  const clean = judgeNow(player);
  const kingdom = player.save();
  for (const mark of [1, 0, null, 'x']) {
    const marked = judge({ kingdom: { ...kingdom, panelChanges: mark }, savedAt: player.now, notes: clean.notes, now: player.now });
    assert.deepEqual([marked.trouble, marked.gold, marked.people], [TROUBLE.marked, null, null]);
    const tricks = [
      kingdom, change(kingdom, (copy) => { copy.stories.jobs.reverse(); }), change(kingdom, (copy) => { copy.stories.jobs = []; }),
      change(kingdom, (copy) => { copy.day = 1; }), change(kingdom, (copy) => { copy.stories.answers = 0; }),
    ];
    let { notes } = marked;
    tricks.forEach((trick) => {
      [false, true].forEach((isChosen) => {
        const result = judge({ kingdom: trick, savedAt: player.now, isChosen, notes, now: player.now });
        assert.equal(result.trouble === null, false);
        notes = result.notes;
      });
    });
  }
});

test('after the mark a truly new kingdom counts, when the server has seen its first day', () => {
  const old = begin(15);
  playUntil(old, 10);
  const { notes } = judge({ kingdom: { ...old.save(), panelChanges: 2 }, savedAt: old.now, notes: null, now: old.now });
  const fresh = begin(16, { now: old.now });
  fresh.answerOne();
  const first = judgeNow(fresh, notes);
  assert.equal(first.trouble, null);
  playUntil(fresh, 12);
  const later = judgeNow(fresh, first.notes);
  assert.equal(later.trouble, null);
  assert.equal(later.notes.markedAt, notes.markedAt, 'never forgotten');
  assert.equal(judgeNow(old, later.notes).trouble, TROUBLE.marked, 'the old kingdom again, without its mark');
  assert.equal(judgeNow(old, later.notes, { isChosen: true }).trouble, TROUBLE.marked);
  assert.equal(judgeNow(fresh, notes).trouble, TROUBLE.marked, 'a new one whose beginning was never seen');
});

test('any JSON is judged without an error', () => {
  const player = begin(17);
  playUntil(player, 4);
  const kingdom = player.save();
  const values = [null, -1, 1.5, 1e300, 'x', [], {}, [[]], true];
  const paths = ['day', 'decisions', 'stock', 'stories', 'guests', 'fleet'];
  const parts = [['stock', 'gold'], ['stock', 'people'], ['stories', 'answers'], ['stories', 'facts'], ['stories', 'jobs'], ['guests', 'history'], ['fleet', 'ships'], ['fleet', 'levels'], ['fleet', 'gold']];
  values.forEach((value) => {
    const broken = paths.map((path) => ({ ...kingdom, [path]: value }));
    const deeper = parts.map(([path, key]) => ({ ...kingdom, [path]: { ...kingdom[path], [key]: value } }));
    [...broken, ...deeper].forEach((one) => {
      const result = judge({ kingdom: one, savedAt: player.now, notes: null, now: player.now });
      assert.equal(result.gold === null || Number.isSafeInteger(result.gold), true);
    });
  });
  const strange = JSON.parse('{"__proto__": {"visitsDone": 5}, "constructor": {"visitsDone": 5}, "toString": {"visitsDone": 3}}');
  const result = judge({ kingdom: { ...kingdom, guests: { ...kingdom.guests, history: strange } }, savedAt: player.now, notes: null, now: player.now });
  assert.equal(typeof result, 'object');
});

// ---- what guests bring in the evening, see src/quests/effects.js
test('gold and people that come later are believed on every evening', () => {
  const says = ({ change = {} }) => (change.people ?? 0) >= 0; // gold, bread and people, now and later
  for (const seed of [51, 52, 53, 54]) {
    const player = begin(seed, { says, luck: 0 });
    let notes = null;
    const check = () => {
      player.pass(11 * MINUTE); // so that every save becomes the one to compare with
      const result = judgeNow(player, notes);
      assert.deepEqual([result.trouble, judgeNow(player).trouble], [null, null], `seed ${seed}, day ${player.day}, ${player.decisions} answers`);
      notes = result.notes;
    };
    let mostRunning = 0;
    while (player.day < 25) {
      while (player.decisions < player.audience.countOf(player.day)) {
        player.answerOne();
        check();
      }
      mostRunning = Math.max(mostRunning, player.audience.effects.running.length);
      player.receiveLateGifts();
      check();
      player.sleep();
      check();
    }
    assert.ok(mostRunning > 3, `seed ${seed}: ${mostRunning}`);
  }
});

test('what the friends of Al Liance bring is believed as often as they were heard, and not more often', () => {
  const player = begin(61, { luck: 0 });
  const { audience } = player;
  const diplomat = audience.guestBook.requestOf('al-liance');
  audience.begin(diplomat, player.day);
  let notes = null;
  while (player.day < 42) {
    while (player.decisions < audience.countOf(player.day)) player.answerOne();
    player.pass(11 * MINUTE);
    const result = judgeNow(player, notes);
    assert.equal(result.trouble, null, `day ${player.day}`);
    notes = result.notes;
    player.receiveLateGifts();
    player.sleep();
  }
  const { heard } = audience.effects;
  assert.ok(Object.keys(heard).length >= 8, JSON.stringify(heard));
  const kingdom = player.save();
  const isRefused = (heardMore) => {
    const lie = change(kingdom, ({ effects }) => { effects.heard = heardMore; });
    return judge({ kingdom: lie, savedAt: player.now, notes: null, now: player.now }).trouble !== null;
  };
  assert.ok(isRefused({ ...heard, 'envoy-hussar': 99999 }));
  assert.ok(isRefused({ 'ben-the-carpenter': 5 }), 'only envoys are counted there');
});

// The game before the effects brought the presents in the morning, and neither its saves nor the notes about them know them.
test('a kingdom with presents that began before the effects goes on without a break', () => {
  const player = begin(56, { says: bringsNobody, luck: 0 });
  const { guestBook } = player.audience;
  guestBook.morningGifts = { gold: 1, people: 1 };
  let notes = null;
  const checkOld = () => {
    player.pass(11 * MINUTE);
    const kingdom = change(player.save(), (copy) => { delete copy.effects; });
    const result = judge({ kingdom, savedAt: player.now, notes, now: player.now });
    assert.equal(result.trouble, null, `old game, day ${player.day}`);
    notes = structuredClone(result.notes);
    delete notes.proof.facts.owed;
  };
  const check = () => {
    player.pass(11 * MINUTE);
    const result = judgeNow(player, notes);
    assert.equal(result.trouble, null, `day ${player.day}`);
    notes = result.notes;
  };
  const { game } = player;
  const { partsOfAnswer } = game;
  game.partsOfAnswer = null;
  while (player.day < 8) {
    while (player.decisions < player.audience.countOf(player.day)) player.answerOne();
    checkOld();
    player.sleep();
    player.stock.apply(guestBook.morningGifts);
    checkOld();
  }
  player.answerOne();
  checkOld();
  game.partsOfAnswer = partsOfAnswer;
  while (player.day < 20) {
    while (player.decisions < player.audience.countOf(player.day)) player.answerOne();
    check();
    player.receiveLateGifts();
    check();
    player.sleep();
    check();
  }
});

test('nobody gets ranked by inventing what is still to come, or by getting it twice', () => {
  const player = begin(55, { says: ({ id }) => id === 'poppy-the-baker', luck: 0 });
  player.answerOne();
  const { notes } = judgeNow(player);
  player.pass(11 * MINUTE);
  const isBelieved = (edit) => judge({ kingdom: change(player.save(), edit), savedAt: player.now, notes, now: player.now }).trouble === null;
  assert.ok(isBelieved(() => {}));
  assert.ok(!isBelieved((copy) => { copy.effects.running.push({ id: 'x', left: { gold: 5000 }, evenings: 2 }); }));
  assert.ok(!isBelieved((copy) => { copy.effects.running.push({ id: 'x', left: { people: 50 }, evenings: 2 }); }));
  assert.ok(!isBelieved((copy) => { copy.effects.running.push({ id: 'x', left: { gold: -5000 }, evenings: 2 }); copy.stock.gold += 5000; }));
  assert.ok(!isBelieved((copy) => { copy.stock.gold += 5000; }));
});

// ---- the Dark One gives a fifth of the gold that the king has, and never more than 300. In the first version of the game there was no
// limit, so until GIFTS_HAVE_LIMIT the server believes the whole fifth.
const DARK_ONE = 'the-dark-one';

// A king who pays for nothing, so his purse is as full as it can be, and the Dark One comes as often as he may.
function richPlayer(seed, now = START) {
  let lastGift = -99;
  const gifts = [];
  const player = begin(seed, {
    now,
    happiest: 100,
    says: (request) => {
      if (request.id === DARK_ONE) return player.day - lastGift >= NUMBERS.purseGift.days;
      return (request.change?.gold ?? 0) >= 0 && !request.mission && !request.sells;
    },
  });
  const { guestBook } = player.audience;
  const answerOne = () => {
    const isTime = player.decisions === 0 && player.day - lastGift >= NUMBERS.purseGift.days;
    const isThere = player.queue.some(({ id }) => id === DARK_ONE);
    if (isTime && !isThere) player.queue[0] = player.audience.introduce(guestBook.requestOf(DARK_ONE));
    const [{ id }] = player.queue;
    const visitsBefore = guestBook.planner.history.get(DARK_ONE).visitsDone;
    const { gold } = player.stock.amounts();
    player.answerOne();
    const isThanked = id === DARK_ONE && guestBook.planner.history.get(DARK_ONE).visitsDone > visitsBefore;
    if (!isThanked) return;
    lastGift = player.day;
    gifts.push({ purse: gold, gift: player.stock.amounts().gold - gold });
  };
  const playDay = () => {
    while (player.decisions < player.audience.countOf(player.day)) answerOne();
    player.receiveLateGifts();
    player.sleep();
  };
  return { player, gifts, playDay };
}

test('the gift of the Dark One is believed, however full the purse is, with every save and with each one alone', () => {
  const allGifts = [];
  for (const seed of [1, 2, 3]) {
    const { player, gifts, playDay } = richPlayer(seed);
    let notes = null;
    while (player.day < 64) {
      playDay();
      player.pass(11 * MINUTE);
      const result = judgeNow(player, notes);
      const alone = judgeNow(player);
      assert.deepEqual([result.trouble, alone.trouble], [null, null], `seed ${seed}, day ${player.day}, ${JSON.stringify(gifts)}`);
      notes = result.notes;
    }
    assert.ok(gifts.length >= 5, `${gifts.length} gifts`);
    gifts.forEach(({ purse, gift }) => assert.equal(gift, Math.min(300, Math.max(100, Math.round(purse * 0.2)))));
    allGifts.push(...gifts);
  }
  assert.ok(allGifts.some(({ gift }) => gift === 300), 'the largest gift was there as well');
});

// A rich king whose traps and quests are all over, because one that still runs could bring gold as well.
function richPlayerWithoutStories(seed, now = START) {
  const { player, playDay } = richPlayer(seed, now);
  const { late } = player.audience;
  const canBringGold = (id) => (NUMBERS.guests[`late-${id}`]?.gold.again ?? 0) > 0;
  const isWaiting = () => player.day < 40 || player.stock.amounts().gold <= 1500 || Object.keys(late.running).some(canBringGold);
  while (isWaiting()) playDay();
  player.pass(11 * MINUTE);
  return player;
}

// One more visit on the same day, or on a later one, that brought so much gold.
function withGift(kingdom, { visits, gold, days = 0 }) {
  return change(kingdom, (copy) => {
    copy.guests.history[DARK_ONE].visitsDone += visits;
    copy.stories.answers += days * 7 + visits;
    copy.day += days;
    copy.stock.gold += gold;
  });
}

test('nobody gets more from the Dark One than the most that he gives', () => {
  const player = richPlayerWithoutStories(4);
  const { notes } = judgeNow(player);
  const saved = player.save();
  const { most } = NUMBERS.purseGift;
  const now = player.now + 11 * MINUTE * 1000;
  const troubleWith = (gift) => judge({ kingdom: withGift(saved, gift), savedAt: now, notes, now }).trouble;
  assert.ok(saved.stock.gold > most / NUMBERS.purseGift.share, `${saved.stock.gold} gold`);
  assert.equal(troubleWith({ visits: 1, gold: most }), null);
  assert.equal(troubleWith({ visits: 0, gold: most }), TROUBLE.impossible, 'without a visit');
  assert.equal(troubleWith({ visits: 1, gold: most * 1.5 }), TROUBLE.impossible, 'more than he gives');
});

test('before the limit nobody gets more from him than a fifth of the purse, or oftener than he comes', () => {
  const player = richPlayerWithoutStories(4, GIFTS_HAVE_LIMIT - 7 * 24 * HOUR * 1000);
  const { notes } = judgeNow(player);
  const saved = player.save();
  saved.stock.gold = 6000; // a purse from the first version
  const { proof } = notes;
  const known = { ...notes, proof: { ...proof, facts: { ...proof.facts, gold: 6000 } } };
  const fifth = saved.stock.gold * 0.2;
  const now = player.now + 11 * MINUTE * 1000;
  const troubleWith = (gift) => judge({ kingdom: withGift(saved, gift), savedAt: now, notes: known, now }).trouble;
  assert.equal(troubleWith({ visits: 1, gold: fifth }), null);
  assert.equal(troubleWith({ visits: 0, gold: fifth }), TROUBLE.impossible, 'without a visit');
  assert.equal(troubleWith({ visits: 1, gold: fifth * 2.5 }), TROUBLE.impossible, 'half a purse');
  // Every day another visit with a fifth: after the spare one the store is empty.
  let step = { kingdom: saved, notes: known, now };
  let believed = 0;
  while (believed < 8) {
    const gold = step.kingdom.stock.gold * 0.2;
    const kingdom = withGift(step.kingdom, { visits: 1, gold, days: 1 });
    const result = judge({ kingdom, savedAt: step.now, notes: step.notes, now: step.now });
    if (result.trouble !== null) break;
    believed += 1;
    step = { kingdom, notes: result.notes, now: step.now + 11 * MINUTE * 1000 };
  }
  assert.ok(believed <= 2, `${believed} gifts were believed`);

  const later = GIFTS_HAVE_LIMIT + HOUR * 1000;
  const knownLater = { ...known, proof: { ...known.proof, asOf: later, provenAt: later } };
  const at = later + 11 * MINUTE * 1000;
  const kingdom = withGift(saved, { visits: 1, gold: fifth });
  assert.equal(judge({ kingdom, savedAt: at, notes: knownLater, now: at }).trouble, TROUBLE.impossible, 'since the limit');
});

test('notes from before the gift know nothing about it, and the kingdom goes on', () => {
  const { player, gifts, playDay } = richPlayer(5);
  while (player.day < 30) playDay();
  player.pass(11 * MINUTE);
  const { notes } = judgeNow(player);
  const oldNotes = structuredClone(notes);
  delete oldNotes.proof.left.gifts;
  const giftsThen = gifts.length;
  while (gifts.length === giftsThen) playDay();
  player.pass(11 * MINUTE);
  assert.equal(judgeNow(player, oldNotes).trouble, null);
});
