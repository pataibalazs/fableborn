import { playTurn } from '../lib/kingdom.mjs';
import { serve } from '../lib/serve.mjs';

export const POST = serve(playTurn);
