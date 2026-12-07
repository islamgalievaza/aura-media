// подробности кампании для окна витрины (одинаковы для всех языков)
import { CAMPAIGNS, full } from '../../../lib/vitrina.js';
export const getStaticPaths = () => CAMPAIGNS.map((c) => ({ params: { id: c.id }, props: { c } }));
export const GET = ({ props }) => new Response(JSON.stringify(full(props.c)), { headers: { 'Content-Type': 'application/json' } });
