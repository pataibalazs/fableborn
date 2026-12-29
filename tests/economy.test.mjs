// The whole economy of the hall: how hard is the game? Since every evening brings 50 gold of taxes it is easier than it was
// meant to be, and these are the values of the rules as they are (docs/balance.md). The simulator of tools/balance plays the same
// kingdoms every time. The full table comes from tools/balance/difficulty.js, see docs/balance.md.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { test } from 'node:test';

const require = createRequire(import.meta.url);
const { loadGame } = require('../tools/balance/load-game.js');
const { Kingdom } = require('../tools/balance/kingdom.js');
const { REALM_PLAYERS } = require('../tools/balance/players.js');

const KINGDOMS = 30;
const DAYS = 60;
const MOST_GOLD_ON_THE_LAST_DAY = 1500; // in the middle; it was 400 before the people paid 50 gold every evening
const SMALL_THING = [15, 75]; // gold
const BIG_THING = [100, 250];
const game = loadGame();

function playKingdomOf(player, seed) {
  game.useSeed(seed);
  const kingdom = new Kingdom(game, { player });
  const decisions = [];
  const evenings = [];
  kingdom.onDecision = (decision) => decisions.push(decision);
  for (let day = 1; day <= DAYS; day += 1) {
    if (day > 1) kingdom.startNextDay();
    kingdom.playDay();
    const amounts = kingdom.stock.amounts();
    evenings.push({ day, amounts, mood: game.moodOf(amounts) });
  }
  return { decisions, evenings };
}

const playKingdom = (name, seed) => playKingdomOf(REALM_PLAYERS[name], seed);

function playAll(name) {
  const seeds = Array.from({ length: KINGDOMS }, (_, i) => i + 1);
  return seeds.map((seed) => playKingdom(name, seed));
}

function middleOf(numbers) {
  const sorted = [...numbers].sort((one, other) => one - other);
  const middle = Math.floor(sorted.length / 2);
  return sorted[middle];
}

const isInDebt = ({ amounts }) => amounts.gold < 0; // in the evening
const isOwing = ({ before }) => before.gold < 0; // at a decision
const isStuck = ({ amounts, mood }) => mood === 'unrest' || amounts.gold <= -100;

// The lengths of all the times in a row.
function runsOf(evenings, isMeant) {
  const lengths = [];
  let length = 0;
  evenings.forEach((evening) => {
    if (isMeant(evening)) length += 1;
    else if (length > 0) {
      lengths.push(length);
      length = 0;
    }
  });
  if (length > 0) lengths.push(length);
  return lengths;
}

// Brock takes all the gold, whatever it is, so what he takes is no price.
const isPriceIn = ({ change, request }, [least, most]) => !request.takesAll && -change.gold >= least && -change.gold <= most;

// How many days there are between two things of such a price that the king buys.
function daysBetweenBuying(kingdoms, range, from, until) {
  const decisions = kingdoms.flatMap((kingdom) => kingdom.decisions);
  const bought = decisions.filter((decision) => decision.accepted && decision.day >= from && decision.day <= until && isPriceIn(decision, range));
  const days = kingdoms.length * (until - from + 1);
  return days / bought.length;
}

function firstDayOf(entries, isMeant) {
  const first = entries.find(isMeant);
  return first?.day ?? Infinity;
}

const sensible = playAll('sensible');

test('somebody who thinks a little buys a small thing every day or two, and a big one every day or two', () => {
  const daysToSmall = daysBetweenBuying(sensible, SMALL_THING, 1, 30);
  const daysToBig = daysBetweenBuying(sensible, BIG_THING, 1, DAYS);
  assert.ok(daysToSmall <= 2, `a small thing every ${daysToSmall} days`);
  assert.ok(daysToBig >= 1 && daysToBig <= 10, `a big thing every ${daysToBig} days`);
});

test('he makes debts, but hardly ever sleeps with one, and is never stuck', () => {
  const withDebts = sensible.filter(({ decisions }) => decisions.some(isOwing));
  assert.ok(withDebts.length >= KINGDOMS * 0.7, `only ${withDebts.length} kingdoms have debts`);
  sensible.forEach(({ evenings }, i) => {
    const stuck = Math.max(0, ...runsOf(evenings, isStuck));
    assert.ok(stuck <= 3, `kingdom ${i + 1} is stuck for ${stuck} days`);
  });
  const debts = sensible.flatMap(({ evenings }) => runsOf(evenings, isInDebt));
  const longest = Math.max(0, ...debts);
  assert.ok(longest <= 3, `a debt of ${longest} evenings`);
});

test('prices still mean something on day 60, and nearly two decisions a day are hard on day 30', () => {
  const gold = sensible.map(({ evenings }) => evenings.at(-1).amounts.gold);
  assert.ok(middleOf(gold) <= MOST_GOLD_ON_THE_LAST_DAY, `${middleOf(gold)} gold on day ${DAYS}`);
  const later = sensible.flatMap(({ decisions }) => decisions.filter(({ day }) => day >= 25 && day <= 35));
  const dilemmas = later.filter(({ kindOfChoice }) => kindOfChoice === 'dilemma');
  const aDay = dilemmas.length / KINGDOMS / 11;
  assert.ok(aDay >= 1.5, `${aDay} dilemmas a day`);
});

test('a careful king has next to no trouble, but has to say no now and then', () => {
  const careful = playAll('careful');
  const stuckEvenings = careful.flatMap(({ evenings }) => evenings.filter(isStuck));
  assert.ok(stuckEvenings.length <= 3, `${stuckEvenings.length} evenings in all kingdoms`); // the secret group can bring one
  careful.forEach(({ decisions, evenings }, i) => {
    const debts = evenings.filter(isInDebt);
    assert.ok(debts.length <= 5, `kingdom ${i + 1} has ${debts.length} evenings with a debt`);
    const refused = decisions.filter(({ accepted }) => !accepted);
    assert.ok(refused.length >= DAYS / 7, `kingdom ${i + 1} refuses only ${refused.length} times`);
  });
});

test('always yes leads into debt within days and brings the tax collector at once, always no costs little, but no king gets through two months with it', () => {
  const yes = playAll('yes');
  const firstDebts = yes.map(({ decisions }) => firstDayOf(decisions, isOwing));
  const firstTaxes = yes.map(({ decisions }) => firstDayOf(decisions, ({ request }) => request.id === 'tax-collector'));
  assert.ok(middleOf(firstDebts) <= 7, `debt on day ${middleOf(firstDebts)}`);
  firstTaxes.forEach((day, i) => assert.ok(day <= firstDebts[i] + 1, `kingdom ${i + 1}: debt on day ${firstDebts[i]}, tax collector on day ${day}`));
  const no = playAll('no');
  const firstUnrests = no.map(({ evenings }) => firstDayOf(evenings, ({ mood }) => mood === 'unrest'));
  const isLate = firstUnrests.every((day) => day >= 7 && day <= DAYS); // the false news of Zark can come early, see late/false-news.js
  assert.ok(isLate, `unrest on days ${firstUnrests}`);
});

test('happiness is a number that lives: in a month most answers of a king who thinks a little move it, at once or by the evening', () => {
  // The others are mostly a no that hurts nobody: it costs nothing.
  const decisions = playAll('sensible').flatMap((kingdom) => kingdom.decisions);
  const ofTheMonth = decisions.filter(({ day }) => day <= 30);
  const moving = ofTheMonth.filter(({ differences, later }) => {
    const isMovedNow = differences.some(({ key }) => key === 'happiness');
    const isMovedLater = (later?.left.happiness ?? 0) > 0;
    return isMovedNow || isMovedLater;
  });
  const share = moving.length / ofTheMonth.length;
  assert.ok(share >= 0.65, `only ${Math.round(share * 100)}% of the answers move the happiness`);
});

test('two noes a day, to anybody, bring next to no unrest and little grumbling', () => {
  let noesLeft = 0;
  let guestsLeft = 0;
  const player = {
    answer: (change, refusal, stock, random) => {
      if (guestsLeft === 0) {
        guestsLeft = 7;
        noesLeft = 2;
      }
      const isNo = random() < noesLeft / guestsLeft; // so there are exactly two among seven
      guestsLeft -= 1;
      if (isNo) noesLeft -= 1;
      return !isNo;
    },
  };
  const manyKingdoms = KINGDOMS * 4; // unrest is so rare here that a few kingdoms would only show chance
  const seeds = Array.from({ length: manyKingdoms }, (_, i) => i + 1);
  const evenings = seeds.flatMap((seed) => {
    guestsLeft = 0;
    return playKingdomOf(player, seed).evenings;
  });
  const calm = evenings.filter(({ mood }) => mood === 'calm');
  const unrests = evenings.filter(({ mood }) => mood === 'unrest');
  // Whoever says yes to nearly everybody has no gold at times, and a yes that cannot be paid is a no more. He also never ends a
  // deal that makes the people sad, and since December 28, 2026 the secret market is one of them. In a large town a refused attack and
  // a hungry morning weigh more, unhappy people pay less tax, and the stories of the guests take something as well, so it is up to
  // 1 evening in 18.
  assert.ok(unrests.length <= evenings.length * 0.055, `${unrests.length} evenings of unrest`);
  // Accidents and guests can end a deal since the same day, and with it the happiness that it brings.
  assert.ok(calm.length >= evenings.length * 0.8, `${calm.length} calm evenings of ${evenings.length}`);
});
