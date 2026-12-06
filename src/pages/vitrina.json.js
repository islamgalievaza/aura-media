import { VITRINA } from '../lib/vitrina.js';
export const GET = () => new Response(JSON.stringify(VITRINA), { headers: { 'Content-Type': 'application/json' } });
