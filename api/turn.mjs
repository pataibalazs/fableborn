import { playTurn } from '../lib/kingdom.mjs';
import { readSave, refuseSave } from '../lib/saves.mjs';
import { serve } from '../lib/serve.mjs';

export const POST = serve(playTurn);

// These two are for the pages of the first game that are still open: /api/save leads here, see vercel.json. A deployment can have only
// twelve functions, so it has none of its own.
export const GET = serve(readSave);
export const PUT = serve(refuseSave);
