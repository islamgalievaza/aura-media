// Три языка сайта: русский (основной, без приставки в адресе), узбекский /uz/ и английский /en/.
// Здесь — язык по адресу, приставка к ссылкам и все надписи интерфейса.
// Переводы самих материалов лежат в content/i18n/<uz|en>/ (см. там ПРАВИЛА ПЕРЕВОДА.md).
export const LANGS = ['ru', 'uz', 'en'];
export const LANG_NAMES = { ru: 'RU', uz: 'UZ', en: 'EN' };

// язык страницы по её адресу; /en/production-uzbekistan/ — исторически английская страница
export const langOf = (p = '/') => (/^\/uz(\/|$)/.test(p) ? 'uz' : /^\/en(\/|$)/.test(p) ? 'en' : 'ru');
// ссылка внутри своего языка: L('uz', '/video/') → '/uz/video/'
export const L = (lang, p) => (lang === 'ru' || /^https?:/.test(p) || p.startsWith('/en/production-uzbekistan') ? p : `/${lang}${p}`);
// тот же адрес без языковой приставки
export const bare = (p) => p.replace(/^\/(uz|en)(?=\/)/, '') || '/';

// слова-справочники: страны, рубрики, отрасли, роли
const VOC = {
  uz: {
    'Узбекистан': 'Oʻzbekiston', 'Казахстан': 'Qozogʻiston', 'Кыргызстан': 'Qirgʻiziston', 'Таджикистан': 'Tojikiston', 'Туркменистан': 'Turkmaniston', 'Центральная Азия': 'Markaziy Osiyo',
    'Кампании': 'Kampaniyalar', 'Брендинг': 'Brending', 'Digital': 'Digital', 'Рынок': 'Bozor', 'Фестивали': 'Festivallar', 'Индустрия': 'Industriya', 'Мнение': 'Fikr', 'Гиды': 'Qoʻllanmalar', 'Видео': 'Video',
    'Банки': 'Banklar', 'Финтех': 'Fintex', 'Телеком': 'Telekom', 'Ритейл': 'Riteyl', 'Напитки': 'Ichimliklar', 'Авто': 'Avto', 'Авиа': 'Avia', 'Медицина': 'Tibbiyot', 'Образование': 'Taʼlim', 'Недвижимость': 'Koʻchmas mulk', 'Производство': 'Ishlab chiqarish', 'Социальная реклама': 'Ijtimoiy reklama', 'Такси и сервисы': 'Taksi va servislar', 'Туризм': 'Turizm', 'Фудсервис': 'Fudservis', 'Другое': 'Boshqa', 'FMCG': 'FMCG', 'E-commerce': 'E-commerce',
    'Агентство': 'Agentlik', 'Продакшен': 'Prodakshn', 'Режиссёр': 'Rejissyor',
  },
  en: {
    'Узбекистан': 'Uzbekistan', 'Казахстан': 'Kazakhstan', 'Кыргызстан': 'Kyrgyzstan', 'Таджикистан': 'Tajikistan', 'Туркменистан': 'Turkmenistan', 'Центральная Азия': 'Central Asia',
    'Кампании': 'Campaigns', 'Брендинг': 'Branding', 'Digital': 'Digital', 'Рынок': 'Market', 'Фестивали': 'Festivals', 'Индустрия': 'Industry', 'Мнение': 'Opinion', 'Гиды': 'Guides', 'Видео': 'Video',
    'Банки': 'Banking', 'Финтех': 'Fintech', 'Телеком': 'Telecom', 'Ритейл': 'Retail', 'Напитки': 'Beverages', 'Авто': 'Auto', 'Авиа': 'Airlines', 'Медицина': 'Healthcare', 'Образование': 'Education', 'Недвижимость': 'Real estate', 'Производство': 'Manufacturing', 'Социальная реклама': 'Social ads', 'Такси и сервисы': 'Taxi & services', 'Туризм': 'Tourism', 'Фудсервис': 'Food service', 'Другое': 'Other', 'FMCG': 'FMCG', 'E-commerce': 'E-commerce',
    'Агентство': 'Agency', 'Продакшен': 'Production', 'Режиссёр': 'Director',
  },
};
export const w = (lang, s) => (lang === 'ru' || !s ? s : VOC[lang][s] || s);

const MONTHS = {
  ru: ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'],
  uz: ['yanvar', 'fevral', 'mart', 'aprel', 'may', 'iyun', 'iyul', 'avgust', 'sentyabr', 'oktyabr', 'noyabr', 'dekabr'],
  en: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
};
export function fdateL(lang, d) {
  const [y, m, dd] = d.split('-').map(Number); const M = m ? MONTHS[lang][m - 1] : '';
  if (lang === 'uz') return `${y}-yil` + (M ? ` ${dd > 1 ? dd + '-' : ''}${M}` : '');
  return (dd > 1 ? dd + ' ' : '') + (M ? M + ' ' : '') + y;
}

export const RUB_TEXT = {
  ru: {
    kampanii: 'Запуски, большие кампании и спецпроекты брендов Центральной Азии.', brending: 'Ребрендинги, айдентика и бренд-стратегии.', digital: 'Финтех, Telegram, онлайн-реклама и платформы.', rynok: 'Деньги, сделки, исследования и законы рекламного рынка.', festivali: 'Jolbors, TAF, Cannes Lions, Spikes Asia: кто и за что получил награды.', industriya: 'Агентства, продакшены и люди, которые делают рекламу.', mnenie: 'Колонки о рекламе и брендах Центральной Азии.',
  },
  uz: {
    kampanii: 'Markaziy Osiyo brendlarining yangi kampaniyalari va maxsus loyihalari.', brending: 'Rebrending, aydentika va brend strategiyalari.', digital: 'Fintex, Telegram, onlayn reklama va platformalar.', rynok: 'Reklama bozoridagi pullar, bitimlar, tadqiqotlar va qonunlar.', festivali: 'Jolbors, TAF, Cannes Lions, Spikes Asia: kim va nima uchun mukofot oldi.', industriya: 'Agentliklar, prodakshnlar va reklama yaratayotgan odamlar.', mnenie: 'Markaziy Osiyo reklamasi va brendlari haqida kolonkalar.',
  },
  en: {
    kampanii: 'Launches, big campaigns and special projects from Central Asian brands.', brending: 'Rebrands, identity and brand strategy.', digital: 'Fintech, Telegram, online advertising and platforms.', rynok: 'Money, deals, research and regulation in the ad market.', festivali: 'Jolbors, TAF, Cannes Lions, Spikes Asia: who won and for what.', industriya: 'Agencies, production companies and the people who make ads.', mnenie: 'Columns on advertising and brands in Central Asia.',
  },
};

// надписи интерфейса
export const T = {
  ru: {
    tagline: 'реклама, бренды и продакшен Центральной Азии', taglineFull: 'Реклама, бренды и продакшен Центральной Азии.',
    homeDesc: 'Реклама, бренды и продакшен Центральной Азии: база роликов с создателями, разборы кампаний, рынок, фестивали, цены на продакшен.',
    home: 'Главная', search: 'Поиск', allCountries: 'Все страны', rubrics: 'Рубрики', country: 'Страна', directory: 'Справочник', brands: 'Бренды', people: 'Люди', makers: 'Кто снимает рекламу', prices: 'Цены', pricesLong: 'Цены на продакшен', calc: 'Калькулятор сметы', about: 'О редакции', cases: 'Кейсы Aura Agency', send: 'Прислать новость или ролик', guides: 'Гиды', video: 'Видео', production: 'Production',
    legal1: '© 2026 Aura Media · издание Aura Agency', legal2: 'Данные из открытых источников, у каждого материала — ссылка',
    watch: 'Смотреть ролик', whoMade: 'Кто сделал', close: 'Закрыть', videoView: 'Просмотр ролика', lang: 'Язык',
    videoRegion: 'Видео региона', allVideos: (n) => `Все ${n} роликов`, videoBase: 'Вся база роликов', main: 'Главное', fresh: 'Свежее', picks: 'Выбор редакции', more: 'Показать ещё', empty: 'Здесь пока пусто',
    bandH: 'Рынок рекламы Центральной Азии за 2 минуты', bandP: 'Утром новости, днём ролик дня, в пятницу разбор недели. В Telegram.', subscribe: 'Подписаться',
    minutes: 'минут', editorial: 'Редакция Aura Media', sources: 'Источники', readAlso: 'Читайте также', costH: 'Сколько стоит реклама', costP: 'Ориентир по открытым ценам студий за минуту.',
    brandFocus: 'Бренды в фокусе', brandFocusSub: 'по числу материалов<br>на Aura Media', allBrands: 'Все бренды', costRoll: 'Сколько стоит ролик', costRollP: 'Открытые цены студий Ташкента: от 1–2 млн сум у небольших студий до 93 млн сум у крупных.', countCost: 'Посчитать смету', allProfiles: 'Все профили',
    brand: 'Бренд', year: 'Год', notStated: 'не указано в открытых источниках', awards: 'Награды', ytChannel: 'Ролик на YouTube', channel: 'канал', didYou: 'Вы делали этот ролик?', didYouP: 'Пришлите имена команды, и мы добавим их в карточку.', add: 'Дополнить', moreTopic: 'Ещё по теме', adOf: (b) => `реклама ${b}`, adVideoOf: (b) => `Рекламный ролик ${b}`, frameOf: (t) => `Кадр из ролика ${t}`,
    allInd: 'Все отрасли', allYears: 'Все годы', noVideos: 'Нет роликов под этот фильтр',
    videoTitle: 'Реклама Центральной Азии: база роликов', videoDesc: (n) => `${n} рекламных роликов Узбекистана, Казахстана и Кыргызстана: кто заказал, какое агентство придумало, какой продакшен снял.`, videoLead: (n) => `${n} рекламных роликов Центральной Азии. У каждого указано, кто заказал, какое агентство придумало, какой продакшен снял и кто режиссёр, если это есть в открытых источниках.`,
    brandsTitle: 'Бренды Центральной Азии', brandsDesc: (n) => `${n} брендов Узбекистана, Казахстана и Кыргызстана: их реклама, ребрендинги, кампании и новости.`, brandsLead: (n) => `${n} брендов Центральной Азии: их реклама, ребрендинги, кампании и новости в одном месте. Число — сколько материалов о бренде на Aura Media.`,
    brandPage: (b) => `Реклама ${b}`, brandPageDesc: (b, v) => `Реклама ${b}: ${v} роликов с создателями, кампании и новости бренда на Aura Media.`, brandPageLead: (v, m) => `${v} роликов и ${m} материалов на Aura Media.`,
    peopleTitle: 'Люди: основатели брендов Центральной Азии', peopleDesc: 'Основатели и руководители брендов Узбекистана, Казахстана и Кыргызстана: как они строили компании и что делали с маркетингом.', peopleLead: 'Основатели и руководители брендов Центральной Азии: как они строили компании и что делали с маркетингом.', aboutBrand: 'Материалы о бренде', none: 'Пока нет',
    makersTitle: 'Кто снимает рекламу в Центральной Азии', makersDesc: 'Справочник рекламных агентств, продакшенов и режиссёров Узбекистана, Казахстана и Кыргызстана по титрам роликов.', makersLead: 'Агентства, продакшены и режиссёры из титров роликов и открытых источников. Это справочник, а не рейтинг: порядок по алфавиту, число — сколько работ в нашей базе.', makerTitle: (n) => `${n}: реклама и работы`, makerDesc: (n, r) => `${n} — ${r}. Рекламные работы в базе Aura Media.`, noMakerVideos: 'Ролики этой команды пока не добавлены в базу.',
    guidesTitle: 'Гиды для заказчика рекламы', guidesDesc: 'Как заказывать рекламу, брендинг и продакшен в Центральной Азии: цены, брифы, выбор агентства. Для маркетинг-директоров и владельцев бизнеса.', guidesLead: 'Как заказывать рекламу, брендинг и продакшен в Центральной Азии. Для маркетинг-директоров и владельцев бизнеса.',
    countryTitle: (c) => `Реклама ${c}`, countryDesc: (c) => `Реклама ${c}: ролики брендов с создателями, кампании, ребрендинги, фестивали и рынок.`, countryLead: (v, m) => `${v} роликов и ${m} материалов о рекламе, брендах и продакшене.`,
    searchDesc: 'Поиск по роликам, брендам, агентствам и новостям Aura Media.', searchPh: 'Бренд, агентство, кампания', nothing: 'Ничего не нашли',
    nf: 'Страница не найдена', nfDesc: 'Такой страницы нет на Aura Media.', toHome: 'На главную', orTry: 'или попробуйте',
    casesDesc: 'Работы агентства Aura Agency, которое издаёт Aura Media.', casesLead: 'Работы агентства, которое издаёт Aura Media. Полные кейсы — на сайте агентства.',
    caseList: [['Buchen', 'Исследование, стратегия и серия роликов для бренда сухих смесей. +30% к конверсии.'], ['Medicalka', 'Стратегия и кампания: 100 блогеров за 2 месяца.'], ['PURÈ by LIIL', 'Редизайн логотипа и айдентики бьюти-бренда.']],
    aboutDesc: 'Aura Media пишет о рекламе, брендах и продакшене Центральной Азии. Издатель — Aura Agency.', aboutLead: 'Aura Media пишет о рекламе, брендах и продакшене Узбекистана, Казахстана, Кыргызстана, Таджикистана и Туркменистана. Издатель — агентство Aura Agency.',
    aboutF: [['Факты со ссылками', 'Каждая новость и каждая карточка ролика ведут на источник. Если создателей ролика нет в открытом доступе, мы пишем «не указано», а не угадываем.'], ['Без рейтингов агентств', 'Нас издаёт агентство, поэтому мы не оцениваем конкурентов. Справочник «Кто снимает рекламу» — по алфавиту.'], ['Свои работы отдельно', 'Кейсы Aura Agency живут в отдельном разделе и не попадают в ленту.']],
    calcTitle: 'Калькулятор сметы рекламного ролика', calcDesc: 'Посчитайте ориентир стоимости рекламного ролика в Ташкенте: формат, съёмочные дни, актёры, локации, графика. По открытым ценам студий.', calcH: 'Калькулятор сметы ролика', calcLead: 'Ориентир по открытым ценам студий Ташкента и практике рынка. Это не оферта: точную смету продакшен считает по брифу.',
    calc: { what: 'Что снимаем', days: 'Съёмочных дней', cast: 'Люди в кадре', loc: 'Локации', gfx: 'Графика', time: 'Сроки', unit: 'Ориентир, млн сум', brief: 'Подготовить бриф', note: 'Цены «от» на Prom.uz, Glotr.uz и у Woodlime на 05.12.2026: ролик от 1–2,4 млн сум у небольших студий, от 12 млн у профессиональных, до 93 млн у крупных; 2D-анимация 20 с от 5 млн, 3D от 20 млн.',
      o: { reels: 'Вертикальный 15–30 с', image: 'Имиджевый 30 с', tv: 'ТВ 30+15+6 с', series: 'Серия из 3', c0: 'Без актёров', c1: '1–2 актёра', c3: '3–6 актёров', crowd: 'Массовка', l1: 'Одна', l2: '2–3', l4: '4+ или выезд', g0: 'Нет', gs: 'Титры', gm: 'Моушн 2D', g3: '3D', tn: 'Обычные', tf: 'До 2 недель' },
      p: ['Идея, препродакшен, съёмка, пост', 'Доп. съёмочные дни', 'Люди в кадре', 'Локации', 'Графика', 'Срочность'] },
  },
  uz: {
    tagline: 'Markaziy Osiyo reklamasi, brendlari va prodakshni', taglineFull: 'Markaziy Osiyo reklamasi, brendlari va prodakshni.',
    homeDesc: 'Markaziy Osiyo reklamasi, brendlari va prodakshni: mualliflari koʻrsatilgan roliklar bazasi, kampaniyalar tahlili, bozor, festivallar, prodakshn narxlari.',
    home: 'Bosh sahifa', search: 'Qidiruv', allCountries: 'Barcha davlatlar', rubrics: 'Rubrikalar', country: 'Davlat', directory: 'Maʼlumotnoma', brands: 'Brendlar', people: 'Odamlar', makers: 'Reklamani kim suratga oladi', prices: 'Narxlar', pricesLong: 'Prodakshn narxlari', calc: 'Smeta kalkulyatori', about: 'Tahririyat haqida', cases: 'Aura Agency keyslari', send: 'Yangilik yoki rolik yuborish', guides: 'Qoʻllanmalar', video: 'Video', production: 'Production',
    legal1: '© 2026 Aura Media · Aura Agency nashri', legal2: 'Maʼlumotlar ochiq manbalardan, har bir materialda havola bor',
    watch: 'Rolikni koʻrish', whoMade: 'Kim yaratgan', close: 'Yopish', videoView: 'Rolikni koʻrish', lang: 'Til',
    videoRegion: 'Mintaqa videolari', allVideos: (n) => `Barcha ${n} ta rolik`, videoBase: 'Roliklar bazasi', main: 'Asosiy', fresh: 'Yangi', picks: 'Tahririyat tanlovi', more: 'Yana koʻrsatish', empty: 'Hozircha boʻsh',
    bandH: 'Markaziy Osiyo reklama bozori 2 daqiqada', bandP: 'Ertalab yangiliklar, kunduzi kun roligi, juma kuni hafta tahlili. Telegramda.', subscribe: 'Obuna boʻlish',
    minutes: 'daqiqa', editorial: 'Aura Media tahririyati', sources: 'Manbalar', readAlso: 'Shuningdek oʻqing', costH: 'Reklama qancha turadi', costP: 'Studiyalarning ochiq narxlari boʻyicha moʻljal.',
    brandFocus: 'Diqqat markazidagi brendlar', brandFocusSub: 'Aura Media’dagi<br>materiallar soni boʻyicha', allBrands: 'Barcha brendlar', costRoll: 'Rolik qancha turadi', costRollP: 'Toshkent studiyalarining ochiq narxlari: kichik studiyalarda 1–2 mln soʻmdan yiriklarida 93 mln soʻmgacha.', countCost: 'Smetani hisoblash', allProfiles: 'Barcha profillar',
    brand: 'Brend', year: 'Yil', notStated: 'ochiq manbalarda koʻrsatilmagan', awards: 'Mukofotlar', ytChannel: 'Rolik YouTube’da', channel: 'kanal', didYou: 'Bu rolikni siz qilganmisiz?', didYouP: 'Jamoa nomlarini yuboring, kartochkaga qoʻshamiz.', add: 'Toʻldirish', moreTopic: 'Mavzu boʻyicha yana', adOf: (b) => `${b} reklamasi`, adVideoOf: (b) => `${b} reklama roligi`, frameOf: (t) => `${t} roligidan kadr`,
    allInd: 'Barcha sohalar', allYears: 'Barcha yillar', noVideos: 'Bu filtr boʻyicha rolik yoʻq',
    videoTitle: 'Markaziy Osiyo reklamasi: roliklar bazasi', videoDesc: (n) => `Oʻzbekiston, Qozogʻiston va Qirgʻizistonning ${n} ta reklama roligi: kim buyurtma bergan, qaysi agentlik oʻylab topgan, qaysi prodakshn suratga olgan.`, videoLead: (n) => `Markaziy Osiyoning ${n} ta reklama roligi. Har birida kim buyurtma bergani, qaysi agentlik oʻylab topgani, qaysi prodakshn suratga olgani va rejissyor kimligi koʻrsatilgan — agar bu ochiq manbalarda boʻlsa.`,
    brandsTitle: 'Markaziy Osiyo brendlari', brandsDesc: (n) => `Oʻzbekiston, Qozogʻiston va Qirgʻizistonning ${n} ta brendi: reklamasi, rebrendingi, kampaniyalari va yangiliklari.`, brandsLead: (n) => `Markaziy Osiyoning ${n} ta brendi: reklama, rebrending, kampaniya va yangiliklar bir joyda. Raqam — Aura Media’da brend haqidagi materiallar soni.`,
    brandPage: (b) => `${b} reklamasi`, brandPageDesc: (b, v) => `${b} reklamasi: mualliflari bilan ${v} ta rolik, brend kampaniyalari va yangiliklari Aura Media’da.`, brandPageLead: (v, m) => `Aura Media’da ${v} ta rolik va ${m} ta material.`,
    peopleTitle: 'Odamlar: Markaziy Osiyo brendlari asoschilari', peopleDesc: 'Oʻzbekiston, Qozogʻiston va Qirgʻiziston brendlari asoschilari va rahbarlari: kompaniyalarni qanday qurishgan va marketingda nima qilishgan.', peopleLead: 'Markaziy Osiyo brendlari asoschilari va rahbarlari: kompaniyalarni qanday qurishgan va marketingda nima qilishgan.', aboutBrand: 'Brend haqidagi materiallar', none: 'Hozircha yoʻq',
    makersTitle: 'Markaziy Osiyoda reklamani kim suratga oladi', makersDesc: 'Roliklar titrlari boʻyicha Oʻzbekiston, Qozogʻiston va Qirgʻiziston reklama agentliklari, prodakshnlari va rejissyorlari maʼlumotnomasi.', makersLead: 'Roliklar titrlari va ochiq manbalardan olingan agentliklar, prodakshnlar va rejissyorlar. Bu reyting emas, maʼlumotnoma: alifbo tartibida, raqam — bazamizdagi ishlar soni.', makerTitle: (n) => `${n}: reklama va ishlar`, makerDesc: (n, r) => `${n} — ${r}. Aura Media bazasidagi reklama ishlari.`, noMakerVideos: 'Bu jamoaning roliklari hali bazaga qoʻshilmagan.',
    guidesTitle: 'Reklama buyurtmachisi uchun qoʻllanmalar', guidesDesc: 'Markaziy Osiyoda reklama, brending va prodakshnni qanday buyurtma qilish kerak: narxlar, brif, agentlik tanlash. Marketing direktorlari va biznes egalari uchun.', guidesLead: 'Markaziy Osiyoda reklama, brending va prodakshnni qanday buyurtma qilish kerak. Marketing direktorlari va biznes egalari uchun.',
    countryTitle: (c) => `${c} reklamasi`, countryDesc: (c) => `${c} reklamasi: mualliflari bilan brend roliklari, kampaniyalar, rebrending, festivallar va bozor.`, countryLead: (v, m) => `Reklama, brendlar va prodakshn haqida ${v} ta rolik va ${m} ta material.`,
    searchDesc: 'Aura Media roliklari, brendlari, agentliklari va yangiliklari boʻyicha qidiruv.', searchPh: 'Brend, agentlik, kampaniya', nothing: 'Hech narsa topilmadi',
    nf: 'Sahifa topilmadi', nfDesc: 'Aura Media’da bunday sahifa yoʻq.', toHome: 'Bosh sahifaga', orTry: 'yoki sinab koʻring:',
    casesDesc: 'Aura Media’ni nashr qiladigan Aura Agency agentligining ishlari.', casesLead: 'Aura Media’ni nashr qiladigan agentlik ishlari. Toʻliq keyslar — agentlik saytida.',
    caseList: [['Buchen', 'Quruq aralashmalar brendi uchun tadqiqot, strategiya va roliklar seriyasi. Konversiya +30%.'], ['Medicalka', 'Strategiya va kampaniya: 2 oyda 100 ta bloger.'], ['PURÈ by LIIL', 'Beauty-brend logotipi va aydentikasining redizayni.']],
    aboutDesc: 'Aura Media Markaziy Osiyo reklamasi, brendlari va prodakshni haqida yozadi. Nashriyotchi — Aura Agency.', aboutLead: 'Aura Media Oʻzbekiston, Qozogʻiston, Qirgʻiziston, Tojikiston va Turkmaniston reklamasi, brendlari va prodakshni haqida yozadi. Nashriyotchi — Aura Agency agentligi.',
    aboutF: [['Havolali faktlar', 'Har bir yangilik va har bir rolik kartochkasi manbaga olib boradi. Agar rolik mualliflari ochiq manbalarda boʻlmasa, taxmin qilmaymiz — «koʻrsatilmagan» deb yozamiz.'], ['Agentliklar reytingisiz', 'Bizni agentlik nashr qiladi, shuning uchun raqobatchilarni baholamaymiz. «Reklamani kim suratga oladi» maʼlumotnomasi — alifbo tartibida.'], ['Oʻz ishlarimiz alohida', 'Aura Agency keyslari alohida boʻlimda va lentaga tushmaydi.']],
    calcTitle: 'Reklama roligi smetasi kalkulyatori', calcDesc: 'Toshkentda reklama roligi narxining moʻljalini hisoblang: format, suratga olish kunlari, aktyorlar, lokatsiyalar, grafika. Studiyalarning ochiq narxlari boʻyicha.', calcH: 'Rolik smetasi kalkulyatori', calcLead: 'Toshkent studiyalarining ochiq narxlari va bozor amaliyoti boʻyicha moʻljal. Bu oferta emas: aniq smetani prodakshn brif boʻyicha hisoblaydi.',
    calc: { what: 'Nima suratga olamiz', days: 'Suratga olish kunlari', cast: 'Kadrdagi odamlar', loc: 'Lokatsiyalar', gfx: 'Grafika', time: 'Muddat', unit: 'Moʻljal, mln soʻm', brief: 'Brif tayyorlash', note: 'Prom.uz, Glotr.uz va Woodlime’dagi «...dan» narxlar, 05.12.2026: kichik studiyalarda rolik 1–2,4 mln soʻmdan, professionallarda 12 mln dan, yiriklarda 93 mln gacha; 20 soniyalik 2D-animatsiya 5 mln dan, 3D 20 mln dan.',
      o: { reels: 'Vertikal 15–30 s', image: 'Imidj 30 s', tv: 'TV 30+15+6 s', series: '3 ta seriya', c0: 'Aktyorsiz', c1: '1–2 aktyor', c3: '3–6 aktyor', crowd: 'Ommaviy sahna', l1: 'Bitta', l2: '2–3', l4: '4+ yoki safar', g0: 'Yoʻq', gs: 'Titrlar', gm: '2D motion', g3: '3D', tn: 'Oddiy', tf: '2 haftagacha' },
      p: ['Gʻoya, preprodakshn, suratga olish, post', 'Qoʻshimcha suratga olish kunlari', 'Kadrdagi odamlar', 'Lokatsiyalar', 'Grafika', 'Shoshilinchlik'] },
  },
  en: {
    tagline: 'advertising, brands and production in Central Asia', taglineFull: 'Advertising, brands and production in Central Asia.',
    homeDesc: 'Advertising, brands and production in Central Asia: a database of commercials with credits, campaign breakdowns, market news, festivals and production prices.',
    home: 'Home', search: 'Search', allCountries: 'All countries', rubrics: 'Sections', country: 'Country', directory: 'Directory', brands: 'Brands', people: 'People', makers: 'Who makes the ads', prices: 'Prices', pricesLong: 'Production prices', calc: 'Budget calculator', about: 'About us', cases: 'Aura Agency cases', send: 'Send us news or a commercial', guides: 'Guides', video: 'Video', production: 'Production',
    legal1: '© 2026 Aura Media · published by Aura Agency', legal2: 'Open-source data, every story links to its source',
    watch: 'Watch', whoMade: 'Credits', close: 'Close', videoView: 'Video player', lang: 'Language',
    videoRegion: 'Commercials from the region', allVideos: (n) => `All ${n} commercials`, videoBase: 'All commercials', main: 'Top stories', fresh: 'Latest', picks: 'Editor’s picks', more: 'Show more', empty: 'Nothing here yet',
    bandH: 'Central Asia’s ad market in 2 minutes', bandP: 'News in the morning, a commercial of the day, a weekly roundup on Fridays. On Telegram.', subscribe: 'Subscribe',
    minutes: 'min read', editorial: 'Aura Media newsroom', sources: 'Sources', readAlso: 'Read also', costH: 'What advertising costs', costP: 'A guide based on studios’ published prices.',
    brandFocus: 'Brands in focus', brandFocusSub: 'by number of stories<br>on Aura Media', allBrands: 'All brands', costRoll: 'What a commercial costs', costRollP: 'Published prices of Tashkent studios: from 1–2 million UZS at small studios to 93 million UZS at large ones.', countCost: 'Estimate a budget', allProfiles: 'All profiles',
    brand: 'Brand', year: 'Year', notStated: 'not stated in open sources', awards: 'Awards', ytChannel: 'On YouTube', channel: 'channel', didYou: 'Did you work on this?', didYouP: 'Send us the team’s names and we’ll add them to the credits.', add: 'Add credits', moreTopic: 'More like this', adOf: (b) => `${b} commercial`, adVideoOf: (b) => `${b} commercial`, frameOf: (t) => `Still from ${t}`,
    allInd: 'All industries', allYears: 'All years', noVideos: 'No commercials match this filter',
    videoTitle: 'Central Asian advertising: commercials database', videoDesc: (n) => `${n} commercials from Uzbekistan, Kazakhstan and Kyrgyzstan: who commissioned them, which agency came up with the idea, who produced them.`, videoLead: (n) => `${n} commercials from Central Asia. Each one lists the client, the agency, the production company and the director where open sources name them.`,
    brandsTitle: 'Central Asian brands', brandsDesc: (n) => `${n} brands from Uzbekistan, Kazakhstan and Kyrgyzstan: their ads, rebrands, campaigns and news.`, brandsLead: (n) => `${n} Central Asian brands: their ads, rebrands, campaigns and news in one place. The number shows how many stories about the brand are on Aura Media.`,
    brandPage: (b) => `${b} advertising`, brandPageDesc: (b, v) => `${b} advertising: ${v} commercials with credits, campaigns and brand news on Aura Media.`, brandPageLead: (v, m) => `${v} commercials and ${m} stories on Aura Media.`,
    peopleTitle: 'People: founders of Central Asian brands', peopleDesc: 'Founders and leaders of brands in Uzbekistan, Kazakhstan and Kyrgyzstan: how they built their companies and what they did with marketing.', peopleLead: 'Founders and leaders of Central Asian brands: how they built their companies and what they did with marketing.', aboutBrand: 'Stories about the brand', none: 'None yet',
    makersTitle: 'Who makes advertising in Central Asia', makersDesc: 'A directory of ad agencies, production companies and directors in Uzbekistan, Kazakhstan and Kyrgyzstan, based on commercial credits.', makersLead: 'Agencies, production companies and directors from commercial credits and open sources. A directory, not a ranking: alphabetical order, the number is how many works are in our database.', makerTitle: (n) => `${n}: commercials and work`, makerDesc: (n, r) => `${n} — ${r}. Commercials in the Aura Media database.`, noMakerVideos: 'This team’s commercials are not in the database yet.',
    guidesTitle: 'Guides for advertisers', guidesDesc: 'How to commission advertising, branding and production in Central Asia: prices, briefs, choosing an agency. For marketing directors and business owners.', guidesLead: 'How to commission advertising, branding and production in Central Asia. For marketing directors and business owners.',
    countryTitle: (c) => `Advertising in ${c}`, countryDesc: (c) => `Advertising in ${c}: brand commercials with credits, campaigns, rebrands, festivals and the market.`, countryLead: (v, m) => `${v} commercials and ${m} stories about advertising, brands and production.`,
    searchDesc: 'Search commercials, brands, agencies and news on Aura Media.', searchPh: 'Brand, agency, campaign', nothing: 'Nothing found',
    nf: 'Page not found', nfDesc: 'This page does not exist on Aura Media.', toHome: 'Go home', orTry: 'or try',
    casesDesc: 'Work by Aura Agency, the publisher of Aura Media.', casesLead: 'Work by the agency that publishes Aura Media. Full case studies are on the agency’s website.',
    caseList: [['Buchen', 'Research, strategy and a series of commercials for a dry-mix brand. +30% conversion.'], ['Medicalka', 'Strategy and campaign: 100 creators in 2 months.'], ['PURÈ by LIIL', 'Logo and identity redesign for a beauty brand.']],
    aboutDesc: 'Aura Media covers advertising, brands and production in Central Asia. Published by Aura Agency.', aboutLead: 'Aura Media covers advertising, brands and production in Uzbekistan, Kazakhstan, Kyrgyzstan, Tajikistan and Turkmenistan. Published by Aura Agency.',
    aboutF: [['Facts with sources', 'Every news story and every commercial card links to its source. If the makers of a commercial are not public, we say “not stated” instead of guessing.'], ['No agency rankings', 'We are published by an agency, so we do not rate competitors. The “Who makes the ads” directory is alphabetical.'], ['Our own work kept apart', 'Aura Agency cases live in a separate section and never appear in the feed.']],
    calcTitle: 'Commercial budget calculator', calcDesc: 'Estimate what a commercial costs in Tashkent: format, shoot days, cast, locations, graphics. Based on studios’ published prices.', calcH: 'Commercial budget calculator', calcLead: 'A guide based on Tashkent studios’ published prices and market practice. Not a quote: a production company prices the job from your brief.',
    calc: { what: 'Format', days: 'Shoot days', cast: 'Cast', loc: 'Locations', gfx: 'Graphics', time: 'Timing', unit: 'Estimate, million UZS', brief: 'Write a brief', note: '“From” prices on Prom.uz, Glotr.uz and Woodlime as of 05.12.2026: a commercial from 1–2.4 million UZS at small studios, from 12 million at professional ones, up to 93 million at large ones; 20-sec 2D animation from 5 million, 3D from 20 million.',
      o: { reels: 'Vertical 15–30 s', image: 'Brand film 30 s', tv: 'TV 30+15+6 s', series: 'Series of 3', c0: 'No cast', c1: '1–2 actors', c3: '3–6 actors', crowd: 'Crowd', l1: 'One', l2: '2–3', l4: '4+ or travel', g0: 'None', gs: 'Titles', gm: '2D motion', g3: '3D', tn: 'Standard', tf: 'Under 2 weeks' },
      p: ['Idea, pre-production, shoot, post', 'Extra shoot days', 'Cast', 'Locations', 'Graphics', 'Rush'] },
  },
};
