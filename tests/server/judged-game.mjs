// The game that the judge of the closed ranking (lib/ranking-rules.mjs) knows: 2.0, taken out of git as it was. His numbers are those of
// that game and stay like that, so his tests are played with its guests, prices and taxes, and not with those of today. Import this
// before tools/balance/load-game.js, which looks for the folder of the game when it starts.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const LAST_JUDGED_GAME = '95b7acb'; // the last commit of 2.0
const NEEDED = ['index.html', 'src'];
const ROOT = fileURLToPath(new URL('../..', import.meta.url));

const folder = mkdtempSync(join(tmpdir(), 'king-game-judged-'));
process.on('exit', () => rmSync(folder, { recursive: true, force: true }));
const packed = execFileSync('git', ['-C', ROOT, 'archive', LAST_JUDGED_GAME, ...NEEDED], { maxBuffer: 1 << 28 });
execFileSync('tar', ['-x', '-C', folder], { input: packed });
process.env.GAME_FOLDER = folder;
