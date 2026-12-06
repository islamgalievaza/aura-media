import data from '../../content/radar/latest.json';
export const GET = () => new Response(JSON.stringify(data), { headers: { 'Content-Type': 'application/json' } });
