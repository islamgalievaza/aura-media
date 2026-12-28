// Aura Media — согласование материалов в боте @auramedia_press_bot.
// Claude присылает черновик (api=submit) → бот шлёт его Азамату с кнопками ОК / На правку / Комментарий / Открыть полностью.
// ОК по посту для Telegram → публикация в @auramedia_asia. ОК по Instagram / Reels → статус approved, выкладывает Claude (Instagram, YouTube, Threads).
// ОК по посту Threads (kind threads, с 10.12.2026) → бот сам публикует текст (+опрос, тема) и первым ответом — ссылку.
// ОК по статье → статус approved, на сайт выкладывает Claude. Все решения и комментарии лежат в aura.drafts.
import postgres from "npm:postgres@3.4.4";

const sql = postgres(Deno.env.get("SUPABASE_DB_URL")!, { prepare: false });
const TOKEN = Deno.env.get("AURA_TG_TOKEN")!;
const MINIAPP = "https://islamgalievaza.github.io/aura-review/";
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "content-type, x-init-data, x-aura-secret, x-hq-secret", "Access-Control-Allow-Methods": "GET, POST, OPTIONS" };
const json = (d: unknown, s = 200) => new Response(JSON.stringify(d), { status: s, headers: { ...CORS, "Content-Type": "application/json" } });

async function tg(method: string, body: Record<string, unknown>) {
  const r = await fetch(`https://api.telegram.org/bot${TOKEN}/${method}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json();
  if (!j.ok) console.error(method, j.description);
  return j;
}
async function setting(key: string): Promise<string | null> {
  const r = await sql`select value from aura.settings where key = ${key}`;
  return r[0]?.value ?? null;
}
async function setSetting(key: string, value: string | null) {
  if (value === null) await sql`delete from aura.settings where key = ${key}`;
  else await sql`insert into aura.settings(key, value) values (${key}, ${value}) on conflict (key) do update set value = excluded.value`;
}
const reviewers = async () => (await setting("reviewers") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const KIND: Record<string, string> = { telegram: "Пост в Telegram", instagram: "Пост в Instagram", article: "Статья на сайт", threads: "Пост в Threads", comments: "Комментарии" };
const STATUS: Record<string, string> = { sent: "ждёт решения", approved: "согласовано", publishing: "публикуется", published: "опубликовано", needs_edit: "на правке", rejected: "отклонено" };

// ── Автовыкладка без ОК (решение Азамата 10.12.2026: «как у Formada, кнопки ОК не надо»). Настройка autopub = "on".
// У черновика время выхода due:<id>: ролик short-<дата>-<12|16|20>-… — в свой эфир; tg-brief — 08:30, tg-num — 16:00, tg-eve — 20:00 своей даты;
// остальное — сразу. pubTick (каждые 5 минут) сам выкладывает всё, чему пришло время; редакторам — превью «выйдет сам» и «вышло».
const autoOn = async () => (await setting("autopub")) === "on";
function dueOf(d: any): Date {
  const now = new Date(); const id = String(d.id);
  const day = id.match(/(\d{4}-\d{2}-\d{2})/)?.[1];
  let hm: string | null = null;
  if (/^tg-brief-/.test(id)) hm = "08:30"; else if (/^tg-num-/.test(id)) hm = "16:00"; else if (/^tg-eve-/.test(id)) hm = "20:00";
  else if (d.kind === "instagram") { const h = id.match(/\d{4}-\d{2}-\d{2}-(12|16|20)(?:-|$)/)?.[1]; if (h) hm = `${h}:00`; }
  if (!day || !hm) return now;
  const t = new Date(`${day}T${hm}:00+05:00`);
  return t > now ? t : now;
}
const hhmm = (t: Date) => { const z = new Date(t.getTime() + 5 * 3600e3); const n = new Date(Date.now() + 5 * 3600e3);
  const dd = z.toISOString().slice(0, 10) === n.toISOString().slice(0, 10) ? "" : ` ${z.toISOString().slice(8, 10)}.${z.toISOString().slice(5, 7)}`;
  return z.toISOString().slice(11, 16) + dd; };
async function schedule(d: any) {
  if (!(await autoOn()) || /^temy-/.test(String(d.id))) return;   // «Темы дня» — подборка для редакторов, не публикация
  const t = await setting(`due:${d.id}`); if (!t) await setSetting(`due:${d.id}`, dueOf(d).toISOString());
}
// Разбор охватов 10.12.2026: второй и третий ролик, вышедшие в те же минуты, получают охват 2–10 вместо 70–170,
// а повторная заливка того же ролика (v2, v3) — дубль, за который YouTube режет показы. Поэтому:
// не больше одного ролика за 40 минут и никогда — второй версии уже вышедшего ролика.
const baseId = (id: string) => String(id).replace(/-v\d+$/, "");
async function reelGate(d: any): Promise<string | null> {
  if (!(d.kind === "instagram" && (d.images || []).some(isVideo))) return null;
  const b = baseId(d.id);
  const twin = await sql`select id from aura.drafts where id <> ${d.id} and (id = ${b} or id ~ ${"^" + b.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "-v[0-9]+$"}) and status in ('published', 'approved', 'publishing') limit 1`;
  if (twin.length) return "dup:" + twin[0].id;
  // один эфир — один ролик (11.12.2026: ролики могут собираться и на Mac Азамата, и на Mac Диёры)
  const slot = String(d.id).match(/^(short-\d{4}-\d{2}-\d{2}-(?:12|16|20))-/)?.[1];
  if (slot) {
    const same = await sql`select id from aura.drafts where id <> ${d.id} and id like ${slot + "-%"} and (status in ('approved', 'publishing')
      or (status = 'published' and (updated_at at time zone 'Asia/Tashkent')::date = ${slot.slice(6, 16)}::date)) limit 1`;
    if (same.length) return "dup:" + same[0].id;
  }
  const recent = await sql`select d.id from aura.drafts d join aura.settings s on s.key = 'pub:' || d.id
    where d.status in ('approved', 'publishing', 'published') and d.updated_at > now() - interval '40 minutes' and d.kind = 'instagram' limit 1`;
  return recent.length ? "wait" : null;
}
async function autoTick() {
  if (!(await autoOn())) return [];
  const now = new Date().toISOString(); const out: string[] = [];
  const list = await sql`select d.* from aura.drafts d join aura.settings s on s.key = 'due:' || d.id where d.status = 'sent' and s.value <> '' and s.value <= ${now} order by s.value`;
  let reelGone = false;
  for (const d of list) {
    const gate = await reelGate(d);
    if (gate?.startsWith("dup:")) {
      await sql`update aura.drafts set status = 'rejected', updated_at = now() where id = ${d.id}`;
      await sql`update aura.settings set value = '' where key = ${"due:" + d.id}`;
      await finishButtons(d, "⛔ Не выложено: другая версия уже вышла");
      for (const c of await reviewers()) await tg("sendMessage", { chat_id: c, text: `⛔ «${esc(d.title)}» не выложен: другая версия этого ролика уже вышла (${esc(gate.slice(4))}). Повторная заливка = дубль, за него YouTube и Instagram режут охват.` });
      out.push(`${d.id}: дубль, не выкладываю`); continue;
    }
    if (gate === "wait" || (reelGone && (d.images || []).some(isVideo))) { out.push(`${d.id}: жду 40 мин после прошлого ролика`); continue; }
    await sql`update aura.settings set value = '' where key = ${"due:" + d.id}`;
    const res = await approve(d, "auto"); out.push(`${d.id}: ${res}`);
    if ((d.images || []).some(isVideo)) reelGone = true;
    const fresh = await getDraft(d.id);
    if (d.kind === "telegram" && fresh?.status === "published") {
      const ch = (await setting("channel"))!.replace("@", "");
      for (const c of await reviewers()) await tg("sendMessage", { chat_id: c, text: `🚀 Вышло в канал: «${esc(d.title)}»\nhttps://t.me/${ch}/${fresh.published_message_id}`, link_preview_options: { is_disabled: true } });
    } else if (d.kind !== "instagram" || !(d.images || []).some(isVideo)) {
      for (const c of await reviewers()) await tg("sendMessage", { chat_id: c, text: `🤖 Автовыкладка: «${esc(d.title)}» — ${esc(res)}` });
    }
  }
  return out;
}

function keyboard(d: any) {
  return { inline_keyboard: [
    [{ text: "✅ ОК", callback_data: `ok:${d.id}` }, { text: "✏️ На правку", callback_data: `edit:${d.id}` }],
    [{ text: "💬 Комментарий", callback_data: `cmt:${d.id}` }, { text: "📖 Открыть полностью", web_app: { url: `${MINIAPP}?id=${encodeURIComponent(d.id)}` } }],
  ] };
}

// Видео бот скачивает сам и отправляет файлом: по ссылке Telegram не всегда принимает mp4 с GitHub.
async function tgVideo(chat: string, url: string, caption: string, kb?: unknown, cover?: string) {
  const f = new FormData();
  // Обложка «Свой креатив» (стиль v5.0, 10.12.2026) — её видно в канале и в боте до запуска ролика
  if (cover) f.append("cover", await (await fetch(cover)).blob(), "cover.jpg");
  f.append("chat_id", chat); f.append("caption", caption); f.append("parse_mode", "HTML"); f.append("supports_streaming", "true");
  // Без размеров Telegram показывает вертикальный ролик сплющенным (правка Диёры 09.12.2026)
  f.append("width", "1080"); f.append("height", "1920");
  if (kb) f.append("reply_markup", JSON.stringify(kb));
  f.append("video", await (await fetch(url)).blob(), "reels.mp4");
  const j = await (await fetch(`https://api.telegram.org/bot${TOKEN}/sendVideo`, { method: "POST", body: f })).json();
  if (!j.ok) console.error("sendVideo", j.description);
  return j;
}
const isVideo = (u: string) => /\.(mp4|mov)(\?|$)/i.test(u);
// Обложка ролика — картинка cover.jpg рядом с видео в черновике (shorts.py draft кладёт её сам)
const coverOf = (d: any) => (d.images || []).find((u: string) => /\/cover\.(jpg|jpeg|png)(\?|$)/i.test(u));

// Материал приходит редактору так, как его увидят читатели: Reels — видео, пост — картинка с подписью, карусель — альбом.
async function sendReview(d: any, only?: string[]) {
  const due = await setting(`due:${d.id}`); const auto = !!due && (await autoOn());
  const LBL = auto ? `🗓 <b>Выйдет сам в ${hhmm(new Date(due!))}</b>` : `📝 <b>На согласование</b>`;
  const kb = auto ? { inline_keyboard: [[{ text: `⏳ Выйдет сам в ${hhmm(new Date(due!))}`, callback_data: "noop" }],
    [{ text: "⛔ Не выкладывать", callback_data: `stop:${d.id}` }, { text: "📖 Открыть", web_app: { url: `${MINIAPP}?id=${encodeURIComponent(d.id)}` } }]] } : keyboard(d);
  const head = `${LBL} · ${KIND[d.kind]}\n\n<b>${esc(d.title)}</b>\n\n`;
  let preview = d.kind === "article" ? (d.text_html || "") + "\n\nПолный текст — кнопка «Открыть полностью»."
    : d.kind === "threads" ? thPreview(d) : d.kind === "comments" ? cmPreview(d) : d.text_html || "";
  if ((head + preview).length > 3800) preview = preview.slice(0, 3500) + "…\n\nДальше — «Открыть полностью».";
  if (!only) await sql`update aura.drafts set review_msgs = '[]' where id = ${d.id}`;
  const imgs: string[] = d.images || []; const video = imgs.find(isVideo); const photos = imgs.filter((u) => !isVideo(u));
  for (const chat of only ?? await reviewers()) {
    let m: any = null;
    if (d.kind === "instagram" && video) {
      const cap = `${auto ? "🎬 " + LBL : "🎬 <b>На согласование</b>"} · Reels / Shorts\n\n<b>${esc(d.title)}</b>\n\n${preview}`;
      const cover = coverOf(d);
      if (cover) await tg("sendPhoto", { chat_id: chat, photo: cover, caption: "🖼 Обложка ролика — так он будет выглядеть в ленте" });
      else await tg("sendMessage", { chat_id: chat, text: "⚠️ Ролик пришёл без своей обложки (стиль v5.0)" });
      m = await tgVideo(chat, video, cap.length <= 1024 ? cap : cap.slice(0, 1000) + "…", kb, cover);
    } else if (d.kind === "instagram" && photos.length) {
      const cap = (d.text_html || "").replace(/<[^>]+>/g, "");
      await tg("sendMediaGroup", { chat_id: chat, media: photos.slice(0, 10).map((u, i) => ({ type: "photo", media: u, ...(i === 0 && cap.length <= 1024 ? { caption: cap } : {}) })) });
    } else if (d.kind === "telegram" && d.photo_url && preview.length <= 1024) {
      await tg("sendMessage", { chat_id: chat, text: `${LBL} · ${KIND[d.kind]} — так он выйдет в канале:`, parse_mode: "HTML" });
      m = await tg("sendPhoto", { chat_id: chat, photo: d.photo_url, caption: preview, parse_mode: "HTML", reply_markup: kb });
    } else if (d.photo_url) {
      await tg("sendPhoto", { chat_id: chat, photo: d.photo_url });
    }
    if (!m?.ok) m = await tg("sendMessage", { chat_id: chat, text: head + preview, parse_mode: "HTML", link_preview_options: { is_disabled: true }, reply_markup: kb });
    if (m.ok) await sql`update aura.drafts set review_chat_id = ${chat}, review_message_id = ${m.result.message_id},
      review_msgs = review_msgs || ${sql.json([{ chat: Number(chat), mid: m.result.message_id }])} where id = ${d.id}`;
  }
}

// одинаково обновляем кнопки у всех, кому пришёл материал (Азамат, Диёра)
async function finishButtons(d: any, label: string, url?: string) {
  const fresh = await getDraft(d.id);
  const kb = url ? { inline_keyboard: [[{ text: label, url }]] } : { inline_keyboard: [[{ text: label, callback_data: "noop" }]] };
  for (const r of fresh?.review_msgs ?? []) await tg("editMessageReplyMarkup", { chat_id: r.chat, message_id: r.mid, reply_markup: kb });
}
const nameOf = (f: any) => [f?.first_name, f?.last_name].filter(Boolean).join(" ") || f?.username || "Кто-то";
async function notifyOthers(except: string, text: string) {
  for (const c of await reviewers()) if (c !== except) await tg("sendMessage", { chat_id: c, text, parse_mode: "HTML" });
}

// 16–17.12.2026 Азамат: «только статьи, никаких рилсов и шортс, больше не делай ролики вообще».
// Настройка only_articles = "on": бот выкладывает только kind "article" (сайт). Ролики, Telegram, Instagram, Threads —
// отклоняются здесь, кто бы их ни прислал (облако, Mac Диёры, «Ролик дня»). Вернуть: only_articles = "off".
// Исключение (Диера 28.12.2026): посты канала о материалах сайта, id tg-site-… (tools/tg_sync.py). Ролики и остальное — по-прежнему стоп.
const isSitePost = (d: any) => d.kind === "telegram" && /^tg-site-/.test(String(d.id));
const onlyArticles = async () => (await setting("only_articles")) === "on";
async function approve(d: any, chat: string | number): Promise<string> {
  if (d.status === "published") return "Уже опубликовано";
  if (d.kind !== "article" && !isSitePost(d) && await onlyArticles()) {
    await sql`update aura.drafts set status = 'rejected', updated_at = now() where id = ${d.id}`;
    await sql`update aura.settings set value = '' where key = ${"due:" + d.id}`;
    return "Не выложено: у Aura сейчас только статьи на сайт (решение Азамата 17.12)";
  }
  if (d.kind === "threads") {
    try {
      const url = await thPublish(d);
      await sql`update aura.drafts set status = 'published', updated_at = now() where id = ${d.id}`;
      await finishButtons(d, "✅ Опубликовано в Threads — открыть", url);
      return "Опубликовано в Threads";
    } catch (e) { return "Не получилось опубликовать в Threads: " + String(e).slice(0, 200); }
  }
  if (d.kind === "comments") {
    if (d.status === "rejected") { await finishButtons(d, "🚫 Заявка отменена"); return "Эта заявка отменена"; }
    await finishButtons(d, "⏳ Согласовано — отправляю");
    const r = await cmSend(d);
    await sql`update aura.drafts set status = 'published', updated_at = now() where id = ${d.id}`;
    await setSetting(`cm:${d.id}`, JSON.stringify(r));
    await finishButtons(d, `✅ Отправлено: ${r.done.length}` + (r.bad.length ? `, не вышло: ${r.bad.length}` : ""));
    if (r.bad.length) for (const c of await reviewers()) await tg("sendMessage", { chat_id: c, text: "⚠️ Не отправились комментарии:\n" + r.bad.join("\n").slice(0, 3500) });
    return `Отправлено ${r.done.length}` + (r.bad.length ? `, не вышло ${r.bad.length}` : "");
  }
  if (d.kind === "telegram") {
    const channel = (await setting("channel"))!;
    const text = d.text_html || `<b>${esc(d.title)}</b>`;
    const m = d.photo_url && text.length <= 1024
      ? await tg("sendPhoto", { chat_id: channel, photo: d.photo_url, caption: text, parse_mode: "HTML" })
      : await tg("sendMessage", { chat_id: channel, text, parse_mode: "HTML", link_preview_options: d.photo_url ? { url: d.photo_url, show_above_text: true } : { is_disabled: !d.link } });
    if (!m.ok) return "Не получилось опубликовать: " + m.description;
    await sql`update aura.drafts set status = 'published', published_message_id = ${m.result.message_id}, updated_at = now() where id = ${d.id}`;
    const url = `https://t.me/${channel.replace("@", "")}/${m.result.message_id}`;
    await finishButtons(d, "✅ Опубликовано — открыть", url);
    return "Опубликовано в канале";
  }
  // Reels / Shorts выкладывает сам бот в облаке (компьютер не нужен, решение Диёры 09.12.2026):
  // отметка pub:<id> в settings → pubTick() публикует на YouTube, в Instagram Reels, Threads и канал, потом published.
  if (d.kind === "instagram" && (d.images || []).some(isVideo)) {
    await sql`update aura.drafts set status = 'approved', updated_at = now() where id = ${d.id}`;
    if (!(await setting(`pub:${d.id}`))) await setSetting(`pub:${d.id}`, "{}");   // отметка «публикует облако»
    await finishButtons(d, "⏳ Согласовано — публикую");
    EdgeRuntime.waitUntil(pubTick().catch((e) => console.error("pubTick", e)));
    return "Согласовано: публикую на YouTube и в Reels — пришлю ссылки";
  }
  await sql`update aura.drafts set status = 'approved', updated_at = now() where id = ${d.id}`;
  if (d.kind === "instagram") {
    await finishButtons(d, "✅ Согласовано");
    // с 08.12.2026 выкладывает Claude сам (tools/meta_publish.py, shorts.py) в ближайшие 09:30 / 16:30
    return (d.images || []).some(isVideo) ? "Согласовано: выйдет на YouTube и в Reels в ближайшие 09:30 или 16:30" : "Согласовано: выйдет в Instagram в ближайшие 09:30 или 16:30";
  }
  await finishButtons(d, "✅ Согласовано, выложу на сайт");
  return "Статья согласована";
}

async function addComment(d: any, text: string, mode: "edit" | "comment") {
  const c = { at: new Date().toISOString(), mode, text };
  if (mode === "edit") await sql`update aura.drafts set status = 'needs_edit', comments = comments || ${sql.json([c])}, updated_at = now() where id = ${d.id}`;
  else await sql`update aura.drafts set comments = comments || ${sql.json([c])}, updated_at = now() where id = ${d.id}`;
  if (mode === "edit") await finishButtons(d, "✏️ На правке — пришлю новую версию");
}
const getDraft = async (id: string) => (await sql`select * from aura.drafts where id = ${id}`)[0];

// ───────── Публикация Reels/Shorts из облака ─────────
// Ключи лежат в aura.settings (кладутся командой review.py setkeys с Мака, в коде и репозитории их нет).
// Каждый шаг (канал, YouTube, Instagram, Threads) делается один раз; состояние — в settings `pub:<id>`.
// pubTick запускается сразу после ОК и подстраховкой каждые 5 минут (GitHub Actions → api=pubtick).
declare const EdgeRuntime: { waitUntil(p: Promise<unknown>): void };
const FB = "https://graph.facebook.com/v24.0", TH = "https://graph.threads.net/v1.0";
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function form(url: string, data?: Record<string, string>) {
  const r = await fetch(url, data ? { method: "POST", body: new URLSearchParams(data) } : undefined);
  const j = await r.json().catch(() => ({}));
  if (!r.ok || j.error) throw new Error(JSON.stringify(j.error ?? j).slice(0, 300));
  return j;
}
function parts(d: any) {
  const title = String(d.title || "").replace(/^Shorts:\s*/, "");
  const body = String(d.text_html || "").split(/\n\nОК —/)[0].replace(/<[^>]+>/g, "");
  const desc = body.startsWith(title) ? body.slice(title.length).trim() : body.trim();
  return { title, desc };
}
async function ytUpload(d: any, video: string) {
  const [cid, cs, rt] = [await setting("yt_client_id"), await setting("yt_client_secret"), await setting("yt_refresh")];
  if (!cid || !cs || !rt) throw new Error("нет ключа YouTube");
  const at = (await form("https://oauth2.googleapis.com/token", { client_id: cid, client_secret: cs, refresh_token: rt, grant_type: "refresh_token" })).access_token;
  const { title, desc } = parts(d);
  const data = new Uint8Array(await (await fetch(video)).arrayBuffer());
  const meta = { snippet: { title: (title.slice(0, 90) + " #Shorts"), description: (desc + "\n\nAura Media — независимое медиа о брендах Центральной Азии. auramedia.uz").slice(0, 4900), categoryId: "22", defaultLanguage: "ru" },
    status: { privacyStatus: "public", selfDeclaredMadeForKids: false, embeddable: true } };
  const init = await fetch("https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status", { method: "POST",
    headers: { Authorization: "Bearer " + at, "Content-Type": "application/json; charset=UTF-8", "X-Upload-Content-Type": "video/mp4", "X-Upload-Content-Length": String(data.length) }, body: JSON.stringify(meta) });
  const loc = init.headers.get("location");
  if (!loc) throw new Error("YouTube: " + (await init.text()).slice(0, 200));
  const res = await (await fetch(loc, { method: "PUT", headers: { "Content-Type": "video/mp4" }, body: data })).json();
  if (!res.id) throw new Error("YouTube: " + JSON.stringify(res).slice(0, 200));
  const cover = coverOf(d);
  if (cover) {
    const t = await fetch(`https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=${res.id}&uploadType=media`, { method: "POST",
      headers: { Authorization: "Bearer " + at, "Content-Type": "image/jpeg" }, body: new Uint8Array(await (await fetch(cover)).arrayBuffer()) });
    if (!t.ok) console.error("yt thumb", t.status, (await t.text()).slice(0, 200));
  }
  return "https://youtube.com/shorts/" + res.id;
}
async function thToken() {
  let t = await setting("th_token"); if (!t) throw new Error("нет ключа Threads");
  const last = Number(await setting("th_refreshed") || 0);
  if (Date.now() - last > 7 * 86400e3) {   // ключ Threads живёт 60 дней — продлеваем раз в неделю
    try { t = (await form(`https://graph.threads.net/refresh_access_token?grant_type=th_refresh_token&access_token=${encodeURIComponent(t)}`)).access_token; await setSetting("th_token", t!); await setSetting("th_refreshed", String(Date.now())); }
    catch (e) { console.error("th refresh", e); }
  }
  return t!;
}
const REELS_TO_TG = false, REELS_TO_TH = false;
// ── Threads: текстовый пост (kind threads). Поля черновика: text_html — текст поста (до 500 знаков, без ссылок),
// body_html — JSON {"poll": ["вариант", …] (2–4), "topic": "Маркетинг", "reply": "строка-продолжение"}, link — ссылка для первого ответа.
function thMeta(d: any) { try { return JSON.parse(d.body_html || "{}"); } catch { return {}; } }
const plainText = (h: string) => String(h || "").replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim();
function thPreview(d: any) {
  const m = thMeta(d); const poll = (m.poll || []) as string[];
  return esc(plainText(d.text_html)) + (poll.length ? "\n\n📊 Опрос: " + poll.map((o, i) => `${i + 1}) ${esc(o)}`).join(" · ") : "")
    + (m.topic ? `\n🏷 Тема: ${esc(m.topic)}` : "") + (m.reply || d.link ? `\n\n↳ Первый ответ: ${esc(m.reply || "")}${d.link ? " " + esc(d.link) : ""}` : "");
}
// ── Комментарии (kind comments, с 10.12.2026, решение Азамата): ответы под нашими роликами, первый комментарий-вопрос под новым роликом,
// комментарии у больших YouTube-каналов. body_html — JSON {"items": [{"platform": "instagram"|"youtube", "op": "reply"|"top",
// "id": id комментария (reply) или медиа/видео (top), "author", "quote" (что написал человек), "post" (ссылка), "big": true (чужой канал), "text"}]}.
// После ОК бот сам отправляет всё по очереди; результат — в settings cm:<id>.
function cmItems(d: any): any[] { try { return JSON.parse(d.body_html || "{}").items || []; } catch { return []; } }
function cmPreview(d: any) {
  const pl = (x: any) => x.platform === "youtube" ? "YouTube" : "Instagram";
  return cmItems(d).map((x: any, i: number) => x.op === "reply"
    ? `${i + 1}. ${pl(x)} · ${esc(x.author || "")}: «${esc(String(x.quote || "").slice(0, 220))}»\n↪️ <b>${esc(x.text)}</b>${x.tr ? `\n<i>${esc(x.tr)}</i>` : ""}`
    : `${i + 1}. ${pl(x)} · ${x.big ? "у канала " + esc(x.author || "") : "наш первый комментарий"}${x.post ? " · " + esc(x.post) : ""}\n💬 <b>${esc(x.text)}</b>${x.tr ? `\n<i>${esc(x.tr)}</i>` : ""}`
  ).join("\n\n") + (d.text_html ? "\n\n" + d.text_html : "");
}
async function ytAccess() {
  const [cid, cs, rt] = [await setting("yt_client_id"), await setting("yt_client_secret"), await setting("yt_refresh")];
  if (!cid || !cs || !rt) throw new Error("нет ключа YouTube");
  return (await form("https://oauth2.googleapis.com/token", { client_id: cid, client_secret: cs, refresh_token: rt, grant_type: "refresh_token" })).access_token as string;
}
async function cmSend(d: any) {
  const ig = await setting("ig_token"); let at = ""; const done: string[] = [], bad: string[] = [];
  for (const x of cmItems(d)) {
    const k = `${x.platform}:${x.op}:${x.id}`;
    try {
      if (x.platform === "instagram") {
        if (!ig) throw new Error("нет ключа Instagram");
        await form(`${FB}/${x.id}/${x.op === "reply" ? "replies" : "comments"}`, { message: String(x.text), access_token: ig });
      } else if (x.platform === "youtube") {
        at = at || await ytAccess();
        const reply = x.op === "reply";
        const r = await fetch(`https://www.googleapis.com/youtube/v3/${reply ? "comments" : "commentThreads"}?part=snippet`, { method: "POST",
          headers: { Authorization: "Bearer " + at, "Content-Type": "application/json" },
          body: JSON.stringify(reply ? { snippet: { parentId: x.id, textOriginal: x.text } } : { snippet: { videoId: x.id, topLevelComment: { snippet: { textOriginal: x.text } } } }) });
        if (!r.ok) throw new Error(`YouTube ${r.status} ${(await r.text()).slice(0, 200)}`);
      } else throw new Error("неизвестная площадка");
      done.push(k);
      await sleep(4e3);   // не строчим подряд
    } catch (e) { bad.push(`${k} — ${String(e).slice(0, 180)}`); }
  }
  return { done, bad };
}
async function thPublish(d: any) {
  const th = await thToken(); const m = thMeta(d); const poll = ((m.poll || []) as string[]).slice(0, 4);
  const data: Record<string, string> = { media_type: "TEXT", text: plainText(d.text_html).slice(0, 500), access_token: th };
  if (m.topic) data.topic_tag = String(m.topic).replace(/[.&]/g, "").slice(0, 50);
  if (poll.length >= 2) data.poll_attachment = JSON.stringify(Object.fromEntries(poll.map((o, i) => ["option_" + "abcd"[i], o.slice(0, 25)])));
  const c = (await form(`${TH}/me/threads`, data)).id;
  await sleep(3e3);
  const id = (await form(`${TH}/me/threads_publish`, { creation_id: c, access_token: th })).id;
  const reply = [m.reply, d.link].filter(Boolean).join(" ").trim();
  if (reply) try {
    await sleep(5e3);
    const rc = (await form(`${TH}/me/threads`, { media_type: "TEXT", text: reply.slice(0, 500), reply_to_id: id, access_token: th })).id;
    await sleep(3e3); await form(`${TH}/me/threads_publish`, { creation_id: rc, access_token: th });
  } catch (e) { console.error("th reply", e); }
  return (await form(`${TH}/${id}?fields=permalink&access_token=${encodeURIComponent(th)}`)).permalink || "https://www.threads.com/@auramedia.asia";
}
async function pubStep(d: any, s: any) {
  const video = (d.images || []).find(isVideo); const { title, desc } = parts(d);
  const cap = `${title}\n\n${desc}`.trim();
  const tryStep = async (k: string, fn: () => Promise<unknown>) => {
    if (s[k] || (s.err?.[k] ?? 0) >= 6) return;
    try { s[k] = await fn(); } catch (e) { s.err = { ...(s.err || {}), [k]: (s.err?.[k] ?? 0) + 1 }; s.last = { ...(s.last || {}), [k]: String(e).slice(0, 200) }; console.error(k, e); }
  };
  // План контента v1.1 (Азамат, 10.12.2026): ролики — только YouTube Shorts и Instagram Reels.
  // В Telegram у канала свои рубрики (бриф, разбор, цифра дня, вечерний), в Threads — свои текстовые посты.
  if (!REELS_TO_TG) s.tg = s.tg || "skip";
  if (!REELS_TO_TH) s.th = s.th || "skip";
  await tryStep("tg", async () => {
    const channel = (await setting("channel"))!;
    const m = await tgVideo(channel, video, `<b>${esc(title)}</b>\n\n${esc(desc)}`.slice(0, 1024), undefined, coverOf(d));
    if (!m.ok) throw new Error(m.description);
    return `https://t.me/${channel.replace("@", "")}/${m.result.message_id}`;
  });
  await tryStep("yt", () => ytUpload(d, video));
  const ig = await setting("ig_token"), uid = await setting("ig_user");
  if (ig && uid && !s.ig) {
    // Повтор Instagram (10.12.2026): со 2-й попытки — без своей обложки (частая причина отказа), причину пишем в отчёт
    const noCover = (s.err?.ig ?? 0) >= 1;
    await tryStep("ig_c", async () => (await form(`${FB}/${uid}/media`, { media_type: "REELS", video_url: video, caption: cap.slice(0, 2100), share_to_feed: "true", ...(coverOf(d) && !noCover ? { cover_url: coverOf(d) } : {}), access_token: ig })).id);
    if (s.ig_c && !s.ig) await tryStep("ig", async () => {
      const j = await form(`${FB}/${s.ig_c}?fields=status_code,status&access_token=${encodeURIComponent(ig)}`); const st = j.status_code;
      if (st === "ERROR") { delete s.ig_c; throw new Error("Instagram не принял видео: " + String(j.status || "").slice(0, 120)); }
      if (st !== "FINISHED") return undefined;
      const id = (await form(`${FB}/${uid}/media_publish`, { creation_id: s.ig_c, access_token: ig })).id;
      return (await form(`${FB}/${id}?fields=permalink&access_token=${encodeURIComponent(ig)}`)).permalink || "instagram:" + id;
    });
  } else if (!ig || !uid) s.ig = s.ig || "skip";
  try {
    const th = await thToken();
    if (!s.th) await tryStep("th_c", async () => (await form(`${TH}/me/threads`, { media_type: "VIDEO", video_url: video, text: cap.slice(0, 480), access_token: th })).id);
    if (s.th_c && !s.th) await tryStep("th", async () => {
      const st = (await form(`${TH}/${s.th_c}?fields=status&access_token=${encodeURIComponent(th)}`)).status;
      if (st === "ERROR") { delete s.th_c; throw new Error("Threads не принял видео"); }
      if (st !== "FINISHED") return undefined;
      const id = (await form(`${TH}/me/threads_publish`, { creation_id: s.th_c, access_token: th })).id;
      return (await form(`${TH}/${id}?fields=permalink&access_token=${encodeURIComponent(th)}`)).permalink || "threads:" + id;
    });
  } catch { s.th = s.th || "skip"; }
}
const stepDone = (s: any, k: string) => !!s[k] || (s.err?.[k] ?? 0) >= 6;
// Сводка «вышло сегодня / выйдет завтра» обоим редакторам, раз в день после 21:00 Ташкента (Азамат 10.12.2026)
async function digest() {
  const z = new Date(Date.now() + 5 * 3600e3); if (z.getUTCHours() < 21) return null;
  const day = z.toISOString().slice(0, 10); if (await setting(`digest:${day}`)) return null;
  await setSetting(`digest:${day}`, "1");
  const from = new Date(`${day}T00:00:00+05:00`).toISOString();
  const out = await sql`select d.id, d.kind, d.title, d.images, d.published_message_id, pu.value as pub from aura.drafts d left join aura.settings pu on pu.key = 'pub:' || d.id
    where d.status = 'published' and d.updated_at >= ${from} and d.kind <> 'comments' order by d.updated_at`;
  const ch = (await setting("channel"))!.replace("@", "");
  const lines = out.map((d: any) => {
    let p: any = {}; try { p = JSON.parse(d.pub || "{}"); } catch { /* */ }
    const L = [["yt", "YouTube"], ["ig", "Instagram"], ["th", "Threads"]].filter(([k]) => /^https?:/.test(p[k] || "")).map(([k, n]) => `<a href="${p[k]}">${n}</a>`);
    if (d.published_message_id) L.push(`<a href="https://t.me/${ch}/${d.published_message_id}">Telegram</a>`);
    const ic = (d.images || []).some(isVideo) ? "🎬" : d.kind === "threads" ? "🧵" : d.kind === "article" ? "📰" : "📣";
    return `${ic} ${esc(d.title)}${L.length ? " — " + L.join(" · ") : ""}`;
  });
  const cm = (await sql`select value from aura.settings where key like 'cm:cm-%' and key like ${"cm:cm-" + day + "%"}`).reduce((a: number, r: any) => { try { return a + (JSON.parse(r.value).done || []).length; } catch { return a; } }, 0);
  const tm = new Date(z.getTime() + 864e5); const tday = tm.toISOString().slice(0, 10);
  let plan = "";
  try {
    const R = await (await fetch(RAW + "social/auto/rubrics.json?t=" + Date.now())).json();
    const wd = String(tm.getUTCDay() || 7); const ids: string[] = R.grid[wd] || [];
    const ord = (slot: string) => (R.orders || []).flatMap((o: any) => o.parts.filter((x: any) => x.date === tday && x.task === "shorts-" + slot).map((x: any) => x.rubric)).find(Boolean);
    plan = R.slots.map((sl: string, i: number) => { const id = ord(sl) || ids[i]; return `${sl}:00 — ${esc(R.rubrics[id]?.name || id || "?")}`; }).join("\n");
  } catch { plan = "12:00, 16:00, 20:00 — ролики по сетке"; }
  const ready = await sql`select d.title, s.value from aura.drafts d join aura.settings s on s.key = 'due:' || d.id where d.status = 'sent' and s.value <> '' order by s.value`;
  const text = `📊 <b>Aura за ${day.slice(8)}.${day.slice(5, 7)}</b>\n\n<b>Вышло сегодня: ${lines.length}</b>\n${lines.join("\n") || "ничего"}${cm ? `\n💬 ответов на комментарии: ${cm}` : ""}\n\n<b>Завтра в эфире</b>\n08:30 — утренний бриф\n${plan}\n16:00 — цифра дня · 20:00 — вечерний пост${ready.length ? `\n\nУже готово: ${ready.map((r: any) => esc(r.title)).join("; ")}` : ""}\n\nВсё выходит само. Пульт → вкладка «Эфир».`;
  for (const c of await reviewers()) await tg("sendMessage", { chat_id: c, text, parse_mode: "HTML", link_preview_options: { is_disabled: true } });
  return lines.length;
}

async function pubTick() {
  // замок, чтобы два запуска не выложили одно и то же дважды
  const until = new Date(Date.now() + 170e3).toISOString(), now = new Date().toISOString();
  const got = await sql`insert into aura.settings(key, value) values ('pub_lock', ${until}) on conflict (key) do update set value = excluded.value where aura.settings.value < ${now} returning key`;
  if (!got.length) return { ok: true, busy: true };
  const report: any[] = [];
  try {
    const autod = await autoTick(); if (autod.length) report.push({ auto: autod });
    try { const dg = await digest(); if (dg !== null) report.push({ digest: dg }); } catch (e) { console.error("digest", e); }
    const t0 = Date.now();
    for (let round = 0; round < 8; round++) {
      const oa = await onlyArticles();
      const list = (await sql`select d.* from aura.drafts d join aura.settings s on s.key = 'pub:' || d.id where d.status = 'approved' order by d.updated_at`).filter((d: any) => !oa || d.kind === "article");
      if (!list.length) break;
      let waiting = false;
      for (const d of list) {
        const s = JSON.parse(await setting(`pub:${d.id}`) || "{}");
        await pubStep(d, s);
        await setSetting(`pub:${d.id}`, JSON.stringify(s));
        if (["tg", "yt", "ig", "th"].every((k) => stepDone(s, k))) {
          await sql`update aura.drafts set status = 'published', updated_at = now() where id = ${d.id}`;
          const link = (k: string, n: string) => s[k] && s[k] !== "skip" ? `\n${n}: ${s[k]}` : (s.err?.[k] ? `\n${n}: не вышло — ${esc(s.last?.[k] || "")}` : "");
          await finishButtons(d, "✅ Опубликовано — открыть", s.tg || s.yt);
          for (const c of await reviewers()) await tg("sendMessage", { chat_id: c, text: `🚀 Вышло: «${esc(parts(d).title)}»${link("yt", "YouTube")}${link("ig", "Instagram")}${link("th", "Threads")}${link("tg", "Канал")}`, link_preview_options: { is_disabled: true } });
          report.push({ id: d.id, done: s });
        } else waiting = true;
      }
      if (!waiting || Date.now() - t0 > 110e3) break;
      await sleep(12e3);   // Instagram и Threads обрабатывают видео 30–90 секунд
    }
  } finally { await sql`update aura.settings set value = '' where key = 'pub_lock'`; }
  return { ok: true, published: report };
}

// проверка подписи мини-приложения Telegram
async function hmac(key: ArrayBuffer | Uint8Array, data: string) {
  const k = await crypto.subtle.importKey("raw", key, { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return new Uint8Array(await crypto.subtle.sign("HMAC", k, new TextEncoder().encode(data)));
}
async function miniUser(initData: string | null): Promise<string | null> {
  if (!initData) return null;
  const p = new URLSearchParams(initData); const hash = p.get("hash"); p.delete("hash");
  const check = [...p.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join("\n");
  const secret = await hmac(new TextEncoder().encode("WebAppData"), TOKEN);
  const sig = [...await hmac(secret, check)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (sig !== hash) return null;
  if (Date.now() / 1000 - Number(p.get("auth_date")) > 86400) return null;
  const id = String(JSON.parse(p.get("user") || "{}").id || "");
  return (await reviewers()).includes(id) ? id : null;
}

// ── Заявки с сайта (с 12.12.2026). Каждая заявка пишется в aura.leads и приходит всем редакторам бота.
// Кнопки: ✋ Беру → 📞 Связались / 🤝 Договор / ✖ Отказ; 🚫 Спам. Сообщение обновляется у всех. /leads — открытые заявки.
const LEAD_ST: Record<string, string> = { new: "🆕 новая", taken: "✋ взяли", contacted: "📞 связались", deal: "🤝 договор", lost: "✖ отказ", spam: "🚫 спам" };
const LEAD_ACT: Record<string, string> = { lt: "taken", lx: "spam", lc: "contacted", ld: "deal", ll: "lost" };
function leadChat(l: any): string | null {
  const u = String(l.tg || "").trim().replace(/^@|^https?:\/\/t\.me\//, "");
  if (/^[A-Za-z0-9_]{4,32}$/.test(u)) return `https://t.me/${u}`;
  const c = String(l.contact || "").trim().replace(/^@|^https?:\/\/t\.me\//, "");
  if (!l.phone && /^[A-Za-z0-9_]{4,32}$/.test(c)) return `https://t.me/${c}`;
  const p = String(l.phone || l.contact || "").replace(/[^\d+]/g, "");
  const d = p.replace(/\D/g, "");
  return d.length >= 9 ? `https://t.me/+${d}` : null;
}
function leadText(l: any) {
  const r = (k: string, v: unknown) => (v ? `\n<b>${k}:</b> ${esc(String(v))}` : "");
  const head = l.kind === "razbor" ? "🔥 <b>Заявка на разбор рекламы</b>" : "💼 <b>Заявка на проект</b>";
  const tgv = l.tg || (l.kind === "project" ? "на номере телефона" : "");
  const from = [l.src, l.page ? "auramedia.uz" + l.page : "", String(l.lang || "").toUpperCase()].filter(Boolean).join(" · ");
  return `${head} · №${l.id}\n` + r("Что нужно", l.what) + r("Задача", l.task) + r("Бюджет", l.budget) + r("Ролик/аккаунт", l.link) + r("Подробности", l.extra)
    + "\n" + r("Имя", l.name) + r("Компания", l.company) + r("Телефон", l.phone) + r("Telegram", tgv) + r("Связь", l.contact)
    + `\n\n<i>${esc(from)}</i>\n<b>Статус:</b> ${LEAD_ST[l.status] || l.status}${l.owner_name ? " — " + esc(l.owner_name) : ""}`;
}
function leadKb(l: any) {
  const w = leadChat(l);
  const write = w && l.status !== "spam" ? [[{ text: "💬 Написать в Telegram", url: w }]] : [];
  if (l.status === "new") return { inline_keyboard: [[{ text: "✋ Беру", callback_data: `lt:${l.id}` }, { text: "🚫 Спам", callback_data: `lx:${l.id}` }], ...write] };
  if (l.status === "taken" || l.status === "contacted")
    return { inline_keyboard: [[{ text: "📞 Связались", callback_data: `lc:${l.id}` }, { text: "🤝 Договор", callback_data: `ld:${l.id}` }, { text: "✖ Отказ", callback_data: `ll:${l.id}` }], ...write] };
  return { inline_keyboard: write };
}
function leadReply(l: any) {
  const nm = l.name || "", lg = l.lang;
  if (l.kind === "razbor") {
    const what = l.link || l.company || "";
    return lg === "uz"
      ? `Assalomu alaykum${nm ? ", " + nm : ""}! Bu Aura Media. Reklamangizni tahlil qilish uchun arizangizni oldik${what ? " (" + what + ")" : ""}. 2 ish kuni ichida qisqa tahlil yuboramiz: nima ishlayapti, nima xalaqit beryapti va birinchi navbatda nimani oʻzgartirish kerak. Bepul va hech narsaga majbur qilmaydi. Tahlilni Telegram’da yuboraylikmi yoki 15 daqiqalik qoʻngʻiroq qulaymi?`
      : lg === "en"
      ? `Hi${nm ? " " + nm : ""}! This is Aura Media. We got your request for an ad review${what ? " (" + what + ")" : ""}. Within 2 working days we'll send a short review: what works, what gets in the way and what to change first. It's free and with no strings attached. Would you like it in Telegram, or is a 15-minute call better?`
      : `Здравствуйте${nm ? ", " + nm : ""}! Это Aura Media. Получили вашу заявку на разбор рекламы${what ? " (" + what + ")" : ""}. В течение 2 рабочих дней пришлём короткий разбор: что работает, что мешает и что поменять в первую очередь. Это бесплатно и ни к чему не обязывает. Удобнее получить разбор в Telegram или созвониться на 15 минут?`;
  }
  const what = l.what ? " (" + String(l.what).toLowerCase() + ")" : "";
  return lg === "uz"
    ? `Assalomu alaykum${nm ? ", " + nm : ""}! Bu Aura Agency. Aura Media saytidagi arizangizni oldik${what}. Vazifani batafsil muhokama qilish uchun bugun yoki ertaga 15 daqiqaga qoʻngʻiroqlashsak qulaymi? Sizga qaysi vaqt qulay?`
    : lg === "en"
    ? `Hi${nm ? " " + nm : ""}! This is Aura Agency. We got your request on Aura Media${what}. Could we have a 15-minute call today or tomorrow to go through the task? What time works for you?`
    : `Здравствуйте${nm ? ", " + nm : ""}! Это Aura Agency. Получили вашу заявку на сайте Aura Media${what}. Удобно созвониться сегодня или завтра на 15 минут, чтобы обсудить задачу? Подскажите, в какое время вам удобно.`;
}
async function takeLead(b: any) {
  const f = (k: string, n = 300) => String(b?.[k] ?? "").trim().slice(0, n);
  if (f("hp")) return { ok: true }; // ловушка для ботов
  const kind = f("kind", 12) === "project" ? "project" : "razbor";
  let phone = "", tgNick = "";
  if (kind === "project") {
    const digits = f("phone", 40).replace(/\D/g, "");
    tgNick = f("tg", 40).replace(/^https?:\/\/t\.me\//, "").replace(/^@?/, "@");
    if (tgNick === "@") tgNick = "";
    if (!f("task", 1000) || digits.length < 7 || (tgNick && !/^@[A-Za-z0-9_]{4,32}$/.test(tgNick)) || (!tgNick && !b?.tg_same)) return { ok: false, error: "fields" };
    phone = `${f("cc", 6) || "+998"} ${f("phone", 40)}`;
    const dup = await sql`select 1 from aura.leads where phone = ${phone} and created_at > now() - interval '3 minutes' limit 1`;
    if (dup.length) return { ok: true }; // двойное нажатие
  } else if (!f("contact") || !(f("link") || f("task"))) return { ok: true };
  const [l] = await sql`insert into aura.leads (kind, name, company, phone, tg, contact, what, task, budget, link, page, src, lang, extra)
    values (${kind}, ${f("name", 80) || null}, ${f("company", 120) || null}, ${phone || null}, ${tgNick || null}, ${kind === "razbor" ? f("contact", 120) : null},
      ${f("what", 200) || null}, ${f("task", 1000) || null}, ${f("budget", 60) || null}, ${f("link", 300) || null},
      ${f("page", 160) || null}, ${f("src", 60) || null}, ${f("lang", 4) || null}, ${f("extra", 300) || null}) returning *`;
  const msgs: { chat: string; id: number }[] = [];
  const reply = `✍️ <b>Готовый ответ</b> (нажмите на текст — скопируется)\n\n<code>${esc(leadReply(l))}</code>`;
  for (const c of await reviewers()) {
    const j = await tg("sendMessage", { chat_id: c, text: leadText(l), parse_mode: "HTML", reply_markup: leadKb(l), link_preview_options: { is_disabled: true } });
    if (j.ok) msgs.push({ chat: c, id: j.result.message_id });
    await tg("sendMessage", { chat_id: c, text: reply, parse_mode: "HTML", link_preview_options: { is_disabled: true } });
  }
  await sql`update aura.leads set messages = ${sql.json(msgs)} where id = ${l.id}`;
  return { ok: true, id: l.id };
}
async function onLeadButton(cq: any, act: string, id: string) {
  const [cur] = await sql`select * from aura.leads where id = ${Number(id) || 0}`;
  if (!cur) return tg("answerCallbackQuery", { callback_query_id: cq.id, text: "Заявка не найдена" });
  const who = nameOf(cq.from);
  if (act === "lt" && cur.status !== "new") return tg("answerCallbackQuery", { callback_query_id: cq.id, text: `Уже взял(а): ${cur.owner_name || "кто-то"}`, show_alert: true });
  const st = LEAD_ACT[act];
  const mine = act === "lt" || !cur.owner_name;
  const [l] = await sql`update aura.leads set status = ${st}, updated_at = now(),
    owner_id = ${mine ? String(cq.from.id) : cur.owner_id}, owner_name = ${mine ? who : cur.owner_name} where id = ${cur.id} returning *`;
  for (const m of l.messages || [])
    await tg("editMessageText", { chat_id: m.chat, message_id: m.id, text: leadText(l), parse_mode: "HTML", reply_markup: leadKb(l), link_preview_options: { is_disabled: true } });
  return tg("answerCallbackQuery", { callback_query_id: cq.id, text: `${LEAD_ST[st]} — заявка №${l.id}` });
}
async function leadsList() {
  const rows = await sql`select * from aura.leads where status in ('new','taken','contacted') order by created_at desc limit 30`;
  if (!rows.length) return "Открытых заявок нет.";
  const d = (t: Date) => new Date(t).toLocaleString("ru-RU", { timeZone: "Asia/Tashkent", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  return "<b>Открытые заявки</b>\n\n" + rows.map((l: any) => `№${l.id} · ${d(l.created_at)} · ${LEAD_ST[l.status]}${l.owner_name ? " (" + esc(l.owner_name) + ")" : ""}\n${l.kind === "razbor" ? "разбор" : "проект"}: ${esc([l.company || l.name, l.what || l.link].filter(Boolean).join(" — ") || "—")} · ${esc(l.phone || l.tg || l.contact || "")}`).join("\n\n");
}

async function onUpdate(u: any) {
  const cq = u.callback_query;
  if (cq) {
    const chat = String(cq.message?.chat?.id ?? cq.from.id);
    if (!(await reviewers()).includes(String(cq.from.id))) return tg("answerCallbackQuery", { callback_query_id: cq.id, text: "Нет доступа" });
    const [act, id] = String(cq.data).split(":");
    if (act === "noop") return tg("answerCallbackQuery", { callback_query_id: cq.id });
    if (LEAD_ACT[act]) return onLeadButton(cq, act, id);
    const d = await getDraft(id);
    if (!d) return tg("answerCallbackQuery", { callback_query_id: cq.id, text: "Черновик не найден" });
    if (act === "stop") {
      if (d.status !== "sent") return tg("answerCallbackQuery", { callback_query_id: cq.id, text: "Уже " + (STATUS[d.status] || d.status) });
      await sql`update aura.drafts set status = 'rejected', updated_at = now() where id = ${d.id}`;
      await sql`update aura.settings set value = '' where key = ${"due:" + d.id}`;
      await finishButtons(d, "⛔ Не выйдет — остановлено");
      await notifyOthers(chat, `⛔ ${esc(nameOf(cq.from))} остановил(а): «${esc(d.title)}» не выйдет.`);
      return tg("answerCallbackQuery", { callback_query_id: cq.id, text: "Остановлено, не выйдет" });
    }
    if (act === "ok") {
      const res = await approve(d, chat);
      await notifyOthers(chat, `✅ ${esc(nameOf(cq.from))}: «${esc(d.title)}» — ${res.toLowerCase()}.`);
      return tg("answerCallbackQuery", { callback_query_id: cq.id, text: res, show_alert: false });
    }
    await setSetting(`await:${chat}`, `${act === "edit" ? "edit" : "comment"}|${id}`);
    await tg("answerCallbackQuery", { callback_query_id: cq.id });
    return tg("sendMessage", { chat_id: chat, text: act === "edit" ? `✏️ Что поправить в «${d.title}»? Напишите одним сообщением.` : `💬 Комментарий к «${d.title}»:`, reply_markup: { force_reply: true, input_field_placeholder: "Ваш комментарий" } });
  }
  const m = u.message;
  if (!m?.text) return;
  const chat = String(m.chat.id);
  if (!(await reviewers()).includes(String(m.from.id))) {
    const code = m.text.split(" ")[1];
    if (m.text.startsWith("/start") && code && code === await setting("invite_code")) {
      const list = await reviewers(); list.push(String(m.from.id));
      await setSetting("reviewers", list.join(","));
      await tg("sendMessage", { chat_id: chat, text: `Добро пожаловать в редакцию Aura Media, ${esc(m.from.first_name || "")}!\n\nСюда приходят посты и статьи на согласование: ✅ ОК, ✏️ На правку, 💬 Комментарий, 📖 Открыть полностью. Сейчас пришлю всё, что ждёт решения.`, parse_mode: "HTML" });
      await notifyOthers(String(m.from.id), `👋 ${esc(nameOf(m.from))} подключилась к согласованию.`);
      const open = await sql`select * from aura.drafts where status in ('sent','needs_edit') order by created_at`;
      for (const d of open) await sendReview(d, [String(m.from.id)]);
      return;
    }
    return tg("sendMessage", { chat_id: chat, text: "Это служебный бот редакции Aura Media. Новости — в канале @auramedia_asia." });
  }
  if (m.text.startsWith("/start") || m.text === "/help") {
    return tg("sendMessage", { chat_id: chat, text: "Сюда приходят материалы Aura Media на согласование.\n\n✅ ОК — публикую (Telegram) или готовлю пакет (Instagram, сайт)\n✏️ На правку — напишите, что поменять\n💬 Комментарий — заметка без остановки\n📖 Открыть полностью — читать в мини-приложении\n\n/status — что ждёт решения\n/leads — открытые заявки с сайта" });
  }
  if (m.text === "/leads") return tg("sendMessage", { chat_id: chat, text: await leadsList(), parse_mode: "HTML", link_preview_options: { is_disabled: true } });
  if (m.text === "/status") {
    const rows = await sql`select id, title, kind, status from aura.drafts where status in ('sent','needs_edit') order by created_at desc limit 20`;
    return tg("sendMessage", { chat_id: chat, text: rows.length ? rows.map((r: any) => `• ${STATUS[r.status]} — ${esc(r.title)}`).join("\n") : "Сейчас ничего не ждёт решения.", parse_mode: "HTML" });
  }
  const wait = await setting(`await:${chat}`);
  if (wait) {
    const [mode, id] = wait.split("|");
    const d = await getDraft(id);
    await setSetting(`await:${chat}`, null);
    if (d) {
      await addComment(d, `${nameOf(m.from)}: ${m.text}`, mode as "edit" | "comment");
      await notifyOthers(chat, `${mode === "edit" ? "✏️" : "💬"} ${esc(nameOf(m.from))} о «${esc(d.title)}»: ${esc(m.text)}`);
      return tg("sendMessage", { chat_id: chat, text: mode === "edit" ? "Принял, отправил на правку. Пришлю новую версию." : "Комментарий записал." });
    }
  }
  return tg("sendMessage", { chat_id: chat, text: "Чтобы оставить комментарий, нажмите кнопку под материалом." });
}

const REPO = "islamgalievaza/aura-media";
const RAW = `https://raw.githubusercontent.com/${REPO}/main/`;
async function sha(s: string) {
  return [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, 16);
}
const joinPath = (dir: string, p: string) => {
  const parts = (dir + "/" + p).split("/"); const out: string[] = [];
  for (const x of parts) { if (!x || x === ".") continue; if (x === "..") out.pop(); else out.push(x); }
  return out.join("/");
};
async function syncQueue() {
  const list = await (await fetch(`https://api.github.com/repos/${REPO}/contents/social/queue?ref=main`, { headers: { "User-Agent": "aura-review" } })).json();
  if (!Array.isArray(list)) return { ok: false, error: "очередь не найдена" };
  const done: string[] = [];
  for (const f of list.filter((x: any) => x.name.endsWith(".json"))) {
    const text = await (await fetch(RAW + f.path + `?t=${Date.now()}`)).text();
    let drafts: any[]; try { drafts = JSON.parse(text); } catch { continue; }
    for (const b of drafts) {
      if (!b?.id || !b?.kind || !b?.title) continue;
      if (b.kind === "telegram" && !(b.photo || b.photo_url)) continue; // в Telegram — только с картинкой
      const url = (p?: string) => !p ? null : p.startsWith("http") ? p : RAW + encodeURI(joinPath("social/queue", p));
      const d = { ...b, photo_url: url(b.photo) ?? b.photo_url ?? null, images: (b.images || []).map((x: string) => url(x)) };
      const h = await sha(JSON.stringify(d));
      const cur = await getDraft(d.id);
      if (cur && (cur.src_hash === h || cur.status === "published" || cur.status === "approved" || cur.status === "publishing")) continue;
      await sql`insert into aura.drafts (id, kind, title, text_html, body_html, photo_url, images, link, status, src_hash)
        values (${d.id}, ${d.kind}, ${d.title}, ${d.text_html ?? null}, ${d.body_html ?? null}, ${d.photo_url}, ${sql.json(d.images)}, ${d.link ?? null}, 'sent', ${h})
        on conflict (id) do update set kind = excluded.kind, title = excluded.title, text_html = excluded.text_html, body_html = excluded.body_html,
          photo_url = excluded.photo_url, images = excluded.images, link = excluded.link, status = 'sent', src_hash = excluded.src_hash, updated_at = now()`;
      await schedule(await getDraft(d.id));
      await sendReview(await getDraft(d.id));
      done.push(d.id);
    }
  }
  return { ok: true, sent: done };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  const url = new URL(req.url);
  const api = url.searchParams.get("api");
  try {
    if (!api) {
      if (req.headers.get("x-telegram-bot-api-secret-token") !== await setting("webhook_secret")) return new Response("forbidden", { status: 403 });
      await onUpdate(await req.json());
      return new Response("ok");
    }
    // Пульт Aura (islamgalievaza.github.io/aura-hq, 10.12.2026): живой список и решения как в боте. Ключ hq_secret — только внутри зашифрованных данных пульта.
    if (api === "hq_list" || api === "hq_act") {
      const hs = await setting("hq_secret");
      if (!hs || req.headers.get("x-hq-secret") !== hs) return json({ error: "forbidden" }, 403);
      if (api === "hq_list") return json({ auto: await autoOn(), drafts: await sql`select d.id, d.kind, d.title, d.status, d.text_html, d.photo_url, d.images, d.link, d.comments, d.published_message_id, d.updated_at, nullif(du.value, '') as due, pu.value as pub from aura.drafts d left join aura.settings du on du.key = 'due:' || d.id left join aura.settings pu on pu.key = 'pub:' || d.id order by d.created_at desc limit 150` });
      const b = await req.json(); const d = await getDraft(String(b.id || ""));
      if (!d) return json({ error: "Не найдено" }, 404);
      if (b.act === "ok") { await sql`update aura.settings set value = '' where key = ${"due:" + d.id}`; const res = await approve(d, "hq"); await notifyOthers("", `🖥 Пульт: «${esc(d.title)}» — ${res.toLowerCase()}.`); return json({ ok: true, message: res }); }
      if (b.act === "no") {
        await sql`update aura.drafts set status = 'rejected', updated_at = now() where id = ${d.id}`;
        await sql`update aura.settings set value = '' where key = ${"due:" + d.id}`;
        await finishButtons(d, "⛔ Не выйдет — остановлено в пульте");
        await notifyOthers("", `🖥 Пульт: «${esc(d.title)}» — не публикуем.`);
        return json({ ok: true, message: "Не публикуем" });
      }
      if (!String(b.text || "").trim()) return json({ error: "Напишите текст" }, 400);
      await addComment(d, String(b.text).trim(), b.act === "edit" ? "edit" : "comment");
      return json({ ok: true, message: b.act === "edit" ? "Отправлено на правку" : "Комментарий записан" });
    }
    // служебный доступ Claude: отправка и список черновиков
    // публикация согласованных Reels/Shorts: сразу после ОК и подстраховкой каждые 5 минут
    if (api === "pubtick") return json(await pubTick());
    if (api === "submit" || api === "list" || api === "publish" || api === "notify" || api === "setkeys" || api === "repub") {
      if (req.headers.get("x-aura-secret") !== await setting("submit_secret")) return json({ error: "forbidden" }, 403);
      // допубликовать согласованный ролик в облаке; done — площадки, где он уже вышел ({"yt": "ссылка", "ig": "…"})
      if (api === "repub") {
        const b = await req.json(); const d = await getDraft(b.id);
        if (!d || d.status !== "approved") return json({ error: "ролик не согласован" }, 400);
        await setSetting(`pub:${d.id}`, JSON.stringify(b.done || {}));
        return json(await pubTick());
      }
      // ключи соцсетей для облачной публикации (значения не возвращаются)
      if (api === "setkeys") {
        const b = await req.json(); const allowed = ["ig_token", "ig_user", "th_token", "yt_client_id", "yt_client_secret", "yt_refresh"];
        const set = Object.keys(b).filter((k) => allowed.includes(k) && typeof b[k] === "string" && b[k]);
        for (const k of set) await setSetting(k, b[k]);
        if (set.includes("th_token")) await setSetting("th_refreshed", String(Date.now()));
        return json({ ok: true, set });
      }
      if (api === "list") return json(await sql`select d.id, d.kind, d.title, d.status, d.comments, d.published_message_id, d.updated_at, nullif(du.value, '') as due, pu.value as pub from aura.drafts d left join aura.settings du on du.key = 'due:' || d.id left join aura.settings pu on pu.key = 'pub:' || d.id order by d.created_at desc limit 100`);
      const b = await req.json();
      // сообщение обоим редакторам (еженедельный отчёт, «что вышло сегодня»)
      if (api === "notify") {
        for (const c of await reviewers()) await tg("sendMessage", { chat_id: c, text: b.text_html, parse_mode: "HTML", link_preview_options: { is_disabled: true } });
        return json({ ok: true });
      }
      // автовыкладка без согласования (разрешено Азаматом 06.12 только для «Ролика дня» из проверенной базы):
      // сразу в канал, в базе черновиков — как опубликованный, редакторам — уведомление со ссылкой
      if (api === "publish") {
        if (b.kind !== "telegram" || !b.photo_url) return json({ error: "только telegram с картинкой" }, 400);
        const prev = await getDraft(b.id);
        if (prev?.status === "published") return json({ ok: true, already: true });
        await sql`insert into aura.drafts (id, kind, title, text_html, photo_url, link, status)
          values (${b.id}, 'telegram', ${b.title}, ${b.text_html}, ${b.photo_url}, ${b.link ?? null}, 'approved')
          on conflict (id) do update set title = excluded.title, text_html = excluded.text_html, photo_url = excluded.photo_url, updated_at = now()`;
        const d = await getDraft(b.id);
        const msg = await approve(d, 0);
        const fresh = await getDraft(b.id);
        if (fresh?.status !== "published") return json({ error: msg }, 500);
        const channel = (await setting("channel"))!;
        const link = `https://t.me/${channel.replace("@", "")}/${fresh.published_message_id}`;
        for (const c of await reviewers()) await tg("sendMessage", { chat_id: c, text: `🤖 Автовыкладка: «${esc(b.title)}» — ${link}`, parse_mode: "HTML" });
        return json({ ok: true, url: link });
      }
      await sql`insert into aura.drafts (id, kind, title, text_html, body_html, photo_url, images, link, status)
        values (${b.id}, ${b.kind}, ${b.title}, ${b.text_html ?? null}, ${b.body_html ?? null}, ${b.photo_url ?? null}, ${sql.json(b.images ?? [])}, ${b.link ?? null}, 'sent')
        on conflict (id) do update set kind = excluded.kind, title = excluded.title, text_html = excluded.text_html, body_html = excluded.body_html,
          photo_url = excluded.photo_url, images = excluded.images, link = excluded.link, status = 'sent', updated_at = now()`;
      await schedule(await getDraft(b.id));
      await sendReview(await getDraft(b.id));
      return json({ ok: true });
    }
    // очередь из репозитория: редакторы кладут черновики в social/queue/*.json и публикуют (push),
    // GitHub дёргает api=sync, функция сама читает публичный репозиторий. Ключей у редакторов не нужно.
    if (api === "sync") return json(await syncQueue());
    // заявки с сайта: «Обсудить проект» (kind project) и «Бесплатный разбор» (kind razbor) → aura.leads + сообщение всем редакторам
    if (api === "lead" && req.method === "POST") return json(await takeLead(await req.json().catch(() => ({}))));
    // мини-приложение
    const user = await miniUser(req.headers.get("x-init-data"));
    if (!user) return json({ error: "Откройте из Telegram-бота" }, 401);
    if (api === "draft") {
      const d = await getDraft(url.searchParams.get("id") || "");
      return d ? json({ ...d, statusLabel: STATUS[d.status], kindLabel: KIND[d.kind] }) : json({ error: "Не найдено" }, 404);
    }
    if (api === "action") {
      const b = await req.json(); const d = await getDraft(b.id);
      if (!d) return json({ error: "Не найдено" }, 404);
      if (b.action === "ok") return json({ ok: true, message: await approve(d, user) });
      if (!String(b.text || "").trim()) return json({ error: "Напишите текст" }, 400);
      await addComment(d, String(b.text).trim(), b.action === "edit" ? "edit" : "comment");
      return json({ ok: true, message: b.action === "edit" ? "Отправлено на правку" : "Комментарий записан" });
    }
    return json({ error: "unknown" }, 400);
  } catch (e) {
    console.error(e);
    return api ? json({ error: "Ошибка сервера" }, 500) : new Response("ok");
  }
});
