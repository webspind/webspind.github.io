/* Say Less — Full-Screen Liquid Chrome Web App (v4)
   100% compatible with Say Less iOS app & Cloudflare Worker (sayless-api).
   Zero frameworks. Zero blinking dots. Human Copenhagen voice (DA / EN). */
(() => {
  'use strict';

  const API = (document.querySelector('meta[name=sl-api]') || {}).content || 'https://sayless-api.webspind.workers.dev/rpc/';
  const ORIGIN = API.replace(/\/rpc\/?$/, '');
  const SHARE_META = (document.querySelector('meta[name=sl-share]') || {}).content || '';
  const SHARE_BASE = /^https:\/\/[^\s"<>]+\/$/.test(SHARE_META) ? SHARE_META : ORIGIN + '/s/';
  const BASE = location.pathname.endsWith('/') ? location.pathname : location.pathname.replace(/[^/]*$/, '');
  const APP_STORE_URL = ''; // Set live App Store URL once published
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SAVE_DATA = !!(navigator.connection && navigator.connection.saveData);
  const IS_IOS = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const IS_APPLE = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent);
  const IS_INAPP = /FBAN|FBAV|Instagram|WhatsApp|Snapchat|Line\/|TikTok/i.test(navigator.userAgent);

  const KINDS = new Set([
    'drinks', 'cabin', 'run', 'birthday', 'film', 'dinner', 'music', 'grill', 'padel', 'camp', 'outside',
    'sauna', 'wine', 'climb', 'flea', 'vinyl', 'ceramics', 'bike', 'coffee', 'football', 'poker', 'yoga',
    'smorrebrod', 'boardgames', 'gaming', 'pubcrawl', 'powerpoint', 'quiz', 'escape', 'cocktails'
  ]);
  const RX_SET = [
    { k: 'fire', e: '🔥' },
    { k: 'wine', e: '🍷' },
    { k: 'heart', e: '❤️' },
    { k: 'skull', e: '💀' }
  ];
  const RX_MAP = { fire: '🔥', skull: '💀', wine: '🍷', heart: '❤️', clown: '🤡', eyes: '👀', hands: '🙌' };

  // ---------- Safe Storage ----------
  const store = {
    get(k) { try { const v = localStorage.getItem(k); return v == null ? null : JSON.parse(v); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
    del(k) { try { localStorage.removeItem(k); } catch {} }
  };

  // ---------- Language (DA primary for DK/Nordic, EN toggle) ----------
  let LANG = (() => {
    const saved = store.get('sl.lang');
    if (saved === 'da' || saved === 'en') return saved;
    const nav = (navigator.language || 'da').toLowerCase();
    return /^(da|nb|nn|no|sv)/.test(nav) ? 'da' : 'en';
  })();

  const COPY = {
    da: {
      wdShort: ['søn', 'man', 'tirs', 'ons', 'tors', 'fre', 'lør'],
      wdLong: ['søndag', 'mandag', 'tirsdag', 'onsdag', 'torsdag', 'fredag', 'lørdag'],
      wdMon: ['Man', 'Tir', 'Ons', 'Tor', 'Fre', 'Lør', 'Søn'],
      moShort: ['jan.', 'feb.', 'mar.', 'apr.', 'maj', 'jun.', 'jul.', 'aug.', 'sep.', 'okt.', 'nov.', 'dec.'],
      moLong: ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'],
      heroL1: 'Sig mindre.',
      heroL2: 'Ses mere.',
      heroSub: 'Find en aften uden 40 beskeder i chatten.',
      getIphone: 'Hent til iPhone',
      iphoneSoonTitle: 'Say Less til iPhone',
      iphoneSoonBody: 'Appen lander snart i App Store. Indtil da svarer alle venner direkte her i browseren uden konto.',
      gotIt: 'Forstået',
      haveLink: 'Har du et link? Åbn det her',
      openLinkTitle: 'Åbn en plan',
      openLinkLead: 'Indsæt et Say Less-link eller en plankode.',
      openLinkPh: 'Link eller kode',
      openLinkBtn: 'Åbn plan',
      openLinkBad: 'Det ligner ikke et Say Less-link.',
      demoKicker: 'Jakob spørger · Demo',
      demoTitle: 'Fredag i Kødbyen',
      demoCue: 'Prøv at trykke på et par dage',
      demoPicked: (d, n, v) => `${d} fører (${n} kan)${v ? ` · ${v}` : ''}`,
      demoNone: 'Tryk på en dag for at se stillingen',
      askHost: h => `${h} spørger`,
      askNoHost: 'Plan',
      crewFallback: 'Holdet',
      answeredSoFar: n => n === 0 ? 'Ingen svar endnu' : n === 1 ? '1 har svaret' : `${n} har svaret`,
      answerBy: d => `Svar senest ${d}`,
      whenTitle: 'Hvornår kan du?',
      whenSub: 'Tryk på de dage du kan.',
      legYes: 'Kan',
      legMaybe: 'Måske',
      legNo: 'Kan ikke',
      whoList: 'Hvem af dem er dig?',
      typeOwn: 'Skriv selv',
      answeringAs: n => `Svarer som `,
      change: 'Skift',
      switchTitle: 'Skift navn?',
      switchBody: n => `Du svarer allerede som ${n} i denne browser. Vil du svare som en anden?`,
      copyEditLink: 'Kopiér dit redigeringslink',
      switchBtn: 'Skift navn',
      whereTitle: 'Hvor skal vi hen?',
      timeTitle: 'Hvad tid?',
      pickMany: 'Vælg dem der passer dig.',
      cantMakeAny: 'Kan ingen af dagene',
      clearedUndo: 'Alle dage ryddet.',
      undo: 'Fortryd',
      tapDaysHint: 'Tryk på dine dage',
      sendReply: n => n ? `Send svar (${n})` : 'Send svar',
      updateReply: 'Opdater',
      whoPlaceholder: 'Hvem er du?',
      send: 'Send',
      saving: 'Sender...',
      savedToast: 'Sådan. Du kan altid rette det.',
      pickOrCant: 'Tryk på de dage du kan, eller vælg kan ingen af dagene.',
      nameFirst: 'Skriv dit navn først.',
      seeBoard: 'Stilling',
      editReply: 'Rediger svar',
      waitZero: 'Ingen svar endnu',
      waitPartial: (x, y) => `${x} har svaret · mangler ${y}`,
      waitAll: h => h ? `Alle har svaret. Over til ${h}.` : 'Alle har svaret.',
      waitCount: n => n === 1 ? '1 har svaret' : `${n} har svaret`,
      tabList: 'Liste',
      tabGrid: 'Oversigt',
      mostFree: 'Flest kan',
      welcomeBack: n => `Hej igen, ${n}.`,
      sinceNew: n => n === 1 ? 'Siden sidst: 1 nyt svar.' : `Siden sidst: ${n} nye svar.`,
      noAnswersYet: 'Send linket i chatten. Dagene samler sig her, så snart folk trykker.',
      freeCount: (y, m) => `${y} kan${m ? ` · ${m} måske` : ''}`,
      showAllDays: n => `Vis alle ${n} dage`,
      showTop4: 'Vis top 4',
      rosterTitle: 'Hvem er med',
      pendingHint: 'Tryk på et navn for et venligt puf',
      lockDay: 'Lås dag',
      lockTitle: d => `Lås ${d}?`,
      lockBody: (y, m) => `${y} kan${m ? `, ${m} måske` : ''}. Alle med linket ser datoen med det samme. Du kan altid låse op igen.`,
      lockConfirm: 'Lås dagen',
      notYet: 'Ikke endnu',
      unlockDay: 'Lås op',
      unlockedToast: 'Datoen er låst op igen.',
      copyLink: 'Kopiér link',
      sharePlan: 'Del planen',
      copied: 'Kopieret',
      copyFail: 'Kunne ikke kopiere. Hold på linket i stedet.',
      yourEditLink: 'Dit redigeringslink',
      nudgeTitle: n => `Puf til ${n}`,
      nudgeCopy: 'Kopiér til chatten',
      nudgeShare: 'Send i chatten',
      nudgeNext: 'Næste bud',
      nudges: [
        (n, l) => `${n}, den er set. Tryk lige på et par dage: ${l}`,
        (n, l) => `${n}, det tager kortere tid end en undskyldning: ${l}`,
        (n, l) => `Sidste udkald, ${n}, ellers bliver det tirsdag kl. 17: ${l}`,
        (n, l) => `Rygterne siger, ${n} stadig tjekker kalenderen: ${l}`,
        (n, l) => `Voksne mennesker kan ikke vælge en torsdag. Hjælp, ${n}: ${l}`,
        (n, l) => `Mangler kun ${n}. Skal vi bare køre flertalsdiktatur? ${l}`
      ],
      cdTonight: 'Det er i aften',
      cdTomorrow: 'I morgen',
      cdDays: n => `Om ${n} dage`,
      cdPast: 'Tak for sidst',
      addCalendar: 'Læg i kalenderen',
      calFollow: 'Følg i kalender',
      calSubNote: 'Rykker aftenen, følger kalenderen selv med.',
      calInAppNote: 'Åbn i Safari for live-kalender, eller gem direkte her.',
      calGoogle: 'Google Kalender',
      calIcs: 'Apple / Outlook (.ics)',
      directions: 'Find vej',
      linkTickets: 'Billetter',
      linkTable: 'Bord',
      linkMenu: 'Menu',
      linkPlace: 'Se sted',
      stopsTitle: 'Planen for aftenen',
      mapShort: 'Kort',
      comingTitle: 'Hvem kommer',
      comingWord: 'kommer',
      nobodyYes: 'Ingen har sat hak ved denne dag endnu.',
      maybeWord: 'måske',
      cancelledTitle: h => h ? `Aflyst. ${h} pillede den af kalenderen.` : 'Aflyst.',
      movedNote: d => `Rykket til ${d}. Samme plan, ny dag.`,
      albumTitle: 'Billeder',
      albumAdd: 'Tilføj billeder',
      albumEmpty: 'Ingen billeder endnu. Smid det første op.',
      albumUploading: (i, n) => n > 1 ? `Lægger ${i} af ${n} op...` : 'Lægger billedet op...',
      albumDone: n => n === 1 ? 'Lagt op.' : `${n} billeder lagt op.`,
      albumKeepDays: n => n === 1 ? 'Gemmes i 1 dag endnu' : `Gemmes i ${n} dage endnu`,
      albumSave: 'Gem billede',
      albumDelete: 'Slet',
      albumReport: 'Anmeld',
      albumBy: n => `Fra ${n}`,
      albumMine: 'Dit billede',
      albumDelAsk: 'Slet billedet?',
      albumRepAsk: 'Anmeld billedet? Det forsvinder for dig, og værten får besked.',
      albumRepDone: 'Anmeldt. Værten kan fjerne det.',
      bringTitle: 'Hvem tager hvad med',
      bringAdd: 'Jeg tager noget med',
      bringEmpty: 'Intet på listen endnu.',
      bringMine: 'Du tager den med',
      bringWho: n => `${n} tager den med`,
      bringFree: 'Ledig · tryk for at tage',
      bringPh: 'Bolde, højttaler, snacks...',
      bringBtn: 'Jeg tager den',
      billTitle: 'Del regningen',
      billAdd: 'Tilføj udlæg',
      billEmpty: 'Skriv hvad du har lagt ud, så regner vi resten ud.',
      billSettle: 'Hvem betaler hvem',
      billSquare: 'Alle er kvit.',
      billPaidBy: (p, n) => n === 1 ? `Betalt af ${p}` : `Betalt af ${p} · delt på ${n}`,
      billPays: (a, b) => `${a} betaler ${b}`,
      billWhatPh: 'Bane, øl, taxa...',
      billAmtPh: 'Beløb',
      billWhoPaid: 'Hvem betalte',
      billSplit: 'Deles mellem',
      billSave: 'Tilføj',
      whoPhotoTitle: 'Hvem er du?',
      whoPhotoLead: 'Dit navn vises ved det du tilføjer.',
      continueBtn: 'Fortsæt',
      loading: 'Henter planen...',
      expiredTitle: 'Planen er udløbet',
      expiredSub: 'Spørg efter et nyt link i chatten.',
      loadErrTitle: 'Kunne ikke hente planen',
      offline: 'Ingen forbindelse. Prøv igen om lidt.',
      crewEmptyTitle: c => `${c} · Kommende aftener`,
      crewEmptySub: 'Næste aften er på vej. Åbn linket igen om et par dage.',
      tzNote: city => `Alle dage er i ${city}-tid.`,
      confirmEditTitle: n => `Fortsæt som ${n}?`,
      confirmEditBody: n => `Dette link redigerer ${n}s svar.`,
      yesIm: n => `Ja, jeg er ${n}`,
      no: 'Nej',
      hostLockedToast: 'Værten har lige låst datoen.',
      newLeaderToast: d => `Ny favorit: ${d}`,
      answeredToast: n => `${n} har svaret.`,
      keeperKeeps: k => `${k} gemmer billederne for altid.`,
      close: 'Luk',
      copyPlanDetails: 'Kopiér detaljer'
    },
    en: {
      wdShort: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      wdLong: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      wdMon: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      moShort: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      moLong: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
      heroL1: 'Say less.',
      heroL2: 'See your friends.',
      heroSub: 'Pick a night without 40 texts in the chat.',
      getIphone: 'Get for iPhone',
      iphoneSoonTitle: 'Say Less for iPhone',
      iphoneSoonBody: 'Landing on the App Store soon. Friends always reply straight here in the browser with no account.',
      gotIt: 'Got it',
      haveLink: 'Got a link? Open it here',
      openLinkTitle: 'Open a plan',
      openLinkLead: 'Paste a Say Less link or plan code.',
      openLinkPh: 'Link or code',
      openLinkBtn: 'Open plan',
      openLinkBad: 'That does not look like a Say Less link.',
      demoKicker: 'Jakob is asking · Demo',
      demoTitle: 'Friday in Kødbyen',
      demoCue: 'Try tapping a few days',
      demoPicked: (d, n, v) => `${d} leads (${n} free)${v ? ` · ${v}` : ''}`,
      demoNone: 'Tap a day to see who lines up',
      askHost: h => `${h} is asking`,
      askNoHost: 'Plan',
      crewFallback: 'The crew',
      answeredSoFar: n => n === 0 ? 'No replies yet' : n === 1 ? '1 replied' : `${n} replied`,
      answerBy: d => `Reply by ${d}`,
      whenTitle: 'When are you free?',
      whenSub: "Tap the days you're free.",
      legYes: 'Free',
      legMaybe: 'Maybe',
      legNo: "Can't",
      whoList: "Which one's you?",
      typeOwn: 'Type name',
      answeringAs: () => 'Replying as ',
      change: 'Change',
      switchTitle: 'Switch name?',
      switchBody: n => `This browser already replies as ${n}. Switch to someone else?`,
      copyEditLink: 'Copy edit link',
      switchBtn: 'Switch name',
      whereTitle: 'Where to?',
      timeTitle: 'What time?',
      pickMany: 'Pick every one that works.',
      cantMakeAny: "Can't make any of these",
      clearedUndo: 'All days cleared.',
      undo: 'Undo',
      tapDaysHint: 'Tap your days',
      sendReply: n => n ? `Send reply (${n})` : 'Send reply',
      updateReply: 'Update',
      whoPlaceholder: 'Your name',
      send: 'Send',
      saving: 'Sending...',
      savedToast: 'Done. Change it anytime.',
      pickOrCant: "Tap the days you're free, or choose can't make any.",
      nameFirst: 'Type your name first.',
      seeBoard: 'Board',
      editReply: 'Edit reply',
      waitZero: 'No replies yet',
      waitPartial: (x, y) => `${x} replied · waiting on ${y}`,
      waitAll: h => h ? `Everyone's in. Over to ${h}.` : "Everyone's in.",
      waitCount: n => n === 1 ? '1 replied' : `${n} replied`,
      tabList: 'Best days',
      tabGrid: 'Overview',
      mostFree: 'Most free',
      welcomeBack: n => `Hey again, ${n}.`,
      sinceNew: n => n === 1 ? 'Since last: 1 new reply.' : `Since last: ${n} new replies.`,
      noAnswersYet: 'Drop the link in the chat. Nights stack up here as people tap.',
      freeCount: (y, m) => `${y} free${m ? ` · ${m} maybe` : ''}`,
      showAllDays: n => `Show all ${n} days`,
      showTop4: 'Show top 4',
      rosterTitle: "Who's in",
      pendingHint: 'Tap a name for a friendly nudge',
      lockDay: 'Lock day',
      lockTitle: d => `Lock ${d}?`,
      lockBody: (y, m) => `${y} free${m ? `, ${m} maybe` : ''}. Everyone with the link sees the date. You can unlock it anytime.`,
      lockConfirm: 'Lock day',
      notYet: 'Not yet',
      unlockDay: 'Unlock',
      unlockedToast: 'Date unlocked.',
      copyLink: 'Copy link',
      sharePlan: 'Share plan',
      copied: 'Copied',
      copyFail: 'Could not copy. Press and hold the link instead.',
      yourEditLink: 'Your edit link',
      nudgeTitle: n => `Nudge ${n}`,
      nudgeCopy: 'Copy for chat',
      nudgeShare: 'Send in chat',
      nudgeNext: 'Next line',
      nudges: [
        (n, l) => `${n}, seen is not a reply. Tap a few days: ${l}`,
        (n, l) => `${n}, takes less time than an excuse: ${l}`,
        (n, l) => `Last call, ${n}, or it's Tuesday at 5pm: ${l}`,
        (n, l) => `Still waiting on ${n} to locate a calendar: ${l}`,
        (n, l) => `Grown adults unable to pick a Thursday. Help, ${n}: ${l}`,
        (n, l) => `Just missing ${n}. Should we just call it? ${l}`
      ],
      cdTonight: "It's tonight",
      cdTomorrow: 'Tomorrow',
      cdDays: n => `In ${n} days`,
      cdPast: 'Good seeing you',
      addCalendar: 'Add to calendar',
      calFollow: 'Follow in calendar',
      calSubNote: 'If the night moves, your calendar updates itself.',
      calInAppNote: 'Open in Safari for live calendar sync, or save directly here.',
      calGoogle: 'Google Calendar',
      calIcs: 'Apple / Outlook (.ics)',
      directions: 'Directions',
      linkTickets: 'Tickets',
      linkTable: 'Table',
      linkMenu: 'Menu',
      linkPlace: 'View place',
      stopsTitle: 'The plan',
      mapShort: 'Map',
      comingTitle: "Who's coming",
      comingWord: 'coming',
      nobodyYes: 'Nobody checked yes for this day yet.',
      maybeWord: 'maybe',
      cancelledTitle: h => h ? `Cancelled. ${h} called it off.` : 'Cancelled.',
      movedNote: d => `Moved to ${d}. Same plan, new day.`,
      albumTitle: 'Photos',
      albumAdd: 'Add photos',
      albumEmpty: 'No photos yet. Drop the first one.',
      albumUploading: (i, n) => n > 1 ? `Adding ${i} of ${n}...` : 'Adding photo...',
      albumDone: n => n === 1 ? 'Added.' : `${n} photos added.`,
      albumKeepDays: n => n === 1 ? 'Kept for 1 more day' : `Kept for ${n} more days`,
      albumSave: 'Save photo',
      albumDelete: 'Delete',
      albumReport: 'Report',
      albumBy: n => `By ${n}`,
      albumMine: 'Your photo',
      albumDelAsk: 'Delete this photo?',
      albumRepAsk: 'Report this photo? It hides for you and notifies the host.',
      albumRepDone: 'Reported. The host can remove it.',
      bringTitle: "Who's bringing what",
      bringAdd: "I'll bring something",
      bringEmpty: 'Nothing on the list yet.',
      bringMine: "You're bringing it",
      bringWho: n => `${n} brings it`,
      bringFree: 'Open · tap to claim',
      bringPh: 'Balls, speaker, snacks...',
      bringBtn: "I'll bring it",
      billTitle: 'Split the bill',
      billAdd: 'Add expense',
      billEmpty: 'Add what you paid and we work out who owes whom.',
      billSettle: 'Who pays whom',
      billSquare: 'Everyone is square.',
      billPaidBy: (p, n) => n === 1 ? `Paid by ${p}` : `Paid by ${p} · split ${n} ways`,
      billPays: (a, b) => `${a} pays ${b}`,
      billWhatPh: 'Court, drinks, taxi...',
      billAmtPh: 'Amount',
      billWhoPaid: 'Who paid',
      billSplit: 'Split between',
      billSave: 'Add',
      whoPhotoTitle: "Who's this?",
      whoPhotoLead: 'Your name shows on what you add.',
      continueBtn: 'Continue',
      loading: 'Loading plan...',
      expiredTitle: 'This plan expired',
      expiredSub: 'Ask for a fresh link in the chat.',
      loadErrTitle: 'Could not load plan',
      offline: 'No connection. Try again in a moment.',
      crewEmptyTitle: c => `${c} · Upcoming nights`,
      crewEmptySub: 'Next night is on its way. Check this link again soon.',
      tzNote: city => `All days are in ${city} time.`,
      confirmEditTitle: n => `Continue as ${n}?`,
      confirmEditBody: n => `This link edits ${n}'s reply.`,
      yesIm: n => `Yes, I'm ${n}`,
      no: 'No',
      hostLockedToast: 'The host just locked the date.',
      newLeaderToast: d => `Now leading: ${d}`,
      answeredToast: n => `${n} replied.`,
      keeperKeeps: k => `${k} keeps photos forever.`,
      close: 'Close',
      copyPlanDetails: 'Copy details'
    }
  };
  const T = () => COPY[LANG];

  // ---------- DOM Helper ----------
  function h(tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        if (v == null || v === false) continue;
        if (k === 'text') el.textContent = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, String(v));
      }
    }
    for (const c of kids.flat(Infinity)) {
      if (c == null || c === false) continue;
      el.append(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
    }
    return el;
  }
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // ---------- Date Utilities ----------
  const pad2 = n => String(n).padStart(2, '0');
  const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
  const iso = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  const addD = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const todayD = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
  const diffD = (a, b) => Math.round((b - a) / 86400000);
  const cap = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : '';
  const fmtShort = s => {
    const d = pd(s), L = T();
    return LANG === 'da' ? `${cap(L.wdShort[d.getDay()])}. ${d.getDate()}. ${L.moShort[d.getMonth()]}` : `${L.wdShort[d.getDay()]} ${d.getDate()} ${L.moShort[d.getMonth()]}`;
  };
  const fmtLong = s => {
    const d = pd(s), L = T();
    return LANG === 'da' ? `${cap(L.wdLong[d.getDay()])} ${d.getDate()}. ${L.moLong[d.getMonth()]}` : `${L.wdLong[d.getDay()]} ${d.getDate()} ${L.moLong[d.getMonth()]}`;
  };
  const fmtTime = t => {
    if (!t) return '';
    return LANG === 'da' ? `kl. ${t.replace(':', '.')}` : t;
  };
  const hashStr = s => { let x = 7; for (const c of String(s || '').toLowerCase()) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };

  // ---------- Tactile Chrome Physics (Alma: hover glint + touch sheen + visualViewport) ----------
  function wireChromeBtn(btn) {
    if (!btn) return btn;
    let raf = 0;
    if (matchMedia('(hover: hover)').matches) {
      btn.addEventListener('pointermove', e => {
        if (raf) return;
        const r = btn.getBoundingClientRect();
        const mx = (e.clientX - r.left - r.width / 2) * 0.48;
        const my = (e.clientY - r.top - r.height / 2) * 0.48;
        raf = requestAnimationFrame(() => {
          btn.style.setProperty('--mx', mx.toFixed(1) + 'px');
          btn.style.setProperty('--my', my.toFixed(1) + 'px');
          raf = 0;
        });
      });
    }
    btn.addEventListener('pointerdown', () => {
      btn.classList.add('is-pressed');
      if (!RM) {
        btn.classList.remove('sheen');
        void btn.offsetWidth;
        btn.classList.add('sheen');
      }
    });
    const up = () => btn.classList.remove('is-pressed');
    btn.addEventListener('pointerup', up);
    btn.addEventListener('pointercancel', up);
    btn.addEventListener('pointerleave', up);
    return btn;
  }

  // Keep sticky bottom bar cleanly above iOS keyboard when morphing name input
  if (window.visualViewport) {
    const syncKb = () => {
      const vv = window.visualViewport;
      const kb = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty('--kb-offset', kb > 90 ? kb + 'px' : '0px');
    };
    visualViewport.addEventListener('resize', syncKb);
    visualViewport.addEventListener('scroll', syncKb);
  }

  // Two-layer Chrome Video + Instant Poster (Zero play icon in iOS Low Power Mode!)
  const ACTIVE_VIDS = new Set();
  const vidObs = 'IntersectionObserver' in window ? new IntersectionObserver(entries => {
    for (const en of entries) {
      const v = en.target;
      if (en.isIntersecting && !document.hidden) v.play().catch(() => {});
      else v.pause();
    }
  }, { threshold: 0.1 }) : null;

  document.addEventListener('visibilitychange', () => {
    for (const v of ACTIVE_VIDS) {
      if (document.hidden) v.pause();
      else if (v.isConnected && !v.dataset.ended) v.play().catch(() => {});
    }
  });

  function chromeMediaEl(name, { loop = true, contain = true, feathered = true, className = '', onEnded = null } = {}) {
    const img = h('img', {
      src: `${BASE}a/media/${name}.jpg`,
      alt: '',
      decoding: 'async',
      fetchpriority: 'high',
      draggable: false
    });
    const wrap = h('div', { class: `chrome-media${contain ? ' contain' : ''}${feathered ? ' feathered' : ''}${className ? ' ' + className : ''}`, 'aria-hidden': 'true' }, img);
    if (RM || SAVE_DATA) return wrap;
    const vid = h('video', {
      muted: true,
      playsinline: true,
      'webkit-playsinline': 'true',
      disablepictureinpicture: true,
      preload: 'metadata',
      ...(loop ? { loop: true } : {})
    });
    vid.muted = true;
    vid.src = `${BASE}a/media/${name}.mp4`;
    const reveal = () => {
      if (vid.currentTime > 0.02) {
        vid.classList.add('is-playing');
        vid.removeEventListener('timeupdate', reveal);
      }
    };
    vid.addEventListener('timeupdate', reveal);
    if (!loop) {
      vid.addEventListener('ended', () => {
        vid.dataset.ended = '1';
        ACTIVE_VIDS.delete(vid);
        if (vidObs) vidObs.unobserve(vid);
        // Free iOS hardware decoder immediately after one-shot celebration burst
        vid.removeAttribute('src');
        vid.load();
        if (onEnded) onEnded(wrap);
      }, { once: true });
    }
    wrap.append(vid);
    ACTIVE_VIDS.add(vid);
    if (vidObs && loop) vidObs.observe(vid);
    vid.play().catch(() => { /* Low Power Mode: crisp poster stays seamlessly visible */ });
    return wrap;
  }

  // ---------- Toast & Sheet ----------
  let toastTimer = null;
  function toast(msg, act) {
    $$('.toast').forEach(x => x.remove());
    clearTimeout(toastTimer);
    const t = h('div', { class: 'toast', role: 'status', 'aria-live': 'polite' },
      h('span', { text: msg }),
      act ? h('button', { text: act.label, onclick: () => { t.remove(); act.run(); } }) : null
    );
    document.body.append(t);
    toastTimer = setTimeout(() => t.remove(), act ? 5500 : 3000);
  }

  function openSheet(title, ...body) {
    $$('.sheet-backdrop').forEach(x => x.remove());
    const close = () => { bd.remove(); document.removeEventListener('keydown', onEsc); };
    const onEsc = e => { if (e.key === 'Escape') close(); };
    const bd = h('div', { class: 'sheet-backdrop', onclick: e => { if (e.target === bd) close(); } },
      h('div', { class: 'sheet-box', role: 'dialog', 'aria-modal': 'true', 'aria-label': title },
        h('div', { class: 'sheet-head' },
          h('h3', { text: title }),
          h('button', { class: 'sheet-close', 'aria-label': T().close, text: '×', onclick: close })
        ),
        ...body
      )
    );
    document.addEventListener('keydown', onEsc);
    document.body.append(bd);
    return { close, el: bd };
  }

  async function copyText(text, btn, doneLabel) {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = h('textarea', { value: text, style: { position: 'fixed', opacity: '0' } });
      ta.value = text;
      document.body.append(ta);
      ta.select();
      try { document.execCommand('copy'); } catch { ta.remove(); toast(T().copyFail); return false; }
      ta.remove();
    }
    if (btn) {
      const prev = btn.textContent;
      btn.textContent = doneLabel || T().copied;
      setTimeout(() => { if (btn.isConnected) btn.textContent = prev; }, 1800);
    } else {
      toast(doneLabel || T().copied);
    }
    return true;
  }

  // ---------- Worker API ----------
  async function rpc(fn, body) {
    let r;
    try {
      r = await fetch(API + fn, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body || {}),
        referrerPolicy: 'no-referrer',
        cache: 'no-store'
      });
    } catch {
      throw new Error(T().offline);
    }
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error((j && j.message) || T().loadErrTitle);
    return j;
  }

  async function rpcGet(fn, params, cacheMode = 'no-store') {
    const q = new URLSearchParams(params || {}).toString();
    let r;
    try {
      r = await fetch(API + fn + (q ? '?' + q : ''), { referrerPolicy: 'no-referrer', cache: cacheMode });
    } catch {
      throw new Error(T().offline);
    }
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error((j && j.message) || T().loadErrTitle);
    return j;
  }

  function albumToken() {
    let t = store.get('sl.pt');
    if (!t || !/^[A-Za-z0-9_-]{16,64}$/.test(t)) {
      const al = 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789-_';
      t = [...crypto.getRandomValues(new Uint8Array(24))].map(x => al[x % al.length]).join('');
      store.set('sl.pt', t);
    }
    return t;
  }

  async function restCall(method, path, headers = {}, body) {
    const hk = P ? hostKey(P.id) : null;
    let r;
    try {
      r = await fetch(ORIGIN + path, {
        method,
        headers: { 'x-sl-token': albumToken(), ...(hk ? { 'x-sl-host-key': hk } : {}), ...headers },
        body,
        referrerPolicy: 'no-referrer',
        cache: 'no-store'
      });
    } catch {
      throw new Error(T().offline);
    }
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error((j && j.message) || T().loadErrTitle);
    return j;
  }

  // ---------- Plan State & Helpers ----------
  let P = null, CREW = null, VIEW = 'landing', POLL = null, BOARD_MODE = 'list', SHOW_ALL = false;
  let WATCH = { lead: null, ids: new Set() };
  const PEND = {};
  const myAns = id => store.get('sl.a.' + id);
  const hostKey = id => store.get('sl.h.' + id);

  function shareUrl(p) {
    const base = SHARE_BASE + p.id;
    // Append version param when locked or cancelled so iMessage/WhatsApp bust stale poll preview cache
    const v = p.cancelled ? 'x' : p.locked_day ? 'l' + p.locked_day.replace(/-/g, '') : '';
    return v ? `${base}?v=${v}` : base;
  }
  function editLink(pid, ans) {
    return `${location.origin}${BASE}?p=${pid}#a=${ans.answer}.${ans.key}`;
  }

  function normalizePlan(p) {
    p.answers = (p.answers || []).map(a => ({ ...a, days: a.days || {}, picks: Array.isArray(a.picks) ? a.picks : [] }));
    p.days = Array.isArray(p.days) ? p.days : [];
    p.options = Array.isArray(p.options) ? p.options : [];
    p.names = Array.isArray(p.names) ? p.names : [];
    p.stops = Array.isArray(p.stops) ? p.stops : [];
    p.look = p.look || {};
    return p;
  }

  function isTimeVote(p) {
    return p.options.length >= 2 && p.options.every(o => /^\d{1,2}[:.]\d{2}$/.test(o));
  }

  function stats(p) {
    const td = iso(todayD());
    const fut = p.days.filter(d => d >= td);
    const shown = fut.length ? fut : p.days;
    const rows = shown.map(d => {
      const y = p.answers.filter(a => a.days[d] === 'yes');
      const m = p.answers.filter(a => a.days[d] === 'maybe');
      return { d, y, m, s: y.length * 2 + m.length };
    }).sort((a, b) => b.s - a.s || b.y.length - a.y.length || (a.d < b.d ? -1 : 1));
    const answeredLow = new Set(p.answers.map(a => a.name.trim().toLowerCase()));
    const pending = p.names.filter(n => !answeredLow.has(n.trim().toLowerCase()));
    return { rows, answered: p.answers.length, pending, lead: rows[0] && rows[0].s > 0 ? rows[0].d : null };
  }

  function winningOption(p) {
    if (!p.options.length) return null;
    const ranked = p.options.map((o, i) => ({ o, k: p.answers.filter(a => a.picks.includes(i)).length })).sort((a, b) => b.k - a.k);
    return ranked[0] && ranked[0].k > 0 ? ranked[0] : (p.options.length === 1 ? { o: p.options[0], k: 0 } : null);
  }

  function resolvedPlace(p) {
    if (!isTimeVote(p)) {
      const w = winningOption(p);
      if (w && w.o) return w.o;
    }
    if (p.subtitle && !/^https?:\/\//i.test(p.subtitle.trim())) return p.subtitle.trim();
    return null;
  }

  function resolvedTime(p) {
    if (p.start_time) return p.start_time;
    if (isTimeVote(p)) {
      const w = winningOption(p);
      if (w && w.o) return w.o;
    }
    return null;
  }

  function smartLinkLabel(urlStr) {
    const L = T();
    const s = String(urlStr || '').toLowerCase();
    if (/ticket|billet|kino|nordiskfilm|eventim|ra\.co|dice\.fm|madbillet|billetto/.test(s)) return L.linkTickets;
    if (/dinnerbooking|resy|opentable|earlybird|bookatable|table|bord|superb/.test(s)) return L.linkTable;
    if (/menu|spisekort|carte/.test(s)) return L.linkMenu;
    return L.linkPlace;
  }

  function mapsHref(query) {
    const q = encodeURIComponent(query);
    return IS_APPLE ? `https://maps.apple.com/?q=${q}` : `https://www.google.com/maps/search/?api=1&query=${q}`;
  }

  function avatarEl(name, isPending = false) {
    const ch = isPending ? '?' : (String(name || '?').trim().charAt(0).toUpperCase() || '?');
    const ci = hashStr(name) % 6;
    return h('span', { class: isPending ? 'av pending' : `av av-c${ci}`, title: name, 'aria-hidden': 'true', text: ch });
  }

  // Hero backdrop: instant binary /og/:pid.jpg for custom photos (with sl_photo fallback), or real atmospheric photo, or 3D Chrome Portal Knot
  function planBackdropEl(p) {
    const bg = h('div', { class: 'stage-bg', 'aria-hidden': 'true' });
    if (p.look && p.look.photo) {
      const img = h('img', {
        src: `${ORIGIN}/og/${p.id}.jpg`,
        alt: '',
        fetchpriority: 'high',
        decoding: 'async',
        onerror: () => {
          // Graceful fallback to legacy sl_photo base64 RPC if /og/ unavailable
          if (img.dataset.fb) { img.remove(); bg.append(chromeMediaEl('chrome_portal_knot')); return; }
          img.dataset.fb = '1';
          rpcGet('sl_photo', { p_id: p.id }, 'force-cache').then(u => {
            if (u) img.src = u;
            else { img.remove(); bg.append(chromeMediaEl('chrome_portal_knot')); }
          }).catch(() => { img.remove(); bg.append(chromeMediaEl('chrome_portal_knot')); });
        }
      });
      bg.append(img);
      return bg;
    }
    const kind = p.look && p.look.kind;
    if (kind && KINDS.has(kind)) {
      bg.append(h('img', { src: `${BASE}a/ph/${kind}.webp`, alt: '', fetchpriority: 'high', decoding: 'async' }));
      return bg;
    }
    bg.append(chromeMediaEl('chrome_portal_knot', { loop: true, contain: true, feathered: true }));
    return bg;
  }

  // ---------- Top Bar ----------
  function topbarEl(rightNode) {
    const langSwitch = h('div', { class: 'lang-toggle', role: 'group', 'aria-label': 'Sprog / Language' },
      h('button', { text: 'DA', 'aria-pressed': String(LANG === 'da'), onclick: () => setLang('da') }),
      h('span', { text: '/' }),
      h('button', { text: 'EN', 'aria-pressed': String(LANG === 'en'), onclick: () => setLang('en') })
    );
    return h('header', { class: 'topbar' },
      h('a', {
        class: 'wordmark',
        href: BASE,
        'aria-label': 'Say Less',
        onclick: e => { e.preventDefault(); go(''); }
      }, 'say', h('span', { class: 'wm-dot', text: '.' }), 'less'),
      h('div', { class: 'top-actions' }, rightNode, langSwitch)
    );
  }

  function setLang(next) {
    if (next === LANG) return;
    LANG = next;
    store.set('sl.lang', next);
    document.documentElement.lang = next;
    if (P) renderPlan(P.id, VIEW);
    else renderLanding();
  }

  // ---------- Parse pasted link / code ----------
  function parseInputLink(raw) {
    const t = String(raw || '').trim();
    if (/^[a-z0-9]{6,20}$/.test(t)) return { type: 'p', id: t };
    try {
      const u = new URL(/^https?:\/\//i.test(t) ? t : 'https://' + t);
      const qP = u.searchParams.get('p');
      if (qP && /^[a-z0-9]{6,20}$/.test(qP)) return { type: 'p', id: qP, hash: u.hash };
      const qC = u.searchParams.get('c');
      if (qC && /^[a-z0-9]{10}$/.test(qC)) return { type: 'c', id: qC };
      const mC = /^\/s\/c\/([a-z0-9]{10})$/.exec(u.pathname);
      if (mC) return { type: 'c', id: mC[1] };
      const mP = /^\/s\/([a-z0-9]{6,20})$/.exec(u.pathname);
      if (mP) return { type: 'p', id: mP[1], hash: u.hash };
    } catch {}
    return null;
  }

  // ---------- VIEW 1: BARE LANDING (Full-Screen Chrome Exhibition + Interactive Demo) ----------
  function renderLanding() {
    VIEW = 'landing';
    P = null;
    clearInterval(POLL);
    const L = T();
    document.title = LANG === 'da' ? 'Say Less · Sig mindre. Ses mere.' : 'Say Less · See your friends.';

    // Live interactive demo ("Fredag i Kødbyen") with 3 real upcoming Fridays/Saturdays + 2 Copenhagen spots
    const base = todayD();
    const wknd = [];
    for (let i = 1; i <= 21 && wknd.length < 3; i++) {
      const cand = addD(base, i);
      if (cand.getDay() === 5 || cand.getDay() === 6) wknd.push(cand);
    }
    const demoDays = wknd.map((d, idx) => ({
      key: iso(d),
      wd: cap(L.wdShort[d.getDay()]),
      num: `${d.getDate()}. ${L.moShort[d.getMonth()]}`,
      baseYes: [3, 4, 2][idx],
      state: idx === 1 ? 'yes' : 'off'
    }));
    const demoVenues = [
      { name: 'Paté Paté', base: 3, on: true },
      { name: 'Warpigs', base: 2, on: false }
    ];

    const demoResultEl = h('div', { class: 'demo-result', 'aria-live': 'polite' });
    const daysWrap = h('div', { class: 'demo-days' });
    const venuesWrap = h('div', { class: 'demo-venues' });

    const paintDemo = () => {
      daysWrap.replaceChildren(...demoDays.map(dd => {
        const count = dd.baseYes + (dd.state === 'yes' ? 1 : 0);
        const cls = dd.state === 'yes' ? 'demo-day on' : dd.state === 'maybe' ? 'demo-day maybe' : 'demo-day';
        return h('button', {
          class: cls,
          'aria-pressed': dd.state === 'yes' ? 'true' : dd.state === 'maybe' ? 'mixed' : 'false',
          onclick: () => {
            dd.state = dd.state === 'off' ? 'yes' : dd.state === 'yes' ? 'maybe' : 'off';
            if (navigator.vibrate) navigator.vibrate(5);
            paintDemo();
          }
        },
          h('span', { class: 'dd-w', text: dd.wd }),
          h('span', { class: 'dd-d', text: dd.num }),
          h('span', { class: 'dd-c', text: `${count} ${L.legYes.toLowerCase()}` })
        );
      }));

      venuesWrap.replaceChildren(...demoVenues.map(v => {
        const cnt = v.base + (v.on ? 1 : 0);
        return h('button', {
          class: v.on ? 'demo-venue on' : 'demo-venue',
          'aria-pressed': String(v.on),
          onclick: () => {
            v.on = !v.on;
            if (navigator.vibrate) navigator.vibrate(5);
            paintDemo();
          }
        }, h('span', { text: v.name }), h('span', { class: 'dv-n', text: String(cnt) }));
      }));

      const bestDay = demoDays.slice().sort((a, b) => (b.baseYes + (b.state === 'yes' ? 1 : 0)) - (a.baseYes + (a.state === 'yes' ? 1 : 0)))[0];
      const bestVenue = demoVenues.slice().sort((a, b) => (b.base + (b.on ? 1 : 0)) - (a.base + (a.on ? 1 : 0)))[0];
      const bestCount = bestDay.baseYes + (bestDay.state === 'yes' ? 1 : 0);
      demoResultEl.replaceChildren(
        h('span', { class: 'swap-line' },
          h('strong', { text: `${bestDay.wd} ${bestDay.num}` }),
          ` · ${bestCount} ${L.legYes.toLowerCase()} · ${bestVenue.name}`
        )
      );
    };
    paintDemo();

    const demoCard = h('div', { class: 'demo-card' },
      h('div', { class: 'demo-hero' },
        h('img', { src: `${BASE}a/ph/drinks.webp`, alt: '', decoding: 'async' }),
        h('div', { class: 'demo-hero-text' },
          h('span', { class: 'mono-meta', text: L.demoKicker }),
          h('h2', { text: L.demoTitle })
        )
      ),
      h('div', { class: 'demo-body' },
        h('p', { class: 'demo-cue', text: L.demoCue }),
        daysWrap,
        venuesWrap,
        demoResultEl
      )
    );

    const primaryCta = wireChromeBtn(
      APP_STORE_URL
        ? h('a', { class: 'btn-chrome wide', href: APP_STORE_URL, target: '_blank', rel: 'noopener noreferrer', text: L.getIphone })
        : h('button', {
            class: 'btn-chrome wide',
            text: L.getIphone,
            onclick: () => {
              const s = openSheet(L.iphoneSoonTitle,
                h('p', { class: 'subline', text: L.iphoneSoonBody }),
                wireChromeBtn(h('button', { class: 'btn-chrome wide', text: L.gotIt, onclick: () => s.close() }))
              );
            }
          })
    );

    const openLinkBtn = h('button', {
      class: 'mono-link',
      text: L.haveLink,
      onclick: () => {
        const inp = h('input', { class: 'field', type: 'text', placeholder: L.openLinkPh, autocomplete: 'off', enterkeyhint: 'go' });
        const submit = () => {
          const parsed = parseInputLink(inp.value);
          if (!parsed) { toast(L.openLinkBad); return; }
          s.close();
          go(`?${parsed.type}=${parsed.id}${parsed.hash || ''}`);
        };
        inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); submit(); } });
        const s = openSheet(L.openLinkTitle,
          h('p', { class: 'subline', text: L.openLinkLead }),
          inp,
          wireChromeBtn(h('button', { class: 'btn-chrome wide', text: L.openLinkBtn, onclick: submit }))
        );
        setTimeout(() => inp.focus(), 60);
      }
    });

    const stageCol = h('section', { class: 'stage-col landing-stage' },
      h('div', { class: 'landing-sculpture' }, chromeMediaEl('chrome_sl_hero', { loop: true, contain: true, feathered: true })),
      h('div', { class: 'landing-copy' },
        h('h1', { class: 'display-h1' }, L.heroL1, h('br'), L.heroL2),
        h('p', { class: 'subline', text: L.heroSub })
      )
    );

    const panelCol = h('section', { class: 'panel-col landing-panel' },
      demoCard,
      h('div', { class: 'landing-cta-wrap' }, primaryCta),
      h('div', { class: 'landing-foot' },
        openLinkBtn,
        h('a', { class: 'mono-link', href: 'https://webspind.com/sayless/privacy/', target: '_blank', rel: 'noopener noreferrer', text: 'Privacy' })
      )
    );

    $('#app').replaceChildren(topbarEl(null), h('main', { class: 'split-shell' }, stageCol, panelCol));
  }

  // ---------- VIEW 2: FRIEND ANSWER (?p=<id>) ----------
  function viewAnswer() {
    const L = T();
    const mine = myAns(P.id);
    // Handle incoming #a= edit link confirmation
    if (!mine && PEND[P.id]) {
      const pe = PEND[P.id];
      delete PEND[P.id];
      const match = P.answers.find(x => x.id === pe.answer);
      if (match) {
        const s = openSheet(L.confirmEditTitle(match.name),
          h('p', { class: 'subline', text: L.confirmEditBody(match.name) }),
          wireChromeBtn(h('button', {
            class: 'btn-chrome wide',
            text: L.yesIm(match.name),
            onclick: () => { store.set('sl.a.' + P.id, { answer: match.id, key: pe.key, name: match.name }); s.close(); renderPlan(P.id, 'answer'); }
          })),
          h('button', { class: 'btn-hairline wide', text: L.no, onclick: () => s.close() })
        );
      }
    }

    const A = { name: mine ? mine.name : null, votes: {}, picks: [] };
    if (mine) {
      const prev = P.answers.find(x => x.id === mine.answer);
      if (prev) { A.votes = { ...prev.days }; A.picks = prev.picks.slice(); A.name = prev.name; }
    }
    const savedMe = store.get('sl.me');
    if (!A.name && savedMe && !P.answers.some(a => a.name.trim().toLowerCase() === String(savedMe).trim().toLowerCase())) {
      A.name = String(savedMe);
    }

    // Hero stage (~40dvh mobile so calendar peeks above fold, sticky 58% desktop)
    const host = (P.host_name || '').trim();
    const place = resolvedPlace(P);
    const tm = resolvedTime(P);
    const metaItems = [];
    if (place) metaItems.push(h('span', { text: place }));
    if (tm) metaItems.push(h('span', { text: fmtTime(tm) }));
    if (P.link && /^https?:\/\//i.test(P.link)) {
      metaItems.push(h('a', { href: P.link, target: '_blank', rel: 'noopener noreferrer nofollow', text: `${smartLinkLabel(P.link)} ↗` }));
    }

    const stageCol = h('section', { class: 'stage-col plan-stage' },
      planBackdropEl(P),
      h('div', { class: 'stage-content' },
        h('div', { class: 'stage-kicker' },
          CREW && CREW.name ? h('span', { class: 'crew-tag', text: CREW.name }) : null,
          h('span', { class: 'mono-meta', text: host ? L.askHost(host) : L.askNoHost })
        ),
        h('h1', { class: 'display-h1 stage-title', text: P.title }),
        metaItems.length ? h('div', { class: 'stage-meta-row' }, ...metaItems) : null,
        h('div', { class: 'stage-avatars' },
          P.answers.length ? h('div', { class: 'av-stack' }, ...P.answers.slice(0, 6).map(a => avatarEl(a.name))) : null,
          h('span', { class: 'mono-meta', text: L.answeredSoFar(P.answers.length) + (P.answer_by ? ` · ${L.answerBy(fmtShort(P.answer_by))}` : '') })
        )
      )
    );

    // Zero-Gate Identity Section
    const idBar = h('div', { class: 'id-bar' });
    const rosterQuick = h('div', { class: 'section-block' });
    let morphOpen = false;

    const unansweredNames = () => {
      const taken = new Set(P.answers.map(a => a.name.trim().toLowerCase()));
      return P.names.filter(n => !taken.has(n.trim().toLowerCase()));
    };

    const drawIdentity = () => {
      idBar.hidden = !A.name;
      if (A.name) {
        idBar.replaceChildren(
          h('span', {}, L.answeringAs(A.name), h('strong', { text: A.name })),
          h('button', {
            class: 'mono-link',
            text: L.change,
            onclick: () => {
              if (!mine) {
                A.name = null;
                drawIdentity();
                openMorphName();
                return;
              }
              const s = openSheet(L.switchTitle,
                h('p', { class: 'subline', text: L.switchBody(A.name) }),
                h('button', { class: 'btn-hairline wide', text: L.copyEditLink, onclick: e => copyText(editLink(P.id, mine), e.currentTarget) }),
                wireChromeBtn(h('button', {
                  class: 'btn-chrome wide',
                  text: L.switchBtn,
                  onclick: () => { store.del('sl.a.' + P.id); store.del('sl.me'); s.close(); renderPlan(P.id, 'answer'); }
                }))
              );
            }
          })
        );
      }
      const list = unansweredNames();
      rosterQuick.hidden = !!A.name || !list.length;
      if (!rosterQuick.hidden) {
        rosterQuick.replaceChildren(
          h('span', { class: 'mono-meta', text: L.whoList }),
          h('div', { class: 'name-pills' },
            ...list.map(n => h('button', {
              class: 'pill-choice',
              text: n,
              onclick: () => {
                A.name = n;
                store.set('sl.me', n);
                rpc('sl_open', { p_id: P.id, p_name: n }).catch(() => {});
                drawIdentity();
                updateBar();
              }
            })),
            h('button', { class: 'pill-choice ghost', text: L.typeOwn, onclick: () => openMorphName() })
          )
        );
      }
    };

    // Calendar Day Grid (Only weeks containing P.days, non-hijacking pan-y drag-paint)
    const inPlan = new Set(P.days);
    const t0 = todayD();
    const othersYes = d => P.answers.filter(a => a.days[d] === 'yes' && (!mine || a.id !== mine.answer));
    const monthsWrap = h('div', { class: 'months-wrap' });
    if (P.days.length) {
      const first = pd(P.days[0]), last = pd(P.days[P.days.length - 1]);
      for (let m = new Date(first.getFullYear(), first.getMonth(), 1); m <= last; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
        const g = h('div', { class: 'cal-grid', role: 'group', 'aria-label': `${cap(L.moLong[m.getMonth()])} ${m.getFullYear()}` });
        L.wdMon.forEach(w => g.append(h('span', { class: 'cal-wd', text: w })));
        const lead = (m.getDay() + 6) % 7, mdays = [];
        for (let i = 0; i < lead; i++) mdays.push(null);
        for (let d = new Date(m); d.getMonth() === m.getMonth(); d = addD(d, 1)) mdays.push(new Date(d));
        for (let i = 0; i < mdays.length; i += 7) {
          const wk = mdays.slice(i, i + 7);
          if (!wk.some(d => d && inPlan.has(iso(d)))) continue;
          for (const d of wk) {
            if (!d) { g.append(h('span', { class: 'cal-cell blank' })); continue; }
            const s = iso(d);
            const ok = inPlan.has(s) && d >= addD(t0, -1);
            const ys = ok ? othersYes(s) : [];
            g.append(h('button', {
              class: 'cal-cell',
              'data-day': ok ? s : null,
              disabled: !ok,
              'aria-label': fmtLong(s) + (ys.length ? `, ${ys.length}` : ''),
              title: ys.length ? ys.map(a => a.name).join(', ') : null
            },
              h('span', { class: 'dn', text: String(d.getDate()) }),
              ys.length ? h('span', { class: 'dc', text: `${ys.length}` }) : null
            ));
          }
        }
        if (g.querySelector('.cal-cell[data-day]')) {
          monthsWrap.append(h('div', { class: 'month-block' }, h('h3', { text: `${cap(L.moLong[m.getMonth()])} ${m.getFullYear()}` }), g));
        }
      }
    }

    const cells = () => $$('.cal-cell[data-day]', monthsWrap);
    const paintCell = b => {
      const v = A.votes[b.dataset.day];
      b.classList.toggle('on', v === 'yes');
      b.classList.toggle('maybe', v === 'maybe');
      b.setAttribute('aria-pressed', v === 'yes' ? 'true' : v === 'maybe' ? 'mixed' : 'false');
    };
    const popCell = b => {
      if (RM) return;
      b.classList.add('pop');
      setTimeout(() => b.classList.remove('pop'), 130);
    };
    const setVote = (day, val) => {
      A.votes[day] = val || undefined;
      const b = $(`.cal-cell[data-day="${day}"]`, monthsWrap);
      if (b) { paintCell(b); popCell(b); }
      updateBar();
    };
    const cycleDay = day => {
      const cur = A.votes[day];
      setVote(day, cur === 'yes' ? 'maybe' : cur === 'maybe' ? null : 'yes');
    };

    // Smart Drag-to-Paint (Alma: touch-action: pan-y + 110ms hold or horizontal intent so vertical scroll never hijacks!)
    let dragStart = null, dragActive = false, dragMode = 'yes', startX = 0, startY = 0, holdTimer = null, touchBlock = null;
    const cellAt = (x, y) => { const e = document.elementFromPoint(x, y); return e && e.closest ? e.closest('.cal-cell[data-day]') : null; };
    const clearDrag = () => {
      clearTimeout(holdTimer);
      dragStart = null;
      dragActive = false;
      if (touchBlock) { monthsWrap.removeEventListener('touchmove', touchBlock); touchBlock = null; }
    };

    monthsWrap.addEventListener('pointerdown', e => {
      const b = cellAt(e.clientX, e.clientY);
      if (!b) return;
      dragStart = b;
      dragActive = false;
      startX = e.clientX;
      startY = e.clientY;
      dragMode = A.votes[b.dataset.day] ? null : 'yes';
      if (e.pointerType === 'mouse') {
        dragActive = true;
      } else {
        holdTimer = setTimeout(() => {
          if (!dragStart) return;
          dragActive = true;
          setVote(dragStart.dataset.day, dragMode);
          if (navigator.vibrate) navigator.vibrate(6);
          touchBlock = ev => ev.preventDefault();
          monthsWrap.addEventListener('touchmove', touchBlock, { passive: false });
        }, 120);
      }
    });

    monthsWrap.addEventListener('pointermove', e => {
      if (!dragStart) return;
      const dx = Math.abs(e.clientX - startX), dy = Math.abs(e.clientY - startY);
      if (!dragActive) {
        if (dy > 10 && dy > dx) { clearDrag(); return; } // natural vertical scroll wins!
        if (dx > 8 && dx > dy * 1.4) {
          clearTimeout(holdTimer);
          dragActive = true;
          setVote(dragStart.dataset.day, dragMode);
          touchBlock = ev => ev.preventDefault();
          monthsWrap.addEventListener('touchmove', touchBlock, { passive: false });
        } else {
          return;
        }
      }
      const b = cellAt(e.clientX, e.clientY);
      if (b && (A.votes[b.dataset.day] || null) !== dragMode) {
        setVote(b.dataset.day, dragMode);
        if (navigator.vibrate) navigator.vibrate(5);
      }
    });

    monthsWrap.addEventListener('pointerup', e => {
      if (!dragStart) return;
      const b = dragStart;
      const moved = Math.hypot(e.clientX - startX, e.clientY - startY) > 7;
      const wasActive = dragActive && (e.pointerType !== 'mouse' || moved);
      clearDrag();
      if (!wasActive && !moved) {
        cycleDay(b.dataset.day);
        if (navigator.vibrate) navigator.vibrate(5);
      }
    });
    monthsWrap.addEventListener('pointercancel', clearDrag);
    monthsWrap.addEventListener('click', e => {
      const b = e.target.closest && e.target.closest('.cal-cell[data-day]');
      if (b && e.detail === 0) cycleDay(b.dataset.day); // keyboard Enter / Space
    });
    monthsWrap.addEventListener('keydown', e => {
      const b = e.target.closest && e.target.closest('.cal-cell[data-day]');
      if (!b) return;
      const k = e.key.toLowerCase();
      if (k === 'y' || k === 'm' || k === 'n' || k === 'backspace' || k === 'delete') {
        e.preventDefault();
        setVote(b.dataset.day, { y: 'yes', m: 'maybe' }[k] || null);
      }
    });

    // Venue / Time Options (Only if host added options!)
    const timeVote = isTimeVote(P);
    const optSection = P.options.length ? h('section', { class: 'section-block' },
      h('div', { class: 'section-head' },
        h('h2', { text: timeVote ? L.timeTitle : L.whereTitle }),
        h('span', { class: 'mono-meta', text: L.pickMany })
      ),
      h('div', { class: 'option-list' },
        ...P.options.map((opt, idx) => {
          const count = P.answers.filter(a => a.picks.includes(idx) && (!mine || a.id !== mine.answer)).length;
          const on = A.picks.includes(idx);
          return h('button', {
            class: on ? 'opt-pill on' : 'opt-pill',
            'aria-pressed': String(on),
            onclick: e => {
              const pos = A.picks.indexOf(idx);
              const nowOn = pos < 0;
              if (nowOn) A.picks.push(idx); else A.picks.splice(pos, 1);
              e.currentTarget.classList.toggle('on', nowOn);
              e.currentTarget.setAttribute('aria-pressed', String(nowOn));
              const oc = e.currentTarget.querySelector('.oc');
              if (oc) oc.textContent = String(count + (nowOn ? 1 : 0));
              if (navigator.vibrate) navigator.vibrate(5);
            }
          }, h('span', { text: opt }), (count || on) ? h('span', { class: 'oc', text: String(count + (on ? 1 : 0)) }) : null);
        })
      )
    ) : null;

    // Timezone notice if guest is outside plan's timezone
    const planTz = P.look && P.look.tz;
    const myTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    const tzEl = planTz && planTz !== myTz && /^[A-Za-z_]+\/[A-Za-z_/-]+$/.test(planTz)
      ? h('p', { class: 'mono-meta', text: L.tzNote(planTz.split('/').pop().replace(/_/g, ' ')) })
      : null;

    // Sticky Bottom Mirror-Chrome Bar with In-Place Name Morph!
    const stickyInner = h('div', { class: 'sticky-inner' });
    const stickyBar = h('div', { class: 'sticky-bar' }, stickyInner);
    let busy = false;

    const pickedCount = () => P.days.filter(d => A.votes[d] === 'yes' || A.votes[d] === 'maybe').length;

    function openMorphName(sendNone = false) {
      morphOpen = true;
      const inp = h('input', {
        class: 'morph-input',
        type: 'text',
        maxlength: 40,
        placeholder: L.whoPlaceholder,
        autocomplete: 'given-name',
        enterkeyhint: 'done'
      });
      const goBtn = wireChromeBtn(h('button', {
        class: 'btn-chrome',
        text: L.send,
        onclick: () => {
          const n = inp.value.trim();
          if (!n) { toast(L.nameFirst); inp.focus(); return; }
          A.name = n;
          store.set('sl.me', n);
          submitAnswer(sendNone);
        }
      }));
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); goBtn.click(); } });
      const list = unansweredNames();
      const sugRow = list.length ? h('div', { class: 'morph-suggestions' },
        ...list.map(n => h('button', {
          class: 'pill-choice',
          text: n,
          onclick: () => { A.name = n; store.set('sl.me', n); submitAnswer(sendNone); }
        }))
      ) : null;
      stickyInner.replaceChildren(sugRow, h('div', { class: 'morph-row' }, inp, goBtn));
      setTimeout(() => inp.focus(), 40);
    }

    function updateBar() {
      if (morphOpen) return;
      const n = pickedCount();
      const label = busy ? L.saving : mine ? L.updateReply : n > 0 ? L.sendReply(n) : L.tapDaysHint;
      const btn = wireChromeBtn(h('button', {
        class: 'btn-chrome wide',
        disabled: busy || (!mine && n === 0),
        text: label,
        onclick: () => {
          if (!n && !mine) { toast(L.pickOrCant); return; }
          if (!A.name) { openMorphName(false); return; }
          submitAnswer(false);
        }
      }));
      stickyInner.replaceChildren(btn);
    }

    async function submitAnswer(allowNone) {
      if (busy) return;
      if (!allowNone && !pickedCount()) { toast(L.pickOrCant); return; }
      if (!A.name) { openMorphName(allowNone); return; }
      busy = true;
      morphOpen = false;
      updateBar();
      const daysOut = {};
      P.days.forEach(d => { daysOut[d] = A.votes[d] || 'no'; });
      try {
        const res = await rpc('sl_answer', {
          p_id: P.id,
          p_name: A.name,
          p_days: daysOut,
          p_picks: A.picks,
          p_answer: mine ? mine.answer : null,
          p_key: mine ? mine.key : null
        });
        store.set('sl.a.' + P.id, { answer: res.answer, key: res.key, name: A.name });
        store.set('sl.me', A.name);
        P = normalizePlan(await rpc('sl_get', { p_id: P.id }));
        toast(L.savedToast);
        go(`?p=${P.id}&v=wait`, true);
      } catch (err) {
        busy = false;
        updateBar();
        toast(err.message === 'plan is locked' ? L.hostLockedToast : err.message);
      }
    }

    const cantBtn = h('button', {
      class: 'mono-link',
      text: L.cantMakeAny,
      onclick: () => {
        const prev = { ...A.votes };
        const had = pickedCount() > 0;
        P.days.forEach(d => { A.votes[d] = undefined; });
        cells().forEach(paintCell);
        updateBar();
        if (!had) { submitAnswer(true); return; }
        toast(L.clearedUndo, {
          label: L.undo,
          run: () => { Object.assign(A.votes, prev); cells().forEach(paintCell); updateBar(); }
        });
        setTimeout(() => { if (!pickedCount() && VIEW === 'answer') submitAnswer(true); }, 3600);
      }
    });

    const panelCol = h('section', { class: 'panel-col top-align' },
      h('div', { class: 'flow-body' },
        idBar,
        rosterQuick,
        h('section', { class: 'section-block' },
          h('div', { class: 'section-head' },
            h('h2', { text: L.whenTitle }),
            h('span', { class: 'mono-meta', text: L.whenSub })
          ),
          h('div', { class: 'tap-legend' },
            h('span', { class: 'leg-item' }, h('i', { class: 'leg-sw yes' }), L.legYes),
            h('span', { class: 'leg-item' }, h('i', { class: 'leg-sw maybe' }), L.legMaybe),
            h('span', { class: 'leg-item' }, h('i', { class: 'leg-sw no' }), L.legNo)
          ),
          monthsWrap,
          h('div', { class: 'escape-row' }, cantBtn, tzEl)
        ),
        optSection
      ),
      stickyBar
    );

    drawIdentity();
    cells().forEach(paintCell);
    updateBar();

    const rightNav = (mine || hostKey(P.id) || P.answers.length > 0)
      ? h('button', { class: 'mono-link strong', text: L.seeBoard, onclick: () => go(`?p=${P.id}&v=wait`) })
      : null;

    return [topbarEl(rightNav), h('main', { class: 'split-shell' }, stageCol, panelCol)];
  }

  // ---------- VIEW 3: WAITING ROOM (?p=<id>&v=wait) ----------
  function viewWait(isHost) {
    const L = T();
    const st = stats(P);
    const mine = myAns(P.id);
    WATCH = { lead: st.lead, ids: new Set(P.answers.map(a => a.id)) };

    const snapKey = 'sl.s.' + P.id;
    const prevSnap = store.get(snapKey);
    const freshCount = prevSnap
      ? P.answers.filter(a => (!mine || a.id !== mine.answer) && (!prevSnap.ids[a.id] || prevSnap.ids[a.id] !== a.updated_at)).length
      : 0;
    store.set(snapKey, { ids: Object.fromEntries(P.answers.map(a => [a.id, a.updated_at])), lead: st.lead });

    const headline = st.answered === 0
      ? L.waitZero
      : st.pending.length
        ? L.waitPartial(st.answered, st.pending.length)
        : P.names.length
          ? L.waitAll((P.host_name || '').trim())
          : L.waitCount(st.answered);

    const stageCol = h('section', { class: 'stage-col plan-stage compact' },
      planBackdropEl(P),
      h('div', { class: 'stage-content' },
        h('div', { class: 'stage-kicker' },
          CREW && CREW.name ? h('span', { class: 'crew-tag', text: CREW.name }) : null,
          h('span', { class: 'mono-meta', text: P.title })
        ),
        h('h1', { class: 'display-h1 stage-title swap-line', id: 'wait-headline', text: headline }),
        P.answer_by ? h('span', { class: 'mono-meta', text: L.answerBy(fmtShort(P.answer_by)) }) : null
      )
    );

    let activePerson = null;
    const hlPerson = name => {
      activePerson = name;
      $$('.person-chip[data-person]').forEach(el => {
        el.classList.toggle('dim', !!name && el.dataset.person !== name);
        el.classList.toggle('active', !!name && el.dataset.person === name);
      });
      $$('.lead-row[data-day]').forEach(row => {
        const who = (row.dataset.yes || '').split('\n');
        const hit = !!name && who.includes(name);
        row.classList.toggle('hl', hit);
        row.classList.toggle('dim', !!name && !hit);
      });
    };

    const boardWrap = h('div', { id: 'wait-board' });

    function buildBoard(useFlip = false) {
      const sNow = stats(P);
      const before = useFlip && !RM ? Object.fromEntries($$('.lead-row[data-day]', boardWrap).map(r => [r.dataset.day, r.getBoundingClientRect().top])) : null;

      if (!sNow.answered) {
        boardWrap.replaceChildren(h('p', { class: 'subline', text: L.noAnswersYet }));
        return;
      }
      if (BOARD_MODE === 'grid') {
        const lab = { yes: LANG === 'da' ? '✓' : '✓', maybe: '?', no: '·' };
        boardWrap.replaceChildren(
          h('div', { class: 'grid-scroll' },
            h('table', { class: 'matrix-table' },
              h('thead', {},
                h('tr', {},
                  h('th', { class: 'nm-col', text: '' }),
                  ...P.days.map(d => h('th', { text: fmtShort(d).replace(/\. /g, ' ') }))
                )
              ),
              h('tbody', {},
                ...P.answers.map(a => h('tr', {},
                  h('td', { class: 'nm-col', text: a.name }),
                  ...P.days.map(d => {
                    const v = a.days[d] || 'none';
                    return h('td', { class: v, text: lab[v] || '' });
                  })
                ))
              )
            )
          )
        );
        return;
      }

      const list = SHOW_ALL ? sNow.rows : sNow.rows.filter(r => r.s > 0).slice(0, 4);
      const shown = list.length ? list : sNow.rows.slice(0, 4);
      const rowsEl = h('div', { class: 'board-list' },
        ...shown.map((r, idx) => {
          const yPct = (r.y.length / sNow.answered) * 100;
          const mPct = (r.m.length / sNow.answered) * 100;
          const isTop = idx === 0 && r.s > 0;
          const namesLine = [
            ...r.y.map(a => a.name),
            ...r.m.map(a => `${a.name} (${L.legMaybe.toLowerCase()})`)
          ].join(', ');
          return h('div', {
            class: 'lead-row' + (isTop ? ' top' : ''),
            'data-day': r.d,
            'data-yes': r.y.map(a => a.name).join('\n')
          },
            h('div', { class: 'lr-date' },
              h('span', { class: 'lr-day', text: fmtShort(r.d) }),
              isTop ? h('span', { class: 'lr-badge', text: L.mostFree }) : null
            ),
            h('span', { class: 'lr-tally', text: L.freeCount(r.y.length, r.m.length) }),
            h('div', { class: 'lr-track' },
              h('span', { class: 'lr-bar-y', style: { width: yPct + '%' } }),
              h('span', { class: 'lr-bar-m', style: { width: mPct + '%' } })
            ),
            h('div', { class: 'lr-foot' },
              h('span', { class: 'lr-names', text: namesLine || '·' }),
              isHost ? h('button', {
                class: 'btn-hairline sm',
                text: L.lockDay,
                onclick: () => askLockDay(r)
              }) : null
            )
          );
        })
      );

      const moreBtn = sNow.rows.length > 4
        ? h('button', {
            class: 'mono-link',
            style: { marginTop: '10px' },
            text: SHOW_ALL ? L.showTop4 : L.showAllDays(sNow.rows.length),
            onclick: () => { SHOW_ALL = !SHOW_ALL; buildBoard(false); }
          })
        : null;

      boardWrap.replaceChildren(rowsEl, moreBtn);

      // Gate FLIP strictly on user-triggered updates (Signe Round 2)
      if (before) {
        $$('.lead-row[data-day]', boardWrap).forEach(r => {
          const prevY = before[r.dataset.day];
          if (prevY == null) return;
          const dy = prevY - r.getBoundingClientRect().top;
          if (Math.abs(dy) > 1) {
            r.style.transition = 'none';
            r.style.transform = `translateY(${dy}px)`;
            void r.offsetHeight;
            r.style.transition = 'transform 320ms cubic-bezier(0.22,1,0.36,1)';
            r.style.transform = 'translateY(0)';
          }
        });
      }
    }

    function askLockDay(r) {
      const s = openSheet(L.lockTitle(fmtLong(r.d)),
        h('p', { class: 'subline', text: L.lockBody(r.y.length, r.m.length) }),
        wireChromeBtn(h('button', {
          class: 'btn-chrome wide',
          text: L.lockConfirm,
          onclick: async e => {
            e.currentTarget.disabled = true;
            try {
              P = normalizePlan(await rpc('sl_host', { p_id: P.id, p_key: hostKey(P.id), p: { locked_day: r.d } }));
              s.close();
              renderPlan(P.id, 'locked');
            } catch (er) {
              toast(er.message);
              e.currentTarget.disabled = false;
            }
          }
        })),
        h('button', { class: 'btn-hairline wide', text: L.notYet, onclick: () => s.close() })
      );
    }

    function openNudge(name) {
      const link = shareUrl(P);
      let idx = Math.floor(Math.random() * L.nudges.length);
      const quote = h('p', { class: 'quote-box', 'aria-live': 'polite', text: L.nudges[idx](name, link) });
      const actBtn = wireChromeBtn(h('button', {
        class: 'btn-chrome wide',
        text: navigator.share ? L.nudgeShare : L.nudgeCopy,
        onclick: async e => {
          const txt = quote.textContent;
          if (navigator.share) {
            try { await navigator.share({ text: txt }); return; } catch (er) { if (er.name === 'AbortError') return; }
          }
          copyText(txt, e.currentTarget);
        }
      }));
      openSheet(L.nudgeTitle(name),
        quote,
        actBtn,
        h('button', {
          class: 'btn-hairline wide',
          text: L.nudgeNext,
          onclick: () => { idx = (idx + 1) % L.nudges.length; quote.textContent = L.nudges[idx](name, link); }
        })
      );
    }

    // Venue / Time Options Tally
    const optTally = P.options.length ? (() => {
      const n = Math.max(1, P.answers.length);
      const ranked = P.options.map((o, i) => ({ o, k: P.answers.filter(a => a.picks.includes(i)).length })).sort((a, b) => b.k - a.k);
      return h('section', { class: 'section-block' },
        h('div', { class: 'section-head' }, h('h2', { text: isTimeVote(P) ? L.timeTitle : L.whereTitle })),
        h('div', { class: 'board-list' },
          ...ranked.map((x, idx) => h('div', { class: 'lead-row' + (idx === 0 && x.k ? ' top' : '') },
            h('span', { class: 'lr-day', style: { fontSize: '17px' }, text: x.o }),
            h('span', { class: 'lr-tally', text: `${x.k}/${P.answers.length}` }),
            h('div', { class: 'lr-track' }, h('span', { class: 'lr-bar-y', style: { width: (x.k / n * 100) + '%' } }))
          ))
        )
      );
    })() : null;

    // Roster + Compact Collapsed Reactions (+ trigger only!)
    const rosterWrap = h('div', { class: 'roster-list', id: 'wait-roster' });
    const rxRow = h('div', { class: 'rx-row' });
    let rxOpen = false;

    const drawRosterAndRx = () => {
      const sNow = stats(P);
      rosterWrap.replaceChildren(
        ...P.answers.map(a => h('button', {
          class: 'person-chip' + (activePerson === a.name ? ' active' : ''),
          'data-person': a.name,
          onmouseenter: () => hlPerson(a.name),
          onmouseleave: () => hlPerson(null),
          onclick: () => hlPerson(activePerson === a.name ? null : a.name)
        }, avatarEl(a.name), h('span', { text: a.name }), a.reaction && RX_MAP[a.reaction] ? h('span', { class: 'person-rx', text: RX_MAP[a.reaction] }) : null)),
        ...sNow.pending.map(n => h('button', {
          class: 'person-chip pending',
          onclick: () => openNudge(n)
        }, avatarEl(n, true), h('span', { text: n })))
      );

      // Collapsed reactions: show only active counts + one quiet '+' pill for answered users
      const myRec = mine ? P.answers.find(a => a.id === mine.answer) : null;
      const counts = {};
      P.answers.forEach(a => { if (a.reaction && RX_MAP[a.reaction]) counts[a.reaction] = (counts[a.reaction] || 0) + 1; });
      const activeChips = Object.entries(counts).map(([k, c]) => h('button', {
        class: 'rx-chip' + (myRec && myRec.reaction === k ? ' mine' : ''),
        text: `${RX_MAP[k]} ${c}`,
        onclick: () => myRec ? toggleRx(k) : null
      }));
      const trigger = myRec ? (rxOpen
        ? h('div', { class: 'rx-popover' },
            ...RX_SET.map(r => h('button', {
              text: r.e,
              'aria-label': r.k,
              onclick: () => { rxOpen = false; toggleRx(r.k); }
            }))
          )
        : h('button', { class: 'rx-chip', text: '+', 'aria-label': 'React', onclick: () => { rxOpen = true; drawRosterAndRx(); } })
      ) : null;

      rxRow.hidden = !activeChips.length && !trigger;
      rxRow.replaceChildren(...activeChips, trigger);
    };

    async function toggleRx(k) {
      if (!mine) return;
      const rec = P.answers.find(a => a.id === mine.answer);
      const next = rec && rec.reaction === k ? null : k;
      if (rec) rec.reaction = next;
      drawRosterAndRx();
      try {
        await rpc('sl_react', { p_id: P.id, p_answer: mine.answer, p_key: mine.key, p_reaction: next });
      } catch (e) {
        toast(e.message);
      }
    }

    const viewSwitch = h('div', { class: 'view-switch', role: 'tablist' },
      h('button', {
        role: 'tab',
        'aria-selected': String(BOARD_MODE === 'list'),
        text: L.tabList,
        onclick: () => {
          BOARD_MODE = 'list';
          viewSwitch.children[0].setAttribute('aria-selected', 'true');
          viewSwitch.children[2].setAttribute('aria-selected', 'false');
          buildBoard(true);
        }
      }),
      h('span', { text: '/', style: { color: 'var(--ink-3)' } }),
      h('button', {
        role: 'tab',
        'aria-selected': String(BOARD_MODE === 'grid'),
        text: L.tabGrid,
        onclick: () => {
          BOARD_MODE = 'grid';
          viewSwitch.children[0].setAttribute('aria-selected', 'false');
          viewSwitch.children[2].setAttribute('aria-selected', 'true');
          buildBoard(false);
        }
      })
    );

    const welcomeNote = (mine && !isHost) || freshCount > 0
      ? h('div', { class: 'note-line' },
          mine && !isHost ? h('strong', { text: L.welcomeBack(mine.name) + ' ' }) : null,
          freshCount > 0 ? L.sinceNew(freshCount) : null
        )
      : null;

    // Strictly ONE liquid-chrome primary CTA per viewport!
    const primaryAction = wireChromeBtn(h('button', {
      class: 'btn-chrome wide',
      text: L.copyLink,
      onclick: async e => {
        const url = shareUrl(P);
        if (navigator.share && matchMedia('(pointer: coarse)').matches) {
          try { await navigator.share({ title: P.title, url }); return; } catch (er) { if (er.name === 'AbortError') return; }
        }
        copyText(url, e.currentTarget);
      }
    }));

    const panelCol = h('section', { class: 'panel-col top-align' },
      h('div', { class: 'flow-body no-sticky' },
        welcomeNote,
        h('section', { class: 'section-block' },
          h('div', { class: 'section-head' }, h('h2', { text: L.mostFree }), viewSwitch),
          boardWrap
        ),
        optTally,
        h('section', { class: 'section-block' },
          h('div', { class: 'section-head' },
            h('h2', { text: L.rosterTitle }),
            st.pending.length ? h('span', { class: 'mono-meta', text: L.pendingHint }) : null
          ),
          rosterWrap,
          rxRow
        ),
        h('div', { class: 'section-block' },
          primaryAction,
          h('div', { class: 'quiet-foot' },
            h('button', { class: 'mono-link strong', text: mine ? L.editReply : L.sendReply(0), onclick: () => go(`?p=${P.id}&v=answer`) }),
            mine ? h('button', { class: 'mono-link', text: L.yourEditLink, onclick: e => copyText(editLink(P.id, mine), e.currentTarget) }) : null
          )
        )
      )
    );

    buildBoard(false);
    drawRosterAndRx();

    const topRight = h('button', { class: 'mono-link strong', text: mine ? L.editReply : L.sendReply(0), onclick: () => go(`?p=${P.id}&v=answer`) });
    return [topbarEl(topRight), h('main', { class: 'split-shell' }, stageCol, panelCol)];
  }

  // ---------- VIEW 4: LOCKED NIGHT (Celebration Poster + 1-Tap Rail + Progressive Drawers) ----------
  function viewLocked(isHost) {
    const L = T();
    const d = P.locked_day;
    const dd = d ? pd(d) : null;
    const diff = dd ? diffD(todayD(), dd) : 0;
    const cd = !dd ? '' : diff === 0 ? L.cdTonight : diff === 1 ? L.cdTomorrow : diff > 1 ? L.cdDays(diff) : L.cdPast;
    const place = resolvedPlace(P);
    const tm = resolvedTime(P);
    const yes = d ? P.answers.filter(a => a.days[d] === 'yes') : [];
    const maybe = d ? P.answers.filter(a => a.days[d] === 'maybe') : [];

    // One-shot 3D Chrome Lock-In celebration burst first time browser sees this date locked
    const firstLock = !P.cancelled && store.get('sl.lk.' + P.id) !== d;
    if (firstLock) store.set('sl.lk.' + P.id, d);

    const burstLayer = firstLock && !RM && !SAVE_DATA
      ? chromeMediaEl('chrome_lockin_burst', {
          loop: false,
          contain: false,
          feathered: false,
          className: 'stage-burst',
          onEnded: wrap => { wrap.classList.add('done'); setTimeout(() => wrap.remove(), 550); }
        })
      : null;

    const stageCol = h('section', { class: 'stage-col plan-stage locked' + (P.cancelled ? ' cancelled' : '') },
      planBackdropEl(P),
      burstLayer,
      h('div', { class: 'stage-content' },
        h('div', { class: 'stage-kicker' },
          CREW && CREW.name ? h('span', { class: 'crew-tag', text: CREW.name }) : null,
          h('span', { class: 'mono-meta', text: P.title })
        ),
        P.cancelled
          ? h('h1', { class: 'display-h1 stage-title', text: L.cancelledTitle((P.host_name || '').trim()) })
          : [
              h('span', { class: 'locked-sub', text: tm ? `${cd} · ${fmtTime(tm)}` : cd }),
              h('h1', { class: 'display-h1 locked-date-big', text: fmtShort(d) }),
              place ? h('div', { class: 'stage-meta-row' }, h('span', { text: place })) : null,
              P.moved_from ? h('span', { class: 'moved-note', text: L.movedNote(fmtShort(d)) }) : null
            ],
        !P.cancelled && yes.length ? h('div', { class: 'stage-avatars' },
          h('div', { class: 'av-stack' }, ...yes.slice(0, 7).map(a => avatarEl(a.name))),
          h('span', { class: 'mono-meta', text: `${yes.length} ${L.comingWord}` })
        ) : null
      )
    );

    // Calendar helpers (with Signe's in-app webview guard for Instagram/WhatsApp/Messenger!)
    const openCalSheet = () => {
      const feed = ORIGIN.replace(/^https?:/, 'webcal:') + '/cal/' + P.id + '.ics';
      const gUrl = googleCalUrl(P, place, tm);
      const followBtn = h('a', { class: 'btn-chrome wide', href: feed, text: L.calFollow });
      const icsBtn = h('button', { class: 'btn-hairline wide', text: L.calIcs, onclick: () => { downloadIcs(P, place, tm); s.close(); } });
      const gBtn = h('a', { class: 'btn-hairline wide', href: gUrl, target: '_blank', rel: 'noopener noreferrer', text: L.calGoogle });

      const children = IS_INAPP
        ? [
            h('p', { class: 'subline', text: L.calInAppNote }),
            wireChromeBtn(h('button', { class: 'btn-chrome wide', text: L.calIcs, onclick: () => { downloadIcs(P, place, tm); s.close(); } })),
            gBtn,
            h('a', { class: 'btn-hairline wide', href: feed, text: L.calFollow })
          ]
        : [
            wireChromeBtn(followBtn),
            h('p', { class: 'subline', text: L.calSubNote }),
            gBtn,
            icsBtn
          ];
      const s = openSheet(L.addCalendar, ...children);
    };

    // Primary Liquid-Chrome CTA + 1-Tap Hairline Action Rail (NEVER buried in accordions!)
    const calCta = !P.cancelled ? wireChromeBtn(h('button', { class: 'btn-chrome wide', text: L.addCalendar, onclick: openCalSheet })) : null;

    const railRows = [];
    if (!P.cancelled && place) {
      railRows.push(h('a', { class: 'hairline-action', href: mapsHref(place), target: '_blank', rel: 'noopener noreferrer' },
        h('span', { text: L.directions }),
        h('span', { class: 'ha-meta', text: `${place} ↗` })
      ));
    }
    if (!P.cancelled && P.link && /^https?:\/\//i.test(P.link)) {
      railRows.push(h('a', { class: 'hairline-action', href: P.link, target: '_blank', rel: 'noopener noreferrer nofollow' },
        h('span', { text: smartLinkLabel(P.link) }),
        h('span', { class: 'ha-meta', text: P.link.replace(/^https?:\/\/(www\.)?/, '').split('/')[0] + ' ↗' })
      ));
    }
    railRows.push(h('button', {
      class: 'hairline-action',
      onclick: async e => {
        const url = shareUrl(P);
        if (navigator.share && matchMedia('(pointer: coarse)').matches) {
          try { await navigator.share({ title: P.title, url }); return; } catch (er) { if (er.name === 'AbortError') return; }
        }
        copyText(url, e.currentTarget.querySelector('.ha-meta'));
      }
    }, h('span', { text: L.sharePlan }), h('span', { class: 'ha-meta', text: L.copyLink })));

    // Timed Stops Timeline (only if host added stops)
    const stopsSec = !P.cancelled && P.stops.length ? h('section', { class: 'section-block' },
      h('div', { class: 'section-head' }, h('h2', { text: L.stopsTitle })),
      h('div', { class: 'stops-list' },
        ...P.stops.map(st => h('div', { class: 'stop-row' },
          h('span', { class: 'stop-time', text: st.t || '·' }),
          h('span', { class: 'stop-what', text: st.what }),
          h('a', { class: 'mono-link', href: mapsHref(st.what), target: '_blank', rel: 'noopener noreferrer', text: `${L.mapShort} ↗` })
        ))
      )
    ) : null;

    // Who's coming
    const comingSec = !P.cancelled ? h('section', { class: 'section-block' },
      h('div', { class: 'section-head' },
        h('h2', { text: L.comingTitle }),
        h('span', { class: 'mono-meta', text: String(yes.length) })
      ),
      yes.length || maybe.length
        ? h('div', { class: 'roster-list' },
            ...yes.map(a => h('span', { class: 'person-chip' }, avatarEl(a.name), h('span', { text: a.name }))),
            ...maybe.map(a => h('span', { class: 'person-chip pending' }, avatarEl(a.name), h('span', { text: `${a.name} (${L.maybeWord})` })))
          )
        : h('p', { class: 'subline', text: L.nobodyYes })
    ) : null;

    // Progressive Hairline Accordion Drawers (Hidden completely unless active/enabled on server!)
    const albumDrawer = !P.cancelled ? buildAlbumDrawer() : null;
    const [bringDrawer, billDrawer] = !P.cancelled ? buildExtrasDrawers() : [null, null];

    const hostUnlock = isHost && !P.cancelled ? h('button', {
      class: 'mono-link',
      text: L.unlockDay,
      onclick: async () => {
        const was = P.locked_day;
        try {
          P = normalizePlan(await rpc('sl_host', { p_id: P.id, p_key: hostKey(P.id), p: { locked_day: '' } }));
          renderPlan(P.id, 'wait');
          toast(L.unlockedToast, {
            label: L.undo,
            run: async () => {
              try {
                P = normalizePlan(await rpc('sl_host', { p_id: P.id, p_key: hostKey(P.id), p: { locked_day: was } }));
                renderPlan(P.id, 'locked');
              } catch (e) { toast(e.message); }
            }
          });
        } catch (e) { toast(e.message); }
      }
    }) : null;

    const keeperEl = CREW && CREW.keeper && CREW.keep_forever
      ? h('p', { class: 'mono-meta', text: L.keeperKeeps(CREW.keeper) })
      : null;

    const panelCol = h('section', { class: 'panel-col top-align' },
      h('div', { class: 'flow-body no-sticky' },
        calCta,
        h('div', { class: 'action-rail' }, ...railRows),
        stopsSec,
        comingSec,
        h('div', {}, albumDrawer, bringDrawer, billDrawer),
        keeperEl,
        h('div', { class: 'quiet-foot' },
          d ? h('button', {
            class: 'mono-link',
            text: L.copyPlanDetails,
            onclick: e => copyText(`${P.title}\n${fmtLong(d)}${tm ? ' · ' + fmtTime(tm) : ''}${place ? ' · ' + place : ''}\n${shareUrl(P)}`, e.currentTarget)
          }) : null,
          hostUnlock
        )
      )
    );

    return [topbarEl(hostUnlock ? null : null), h('main', { class: 'split-shell' }, stageCol, panelCol)];
  }

  // ---------- Hairline Drawer Helper (Pure CSS grid-template-rows 0fr -> 1fr) ----------
  function makeDrawer(title, badgeText, contentNode) {
    const badge = h('span', { text: badgeText || '' });
    const chev = h('span', { class: 'drawer-chevron', text: '+' });
    const wrap = h('section', { class: 'drawer', hidden: true },
      h('button', {
        class: 'drawer-trigger',
        'aria-expanded': 'false',
        onclick: e => {
          const open = wrap.classList.toggle('open');
          e.currentTarget.setAttribute('aria-expanded', String(open));
        }
      },
        h('span', { class: 'drawer-title', text: title }),
        h('span', { class: 'drawer-right' }, badge, chev)
      ),
      h('div', { class: 'drawer-grid' },
        h('div', { class: 'drawer-inner' }, h('div', { class: 'drawer-pad' }, contentNode))
      )
    );
    return { wrap, badge, setOpen: v => { wrap.classList.toggle('open', v); wrap.querySelector('.drawer-trigger').setAttribute('aria-expanded', String(v)); } };
  }

  function askGuestName(then) {
    const known = (myAns(P.id) || {}).name || (hostKey(P.id) && P.host_name) || store.get('sl.me');
    if (known) { then(String(known)); return; }
    const L = T();
    const inp = h('input', { class: 'field', type: 'text', maxlength: 40, placeholder: L.whoPlaceholder, autocomplete: 'given-name' });
    const goBtn = wireChromeBtn(h('button', {
      class: 'btn-chrome wide',
      text: L.continueBtn,
      onclick: () => {
        const n = inp.value.trim();
        if (!n) { toast(L.nameFirst); return; }
        store.set('sl.me', n);
        s.close();
        then(n);
      }
    }));
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); goBtn.click(); } });
    const s = openSheet(L.whoPhotoTitle, h('p', { class: 'subline', text: L.whoPhotoLead }), inp, goBtn);
    setTimeout(() => inp.focus(), 50);
  }

  // ---------- Shared Album Drawer ----------
  function shrinkPhoto(file) {
    return new Promise((resolve, reject) => {
      const u = URL.createObjectURL(file), im = new Image();
      im.onload = () => {
        URL.revokeObjectURL(u);
        const s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight));
        const c = h('canvas', { width: Math.max(1, Math.round(im.naturalWidth * s)), height: Math.max(1, Math.round(im.naturalHeight * s)) });
        c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
        const enc = q => c.toBlob(b => !b ? reject(new Error('Invalid image')) : b.size > 2.5 * 1024 * 1024 && q > 0.5 ? enc(q - 0.12) : resolve({ blob: b, w: c.width, h: c.height }), 'image/jpeg', q);
        enc(0.82);
      };
      im.onerror = () => { URL.revokeObjectURL(u); reject(new Error('Invalid image')); };
      im.src = u;
    });
  }

  function buildAlbumDrawer() {
    const L = T();
    const grid = h('div', { class: 'album-grid' });
    const status = h('p', { class: 'subline' });
    const keepLine = h('p', { class: 'mono-meta' });
    const input = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'sr-only', tabindex: -1 });
    const addBtn = h('button', { class: 'btn-hairline wide', text: L.albumAdd, onclick: () => askGuestName(() => input.click()) });
    const inner = h('div', { class: 'section-block' }, addBtn, input, status, grid, keepLine);
    const { wrap, badge } = makeDrawer(L.albumTitle, '', inner);
    let photos = [];
    const photoUrl = id => `${ORIGIN}/photo/${P.id}/${id}`;

    const draw = () => {
      badge.textContent = photos.length ? String(photos.length).padStart(2, '0') : '';
      grid.hidden = !photos.length;
      grid.replaceChildren(...photos.map((ph, i) => h('button', {
        class: 'album-cell' + (ph.reported ? ' flagged' : ''),
        'aria-label': L.albumBy(ph.name),
        onclick: () => openPhoto(i)
      }, h('img', { src: photoUrl(ph.id), alt: '', loading: 'lazy', decoding: 'async' }))));
    };

    const load = async () => {
      try {
        const r = await restCall('GET', '/photos/' + P.id);
        photos = r.photos || [];
        wrap.hidden = !(r.can_add || photos.length);
        addBtn.hidden = !r.can_add;
        draw();
        status.textContent = !photos.length && r.can_add ? L.albumEmpty : '';
        const left = r.keep_until ? Math.max(1, diffD(todayD(), pd(r.keep_until))) : 0;
        keepLine.textContent = left ? L.albumKeepDays(left) : '';
        keepLine.hidden = !left;
      } catch {}
    };

    input.addEventListener('change', () => askGuestName(async name => {
      const files = [...input.files];
      input.value = '';
      if (!files.length) return;
      addBtn.disabled = true;
      let ok = 0;
      for (let i = 0; i < files.length; i++) {
        status.textContent = L.albumUploading(i + 1, files.length);
        try {
          const sh = await shrinkPhoto(files[i]);
          await restCall('POST', '/photos/' + P.id, {
            'content-type': 'image/jpeg',
            'x-sl-name': encodeURIComponent(name),
            'x-sl-w': String(sh.w),
            'x-sl-h': String(sh.h)
          }, sh.blob);
          ok++;
        } catch (e) { toast(e.message); break; }
      }
      addBtn.disabled = false;
      await load();
      if (ok) toast(L.albumDone(ok));
    }));

    function openPhoto(i) {
      const ph = photos[i];
      if (!ph) return;
      const isHost = !!hostKey(P.id);
      const img = h('img', { class: 'lightbox-img', src: photoUrl(ph.id), alt: L.albumBy(ph.name) });
      const save = h('button', {
        class: 'btn-hairline wide',
        text: L.albumSave,
        onclick: async e => {
          e.currentTarget.disabled = true;
          try {
            const res = await fetch(photoUrl(ph.id), { referrerPolicy: 'no-referrer' });
            if (!res.ok) throw 0;
            downloadBlob(`${P.title.replace(/[^\w\- ]+/g, '').trim() || 'sayless'}-${i + 1}.jpg`, await res.blob());
          } catch { toast(L.copyFail); }
          e.currentTarget.disabled = false;
        }
      });
      const del = (ph.mine || isHost) ? h('button', {
        class: 'btn-hairline wide danger',
        text: L.albumDelete,
        onclick: async () => {
          if (!confirm(L.albumDelAsk)) return;
          try { await restCall('DELETE', `/photo/${P.id}/${ph.id}`); s.close(); load(); } catch (e) { toast(e.message); }
        }
      }) : null;
      const rep = (!ph.mine && !isHost) ? h('button', {
        class: 'mono-link',
        text: L.albumReport,
        onclick: async () => {
          if (!confirm(L.albumRepAsk)) return;
          try { await restCall('POST', `/photo/${P.id}/${ph.id}/report`); s.close(); toast(L.albumRepDone); load(); } catch (e) { toast(e.message); }
        }
      }) : null;
      const s = openSheet(ph.mine ? L.albumMine : L.albumBy(ph.name), img, save, del, rep);
    }

    load();
    return wrap;
  }

  // ---------- Bring List & Split the Bill Drawers (Hidden unless enabled by host) ----------
  function fmtMoney(cents, cur) {
    try { return new Intl.NumberFormat(LANG === 'da' ? 'da-DK' : 'en-GB', { style: 'currency', currency: cur || 'DKK' }).format(cents / 100); }
    catch { return (cents / 100).toFixed(2) + ' ' + (cur || 'DKK'); }
  }
  function parseCents(raw) {
    let t = String(raw || '').replace(/[^\d.,]/g, '');
    if (!t) return null;
    const dec = Math.max(t.lastIndexOf(','), t.lastIndexOf('.'));
    if (dec >= 0 && t.length - dec - 1 <= 2) t = t.slice(0, dec).replace(/[.,]/g, '') + '.' + t.slice(dec + 1);
    else t = t.replace(/[.,]/g, '');
    const c = Math.round(parseFloat(t) * 100);
    return Number.isFinite(c) && c >= 1 && c <= 10000000 ? c : null;
  }
  function crowdNames(me) {
    const out = [], seen = new Set();
    const push = n => { const s = String(n || '').trim(), k = s.toLowerCase(); if (s && !seen.has(k)) { seen.add(k); out.push(s); } };
    push(me); push(P.host_name);
    (Array.isArray(P.came) ? P.came : P.answers.filter(a => a.days[P.locked_day] === 'yes').map(a => a.name)).forEach(push);
    return out;
  }

  function buildExtrasDrawers() {
    const L = T();
    const bringBody = h('div', { class: 'section-block' });
    const billBody = h('div', { class: 'section-block' });
    const bring = makeDrawer(L.bringTitle, '', bringBody);
    const bill = makeDrawer(L.billTitle, '', billBody);
    let X = null;

    const exCall = (method, path, name, body) => restCall(
      method,
      path,
      { ...(name ? { 'x-sl-name': encodeURIComponent(name) } : {}), ...(body ? { 'content-type': 'application/json' } : {}) },
      body ? JSON.stringify(body) : undefined
    );

    const load = async () => {
      try { X = await restCall('GET', '/extras/' + P.id); } catch { return; }
      const isHost = !!hostKey(P.id);
      bring.wrap.hidden = !X.list && !(isHost && X.items.length);
      bill.wrap.hidden = !X.bill;
      if (!bring.wrap.hidden) drawBring();
      if (!bill.wrap.hidden) drawBill();
    };

    function drawBring() {
      const isHost = !!hostKey(P.id);
      bring.badge.textContent = X.items.length ? String(X.items.length).padStart(2, '0') : '';
      const rows = X.items.map(item => {
        const sub = item.claimed_by_me ? L.bringMine : item.who ? L.bringWho(item.who) : L.bringFree;
        return h('div', { class: 'x-row' + (item.claimed_by_me ? ' mine' : '') },
          h('button', {
            class: 'x-main',
            onclick: () => {
              if (item.who && !item.claimed_by_me) { toast(L.bringWho(item.who)); return; }
              askGuestName(async me => {
                try { await exCall('POST', `/item/${P.id}/${item.id}/claim`, me, { claim: !item.claimed_by_me }); load(); }
                catch (e) { toast(e.message); }
              });
            }
          }, h('span', { class: 'x-title', text: item.what }), h('span', { class: 'x-sub', text: sub })),
          (item.mine || isHost) ? h('button', {
            class: 'x-del',
            'aria-label': L.albumDelete,
            text: '×',
            onclick: async () => { try { await exCall('DELETE', `/item/${P.id}/${item.id}`); load(); } catch (e) { toast(e.message); } }
          }) : null
        );
      });
      bringBody.replaceChildren(
        rows.length ? h('div', { class: 'x-list' }, ...rows) : h('p', { class: 'subline', text: L.bringEmpty }),
        X.list ? h('button', { class: 'btn-hairline wide', text: L.bringAdd, onclick: () => askGuestName(openBringSheet) }) : null
      );
    }

    function openBringSheet(me) {
      const inp = h('input', { class: 'field', type: 'text', maxlength: 60, placeholder: L.bringPh });
      const goBtn = wireChromeBtn(h('button', {
        class: 'btn-chrome wide',
        text: L.bringBtn,
        onclick: async e => {
          const w = inp.value.trim();
          if (!w) return;
          e.currentTarget.disabled = true;
          try {
            const r = await exCall('POST', '/items/' + P.id, me, { what: w });
            await exCall('POST', `/item/${P.id}/${r.id}/claim`, me, { claim: true });
            s.close();
            load();
          } catch (er) { toast(er.message); e.currentTarget.disabled = false; }
        }
      }));
      inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); goBtn.click(); } });
      const s = openSheet(L.bringAdd, inp, goBtn);
      setTimeout(() => inp.focus(), 50);
    }

    function drawBill() {
      const isHost = !!hostKey(P.id);
      const cur = X.currency || 'DKK';
      bill.badge.textContent = X.total ? fmtMoney(X.total, cur) : '';
      const expRows = X.expenses.map(ex => h('div', { class: 'x-row' },
        h('div', { class: 'x-main' },
          h('span', { class: 'x-title', text: ex.what }),
          h('span', { class: 'x-sub', text: L.billPaidBy(ex.paid_by, ex.split.length) })
        ),
        h('span', { class: 'x-amt', text: fmtMoney(ex.cents, cur) }),
        (ex.mine || isHost) ? h('button', {
          class: 'x-del',
          'aria-label': L.albumDelete,
          text: '×',
          onclick: async () => { try { await exCall('DELETE', `/expense/${P.id}/${ex.id}`); load(); } catch (e) { toast(e.message); } }
        }) : null
      ));

      const settleBlock = X.expenses.length ? h('div', { class: 'section-block' },
        h('span', { class: 'mono-meta', text: L.billSettle }),
        X.settle.length
          ? h('div', { class: 'x-list' }, ...X.settle.map(st => {
              const line = `${L.billPays(st.from, st.to)} ${fmtMoney(st.cents, cur)}`;
              return h('div', { class: 'x-row' },
                h('div', { class: 'x-main' }, h('span', { class: 'x-title', text: L.billPays(st.from, st.to) })),
                h('span', { class: 'x-amt', text: fmtMoney(st.cents, cur) }),
                h('button', { class: 'mono-link', text: L.copyLink.split(' ')[0], onclick: e => copyText(line, e.currentTarget) })
              );
            }))
          : h('p', { class: 'subline', text: L.billSquare })
      ) : null;

      billBody.replaceChildren(
        expRows.length ? h('div', { class: 'x-list' }, ...expRows) : h('p', { class: 'subline', text: L.billEmpty }),
        settleBlock,
        h('button', { class: 'btn-hairline wide', text: L.billAdd, onclick: () => askGuestName(openBillSheet) })
      );
    }

    function openBillSheet(me) {
      const people = crowdNames(me);
      const on = new Set(people.map(n => n.toLowerCase()));
      const what = h('input', { class: 'field', type: 'text', maxlength: 60, placeholder: L.billWhatPh });
      const amt = h('input', { class: 'field', type: 'text', inputmode: 'decimal', maxlength: 12, placeholder: L.billAmtPh });
      const payer = h('select', { class: 'field' }, ...people.map(n => h('option', { value: n, text: n })));
      const chips = h('div', { class: 'name-pills' }, ...people.map(n => h('button', {
        class: 'pill-choice on',
        type: 'button',
        text: n,
        onclick: e => {
          const k = n.toLowerCase();
          if (on.has(k)) on.delete(k); else on.add(k);
          e.currentTarget.classList.toggle('on', on.has(k));
        }
      })));
      const goBtn = wireChromeBtn(h('button', {
        class: 'btn-chrome wide',
        text: L.billSave,
        onclick: async e => {
          const w = what.value.trim(), c = parseCents(amt.value), split = people.filter(n => on.has(n.toLowerCase()));
          if (!w || !c || !split.length) return;
          e.currentTarget.disabled = true;
          try {
            await exCall('POST', '/expenses/' + P.id, me, { what: w, cents: c, paid_by: payer.value, split });
            s.close();
            load();
          } catch (er) { toast(er.message); e.currentTarget.disabled = false; }
        }
      }));
      const s = openSheet(L.billAdd,
        what,
        amt,
        h('label', { class: 'field-label' }, h('span', { class: 'mono-meta', text: L.billWhoPaid }), payer),
        h('div', { class: 'field-label' }, h('span', { class: 'mono-meta', text: L.billSplit }), chips),
        goBtn
      );
      setTimeout(() => what.focus(), 50);
    }

    load();
    return [bring.wrap, bill.wrap];
  }

  // ---------- Calendar File & Google Calendar ----------
  function googleCalUrl(p, place, tm) {
    const d = p.locked_day.replace(/-/g, '');
    let dates;
    if (tm && /^\d{1,2}[:.]\d{2}$/.test(tm)) {
      const [hh, mm] = tm.replace('.', ':').split(':').map(Number);
      const s = pd(p.locked_day), e = new Date(s.getFullYear(), s.getMonth(), s.getDate(), hh + 3, mm);
      dates = `${d}T${pad2(hh)}${pad2(mm)}00/${iso(e).replace(/-/g, '')}T${pad2(e.getHours())}${pad2(e.getMinutes())}00`;
    } else {
      dates = `${d}/${iso(addD(pd(p.locked_day), 1)).replace(/-/g, '')}`;
    }
    const q = new URLSearchParams({
      action: 'TEMPLATE',
      text: p.title,
      dates,
      details: shareUrl(p),
      ...(place ? { location: place } : {}),
      ...(p.look && p.look.tz ? { ctz: p.look.tz } : {})
    });
    return 'https://calendar.google.com/calendar/render?' + q.toString();
  }

  function downloadBlob(name, blob) {
    const u = URL.createObjectURL(blob), a = h('a', { href: u, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 2000);
  }

  function downloadIcs(p, place, tm) {
    if (!p.locked_day) return;
    const d = p.locked_day.replace(/-/g, '');
    const esc = s => String(s || '').replace(/\r?\n/g, '\\n').replace(/[\\;,]/g, m => '\\' + m);
    let dt;
    if (tm && /^\d{1,2}[:.]\d{2}$/.test(tm)) {
      const [hh, mm] = tm.replace('.', ':').split(':').map(Number);
      const s = pd(p.locked_day), e = new Date(s.getFullYear(), s.getMonth(), s.getDate(), hh + 3, mm);
      dt = `DTSTART:${d}T${pad2(hh)}${pad2(mm)}00\r\nDTEND:${iso(e).replace(/-/g, '')}T${pad2(e.getHours())}${pad2(e.getMinutes())}00`;
    } else {
      dt = `DTSTART;VALUE=DATE:${d}\r\nDTEND;VALUE=DATE:${iso(addD(pd(p.locked_day), 1)).replace(/-/g, '')}`;
    }
    const lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Say Less//EN', 'BEGIN:VEVENT',
      `UID:${p.id}-${d}@sayless.webspind.com`,
      `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`,
      dt,
      `SUMMARY:${esc(p.title)}`,
      ...(place ? [`LOCATION:${esc(place)}`] : []),
      `DESCRIPTION:${esc(shareUrl(p))}`,
      'END:VEVENT', 'END:VCALENDAR'
    ].join('\r\n');
    downloadBlob(`${p.title.replace(/[^\w\- ]+/g, '').trim() || 'sayless'}.ics`, new Blob([lines], { type: 'text/calendar' }));
  }

  // ---------- Center Message / Loading State ----------
  function renderCenter(title, sub, mediaName = 'chrome_portal_knot', showHome = false) {
    const L = T();
    $('#app').replaceChildren(
      topbarEl(null),
      h('main', { class: 'center-stage' },
        chromeMediaEl(mediaName, { loop: true, contain: true, feathered: true }),
        h('h1', { class: 'display-h1', text: title }),
        sub ? h('p', { class: 'subline', text: sub }) : null,
        showHome ? wireChromeBtn(h('button', { class: 'btn-chrome', text: L.getIphone, onclick: () => go('') })) : null
      )
    );
  }

  // ---------- Silent Polling (Zero Blinking Dots, Zero Unsolicited FLIP) ----------
  function startPoll(id) {
    clearInterval(POLL);
    let ver = null, tick = 0;
    rpcGet('sl_version', { p_id: id }).then(v => { ver = v; }).catch(() => {});
    POLL = setInterval(async () => {
      tick++;
      if (document.hidden && tick % 4) return;
      if (!P || P.id !== id) { clearInterval(POLL); return; }
      try {
        const v = await rpcGet('sl_version', { p_id: id });
        if (ver === null) { ver = v; return; }
        if (v === ver) return;
        ver = v;
        const np = normalizePlan(await rpc('sl_get', { p_id: id }));
        const old = P;
        P = np;
        if (np.locked_day && !old.locked_day) {
          if (VIEW !== 'answer') renderPlan(id, 'locked');
          else toast(T().hostLockedToast);
          return;
        }
        if ((!np.locked_day && old.locked_day) || np.cancelled !== old.cancelled) {
          renderPlan(id);
          return;
        }
        if (VIEW === 'wait') {
          const fresh = np.answers.filter(a => !WATCH.ids.has(a.id));
          renderPlan(id, 'wait');
          if (fresh.length && !document.hidden) toast(T().answeredToast(fresh[fresh.length - 1].name));
        }
      } catch {}
    }, 8000);
  }

  // ---------- Plan Loader & Router ----------
  async function renderPlan(id, view) {
    const L = T();
    if (!P || P.id !== id) {
      renderCenter(L.loading, null);
      try {
        const [p, c] = await Promise.all([
          rpc('sl_get', { p_id: id }),
          fetch(`${ORIGIN}/plan/${id}/crew`, { referrerPolicy: 'no-referrer', cache: 'no-store' }).then(r => r.ok ? r.json() : null).catch(() => null)
        ]);
        if (!p) { renderCenter(L.expiredTitle, L.expiredSub, 'chrome_portal_knot', true); return; }
        P = normalizePlan(p);
        CREW = c && (c.name || c.keeper) ? c : null;
      } catch (e) {
        renderCenter(L.loadErrTitle, e.message, 'chrome_portal_knot', true);
        return;
      }
    }

    const isHost = !!hostKey(id);
    const mine = myAns(id);
    let nextView = view;
    if (P.locked_day || P.cancelled) nextView = 'locked';
    else if (!nextView) nextView = (isHost || mine) ? 'wait' : 'answer';
    VIEW = nextView;

    document.title = `${P.title} · Say Less`;
    const nodes = VIEW === 'locked' ? viewLocked(isHost) : VIEW === 'wait' ? viewWait(isHost) : viewAnswer();
    $('#app').replaceChildren(...nodes);
    scrollTo(0, 0);
    startPoll(id);
  }

  async function renderCrew(cid, v) {
    const L = T();
    renderCenter(L.loading, null);
    try {
      const r = await fetch(`${ORIGIN}/crew/${cid}`, { referrerPolicy: 'no-referrer', cache: 'no-store' });
      if (r.status === 404) { renderCenter(L.expiredTitle, L.expiredSub, 'chrome_portal_knot', true); return; }
      if (!r.ok) throw new Error(L.offline);
      const c = await r.json();
      if (!c.plan_id) {
        renderCenter(L.crewEmptyTitle(c.title || L.crewFallback), L.crewEmptySub, 'chrome_portal_knot', true);
        return;
      }
      renderPlan(c.plan_id, ['answer', 'wait', 'locked'].includes(v) ? v : null);
    } catch (e) {
      renderCenter(L.loadErrTitle, e.message, 'chrome_portal_knot', true);
    }
  }

  function go(q, replace = false) {
    history[replace ? 'replaceState' : 'pushState'](null, '', BASE + q);
    route();
  }

  function route() {
    clearInterval(POLL);
    document.documentElement.lang = LANG;
    const u = new URLSearchParams(location.search);
    const id = u.get('p');

    // Host key handoff (#h=...)
    const mh = /[#&]h=([a-z0-9]{10,40})/.exec(location.hash);
    if (id && mh) {
      history.replaceState(null, '', location.pathname + location.search);
      if (mh[1] !== hostKey(id)) {
        rpc('sl_host', { p_id: id, p_key: mh[1], p: {} })
          .then(() => { store.set('sl.h.' + id, mh[1]); if (P && P.id === id) renderPlan(id); })
          .catch(() => {});
      }
    }

    // Personal edit link handoff (#a=...)
    const ma = /[#&]a=([A-Za-z0-9_-]{4,40})\.([A-Za-z0-9_-]{10,80})/.exec(location.hash);
    if (id && ma) {
      history.replaceState(null, '', location.pathname + location.search);
      if (!myAns(id)) PEND[id] = { answer: ma[1], key: ma[2] };
    }

    const cid = u.get('c');
    if (!id && cid && /^[a-z0-9]{10}$/.test(cid)) {
      renderCrew(cid, u.get('v'));
      return;
    }
    if (id && /^[a-z0-9]{6,20}$/.test(id)) {
      const v = u.get('v');
      renderPlan(id, ['answer', 'wait', 'locked'].includes(v) ? v : null);
      return;
    }
    renderLanding();
  }

  window.addEventListener('popstate', route);
  route();
})();
