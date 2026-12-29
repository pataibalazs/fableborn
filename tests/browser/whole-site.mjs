// The whole site on this computer: the real pages, the real functions of the server and a real database in memory. Only the sign-in is
// played: whoever opens /api/auth/google chooses a name and is that player. For the browser tests, and for trying it out by hand.
import { randomUUID } from 'node:crypto';
import { createServer } from 'node:http';
import { CONFIG, FakeSupabase, addPlayer, makeDatabase, makeServices, makeUser } from '../server/helpers.mjs';
import { answer } from '../../lib/serve.mjs';
import { deleteAccount } from '../../lib/account.mjs';
import { nameKingdom } from '../../lib/kingdom-name.mjs';
import { playTurn } from '../../lib/kingdom.mjs';
import { whoAmI } from '../../lib/login.mjs';
import { usePanel } from '../../lib/panel.mjs';
import { readPlans, writePlans } from '../../lib/plans.mjs';
import { hideRanked, readRankings } from '../../lib/ranking.mjs';
import { sendFile } from './browser.mjs';

const HANDLERS = {
  '/api/me': { GET: whoAmI, PUT: nameKingdom, DELETE: deleteAccount },
  '/api/turn': { POST: playTurn },
  '/api/admin/kingdom': { POST: usePanel },
  '/api/admin/plan': { GET: readPlans, PUT: writePlans },
  '/api/ranking': { GET: readRankings, PATCH: hideRanked },
};
const COOKIE = 'try-player';
const PLAYERS = ['Ada', 'Bela', 'Cili', 'Admin'];

async function readAll(request) {
  const chunks = [];
  for await (const chunk of request) chunks.push(chunk);
  return Buffer.concat(chunks);
}

const cookieOf = (header = '') => header.split('; ').find((pair) => pair.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);

function sendJson(response, status, value, headers = {}) {
  response.writeHead(status, { 'Content-Type': 'application/json', ...headers });
  response.end(JSON.stringify(value));
}

// world.meddle(request) can return { status, delay, isLost }: what goes wrong with a request before or after the server has worked.
export async function startWholeSite({ port = 0, moreHandlers = {}, players = PLAYERS } = {}) {
  const database = await makeDatabase();
  const supabase = new FakeSupabase();
  const sessions = new Map(); // our cookie -> the one that the server knows
  const users = new Map(); // by name; whoever comes again is the same one
  const world = { database, supabase, meddle: () => null, now: Date.now };
  const handlers = { ...HANDLERS, ...moreHandlers };
  let services;

  async function signIn(name, { kingdomName = `${name} Land` } = {}) {
    const email = `${name.toLowerCase()}@example.com`;
    const known = await isStillHere(users.get(name)) ? users.get(name) : null;
    const session = known ? addAgain(known) : await addPlayer(services, makeUser({ email, name, createdAt: new Date().toISOString() }));
    const { user } = session;
    const token = randomUUID();
    users.set(name, user);
    sessions.set(token, session);
    if (!known && kingdomName) await database.postgres.query("INSERT INTO kingdom_names (player_id, name, name_key) VALUES ($1, $2, $3)", [user.id, kingdomName, kingdomName.toLowerCase()]);
    return { token, user, cookie: `${COOKIE}=${token}` };
  }

  // Whoever has deleted the account begins as somebody new.
  async function isStillHere(user) {
    const { rows } = await database.postgres.query('SELECT 1 FROM auth.users WHERE id = $1', [user?.id ?? null]);
    return rows.length > 0;
  }

  // The same player on another device.
  function addAgain(user) {
    const session = supabase.makeSession(user);
    const text = Buffer.from(JSON.stringify(session)).toString('base64url');
    return { user, cookie: `__Host-king=base64-${text}` };
  }

  async function sendGoogle(url, response) {
    const name = url.searchParams.get('as');
    if (!name) {
      const links = players.map((player) => `<p><a href="/api/auth/google?as=${player}">${player}</a></p>`);
      response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      response.end(`<h1>Who are you?</h1>${links.join('')}`);
      return;
    }
    const { token } = await signIn(name);
    response.writeHead(302, { Location: '/play', 'Set-Cookie': `${COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax` });
    response.end();
  }

  async function sendApi(request, response, url) {
    if (url.pathname === '/api/auth/google') {
      await sendGoogle(url, response);
      return;
    }
    if (url.pathname === '/api/auth/logout') {
      sessions.delete(cookieOf(request.headers.cookie));
      sendJson(response, 200, { user: null });
      return;
    }
    const bytes = await readAll(request);
    const handle = handlers[url.pathname]?.[request.method];
    if (!handle) {
      sendJson(response, 404, { error: 'not found' });
      return;
    }
    const trouble = await world.meddle({ path: url.pathname, method: request.method, text: bytes.toString() });
    if (trouble?.delay) await new Promise((resolve) => { setTimeout(resolve, trouble.delay); });
    if (trouble?.status) {
      sendJson(response, trouble.status, { error: 'x' });
      return;
    }
    const headers = new Headers(Object.entries(request.headers).filter(([name]) => name !== 'cookie'));
    const session = sessions.get(cookieOf(request.headers.cookie));
    if (session) headers.set('cookie', session.cookie);
    const hasBody = !['GET', 'HEAD'].includes(request.method);
    const asked = new Request(url, { method: request.method, headers, body: hasBody ? bytes : undefined });
    const answered = await answer(handle, asked, { ...services, now: () => world.now() }, supabase.send);
    if (trouble?.isLost) {
      response.destroy(); // the server has worked, but nobody hears of it
      return;
    }
    response.writeHead(answered.status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
    response.end(await answered.text());
  }

  const server = createServer(async (request, response) => {
    try {
      const url = new URL(request.url, `http://${request.headers.host}`);
      if (url.pathname.startsWith('/api/')) await sendApi(request, response, url);
      else sendFile(url.pathname, response);
    } catch (error) {
      console.error(error);
      if (!response.headersSent) sendJson(response, 500, { error: 'Something went wrong' });
    }
  });
  await new Promise((resolve) => { server.listen(port, '127.0.0.1', resolve); });
  const { port: usedPort } = server.address();
  const address = `http://king.localhost:${usedPort}`; // a real name, so the gate stands as on the live address
  services = makeServices(supabase, database, { ...CONFIG, appOrigin: address });
  const close = async () => {
    server.closeAllConnections();
    server.close();
    await database.postgres.close();
  };
  return Object.assign(world, { address, signIn, close });
}
