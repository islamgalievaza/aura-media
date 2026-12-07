// подробности кампании для окна витрины (одинаковы для всех языков)
import { CAMPAIGN_PAGES, full } from '../../../lib/vitrina.js';
export const getStaticPaths = () => CAMPAIGN_PAGES.map((c) => ({ params: { id: c.id }, props: { c } }));
export const GET = ({ props }) => new Response(JSON.stringify(full(props.c)), { headers: { 'Content-Type': 'application/json' } });
