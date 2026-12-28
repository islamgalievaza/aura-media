// Календарь 2027 файлом: одно нажатие — и даты в телефоне
import C from '../../content/kalendar/2027.json';
const d = (s, add = 0) => { const x = new Date(s + 'T00:00:00Z'); x.setUTCDate(x.getUTCDate() + add); return x.toISOString().slice(0, 10).replace(/-/g, ''); };
const esc = (s) => s.replace(/([,;\\])/g, '\\$1');
// строка файла — не длиннее 75 байт, продолжение с пробела
const fold = (l) => { let out = '', n = 0; for (const ch of l) { const b = new TextEncoder().encode(ch).length; if (n + b > 73) { out += '\r\n '; n = 1; } out += ch; n += b; } return out; };
export const GET = () => new Response(['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Aura Media//Kalendar 2027//RU', 'X-WR-CALNAME:Календарь маркетолога 2027', ...C.events.flatMap((e, i) => ['BEGIN:VEVENT', `UID:aura-2027-${i}-${e.date}@auramedia.uz`, `DTSTAMP:${d(C.updated)}T000000Z`, `DTSTART;VALUE=DATE:${d(e.date)}`, `DTEND;VALUE=DATE:${d(e.end || e.date, 1)}`, `SUMMARY:${esc(e.title + (e.status ? ' (дата предварительная)' : ''))}`, `DESCRIPTION:${esc(e.note)}`, 'END:VEVENT']), 'END:VCALENDAR', ''].map(fold).join('\r\n'), { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } });
