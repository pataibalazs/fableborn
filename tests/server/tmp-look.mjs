// The kingdom on the server and the one in the hall are the same game: played with the same luck and the same answers, both have the
// same amounts, the same queue and the same save after everything the king does.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { loadRules } from '../../lib/kingdom/rules.mjs';
import { Chance, chooseAction, loadQuietGame } from './quiet-game.mjs';

const KINGDOMS = Number(process.env.KINGDOMS ?? 4);
const DAYS = Number(process.env.DAYS ?? 40);

const gameChance = new Chance(1);
const serverChance = new Chance(1);
const inGame = loadQuietGame(gameChance);
const { run: onServer } = loadRules();
let log = false; const where = () => new Error().stack.split('\n').slice(3, 9).map((l) => l.trim().split(' ')[1]).join('<').replace('Math.random<', '');
const g0 = gameChance.next.bind(gameChance); gameChance.next = () => { const v = g0(); if (log) console.error('G', v.toFixed(4), where()); return v; };
onServer('(next) => { Math.random = next; }')(() => { const v = serverChance.next(); if (log) console.error('   S', v.toFixed(4), where()); return v; });

// Whoever is asked again on the server has the same luck as the first time. In the hall he is asked only once, so afterwards the
// chance goes on from where it was.
function repeatingChance() {
  let asked = null;
  let goesOnFrom = null;
  return (part, moment) => {
    if (goesOnFrom !== null) serverChance.state = goesOnFrom;
    goesOnFrom = null;
    if (part !== 'ask') return;
    const { state } = serverChance;
    const isAskedAgain = asked?.moment === moment;
    if (!isAskedAgain) {
      asked = { moment, state };
      return;
    }
    goesOnFrom = state;
    serverChance.state = asked.state;
  };
}

const PACK = `(({ day, decisions, stock, today }, audience, queue) => JSON.stringify({ day, decisions, stock, today, ...packAudience(audience, queue) }))`;
const packGame = inGame(`(game) => ${PACK}({ ...game.pack(), today: game.today }, game.audience, game.queue.visitors.map(({ request }) => request))`);
const packServer = onServer(`(kingdom) => ${PACK}(kingdom, kingdom.audience, kingdom.queue)`);

function openBoth(seed) {
  gameChance.state = seed;
  serverChance.state = seed;
  const game = inGame('() => makeGame(new Audience())')();
  const kingdom = onServer('(startChance) => new ServerKingdom(null, startChance)')(repeatingChance());
  return { game, kingdom };
}

test('the server counts exactly as the game does', () => {
  const kinds = new Map();
  for (let seed = 1; seed <= KINGDOMS; seed += 1) {
    const { game, kingdom } = openBoth(seed);
    const taste = new Chance(seed + 500);
    let last = null;
    while (kingdom.day <= DAYS) { log = String(seed) === process.env.K && kingdom.day >= Number(process.env.D); if (log) console.error('-- turn', kingdom.day, kingdom.decisions, kingdom.queue[0]?.id, JSON.stringify(last));
      inGame('goOn')(game);
      const [expected, counted] = [packGame(game), packServer(kingdom)];
      if (expected !== counted) assert.deepEqual(JSON.parse(counted), JSON.parse(expected), `kingdom ${seed}, day ${kingdom.day}, after ${JSON.stringify(last)}`);
      last = chooseAction(kingdom.view(), taste.next);
      kinds.set(last.type, (kinds.get(last.type) ?? 0) + 1);
      inGame('doInGame')(game, last);
      kingdom.act(last);
    }
  }
  const played = [...kinds.keys()].sort();
  assert.deepEqual(played, ['answer', 'buy', 'guess', 'sleep', 'stop', 'third'], 'every kind of answer was among them');
});
