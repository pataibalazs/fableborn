// The whole game on this computer, to play it or to break it: node tools/try/start.mjs [port]
// The pages, the functions of the server and the database are the real ones, only that the database is in memory and gone afterwards,
// and that nobody has to sign in: /api/auth/google asks who you are. Nothing leaves this computer, and no key is needed.
import { readFile } from 'node:fs/promises';
import { editAnswer, editIdea, changeName, markAnswer, markIdea, readAnswers, readIdeas, removeAnswer, removeIdea, voteForIdea, writeAnswer, writeIdea } from '../../lib/ideas.mjs';
import { readSave, refuseSave } from '../../lib/saves.mjs';
import { startWholeSite } from '../../tests/browser/whole-site.mjs';

const USUAL_PORT = 4300;
const MORE_HANDLERS = {
  '/api/save': { GET: readSave, PUT: refuseSave },
  '/api/ideas': { GET: readIdeas, POST: writeIdea, PUT: editIdea, PATCH: markIdea, DELETE: removeIdea },
  '/api/answers': { GET: readAnswers, POST: writeAnswer, PUT: editAnswer, PATCH: markAnswer, DELETE: removeAnswer },
  '/api/nickname': { PUT: changeName },
  '/api/vote': { PUT: voteForIdea },
};
const NAMELESS = 'Dora'; // she has to name her kingdom first
const FROM_FIRST_GAME = 'Regi'; // has a kingdom of the first game, day 30
const OLD_KINGDOMS = new URL('../../tests/server/older-kingdoms.json', import.meta.url);

const port = Number(process.argv[2] ?? USUAL_PORT);
const site = await startWholeSite({ port, moreHandlers: MORE_HANDLERS, players: ['Ada', 'Bela', 'Cili', NAMELESS, FROM_FIRST_GAME, 'Admin'] });
await site.signIn(NAMELESS, { kingdomName: null });
const { user } = await site.signIn(FROM_FIRST_GAME);
const oldOnes = JSON.parse(await readFile(OLD_KINGDOMS, 'utf8'));
const { kingdom } = oldOnes.find((one) => one.kingdom.day === 30);
await site.database.call('write_save', { player: user.id, new_kingdom: kingdom, new_saved_at: kingdom.savedAt, base_saved_at: null });
console.log(`The game is at ${site.address}/play - stop it with Ctrl+C`);

process.on('SIGINT', async () => {
  await site.close();
  process.exit(0);
});
