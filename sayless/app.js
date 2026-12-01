/* Say Less web. Plain JS, no third-party code. All user text goes through textContent, never innerHTML. */
'use strict';
// The API address is set by build.py in <meta name=sl-api> (Cloudflare Worker; a local stand-in for tests).
const API = (document.querySelector('meta[name=sl-api]') || {}).content || 'https://sayless-api.webspind.workers.dev/rpc/';
const BASE = location.pathname.replace(/[^/]*$/, '');

/* ---------- tiny DOM helper ---------- */
// Danish (web/i18n): T() translates strings the page never shows as text (typed-in values, mail bodies); weekday letters per language
const T = s => (window.SL_TR ? window.SL_TR(s) : s), DA = window.SL_LANG === 'da', WDX = () => DA ? ['M', 'T', 'O', 'T', 'F', 'L', 'S'] : ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
function h(tag, a, ...kids) {
  const e = document.createElement(tag);
  if (a) for (const [k, v] of Object.entries(a)) {
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'text') e.textContent = v;
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'style') Object.assign(e.style, v);
    else if (k in e && typeof v !== 'string') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(9)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
}
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const svgIcon = d => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', 'currentColor'); p.setAttribute('stroke-width', '2.4'); p.setAttribute('stroke-linecap', 'round'); p.setAttribute('stroke-linejoin', 'round'); s.append(p); return s; };
const I_SHUFFLE = 'M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const popDay = b => { if (RM || !b) return; b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); };

/* ---------- api ---------- */
async function rpc(fn, body) {
  let r;
  try { r = await fetch(API + fn, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), referrerPolicy: 'no-referrer', cache: 'no-store' }); }
  catch (e) { throw new Error('No connection. Try again in a moment.'); }
  const j = await r.json().catch(() => null);
  if (!r.ok) throw new Error(nice((j && j.message) || ''));
  return j;
}
// server text -> words people understand (QoL 26/11)
function nice(m) {
  const t = String(m).toLowerCase();
  if (/slow down|busy|too many|rate/.test(t)) return 'Lots of taps at once. Wait a minute and try again.';
  if (/called off|cancel/.test(t)) return 'The host called this plan off.';
  if (/locked/.test(t)) return 'plan is locked';
  if (/not found|no plan/.test(t)) return 'This plan is gone. The link may be mistyped.';
  if (/name/.test(t)) return 'Write your name first.';
  if (/key|not allowed|forbidden/.test(t)) return 'This browser can no longer change that. Use your edit link.';
  return m || 'Something went wrong. Try again.';
}
// Read-only calls go as GET so the CDN and browser can cache them (photos never change).
async function rpcGet(fn, args, cache) {
  const r = await fetch(API + fn + '?' + new URLSearchParams(args), { referrerPolicy: 'no-referrer', cache: cache || 'no-store' });
  if (!r.ok) throw new Error('Something went wrong. Try again.');
  return r.json();
}
const PHOTOS = {};

/* ---------- dates ---------- */
const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WDL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const add = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const today = () => { const n = new Date(); return new Date(n.getFullYear(), n.getMonth(), n.getDate()); };
const diff = (a, b) => Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);
const short = s => { const d = pd(s); return `${WDL[d.getDay()].slice(0, 3)} ${d.getDate()} ${MON[d.getMonth()].slice(0, 3)}`; };
const longd = s => { const d = pd(s); return `${WDL[d.getDay()]} ${d.getDate()} ${MON[d.getMonth()].slice(0, 3)}`; };
const span = days => { if (!days.length) return ''; const a = pd(days[0]), b = pd(days[days.length - 1]); const f = d => `${d.getDate()} ${MON[d.getMonth()].slice(0, 3)}`; return days.length === 1 ? f(a) : `${f(a)} to ${f(b)}`; };
const WORD = ['no one', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const word = n => WORD[n] || String(n);
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- brand data (from the app's round 9) ---------- */
const KINDS = {
  drinks: { obj: 'drinks', label: 'One drink', name: 'One drink', desc: 'It has never once been one drink.', ideas: ['The window table', 'A wine bar', 'Arcade bar'], col: '#2E44FF' },
  cabin: { obj: 'cabin', label: 'Cabin', name: 'Cabin, no signal', desc: 'Two nights. One fire. No bars.', ideas: ['Sauna and a swim', 'A long hike', 'Board games by the fire'], col: '#17614A' },
  run: { obj: 'run', label: '5K', name: '5K, allegedly', desc: 'We run. Then we earn the pastries.', ideas: ['Round the lake', 'Along the harbour', 'Through the park'], col: '#0E68C8' },
  birthday: { obj: 'cake', label: 'Birthday', name: 'Birthday, the big one', desc: 'They said nothing big. They did not mean it.', ideas: ['Karaoke', 'House party', 'One long dinner'], col: '#C9286B' },
  film: { obj: 'film', label: 'Film night', name: 'Film night', desc: 'Someone else picks. No one complains.', ideas: ['Something scary', 'Something funny', 'Something old'], col: '#5A2C8A' },
  dinner: { obj: 'pasta', label: 'Pasta night', name: 'Pasta night', desc: 'Bring wine. Leave your phone in the hall.', ideas: ['Carbonara', 'Lasagne', 'Pizza from scratch'], col: '#C4361B' },
  music: { obj: 'concert', label: 'Concert', name: 'Gig night', desc: 'Loud music. Bad ears tomorrow.', ideas: ['A small venue', 'Festival day', 'Karaoke'], col: '#1F1F2E' },
  grill: { obj: 'grill', label: 'Barbecue', name: 'Barbecue in the park', desc: 'Someone brings the grill. Everyone brings sausages.', ideas: ['The park', 'Someone’s garden', 'The beach'], col: '#B5481E' },
  padel: { obj: 'padel', label: 'Padel', name: 'Padel, two v two', desc: 'Losers buy the beers.', ideas: ['Padel', 'Tennis', 'Table tennis'], col: '#0B7A75' },
  camp: { obj: 'tent', label: 'Camping', name: 'One night in a tent', desc: 'No hotel. Bring a warm jumper.', ideas: ['By the lake', 'In the woods', 'On the beach'], col: '#C2561A' },
  // 1 Dec: the app's 18 newer plan kinds (tools/new_kinds_1dec.py); pictures from the app's object renders
  sauna: { obj: 'sauna', label: 'Sauna and a cold dip', name: 'Sauna and a cold dip', desc: 'Hot, cold, hot. Then coffee like new people.', ideas: ['Harbour sauna', 'Sauna, then the sea', 'Winter swim'], col: '#B4532A' },
  wine: { obj: 'wine', label: 'One bottle, maybe two', name: 'One bottle, maybe two', desc: 'Orange wine, strong opinions.', ideas: ['A natural wine bar', 'A bottle at mine', 'Wine on the quay'], col: '#8E2445' },
  climb: { obj: 'climb', label: 'Bouldering', name: 'Bouldering', desc: 'Up the wall. Down to the bar.', ideas: ['Bouldering', 'Climbing, then beers', 'Try a new wall'], col: '#E0582B' },
  flea: { obj: 'flea', label: 'Flea market Saturday', name: 'Flea market Saturday', desc: 'Someone comes home with a lamp. It is always Sofie.', ideas: ['Flea market', 'Vintage shops', 'Record stores'], col: '#B5813A' },
  vinyl: { obj: 'vinyl', label: 'Listening bar', name: 'Listening bar', desc: 'Good speakers. Quiet voices. One more side.', ideas: ['A listening bar', 'Records at mine', 'Record shop crawl'], col: '#2C3A63' },
  ceramics: { obj: 'ceramics', label: 'Pottery night', name: 'Pottery night', desc: 'We make bowls. Wonky ones. Ours.', ideas: ['A pottery class', 'Paint a mug', 'Wheel night'], col: '#C46F4E' },
  bike: { obj: 'bike', label: 'Bike to the beach', name: 'Bike to the beach', desc: 'Ten kilometres. One cargo bike. Snacks in the front.', ideas: ['Bike to the beach', 'Bike around the lakes', 'Bike to a bakery far away'], col: '#2E8B57' },
  coffee: { obj: 'coffee', label: 'A BMO and a coffee', name: 'A BMO and a coffee', desc: 'Bun, cheese, coffee. Every problem solved.', ideas: ['A BMO and a coffee', 'A coffee walk', 'Bakery crawl'], col: '#7A4B2C' },
  football: { obj: 'football', label: 'Football in the park', name: 'Football in the park', desc: 'Jumpers for goalposts. Beers for the losers.', ideas: ['Football in the park', 'Watch the match', 'Five-a-side'], col: '#1F8A3B' },
  poker: { obj: 'poker', label: 'Poker night', name: 'Poker night', desc: 'Small stakes. Big talk.', ideas: ['Poker night', 'Cards at mine', 'Games and snacks'], col: '#16613F' },
  yoga: { obj: 'yoga', label: 'Yoga, then brunch', name: 'Yoga, then brunch', desc: 'One hour of calm. Then eggs.', ideas: ['Yoga, then brunch', 'Pilates class', 'A morning stretch'], col: '#8C6BC8' },
  smorrebrod: { obj: 'smorrebrod', label: 'Smørrebrød lunch', name: 'Smørrebrød lunch', desc: 'Herring first. Then everything else.', ideas: ['Smørrebrød lunch', 'Long lunch on a Friday', 'Lunch and a schnapps'], col: '#1F5D8C' },
  boardgames: { obj: 'boardgames', label: 'Board game night', name: 'Board game night', desc: 'Friendships tested. Snacks provided.', ideas: ['Board game night', 'One long strategy game', 'Party games'], col: '#D9622B' },
  gaming: { obj: 'gaming', label: 'Gaming night', name: 'Gaming night', desc: 'Controllers charged. Excuses ready.', ideas: ['FIFA tournament', 'Mario Kart cup', 'A LAN night'], col: '#5B2BD9' },
  pubcrawl: { obj: 'pubcrawl', label: 'Pub crawl', name: 'Pub crawl', desc: 'Three pubs. Maybe five.', ideas: ['Pub crawl', 'Three bars, one street', 'Beer and darts'], col: '#9B5B1E' },
  powerpoint: { obj: 'powerpoint', label: 'PowerPoint night', name: 'PowerPoint night', desc: 'Five minutes each. Red string encouraged.', ideas: ['PowerPoint night', 'Conspiracy night', 'Hot takes, with slides'], col: '#C0392B' },
  quiz: { obj: 'quiz', label: 'Pub quiz', name: 'Pub quiz', desc: 'We will not win. We will argue.', ideas: ['Pub quiz', 'Quiz night at mine', 'Music quiz'], col: '#3346D3' },
  escape: { obj: 'escape', label: 'Escape room', name: 'Escape room', desc: '60 minutes. One lock. Who panics first?', ideas: ['Escape room', 'A murder mystery', 'City treasure hunt'], col: '#3D2B56' },
  cocktails: { obj: 'cocktails', label: 'Cocktail night', name: 'Cocktail night', desc: 'Everyone makes one. Some are drinkable.', ideas: ['Cocktail night at mine', 'A cocktail bar', 'Make your own'], col: '#D63E7A' },
  outside: { obj: 'weather', label: 'Outdoors', name: 'Beach day', desc: 'If the sun shows up, so do we.', ideas: ['The beach', 'A long walk', 'Picnic in the park'], col: '#1E7FC2' },
};
const KW = [
  ['sauna', /sauna|havnebad|winter ?swim|vinterbad|cold dip|isbad/i],
  ['wine', /wine|vin\b|naturvin|bottle|flaske/i],
  ['climb', /climb|boulder|klatr/i],
  ['flea', /flea|loppe|vintage|thrift|genbrug/i],
  ['vinyl', /vinyl|record|plade|listening|jazz/i],
  ['ceramics', /pottery|ceramic|keramik|drejeskive|paint a mug/i],
  ['bike', /bike|cykel|cycle|ride/i],
  ['coffee', /coffee|kaffe|bun|bolle|bakery|bager/i],
  ['football', /football|fodbold|soccer|match|kamp/i],
  ['poker', /poker|cards|kort\b|casino/i],
  ['yoga', /yoga|pilates|stretch/i],
  ['smorrebrod', /smørrebrød|smorrebrod|frokost|lunch|herring|sild|snaps/i],
  ['boardgames', /board ?game|brætspil|spilaften|catan|games night/i],
  ['gaming', /gaming|gamer|playstation|ps5|xbox|nintendo|switch|fifa|ea ?fc|rocket league|counter.?strike|cs ?2|valorant|fortnite|league of legends|\blol\b|\blan\b|minecraft|mario ?kart|smash|warzone|call of duty|konsol|computerspil|videospil|gamingaften/i],
  ['pubcrawl', /pub ?crawl|bar ?crawl|værtshus|bodega|pub\b/i],
  ['powerpoint', /powerpoint|slides|keynote|conspiracy|konspiration|presentation|præsentation/i],
  ['quiz', /quiz|trivia/i],
  ['escape', /escape ?room|murder mystery|mord|treasure hunt|skattejagt/i],
  ['cocktails', /cocktail|drinks at mine|mojito|negroni|spritz/i],
  ['music', /concert|koncert|gig\b|festival|music|musik|band\b|karaoke|dj\b|rave|club|klub/i],
  ['grill', /bbq|barbecue|grill|pølse|sausage/i],
  ['padel', /padel|tennis|squash|badminton|ping ?pong|bordtennis/i],
  ['camp', /camp|tent|telt|bonfire|bål/i],
  ['outside', /beach|strand|picnic|piknik|park\b|sun\b|sol\b|outdoor|udenfor|walk|gåtur|swim|bade/i],
  ['drinks', /drink|beer|øl|bajer|bar\b|wine|vin\b|cocktail|pub|fredagsbar|shots/i],
  ['cabin', /cabin|hytte|sommerhus|trip|tur\b|hike|weekend|getaway|ski/i],
  ['run', /run|løb|5k|10k|football|fodbold|gym|bike|cykel|svøm|sport|match/i],
  ['birthday', /birthday|fødselsdag|bday|b-day|cake|kage|party|fest|turns \d|bliver \d/i],
  ['film', /film|movie|cinema|biograf|\bbio\b|netflix|series|serie|show|gaming|game night/i],
  ['dinner', /dinner|middag|food|mad\b|pizza|pasta|brunch|lunch|eat|spise|restaurant|sushi|burger/i],
];
// "Give me ideas": a mix of easy plans, each with its picture.
const IDEAS = [['Movie night', 'film'], ['One drink after work', 'drinks'], ['Padel, two v two', 'padel'], ['Barbecue in the park', 'grill'], ['Cabin weekend', 'cabin'], ['Pasta at mine', 'dinner'],
  ['Gig night', 'music'], ['Beach day', 'outside'], ['5K, then pastries', 'run'], ['One night in a tent', 'camp'], ['Birthday dinner', 'birthday'], ['Board game night', 'boardgames'], ['Gaming night', 'gaming'], ['Sunday brunch', 'coffee'], ['Karaoke', 'music'],
  ['Sauna and a cold dip', 'sauna'], ['Natural wine night', 'wine'], ['Bouldering, then beers', 'climb'], ['Flea market Saturday', 'flea'], ['Listening bar', 'vinyl'], ['Pottery night', 'ceramics'], ['Bike to the beach', 'bike'], ['A BMO and a coffee', 'coffee'], ['Football in the park', 'football'], ['Poker night', 'poker'], ['Yoga, then brunch', 'yoga'], ['Smørrebrød lunch', 'smorrebrod'], ['Pub crawl', 'pubcrawl'], ['PowerPoint night', 'powerpoint'], ['Pub quiz', 'quiz'], ['Escape room', 'escape'], ['Cocktail night', 'cocktails']];
const guess = t => (KW.find(([, r]) => r.test(t || '')) || [])[0];
const BRAND = '#1A1614'; // espresso (Jakob 1/12)
const COLS = ['#2E44FF', '#17614A', '#0E68C8', '#C9286B', '#5A2C8A', '#C4361B'];
const SILVER = '#C0C5CE'; // the silver foil finish (Plus)
const isSilver = c => String(c || '').toUpperCase() === SILVER;
const hash = s => { let x = 7; for (const c of (s || '').toLowerCase()) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
const nameCol = t => COLS[hash(t) % COLS.length];
const FACES = [...Array(24)].map((_, i) => 'gh_' + i); // clay ghosts, one per person in a plan
let FACEMAP = null;
// the ghost you picked (30/11) is yours on every plan in this browser; everyone else keeps their own per-plan ghost
const myGhost = () => { const g = store.get('sl.ghost'); return Number.isInteger(g) && g >= 0 && g < FACES.length ? g : null; };
const myName = () => { const m = P && myAns(P.id); return String((m && m.name) || store.get('sl.me') || '').trim().toLowerCase(); };
const faceSrc = n => { const k = (n || '').trim().toLowerCase(), g = myGhost(); if (g != null && k && k === myName()) return `${BASE}a/${FACES[g]}.webp`;
  const i = FACEMAP && FACEMAP.has(k) ? FACEMAP.get(k) : hash(k); return `${BASE}a/${FACES[i % FACES.length]}.webp`; };
function buildFaces(p) { FACEMAP = new Map(); let i = hash(p.id || '') % FACES.length; [...(p.names || []), ...(p.answers || []).map(a => a.name)].forEach(n => { const k = n.trim().toLowerCase(); if (!FACEMAP.has(k)) FACEMAP.set(k, i++); }); }
// crew identity (Plus, worker CREW-STYLE-API.md): the crew this plan belongs to: its name, colour, clay mark and keeper
let CREW = null;
// the crew colour is always one of the app's plan-kind grounds (kinds.json palettes "g"): its accent ("a") tints the clay mark, its soft ("s") the calm lines
const CREW_PAL = { '#2E44FF': ['#FF4D29', '#E4E8FF'], '#17614A': ['#F8E06B', '#DDF0E4'], '#0E68C8': ['#C9F238', '#DCEEFF'], '#C9286B': ['#FFC847', '#FFE2EE'], '#5A2C8A': ['#FFC847', '#EEE4FB'], '#C4361B': ['#F7C6CC', '#FFE6DE'],
  '#1F1F2E': ['#FFC247', '#E6E6F0'], '#B5481E': ['#FFC847', '#FBE3D6'], '#0B7A75': ['#E8F25A', '#D9F1EF'], '#C2561A': ['#FFC847', '#FBE6D8'], '#1E7FC2': ['#FFC847', '#DDEEFA'],
  '#B4532A': ['#7FD3F0', '#FBE3D7'], '#8E2445': ['#FFB347', '#F6DCE4'], '#E0582B': ['#5BD1C4', '#FCE2D8'], '#B5813A': ['#E8536B', '#F7EAD6'], '#2C3A63': ['#FF8A3D', '#DFE3F0'], '#C46F4E': ['#7DB9A5', '#F9E6DD'], '#2E8B57': ['#FFD24A', '#DDF0E5'], '#7A4B2C': ['#F2B46D', '#F1E4D9'], '#1F8A3B': ['#FFFFFF', '#DCF0E1'], '#16613F': ['#E8B84A', '#D8EDE2'], '#8C6BC8': ['#FFC9A3', '#EBE3F7'], '#1F5D8C': ['#FFD34D', '#DCE8F2'], '#D9622B': ['#4CC2E8', '#FBE4D9'], '#9B5B1E': ['#FFD35A', '#F5E6D6'], '#C0392B': ['#FFE066', '#F8DDD9'], '#3346D3': ['#FFC93C', '#E0E4FA'], '#3D2B56': ['#FFB84D', '#E6E0EE'], '#D63E7A': ['#C9F238', '#F9DCE7'] };
const CROWN_GOLD = '#F2B51D';
const crewOn = () => !!(CREW && P && CREW.plan === P.id);
const crewCol = () => crewOn() && /^#[0-9a-fA-F]{6}$/.test(CREW.color || '') ? CREW.color.toUpperCase() : null;
const crewAcc = () => (CREW_PAL[crewCol()] || [])[0] || '#FFD23F';
const isKeeper = n => crewOn() && !!CREW.keeper && !!n && String(n).trim().toLowerCase() === String(CREW.keeper).trim().toLowerCase();
const crewKept = () => crewOn() && !!CREW.keeper && !!CREW.keep_forever; // "<Keeper> keeps your nights forever"
const crewMark = cls => crewOn() && CREW.mark ? sticker(CREW.mark, crewAcc(), 'cmark ' + (cls || '')) : null;
async function loadCrew(id) {
  try { const r = await fetch(API.replace(/\/rpc\/?$/, '') + '/plan/' + id + '/crew', { referrerPolicy: 'no-referrer', cache: 'no-store' }); if (!r.ok) return null; const j = await r.json(); return j && 'keep_forever' in j ? { ...j, plan: id } : null; } // {} = no crew
  catch (e) { return null; }
}
// a person's clay ghost; the keeper's wears a small gold clay crown wherever faces show
const face = (n, cls = 'face') => { const im = h('img', { class: cls, src: faceSrc(n), alt: n, title: n, width: 64, height: 64, draggable: false });
  return isKeeper(n) ? h('span', { class: 'crowned' }, im, sticker('crown', CROWN_GOLD, 'crown')) : im; };
const ROAST = [n => `${n}, we saved you a seat.`, n => `${n}, the group chat can see you not answering.`, n => `${n}, one tap. That is all we ask.`, n => `${n}, your calendar called. It says you are free.`, n => `${n}, we almost picked a day without you. Almost.`, n => `${n}, the plan is ready. It is only missing you.`];
const safeCol = c => /^#[0-9a-fA-F]{6}$/.test(c || '') ? c : BRAND;
// silver: the card is foil, the page around it uses a dark steel so buttons and text keep their contrast
// a crew's own colour tints the stage of every night it has
const setPlanColor = c => { if (P && crewCol() && VIEW !== 'create') c = crewCol(); document.documentElement.style.setProperty('--plan', isSilver(c) ? '#4E5564' : safeCol(c)); document.documentElement.style.setProperty('--on', '#FFFFFF'); document.documentElement.style.setProperty('--tb', safeCol(c) === BRAND ? '#EE5230' : safeCol(c)); };

/* ---------- small ui ---------- */
let toastT;
function toast(msg, act) {
  $$('.toast').forEach(t => t.remove()); clearTimeout(toastT);
  const t = h('div', { class: 'toast' }, h('span', { text: msg }), act ? h('button', { class: 'tact', text: act.label, onclick: () => { t.remove(); act.run(); } }) : null);
  document.body.append(t);
  let lr = $('#live-region'); if (!lr) { lr = h('div', { id: 'live-region', class: 'vh', role: 'status', 'aria-live': 'polite' }); document.body.append(lr); }
  lr.textContent = ''; setTimeout(() => { lr.textContent = msg; }, 30);
  const long = act || /again|wait|gone|could|can no|didn|failed|first/i.test(msg);
  toastT = setTimeout(() => t.remove(), act ? 6000 : long ? 5000 : 2600);
}
const buzz = ms => { try { if (navigator.vibrate && matchMedia('(pointer: coarse)').matches) navigator.vibrate(ms || 10); } catch (e) {} };
function sheet(title, ...body) {
  const opener = document.activeElement;
  const close = () => { s.remove(); document.removeEventListener('keydown', esc); if (s.onclosed) s.onclosed(); if (opener && opener.isConnected && opener.focus) opener.focus({ preventScroll: true }); };
  const esc = e => {
    if (e.key === 'Escape') return close();
    if (e.key === 'Tab') { const f = $$('button:not([disabled]), a[href], input, [tabindex="0"]', s.firstChild); if (!f.length) return; const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); } }
  };
  const s = h('div', { class: 'scrim', onclick: e => { if (e.target === s) close(); } },
    h('div', { class: 'sheet', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('button', { class: 'close', 'aria-label': 'Close', text: '×', onclick: () => close() }), h('h2', { text: title }), ...body));
  document.body.append(s); document.addEventListener('keydown', esc);
  setTimeout(() => { const f = $$('button, input', s.firstChild).find(x => !x.classList.contains('close')); if (f) f.focus(); }, 30);
  s.close = close; return s;
}
async function copy(text, btn, label) {
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch (e) { const t = h('textarea', { value: text }); document.body.append(t); t.select(); try { ok = document.execCommand('copy'); } catch (er) {} t.remove(); }
  if (!ok) { if (btn) toast('Could not copy here. Press and hold the link to copy it.'); return false; }
  if (btn) { const old = btn.textContent, w = btn.offsetWidth; btn.style.minWidth = w + 'px'; btn.classList.add('ok'); btn.textContent = label || 'Copied'; setTimeout(() => { btn.classList.remove('ok'); btn.textContent = old; }, 1800); }
  return true;
}
function confetti(from) {
  if (RM) return; const r = from.getBoundingClientRect();
  for (let i = 0; i < 26; i++) {
    const c = h('img', { class: 'conf', src: `${BASE}a/conf_${i % 6}.webp`, alt: '' }); document.body.append(c);
    const x = r.left + r.width / 2, y = r.top + r.height / 3, a = Math.random() * Math.PI * 2, v = 160 + Math.random() * 260;
    c.animate([{ transform: `translate(${x}px,${y}px) scale(.4)`, opacity: 1 }, { transform: `translate(${x + Math.cos(a) * v}px,${y + Math.sin(a) * v - 120}px) rotate(${Math.random() * 540}deg) scale(1)`, opacity: 1, offset: .55 }, { transform: `translate(${x + Math.cos(a) * v * 1.2}px,${y + 420}px) rotate(${Math.random() * 720}deg)`, opacity: 0 }], { duration: 1400 + Math.random() * 500, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => c.remove();
  }
}
let actx = null, touched = false;
addEventListener('pointerdown', () => { touched = true; }, { once: true, capture: true });
function blip() {
  if (!touched || RM) return;
  try { actx = actx || new AudioContext(); const t = actx.currentTime; [523.25, 783.99].forEach((f, i) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .09); g.gain.linearRampToValueAtTime(.18, t + i * .09 + .015); g.gain.exponentialRampToValueAtTime(.001, t + i * .09 + .35); o.connect(g); g.connect(actx.destination); o.start(t + i * .09); o.stop(t + i * .09 + .4); }); } catch (e) {}
}
function tilt(el) {
  if (RM || !matchMedia('(hover: hover) and (pointer: fine)').matches) return;
  let raf = 0, tx = 0, ty = 0, cx = 0, cy = 0; const obj = $('.obj', el);
  const step = () => { cx += (tx - cx) * .14; cy += (ty - cy) * .14; el.style.setProperty('--mx', (50 + cx * 50).toFixed(1) + '%'); el.style.setProperty('--my', (50 + cy * 50).toFixed(1) + '%'); el.style.transform = `perspective(900px) rotateX(${(-cy * 5).toFixed(2)}deg) rotateY(${(cx * 5).toFixed(2)}deg)`; if (obj) obj.style.transform = `translateX(-50%) translate(${(cx * -8).toFixed(1)}px,${(cy * -8).toFixed(1)}px)`; if (Math.abs(tx - cx) + Math.abs(ty - cy) > .002) raf = requestAnimationFrame(step); else raf = 0; };
  el.addEventListener('pointermove', e => { const r = el.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width * 2 - 1; ty = (e.clientY - r.top) / r.height * 2 - 1; if (!raf) raf = requestAnimationFrame(step); });
  el.addEventListener('pointerleave', () => { tx = ty = 0; if (!raf) raf = requestAnimationFrame(step); });
}
function bar(onPlan, right) {
  return h('header', { class: 'bar' + (onPlan ? ' on-plan' : '') }, h('div', { class: 'bar-in' },
    h('a', { class: 'brand', href: BASE, 'aria-label': 'Say Less, start a new plan' }, h('img', { class: 'logo', src: `${BASE}a/logo.png?c=cream`, alt: 'say less.' })), h('span', { class: 'sp' }), right || null));
}
function favicon(n) {
  if (n == null) { let l = $('link[rel=icon]'); if (l) l.href = `${BASE}a/fav.png`; return; }
  const c = h('canvas', { width: 64, height: 64 }), x = c.getContext('2d');
  x.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--plan').trim() || BRAND;
  x.beginPath(); x.roundRect ? x.roundRect(0, 0, 64, 64, 14) : x.rect(0, 0, 64, 64); x.fill();
  x.fillStyle = '#fff'; x.font = '900 40px Rubik, Arial Black, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n == null ? 'S' : String(n > 99 ? '99' : n), 32, 35);
  let l = $('link[rel=icon]'); if (!l) { l = h('link', { rel: 'icon' }); document.head.append(l); } l.href = c.toDataURL('image/png');
}

/* ---------- guest look (30/11): the app's colour stage with a wavy edge, clay stickers, the free calendar alert ---------- */
const SHARE = (document.querySelector('meta[name=sl-share]') || {}).content || '';
// with build.py --share=<worker>/s/ the links people paste show the plan in chat previews (worker GET /s/<plan>); else the plain page link
const shareLink = id => /^https:\/\/[^\s"<>]+\/$/.test(SHARE) ? SHARE + id : friendLink(id);
const I_CAL = 'M4 6h16v14H4zM4 10h16M8 3v5M16 3v5', I_PIN = 'M12 21s-7-6.2-7-12a7 7 0 0 1 14 0c0 5.8-7 12-7 12zM12 11.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', I_ARROW = 'M7 17 17 7M9 7h8v8';
// a white clay sticker from the app, tinted: the colour shows through the clay's own light and shade
const sticker = (n, col, cls) => h('span', { class: 'stk ' + (cls || ''), 'aria-hidden': 'true', style: { background: col, webkitMaskImage: `url(${BASE}a/st_${n}.webp)`, maskImage: `url(${BASE}a/st_${n}.webp)` } }, h('img', { src: `${BASE}a/st_${n}.webp`, alt: '' }));
function stageEl(o) {
  const L = lookOf(P), obj = L.kind !== 'letters' && L.kind !== 'photo' ? KINDS[L.kind].obj : null;
  return h('header', { class: 'gstage' + (o.cls ? ' ' + o.cls : '') + (L.kind === 'photo' ? ' photo' : ''), style: L.kind === 'photo' ? { backgroundImage: `linear-gradient(rgba(0,0,0,.35), rgba(0,0,0,.55)), url("${L.photo}")` } : null },
    h('div', { class: 'gst-in' + (obj ? ' has-obj' : '') },
      obj ? h('img', { class: 'gobj', src: `${BASE}a/${obj}.webp`, alt: '', draggable: false }) : null,
      crewOn() && CREW.name ? h('p', { class: 'gkick crewname' }, h('span', { 'data-no-tr': '', text: CREW.name }), o.kicker ? h('span', { class: 'gkick2', text: o.kicker }) : null)
        : o.kicker ? h('p', { class: 'gkick', text: o.kicker }) : null,
      h('h1', { class: 'gtitle' + (crewOn() && CREW.mark ? ' marked' : '') }, h('span', { text: o.title }), o.nomark ? null : crewMark('t')),
      o.sub ? h('p', { class: 'gsub', text: o.sub }) : null,
      o.foot || null));
}
const feedUrl = () => ORIGIN.replace(/^https?:/, 'webcal:') + '/cal/' + P.id + '.ics';
function calBlock(locked) {
  return h('div', { class: 'calbox' },
    h('a', { class: 'btn wide cal', href: feedUrl(), onclick: () => { store.set('sl.cal.' + P.id, 1); buzz(); } }, svgIcon(I_CAL), h('span', { text: 'Put it in my calendar. It updates itself' })),
    h('p', { class: 'calnote', text: locked ? 'The date lands in your calendar now, and moves if it moves. Free, no app.' : 'The date appears in your calendar the moment it’s locked, and moves if it moves. Free, no app.' }));
}
// after the first tap (never before): first name + a clay ghost, remembered in this browser so the next plan skips it
function nameSheet(cur, then) {
  const me = myAns(P.id), taken = new Set(P.answers.filter(a => !me || a.id !== me.answer).map(a => a.name.trim().toLowerCase()));
  const open = [...new Set(P.names || [])].filter(n => !taken.has(n.trim().toLowerCase()));
  let g = myGhost();
  const auto = () => { const k = f.value.trim().toLowerCase(); return (FACEMAP && FACEMAP.has(k) ? FACEMAP.get(k) : hash(k)) % FACES.length; };
  const paint = () => { const c = g == null ? auto() : g; $$('.gh', grid).forEach((b, i) => { b.classList.toggle('on', i === c); b.setAttribute('aria-checked', String(i === c)); }); };
  const f = h('input', { class: 'field', maxLength: 40, value: cur || store.get('sl.me') || '', placeholder: 'Your first name', 'aria-label': 'Your first name', autocomplete: 'given-name', oninput: () => { if (g == null) paint(); }, onkeydown: e => { if (e.key === 'Enter') ok(); } });
  const grid = h('div', { class: 'ghosts', role: 'radiogroup', 'aria-label': 'Pick your ghost' }, FACES.map((fc, i) => h('button', { type: 'button', class: 'gh', role: 'radio', 'aria-label': `Ghost ${i + 1}`, onclick: e => { g = i; paint(); buzz(); popDay(e.currentTarget); } }, h('img', { src: `${BASE}a/${fc}.webp`, alt: '', draggable: false }))));
  const ok = () => {
    const v = f.value.trim(); if (!v) { toast('Write your first name.'); f.focus(); return; }
    if (taken.has(v.toLowerCase())) { toast(`${v} already answered. Add a last letter, like ${v} B.`); return; }
    store.set('sl.me', v); store.set('sl.ghost', g == null ? auto() : g); done = true; s.close(); then(v);
  };
  let done = false;
  const s = sheet('Who are you?', h('p', { class: 'lead sm', text: `So ${P.host_name || 'the group'} knows it’s you. First name is enough.` }),
    open.length ? h('div', { class: 'stack tight' }, h('span', { class: 'micro', text: 'Tap your name' }), h('div', { class: 'chips' }, open.map(n => h('button', { type: 'button', class: 'xchip', text: n, onclick: () => { f.value = n; paint(); } })))) : null,
    f, h('span', { class: 'micro', text: 'Pick your ghost' }), grid,
    h('button', { class: 'btn wide', text: 'That’s me', onclick: ok }), calBlock(false));
  s.firstChild.classList.add('namesheet'); paint();
  return new Promise(r => { s.onclosed = () => r(done); });
}
// nights this browser has seen locked, per host: "You & Emil have 2 nights on the shelf"
function shelfLine() {
  const sh = store.get('sl.shelf') || {}; if (P.locked_day && !P.cancelled) sh[P.id] = { h: (P.host_name || '').trim().toLowerCase(), d: P.locked_day }; store.set('sl.shelf', sh);
  const k = (P.host_name || '').trim().toLowerCase(), n = Object.values(sh).filter(x => !k || x.h === k).length || 1;
  return k ? `You & ${P.host_name.trim()} have ${n} ${n === 1 ? 'night' : 'nights'} on the shelf.` : `You have ${n} ${n === 1 ? 'night' : 'nights'} on the shelf.`;
}
const APP_URL = 'https://webspind.com/sayless/';
// The App Store page, once the app is live (Jakob 1/12: plans are made in the app; the web is for answering). Until
// then the button says the app is on its way.
const APP_STORE_URL = '';
const appButton = cls => APP_STORE_URL
  ? h('a', { class: 'btn ' + (cls || ''), href: APP_STORE_URL, text: 'Get Say Less for iPhone' })
  : h('span', { class: 'btn out ' + (cls || ''), 'aria-disabled': 'true', text: 'Say Less for iPhone: coming soon' });
// No plan in the link: what Say Less is, and where to make one (the app). Friends still answer here, no app needed.
function renderGetApp() {
  return h('div', {}, bar(false), h('div', { class: 'center' }, h('div', { class: 'stack getapp' },
    h('img', { src: 'a/drinks.webp', alt: '', width: 220, height: 220, style: { margin: '0 auto' } }),
    h('h1', { text: 'One link. Everyone taps. The date is set.' }),
    h('p', { class: 'lead', text: 'Make the plan in the Say Less app and send one link to the group chat. Your friends answer right here in the browser, no app, no account.' }),
    appButton('wide'),
    h('p', { class: 'meta', text: 'Got a link from a friend? Open it from the chat to answer.' }))));
}
// the keeper as the crew writes them in the plan (their answer's spelling), else with a capital first letter
const keeperName = () => { const k = String(CREW.keeper).trim(), a = P.answers.find(x => isKeeper(x.name)); return a ? a.name.trim() : k.charAt(0).toUpperCase() + k.slice(1); };
// "<Keeper> keeps your nights forever": one calm line with the gold clay crown (crew Plus)
const keeperLine = inAlbum => h(inAlbum ? 'span' : 'p', { class: 'keeper' + (inAlbum ? ' in' : '') }, sticker('crown', CROWN_GOLD, 'kcrown'), h('span', { 'data-keeper': '', text: `${keeperName()} keeps your nights forever` }));
const keepLines = () => h('div', { class: 'keep' },
  h('p', {}, h('span', { text: shelfLine() }), ' ', h('a', { href: APP_URL, text: 'Keep yours in Say Less' })),
  h('p', {}, APP_STORE_URL ? h('a', { href: APP_STORE_URL, text: 'Plan your own in the app' }) : null));

/* ---------- the plan card ---------- */
function lookOf(p) {
  const l = p.look || {}; const k = l.kind;
  if (k === 'photo' && typeof l.photo === 'string' && l.photo.startsWith('data:image/jpeg;base64,')) return { kind: 'photo', photo: l.photo, col: safeCol(l.color || nameCol(p.title)) };
  if (KINDS[k]) return { kind: k, col: safeCol(l.color || KINDS[k].col) };
  return { kind: 'letters', col: safeCol(l.color || nameCol(p.title)) };
}
// The picture takes the room the words leave: one short word gets a big picture, a long name and a line get a smaller one.
function objSize(p) {
  const t = (p.title || '').trim(), words = t.split(/\s+/), lines = Math.max(1, Math.ceil(t.length / 12)), sub = p.subtitle ? 1 : 0;
  const load = lines + sub * 1.2 + (words.some(w => w.length > 11) ? .5 : 0);
  const z = load <= 1 ? { w: 84, top: 4, text: 22 } : load <= 2 ? { w: 74, top: 5, text: 32 } : load <= 3.3 ? { w: 63, top: 7, text: 42 } : { w: 52, top: 7, text: 52 };
  z.h = 100 - z.top - z.text - 3; return z; // the picture never runs into the words
}
function cardEl(p, o = {}) {
  const L = lookOf(p);
  const c = h('div', { class: 'card gloss ' + (isSilver(L.col) && L.kind !== 'photo' ? 'silver ' : '') + (L.kind === 'letters' ? 'letters' : L.kind === 'photo' ? 'photo' : 'model'), style: { background: L.kind === 'photo' ? `#111 url("${L.photo}") center/cover no-repeat` : L.col } });
  if (L.kind !== 'letters' && L.kind !== 'photo') { const z = objSize(p); c.append(h('div', { class: 'shadow', style: { top: (z.top + z.h - 2) + '%', width: (z.w * .6) + '%' } }), h('img', { class: 'obj', src: `${BASE}a/${KINDS[L.kind].obj}.webp`, alt: '', draggable: false, style: { width: z.w + '%', height: z.h + '%', top: z.top + '%', objectFit: 'contain', objectPosition: '50% 100%' } })); }
  if (o.dates !== false && p.days && p.days.length) c.append(h('span', { class: 'dates', text: span(p.days) }));
  c.append(h('div', { class: 'tt' }, (p.title || 'Untitled').trim(), p.subtitle ? h('small', { text: p.subtitle }) : null));
  if (o.corner) c.append(o.corner);
  if (o.stub) c.append(h('div', { class: 'stub', text: o.stub }));
  return c;
}

/* ================================================================
   CREATE: What, When, Ready
   ================================================================ */
const C = { step: 0, title: '', subtitle: '', kind: null, color: null, photo: null, preset: null, kindManual: false, ideasOpen: false, days: new Set(), time: '', timeOn: false, by: undefined, optsOn: false, opts: [], namesOpen: false, names: [], host: '', mOff: 0, busy: false };
const cKind = () => C.photo ? 'photo' : C.kind || guess(C.title) || 'letters';
const cCol = () => C.color || (!C.title.trim() && !C.photo && !C.kind ? BRAND : KINDS[cKind()] ? KINDS[cKind()].col : nameCol(C.title));
const cDays = () => [...C.days].sort();
const cPlan = () => ({ title: C.title || 'Your plan', subtitle: C.subtitle, days: cDays(), look: { kind: cKind(), color: cCol(), photo: C.photo } });
function cBy() {
  const d = cDays(); if (!d.length) return null;
  const first = pd(d[0]), dflt = add(first, -1);
  if (C.by === null) return null;
  if (C.by && pd(C.by) < first && pd(C.by) >= today()) return C.by;
  return dflt >= today() ? iso(dflt) : null;
}

function renderCreate() {
  setPlanColor(cCol()); document.title = 'Say Less. Do more.'; favicon(null);
  const stage = h('aside', { class: 'stage', 'aria-label': 'Your plan card' });
  const work = h('section', { class: 'work' });
  const root = h('div', {}, bar(false, h('span', { class: 'meta hide-phone', text: 'Friends never pay. No app, no account.' })), h('main', { class: 'split' }, stage, work));
  const draw = () => {
    setPlanColor(cCol());
    stage.replaceChildren(); stage.classList.toggle('waiting', C.step === 0 && !C.title.trim()); stage.classList.toggle('s0', C.step === 0);
    if (C.step === 0 && !C.title.trim()) { stage.append(h('div', { class: 'stage-wait' }, h('img', { class: 'ghost', src: `${BASE}a/ghost.webp`, alt: '' }), h('p', { text: 'Your card shows up here as you write.' }))); const steps0 = h('nav', { class: 'steps', 'aria-label': 'Steps' }, ['1. What', '2. When', '3. Ready'].map((t, i) => h('button', { class: i === 0 ? 'on' : '', text: t, disabled: i > 0, 'aria-current': i === 0 ? 'step' : null }))); work.replaceChildren(h('div', { class: 'work-in' }, steps0, stepWhat()), foot()); return; }
    const card = cardEl(cPlan(), C.step === 2 ? { corner: h('button', { class: 'corner', 'aria-label': 'Shuffle the look', title: 'Shuffle', onclick: shuffle }, svgIcon(I_SHUFFLE)) } : {});
    tilt(card);
    stage.append(card, h('div', { class: 'stage-side' },
      h('div', { class: 'swatches', role: 'group', 'aria-label': 'Card colour' }, COLS.map(c => h('button', { class: c === cCol() ? 'on' : '', style: { background: c }, 'aria-label': 'Colour ' + c, 'aria-pressed': String(c === cCol()), onclick: () => { C.color = c; draw(); } })),
        h('button', { class: 'silversw' + (isSilver(cCol()) ? ' on' : ''), 'aria-label': 'Silver foil, a Plus finish', title: 'Silver foil (Plus)', onclick: () => silverAsk() }, h('i', { text: 'Plus' }))),
      h('button', { class: 'link', text: 'Swap the picture', onclick: pickLook })));
    const steps = h('nav', { class: 'steps', 'aria-label': 'Steps' }, ['1. What', '2. When', '3. Ready'].map((t, i) => h('button', { class: i === C.step ? 'on' : '', text: t, disabled: i > C.step && !canGo(i), 'aria-current': i === C.step ? 'step' : null, onclick: () => { if (i <= C.step || canGo(i)) { C.step = i; draw(); } } })));
    const body = [stepWhat, stepWhen, stepReady][C.step]();
    work.replaceChildren(h('div', { class: 'work-in' }, steps, body), foot());
  };
  // Silver is part of Plus. Plus is not on sale yet, so it says so honestly instead of a dead button.
  const silverAsk = () => { if (store.get('sl.plus')) { C.color = SILVER; draw(); return; }
    const s = sheet('Silver foil is a Plus finish', h('p', { class: 'meta', text: 'Plus gives your plans a silver card, more pictures and every group you plan with. It opens soon. Everything else stays free, and friends never pay.' }),
      h('div', { class: 'card gloss silver model', style: { width: '200px', margin: '6px auto 10px', aspectRatio: '380 / 460' } }, h('img', { class: 'obj', src: `${BASE}a/${(KINDS[cKind()] || KINDS.film).obj}.webp`, alt: '' }), h('div', { class: 'tt', style: { fontSize: '26px' }, text: C.title.trim() || 'Your plan' })),
      h('button', { class: 'btn wide', text: 'Got it', onclick: () => s.close() })); };
  const canGo = i => (i >= 1 ? C.title.trim().length > 0 : true) && (i >= 2 ? C.days.size > 0 : true);
  const shuffle = () => { const ks = Object.keys(KINDS); if (C.photo) { C.color = COLS[(COLS.indexOf(cCol()) + 1) % COLS.length]; } else { const cur = cKind(); const nk = ks[(ks.indexOf(cur) + 1 + Math.floor(Math.random() * (ks.length - 1))) % ks.length]; C.kind = nk; C.color = null; } draw(); };

  // Step 1 (Jakob 26/11): the question first. Write what you want to do; the picture follows your words and can be swapped.
  function iconBtn() {
    const k = cKind(), obj = KINDS[k] ? KINDS[k].obj : null;
    return h('button', { class: 'wico' + (C.title.trim() ? '' : ' idle'), id: 'wico', type: 'button', 'aria-label': obj ? `Picture: ${KINDS[k].label}. Tap to swap` : 'Pick a picture', title: 'Swap the picture', onclick: () => pickLook() },
      C.photo ? h('img', { src: C.photo, alt: '', class: 'ph' }) : obj ? h('img', { src: `${BASE}a/${obj}.webp`, alt: '' }) : h('span', { class: 'lt', text: C.title.trim() ? C.title.trim().charAt(0).toUpperCase() : '?' }),
      h('span', { class: 'swp', text: 'Swap' }));
  }
  function ideasEl() {
    return h('div', { class: 'ideas', id: 'ideas' }, IDEAS.map(([t, k]) => h('button', { class: 'idea', type: 'button', onclick: () => {
      const prev = { title: C.title, subtitle: C.subtitle, kind: C.kind, color: C.color, opts: C.opts };
      C.title = T(t); C.kind = k; C.color = null; C.photo = null; C.opts = KINDS[k].ideas.map(T); buzz(); draw();
      if (prev.title.trim() && prev.title !== t) toast(`Swapped “${prev.title}” for “${t}”.`, { label: 'Undo', run: () => { Object.assign(C, prev); draw(); } });
    } }, h('img', { src: `${BASE}a/${KINDS[k].obj}.webp`, alt: '' }), h('span', { text: t }))));
  }
  function stepWhat() {
    let lastK = cKind();
    const title = h('input', { class: 'field big', id: 'title', maxLength: 60, placeholder: 'Movie night, padel, a cabin trip...', value: C.title, 'aria-label': 'What do you want to do?', autocomplete: 'off',
      oninput: e => { const was = !!C.title.trim(); C.title = e.target.value; C.preset = null; if (!C.kindManual && !C.photo) { const g = guess(C.title); if (g) C.kind = g; else if (!C.title.trim()) C.kind = null; } if (was !== !!C.title.trim()) { draw(); const t = $('#title'); t.focus(); t.setSelectionRange(t.value.length, t.value.length); return; } draw2(); } });
    const sub = h('input', { class: 'field', maxLength: 80, placeholder: 'A line for your friends (optional)', value: C.subtitle, 'aria-label': 'A line for your friends', autocomplete: 'off', oninput: e => { C.subtitle = e.target.value; draw2(); } });
    const draw2 = () => {
      const card = $('.stage .card'); if (card) { const n = cardEl(cPlan()); tilt(n); card.replaceWith(n); }
      setPlanColor(cCol()); $$('.swatches button').forEach(b => b.classList.toggle('on', b.getAttribute('aria-label') === 'Colour ' + cCol())); $('.foot .btn').disabled = !C.title.trim();
      const k = cKind(); const ib = $('#wico'); if (ib) { const n = iconBtn(); ib.replaceWith(n); if (k !== lastK && KINDS[k]) { popDay(n); buzz(8); } } lastK = k;
    };
    setTimeout(() => { if (matchMedia('(pointer: fine)').matches || !C.title) title.focus({ preventScroll: true }); }, 50);
    const has = !!C.title.trim();
    const ideasOpen = C.ideasOpen || !has;
    const mine = (store.get('sl.mine') || []).slice(0, 8);
    return h('div', { class: 'what' },
      h('p', { class: 'slogan', text: 'Say less. Do more.' }),
      h('h1', { class: 'qh', text: 'What do you want to do with the group?' }),
      h('p', { class: 'lead', text: 'Write it your way. We find a picture for it, and you can swap it.' }),
      h('div', { class: 'wrow' }, iconBtn(), title),
      has ? sub : null,
      h('div', { class: 'stack' },
        has ? h('button', { class: 'btn out sm ideabtn', type: 'button', 'aria-expanded': String(!!C.ideasOpen), text: C.ideasOpen ? 'Hide ideas' : 'Give me ideas', onclick: () => { C.ideasOpen = !C.ideasOpen; draw(); } }) : h('span', { class: 'micro', text: 'Or tap an idea' }),
        ideasOpen ? ideasEl() : null),
      h('p', { class: 'meta', style: { marginTop: '24px' }, text: 'Free while Say Less is new. Friends never pay, and need no app.' }),
      mine.length ? h('div', { class: 'stack shelf' }, h('span', { class: 'micro', text: 'Your plans' }), h('div', { class: 'presets' }, mine.map(m => h('a', { class: 'tile', href: `${BASE}?p=${m.id}` },
        m.obj ? h('img', { src: `${BASE}a/${m.obj}.webp`, alt: '' }) : h('span', { class: 'lt', style: { width: '64px', height: '64px', display: 'grid', placeItems: 'center', font: '900 30px/1 var(--head)', color: safeCol(m.col) }, text: (m.t || 'S').charAt(0).toUpperCase() }), m.t)))) : null);
  }

  function stepWhen() {
    const t0 = today(), m0 = new Date(t0.getFullYear(), t0.getMonth() + C.mOff, 1);
    const wrap = h('div', { class: 'months' });
    // Tap a day to add or remove just that one. Drag across to add (or clear) every day between. Max 62 days.
    const MAXD = 62;
    const span = (a, b, on, base) => { let x = pd(a < b ? a : b); const y = pd(a < b ? b : a); C.days = new Set(base); while (x <= y) { const s = iso(x); if (on) { if (C.days.size < MAXD) C.days.add(s); } else C.days.delete(s); x = add(x, 1); } };
    const tapDay = d => { if (C.days.has(d)) C.days.delete(d); else if (C.days.size < MAXD) C.days.add(d); else toast('62 days is the most'); };
    let drag = null;
    const refresh = () => { $$('.d[data-d]', wrap).forEach(b => b.classList.toggle('on', C.days.has(b.dataset.d))); const card = $('.stage .card'); const n = cardEl(cPlan()); tilt(n); card.replaceWith(n); $('.foot .btn').disabled = !C.days.size; $('.foot .cnt').textContent = C.days.size ? `${C.days.size} ${C.days.size === 1 ? 'day' : 'days'} picked` : 'Tap days, or drag across'; const cl = $('.clr'); if (cl) cl.hidden = !C.days.size; $$('.d[data-d]', wrap).forEach(b => b.setAttribute('aria-pressed', String(C.days.has(b.dataset.d)))); };
    for (let k = 0; k < 2; k++) {
      const m = new Date(m0.getFullYear(), m0.getMonth() + k, 1), g = h('div', { class: 'mgrid', role: 'group', 'aria-label': `${MON[m.getMonth()]} ${m.getFullYear()}` });
      WDX().forEach(w => g.append(h('span', { class: 'micro wd', text: w, 'data-no-tr': '' })));
      const lead = (m.getDay() + 6) % 7; for (let i = 0; i < lead; i++) g.append(h('span', { class: 'd blank' }));
      for (let d = new Date(m); d.getMonth() === m.getMonth(); d = add(d, 1)) {
        const s = iso(d), past = d < t0, far = diff(t0, d) > 180;
        g.append(h('button', { class: 'd' + (C.days.has(s) ? ' on' : ''), 'data-d': s, disabled: past || far, 'aria-pressed': String(C.days.has(s)), 'aria-label': longd(s), text: d.getDate() }));
      }
      wrap.append(h('div', { class: 'month' }, h('h3', { text: `${MON[m.getMonth()]} ${m.getFullYear()}` }), g));
    }
    const at = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.matches && el.matches('.d[data-d]:not([disabled])') ? el : null; };
    wrap.addEventListener('pointerdown', e => { const b = at(e); if (!b) return; e.preventDefault(); drag = { from: b.dataset.d, moved: false, on: !C.days.has(b.dataset.d), base: new Set(C.days) }; if (e.pointerType !== 'mouse') wrap.setPointerCapture(e.pointerId); });
    wrap.addEventListener('pointermove', e => { if (!drag) return; const b = at(e); if (!b || (b.dataset.d === drag.from && !drag.moved) || b.dataset.d === drag.last) return; drag.moved = true; drag.last = b.dataset.d; const n0 = C.days.size; span(drag.from, b.dataset.d, drag.on, drag.base); refresh(); if (C.days.size !== n0) { buzz(); popDay(b); } });
    const end = () => { if (drag && !drag.moved) { tapDay(drag.from); refresh(); buzz(); const b = $(`.d[data-d="${drag.from}"]`, wrap); if (b) popDay(b); } drag = null; };
    wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', () => { drag = null; });
    wrap.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset.d) { e.preventDefault(); tapDay(e.target.dataset.d); refresh(); } });
    const quick = (label, f) => h('button', { class: 'btn out sm', text: label, onclick: () => {
      const ds = f().filter(d => d >= t0).map(iso); C.days = new Set(); const first = ds[0] && pd(ds[0]); C.mOff = first ? (first.getFullYear() - t0.getFullYear()) * 12 + first.getMonth() - t0.getMonth() : 0; draw();
      ds.forEach((s, i) => setTimeout(() => { C.days.add(s); const b = $(`.d[data-d="${s}"]`); if (b) { b.classList.add('on', 'pop'); b.setAttribute('aria-pressed', 'true'); } if (i === ds.length - 1) refreshAll(); }, RM ? 0 : i * 45));
    } });
    const refreshAll = () => { const card = $('.stage .card'); const n = cardEl(cPlan()); tilt(n); card.replaceWith(n); $('.foot .btn').disabled = !C.days.size; $('.foot .cnt').textContent = `${C.days.size} ${C.days.size === 1 ? 'day' : 'days'} picked`; const cl = $('.clr'); if (cl) cl.hidden = !C.days.size; };
    const fri = () => { for (let i = 0; i < 7; i++) { const d = add(t0, i); if (d.getDay() === 5) return d; if (d.getDay() === 6 || d.getDay() === 0) return add(d, d.getDay() === 6 ? -1 : -2); } return t0; };
    const time = h('input', { class: 'field', type: 'time', value: C.time, 'aria-label': 'Start time', style: { maxWidth: '180px', height: '48px' }, oninput: e => { C.time = e.target.value; } });
    return h('div', {},
      h('div', { class: 'bhead' }, h('h1', { text: 'Pick the period' }), h('div', { class: 'calnav' }, h('button', { class: 'btn out sm', 'aria-label': 'Previous month', text: '<', disabled: C.mOff <= 0, onclick: () => { C.mOff--; draw(); } }), h('button', { class: 'btn out sm', 'aria-label': 'Next month', text: '>', onclick: () => { C.mOff++; draw(); } }))),
      h('p', { class: 'lead', text: 'Tap the days that could work, or drag across many. Tap a day again to take it out. Friends pick from these.' }),
      h('div', { class: 'quick' }, quick('This weekend', () => { const f = fri(); return [f, add(f, 1), add(f, 2)]; }), quick('Next 2 weeks', () => [...Array(14)].map((_, i) => add(t0, i))), quick('Next 3 weeks', () => [...Array(21)].map((_, i) => add(t0, i))),
        h('button', { class: 'link clr', text: 'Clear', hidden: !C.days.size, onclick: () => { C.days.clear(); draw(); } })),
      wrap,
      h('div', { class: 'row', style: { marginTop: '28px' } }, h('span', { class: 'grow' }, h('b', { text: 'Add a time' }), h('div', { class: 'meta', text: 'Optional. Leave it off and you decide later.' })),
        C.timeOn ? time : null, h('button', { class: 'sw', role: 'switch', 'aria-checked': String(C.timeOn), 'aria-label': 'Add a time', onclick: () => { C.timeOn = !C.timeOn; if (!C.timeOn) C.time = ''; else if (!C.time) C.time = '19:00'; draw(); } })),
      C.mOff > 0 ? h('button', { class: 'link hide-phone', style: { marginTop: '14px' }, text: 'Back to this month', onclick: () => { C.mOff = 0; draw(); } }) : null);
  }

  function stepReady() {
    const d = cDays(), by = cBy();
    const opts = h('div', { class: 'stack' });
    const drawOpts = () => { opts.replaceChildren(...C.opts.map((o, i) => h('div', { class: 'opt' }, h('input', { class: 'field', maxLength: 60, value: o, 'aria-label': 'Option ' + (i + 1), oninput: e => { C.opts[i] = e.target.value; } }), h('button', { class: 'x', 'aria-label': 'Remove option', text: '×', onclick: () => { C.opts.splice(i, 1); drawOpts(); } }))),
      C.opts.length < 8 ? h('button', { class: 'link', text: '+ Add an option', onclick: () => { C.opts.push(''); drawOpts(); $$('input', opts).pop().focus(); } }) : null); };
    if (C.optsOn) drawOpts();
    const nameIn = h('input', { class: 'field', maxLength: 40, placeholder: 'A friend\u2019s name', 'aria-label': 'Friend name', onkeydown: e => { if (e.key === 'Enter') addName(); } });
    const chips = h('div', { class: 'chips' });
    const drawChips = () => chips.replaceChildren(...C.names.map((n, i) => h('span', { class: 'chip' }, face(n), n, h('button', { 'aria-label': 'Remove ' + n, text: '×', onclick: () => { C.names.splice(i, 1); drawChips(); } }))));
    const addName = () => { const v = nameIn.value.trim(); if (v && !C.names.some(n => n.toLowerCase() === v.toLowerCase()) && C.names.length < 30) { C.names.push(v); drawChips(); } nameIn.value = ''; nameIn.focus(); };
    drawChips();
    return h('div', {}, h('h1', { text: 'Ready?' }), h('p', { class: 'lead', text: `${d.length} ${d.length === 1 ? 'day' : 'days'}, ${span(d)}${C.time ? ', from ' + C.time : ''}. Friends tap the days they are free.` }),
      h('div', { class: 'rows' },
        h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', { text: 'Answer by' }), h('div', { class: 'meta', text: by ? 'That day the leading night is picked for you.' : 'No deadline. You lock it when you are happy.' })),
          h('button', { class: 'datebtn', text: by ? longd(by) : 'No deadline', onclick: pickBy })),
        h('div', { class: 'row' }, h('span', { class: 'grow' }, h('b', { text: 'Add options to vote on' }), h('div', { class: 'meta', text: 'Like where to go. Friends pick as many as they like.' })),
          h('button', { class: 'sw', role: 'switch', 'aria-checked': String(C.optsOn), 'aria-label': 'Add options to vote on', onclick: () => { C.optsOn = !C.optsOn; if (C.optsOn && !C.opts.length) C.opts = (KINDS[cKind()] || KINDS.drinks).ideas.map(T); draw(); } })),
        C.optsOn ? h('div', { class: 'row', style: { display: 'block', padding: '16px 18px' } }, opts) : null,
        h('button', { class: 'row', style: { border: 0, width: '100%', textAlign: 'left' }, 'aria-expanded': String(C.namesOpen), onclick: () => { C.namesOpen = !C.namesOpen; draw(); } },
          h('span', { class: 'grow' }, h('b', { text: 'Add names (optional)' }), h('div', { class: 'meta', text: C.names.length ? C.names.join(', ') : 'So friends just tap their name. Anyone with the link can still join.' })), h('b', { text: C.namesOpen ? '−' : '+' })),
        C.namesOpen ? h('div', { class: 'row', style: { display: 'grid', gap: '12px', padding: '16px 18px' } }, h('div', { class: 'opt' }, nameIn, h('button', { class: 'btn sm', text: 'Add', onclick: addName })), chips) : null),
      h('div', { class: 'stack' }, h('label', { class: 'micro', for: 'host', text: 'Your name (shown to friends)' }),
        h('input', { class: 'field', id: 'host', maxLength: 40, value: C.host, placeholder: 'Optional', autocomplete: 'given-name', oninput: e => { C.host = e.target.value; } })));
  }
  function pickBy() {
    const d = cDays(); const first = pd(d[0]); const list = [];
    for (let x = add(first, -1); x >= today() && list.length < 28; x = add(x, -1)) list.push(iso(x));
    const s = sheet('Answer by', h('p', { class: 'meta', text: 'Always before the first day. That day the leading night is picked for you.' }),
      h('div', { class: 'chips' }, list.map(v => h('button', { class: 'datebtn', text: short(v), onclick: () => { C.by = v; s.close(); draw(); } }))),
      h('button', { class: 'btn out', text: 'No deadline', onclick: () => { C.by = null; s.close(); draw(); } }));
    if (!list.length) toast('The first day is too soon for a deadline.');
  }
  function pickLook() {
    const file = h('input', { type: 'file', accept: 'image/*', class: 'vh', 'aria-label': 'Upload a photo', onchange: async e => { const f = e.target.files[0]; if (!f) return; try { C.photo = await shrink(f); C.kind = null; s.close(); draw(); } catch (er) { toast('That photo did not work. Try another.'); } } });
    const s = sheet('Pick a picture',
      h('div', { class: 'looks' }, Object.entries(KINDS).map(([k, v]) => h('button', { class: 'tile' + (cKind() === k ? ' on' : ''), onclick: () => { C.kind = k; C.kindManual = true; C.photo = null; C.color = null; s.close(); draw(); } }, h('img', { src: `${BASE}a/${v.obj}.webp`, alt: '' }), v.label)),
        h('button', { class: 'tile' + (cKind() === 'letters' ? ' on' : ''), onclick: () => { C.kind = 'letters'; C.kindManual = true; C.photo = null; s.close(); draw(); } }, h('span', { class: 'lt', text: 'Aa' }), 'Letters'),
        h('button', { class: 'tile' + (cKind() === 'photo' ? ' on' : ''), onclick: () => file.click() }, h('span', { class: 'lt', text: '+' }), 'Your photo')), file,
      h('p', { class: 'meta', text: 'Photos are made small and stored with the plan, so anyone with the link sees them.' }));
    $$('.looks .tile', s).forEach(b => b.addEventListener('click', () => buzz(), { capture: true }));
  }
  const foot = () => {
    const nxt = C.step < 2;
    const btn = h('button', { class: 'btn', text: nxt ? 'Next' : 'Make the link', disabled: (C.step === 0 && !C.title.trim()) || (C.step === 1 && !C.days.size) || C.busy, onclick: () => nxt ? (C.step++, history.pushState({ step: C.step }, '', location.pathname + location.search + '#s' + C.step), draw(), scrollTo(0, 0)) : make(btn) });
    return h('div', { class: 'foot' }, C.step ? h('button', { class: 'link', text: 'Back', onclick: () => { if (history.state && history.state.step != null) history.back(); else { C.step--; draw(); } } }) : null,
      h('span', { class: 'meta cnt' + (C.step === 1 ? '' : ' hide-phone'), text: C.step === 1 ? (C.days.size ? `${C.days.size} ${C.days.size === 1 ? 'day' : 'days'} picked` : 'Tap days, or drag across') : 'Friends never pay.' }), h('span', { class: 'sp' }), btn);
  };
  async function make(btn) {
    C.busy = true; btn.disabled = true; btn.textContent = 'Making it...';
    const body = { title: C.title.trim(), subtitle: C.subtitle.trim(), days: cDays(), start_time: C.time || '', answer_by: cBy() || '', options: C.optsOn ? C.opts.map(s => s.trim()).filter(Boolean) : [], names: C.names, host_name: C.host.trim(), look: { kind: cKind(), color: cCol(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, ...(C.photo ? { photo: C.photo } : {}) } };
    try {
      // Until the server knows the new pictures, fall back to the nearest old one instead of failing.
      const OLD = { music: 'drinks', grill: 'dinner', padel: 'run', camp: 'cabin', outside: 'cabin' };
      const r = await rpc('sl_create', { p: body }).catch(e => { if (/bad look/.test(e.message) && OLD[body.look.kind]) { body.look.kind = OLD[body.look.kind]; return rpc('sl_create', { p: body }); } throw e; });
      store.set('sl.h.' + r.id, r.host_key);
      const mine = store.get('sl.mine') || []; mine.unshift({ id: r.id, t: body.title, at: Date.now(), obj: KINDS[body.look.kind] ? KINDS[body.look.kind].obj : null, col: body.look.color }); store.set('sl.mine', mine.slice(0, 30));
      const link = shareLink(r.id); const copied = await copy(link);
      const card = $('.stage .card'); const tk = cardEl(cPlan(), { stub: copied ? 'Link copied' : 'Link ready' }); card.replaceWith(tk); tk.classList.add('ticket'); confetti(tk);
      setTimeout(() => { Object.assign(C, { step: 0, title: '', subtitle: '', kind: null, color: null, photo: null, preset: null, kindManual: false, ideasOpen: false, days: new Set(), time: '', timeOn: false, by: undefined, optsOn: false, opts: [], namesOpen: false, names: [], busy: false }); go(`?p=${r.id}&v=share`); }, RM ? 300 : 1500);
    } catch (e) { C.busy = false; btn.disabled = false; btn.textContent = 'Make the link'; toast(e.message); }
  }
  window.CREATE_STEP = n => { C.step = Math.max(0, Math.min(n, C.title.trim() ? (C.days.size ? 2 : 1) : 0)); draw(); scrollTo(0, 0); };
  draw(); return root;
}
function shrink(file) {
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => { const s = Math.min(1, 760 / Math.max(im.width, im.height)), c = h('canvas', { width: Math.round(im.width * s), height: Math.round(im.height * s) }); c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u);
      let q = .8, d = c.toDataURL('image/jpeg', q); while (d.length > 360000 && q > .3) { q -= .1; d = c.toDataURL('image/jpeg', q); } d.length > 390000 ? no() : ok(d); };
    im.onerror = () => { URL.revokeObjectURL(u); no(); }; im.src = u;
  });
}
const friendLink = id => `${location.origin}${BASE}?p=${id}`;

/* ================================================================
   PLAN PAGES: share, friend answer, waiting room, locked
   ================================================================ */
let P = null, POLL = null, VIEW = '', WATCH = { lead: null, ids: null };
const hostKey = id => store.get('sl.h.' + id);
const PEND = {};
const editLink = (id, a) => `${friendLink(id)}#a=${a.answer}.${a.key}`;
const myAns = id => store.get('sl.a.' + id);
function stats(p) {
  const A = p.answers || [];
  const t0s = iso(today()); const rows = p.days.filter(d => d >= t0s || p.days.every(x => x < t0s)).map(d => { const y = A.filter(a => a.days[d] === 'yes'), m = A.filter(a => a.days[d] === 'maybe'); return { d, y, m, s: y.length * 2 + m.length }; });
  rows.sort((a, b) => b.s - a.s || b.y.length - a.y.length || (a.d < b.d ? -1 : 1));
  const answered = A.length, low = new Set(A.map(a => a.name.trim().toLowerCase()));
  const pending = (p.names || []).filter(n => !low.has(n.trim().toLowerCase()));
  return { rows, answered, pending, lead: rows[0] && rows[0].s > 0 ? rows[0].d : null };
}
function gold(st, r, i) {
  if (!r.s) return false;
  if (i !== 0) return false;
  if (st.answered >= 2 && r.y.length === st.answered) return true;
  if (i === 0 && st.pending.length && st.rows[1] && r.s - st.rows[1].s > st.pending.length * 2) return true;
  return false;
}

async function loadPlan(id) {
  const p = await rpc('sl_get', { p_id: id });
  if (!p) throw new Error('nf');
  if (p.look && p.look.photo === true) {
    if (PHOTOS[p.id]) p.look = { ...p.look, photo: PHOTOS[p.id] };
    else {
      p.look = { ...p.look, kind: 'letters', photo: undefined, photoLater: true };
      if (!(p.id in PHOTOS)) { PHOTOS[p.id] = null; rpcGet('sl_photo', { p_id: p.id }, 'force-cache').then(u => { if (!u) return; PHOTOS[p.id] = u; if (P && P.id === p.id) { P.look = { ...P.look, kind: 'photo', photo: u, photoLater: false }; $$('.card').forEach(c => { const n = cardEl(P); if (c.classList.contains('tilt')) tilt(n); c.replaceWith(n); }); } }).catch(() => {}); }
    }
  }
  p.answers = (p.answers || []).map(a => ({ ...a, days: a.days || {}, picks: Array.isArray(a.picks) ? a.picks : [] }));
  return p;
}
async function renderPlan(id, view) {
  const app = $('#app');
  if (!P || P.id !== id) {
    app.replaceChildren(bar(false), h('div', { class: 'center' }, h('p', { class: 'meta', text: 'Loading the plan...' })));
    try { const [p, c] = await Promise.all([loadPlan(id), loadCrew(id)]); P = p; CREW = c; } catch (e) {
      app.replaceChildren(bar(false), h('div', { class: 'center' }, h('div', { class: 'stack' }, h('h1', { text: e.message === 'nf' ? 'This plan is gone' : 'Could not load the plan' }), h('p', { class: 'lead', text: e.message === 'nf' ? 'The link may be mistyped.' : e.message }), appButton())));
      return;
    }
  }
  setPlanColor(lookOf(P).col); buildFaces(P);
  const host = !!hostKey(id), mine = myAns(id);
  if (!view) view = P.locked_day ? 'locked' : host || mine ? 'wait' : 'answer';
  if (P.locked_day && view !== 'share') view = 'locked';
  VIEW = view;
  const el = view === 'share' ? viewShare(host) : view === 'answer' ? viewAnswer() : view === 'locked' ? viewLocked(host) : viewWait(host);
  document.body.classList.add('guest'); app.replaceChildren(el); scrollTo(0, 0);
  titleCount();
  startPoll(id);
}
function titleCount() { if (!P) return; const n = P.answers.length; document.title = (n ? `(${n}) ` : '') + P.title + ' · Say Less'; favicon(n || null); }
function startPoll(id) {
  clearInterval(POLL);
  let ver = null, quiet = 0, tick = 0;
  rpcGet('sl_version', { p_id: id }).then(v => { if (ver === null) ver = v; }).catch(() => {});
  POLL = setInterval(async () => {
    tick++;
    if (document.hidden && (VIEW !== 'wait' || tick % 6)) return; // hidden tabs check every 30 s
    if (quiet > 120 && tick % 6) return;                            // nothing for 10 min: slow to 30 s
    if (!P || P.id !== id) return clearInterval(POLL);
    try {
      const v = await rpcGet('sl_version', { p_id: id });            // a few bytes instead of the whole plan
      if (ver === null) { ver = v; return; }
      if (v === ver) { quiet++; return; }
      ver = v; quiet = 0;
      const np = await loadPlan(id), sig = x => JSON.stringify([x.locked_day, x.answers.map(a => [a.id, a.updated_at])]);
      if (sig(np) === sig(P)) return;
      const old = P; P = np; buildFaces(P); titleCount();
      if (np.locked_day && !old.locked_day) { if (VIEW !== 'answer') renderPlan(id); else toast('The host just locked the date.'); return; }
      if (!np.locked_day && old.locked_day) { renderPlan(id); return; }
      if (VIEW === 'wait') updateWait(old);
      else if (VIEW === 'share') { const n = np.answers.length - old.answers.length; if (n > 0) toast(`${np.answers[np.answers.length - 1].name} just answered.`); }
    } catch (e) {}
  }, 5000);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && P && VIEW === 'wait') titleCount(); });

/* ---------- share ---------- */
function viewShare(host) {
  const link = shareLink(P.id), hk = hostKey(P.id);
  const invite = `${P.title}${P.subtitle ? ': ' + P.subtitle : ''}\nWhich of these work? ${span(P.days)}. Tap your name and answer, takes ten seconds:\n${link}`;
  const c1 = h('button', { class: 'btn', text: 'Copy link', onclick: e => copy(link, e.currentTarget) });
  const hostLink = hk ? `${link}#h=${hk}` : '';
  return h('div', {}, bar(false, h('button', { class: 'link', text: 'Waiting room', onclick: () => go(`?p=${P.id}`) })),
    h('main', { class: 'cols' },
      h('aside', { class: 'side' }, (() => { const c = cardEl(P); tilt(c); return c; })(), h('p', { class: 'meta', text: 'This is what your friends see first.' })),
      h('section', { class: 'main' },
        h('div', {}, h('h1', { text: 'Send it.' }), h('p', { class: 'lead', text: 'iPhone, Android or computer. Friends open it and tap. No app, no account.' })),
        h('div', { class: 'linkbox' }, h('code', { text: link.replace(/^https?:\/\//, '') }), c1),
        h('div', { class: 'three' },
          h('button', { class: 'btn out', text: 'Copy invite text', onclick: e => copy(invite, e.currentTarget) }),
          h('a', { class: 'btn out', href: `mailto:?subject=${encodeURIComponent(P.title)}&body=${encodeURIComponent(T(invite))}`, text: 'Email' }),
          navigator.share ? h('button', { class: 'btn out', text: 'Share', onclick: () => navigator.share({ title: P.title, text: invite.split('\n').slice(0, 2).join(' '), url: link }).catch(() => {}) }) : h('button', { class: 'btn out', text: 'Show QR', onclick: () => qrSheet(link) })),
        hk && host ? h('div', { class: 'hostbox' }, h('h3', { text: 'Your host link' }), h('p', { class: 'meta', text: 'Keep this one to yourself. It is how you lock the night from another phone or computer. This browser remembers it already.' }),
          h('div', { class: 'opt' }, h('button', { class: 'btn ink sm', text: 'Copy host link', onclick: e => copy(hostLink, e.currentTarget) }))) : null,
        h('div', {}, h('button', { class: 'btn out', text: 'Open the waiting room', onclick: () => go(`?p=${P.id}`) })))));
}
function qrSheet(text) {
  const c = qrCanvas(text);
  sheet('Scan with a phone', c ? h('div', { class: 'qr' }, c, h('p', { class: 'meta', text: 'Point a phone camera at it.' })) : h('p', { class: 'meta', text: 'The link is too long for a QR code.' }));
}

/* ---------- friend answer ---------- */
function viewAnswer() {
  let mine = myAns(P.id);
  const pe = !mine && PEND[P.id]; if (pe) { delete PEND[P.id]; const a = P.answers.find(x => x.id === pe.answer);
    if (!a) toast('That edit link does not match an answer on this plan.');
    else { const sh = sheet(`Continue as ${a.name}?`, h('p', { class: 'meta', text: `This edit link changes ${a.name}'s answer. Only continue if that is you.` }),
      h('button', { class: 'btn wide', text: `Yes, I'm ${a.name}`, onclick: () => { store.set('sl.a.' + P.id, { answer: a.id, key: pe.key, name: a.name }); sh.close(); renderPlan(P.id, 'answer'); } }),
      h('button', { class: 'btn out wide', text: 'No', onclick: () => sh.close() })); } }
  // Open the link = the event, straight away (30/11). The name is asked after the first tap, and a known name is never asked again.
  const A = { name: mine ? mine.name : null, votes: {}, picks: [] };
  if (mine) { const a = P.answers.find(x => x.id === mine.answer); if (a) { A.votes = { ...a.days }; A.picks = a.picks.slice(); A.name = a.name; } }
  const me0 = store.get('sl.me');
  if (!A.name && me0 && !P.answers.some(a => a.name.trim().toLowerCase() === String(me0).trim().toLowerCase())) A.name = String(me0);
  const host = (P.host_name || '').trim();
  const inFaces = P.answers.slice(0, 7).map(a => face(a.name));
  const stage = stageEl({ kicker: host ? `From ${host}` : null, title: (P.title || 'Untitled').trim(), sub: P.subtitle,
    foot: h('div', { class: 'gin' }, inFaces.length ? h('div', { class: 'faces' }, inFaces) : null,
      h('span', { text: P.answers.length ? `${P.answers.length} answered so far` : 'Be the first to answer' }),
      P.answer_by ? h('span', { class: 'gby', text: `Answer by ${longd(P.answer_by)}` }) : null) });
  const idbar = h('div', { class: 'idbar' });
  const body = h('div', { class: 'gbody' });
  const root = h('div', { class: 'gpage' }, bar(true, mine || hostKey(P.id) ? h('button', { class: 'link', text: 'See the board', onclick: () => go(`?p=${P.id}&v=wait`) }) : null), stage, body);
  const drawId = () => {
    idbar.hidden = !A.name; if (!A.name) return;
    idbar.replaceChildren(face(A.name), h('span', { class: 'grow' }, mine ? 'Welcome back, ' : 'Answering as ', h('b', { text: A.name })),
      h('button', { class: 'link', text: mine ? `Not ${A.name}? Switch` : 'Change', onclick: () => { if (!mine) return askName(true);
        const s = sheet('Switch name?', h('p', { class: 'meta', text: `You can only change ${A.name}'s answer from this browser or ${A.name}'s edit link. Copy it first if it is yours.` }),
          h('button', { class: 'btn out wide', text: 'Copy the edit link', onclick: e => copy(editLink(P.id, mine), e.currentTarget) }),
          h('button', { class: 'btn wide', text: 'Switch name', onclick: () => { s.close(); try { localStorage.removeItem('sl.a.' + P.id); localStorage.removeItem('sl.me'); } catch (e) {} renderPlan(P.id, 'answer'); } })); } }));
  };
  let asked = false;
  const askName = async force => { if (asked && !force) return false; asked = true; const ok = await nameSheet(A.name, n => { A.name = n; drawId(); }); return ok; };

  // the day tiles: tap once = free, twice = if I have to, a third time = off; drag to paint many
  const inPlan = new Set(P.days), t0 = today();
  const othersYes = d => P.answers.filter(a => a.days[d] === 'yes' && (!mine || a.id !== mine.answer));
  const first = pd(P.days[0]), last = pd(P.days[P.days.length - 1]);
  const wrap = h('div', { class: 'months ans' });
  for (let m = new Date(first.getFullYear(), first.getMonth(), 1); m <= last; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const g = h('div', { class: 'mgrid', role: 'group', 'aria-label': `${MON[m.getMonth()]} ${m.getFullYear()}` });
    WDX().forEach(w => g.append(h('span', { class: 'micro wd', text: w, 'data-no-tr': '' })));
    // only the weeks that hold a day of the span, like the old wall calendar
    const lead = (m.getDay() + 6) % 7, mdays = [];
    for (let i = 0; i < lead; i++) mdays.push(null);
    for (let d = new Date(m); d.getMonth() === m.getMonth(); d = add(d, 1)) mdays.push(new Date(d));
    const weeks = []; for (let i = 0; i < mdays.length; i += 7) weeks.push(mdays.slice(i, i + 7));
    for (const wk of weeks) {
      if (!wk.some(d => d && inPlan.has(iso(d)))) continue;
      for (const d of wk) { if (!d) { g.append(h('span', { class: 'd blank' })); continue; }
        const s = iso(d), ok = inPlan.has(s) && d >= add(t0, -1), ys = ok ? othersYes(s) : [], n = ys.length;
        g.append(h('button', { class: 'd', 'data-d': ok ? s : null, disabled: !ok, 'aria-label': longd(s) + (n ? `, ${n} others can` : ''), title: n ? ys.map(a => a.name).join(', ') + ' can' : null },
          h('span', { class: 'dn', text: String(d.getDate()) }), n ? h('span', { class: 'fr' }, ys.slice(0, 3).map(a => face(a.name)), n > 3 ? h('b', { text: '+' + (n - 3) }) : null) : null));
      }
    }
    if (!g.querySelector('.d:not(.blank)')) continue;
    wrap.append(h('div', { class: 'month' }, h('h3', { text: `${MON[m.getMonth()]} ${m.getFullYear()}` }), g));
  }
  const cells = () => $$('.d[data-d]', wrap);
  const paintCell = b => { const v = A.votes[b.dataset.d]; b.classList.toggle('on', v === 'yes'); b.classList.toggle('mb', v === 'maybe'); b.setAttribute('aria-pressed', v === 'yes' ? 'true' : v === 'maybe' ? 'mixed' : 'false'); };
  const setV = (d, v) => { if (v) A.votes[d] = v; else A.votes[d] = undefined; const b = $(`.d[data-d="${d}"]`, wrap); if (b) paintCell(b); upd(); };
  const cycle = d => { const v = A.votes[d]; setV(d, v === 'yes' ? 'maybe' : v === 'maybe' ? null : 'yes'); };
  const afterTap = () => { if (!A.name) askName(); };
  let start = null, mode = null, moved = false;
  const at = e => { const el = document.elementFromPoint(e.clientX, e.clientY); return el && el.closest ? el.closest('.d[data-d]') : null; };
  wrap.addEventListener('pointerdown', e => { const b = at(e); if (!b) return; e.preventDefault(); start = b; moved = false; mode = A.votes[b.dataset.d] ? null : 'yes'; b.classList.add('down'); if (e.pointerType !== 'mouse') wrap.setPointerCapture(e.pointerId); });
  wrap.addEventListener('pointermove', e => { if (!start) return; const b = at(e); if (!b || (b === start && !moved)) return; if (!moved) { moved = true; start.classList.remove('down'); setV(start.dataset.d, mode); } if ((A.votes[b.dataset.d] || null) !== mode) { setV(b.dataset.d, mode); buzz(); popDay(b); } });
  const end = () => { if (start) start.classList.remove('down'); if (start && !moved) { cycle(start.dataset.d); buzz(); popDay(start); start.focus({ preventScroll: true }); } const was = start; start = null; if (was) setTimeout(afterTap, 220); };
  wrap.addEventListener('pointerup', end); wrap.addEventListener('pointercancel', () => { if (start) start.classList.remove('down'); start = null; });
  wrap.addEventListener('click', e => { const b = e.target.closest && e.target.closest('.d[data-d]'); if (b && e.detail === 0) { cycle(b.dataset.d); afterTap(); } }); // keyboard Enter/Space
  const cnt = h('span', { class: 'cnt tab' });
  const save = h('button', { class: 'btn', text: mine ? 'Save changes' : 'Save my answer', onclick: () => send() });
  const upd = () => { const y = P.days.filter(d => A.votes[d] === 'yes').length, m = P.days.filter(d => A.votes[d] === 'maybe').length; cnt.textContent = y || m ? `${y} free${m ? `, ${m} if I have to` : ''}` : 'Tap the days you are free'; };
  // the app's time vote (1/12): every option is a clock time, so ask about the time
  const timeVote = P.options && P.options.length >= 2 && P.options.every(o => /^\d{1,2}[:.]\d{2}$/.test(o));
  const picks = P.options && P.options.length ? h('section', { class: 'gcard' }, h('h2', { text: timeVote ? 'Which times work for you?' : 'What should we do?' }), h('p', { class: 'lead sm', text: timeVote ? 'Pick every time that works.' : 'Pick as many as you like.' }),
    h('div', { class: 'picks' }, P.options.map((o, i) => h('button', { class: 'tile' + (A.picks.includes(i) ? ' on' : ''), 'aria-pressed': String(A.picks.includes(i)), text: o, onclick: e => { const k = A.picks.indexOf(i); if (k < 0) A.picks.push(i); else A.picks.splice(k, 1); e.currentTarget.classList.toggle('on', k < 0); e.currentTarget.setAttribute('aria-pressed', String(k < 0)); buzz(); } })))) : null;
  const rule = h('div', { class: 'taprule' }, h('span', {}, h('i', { class: 'd on' }), h('small', { text: 'Once: free' })), h('span', {}, h('i', { class: 'd mb' }), h('small', { text: 'Twice: if I have to' })), h('span', {}, h('i', { class: 'd' }), h('small', { text: 'Three times: off' })));
  const ask = h('section', { class: 'gcard ask' },
    h('h2', { text: 'When are you free?' }),
    h('p', { class: 'lead sm', text: `${host || 'The host'} picked ${P.days.length} ${P.days.length === 1 ? 'day' : 'days'}. Tap the ones you can.` }),
    rule, wrap, h('p', { class: 'meta hide-phone', text: 'Keys: arrows to move, Y free, M maybe, N clear.' }), tzNote());
  const foot = h('div', { class: 'foot gfoot' }, h('span', { class: 'grow' }, cnt, h('button', { class: 'link', text: "Can't make any", onclick: () => { const prev = { ...A.votes }, had = P.days.some(d => prev[d]); P.days.forEach(d => { A.votes[d] = undefined; }); cells().forEach(paintCell); upd();
      if (!had) return send(true);
      toast('All days cleared.', { label: 'Undo', run: () => { Object.assign(A.votes, prev); cells().forEach(paintCell); upd(); } }); setTimeout(() => { if (!P.days.some(d => A.votes[d])) send(true); }, 6000); } })), save);
  body.append(...[idbar, ask, picks, foot].filter(Boolean));
  drawId(); cells().forEach(paintCell); upd();
  // keyboard: move by day or week across the plan's days
  const near = (d, step) => { let x = pd(d); for (let i = 0; i < 70; i++) { x = add(x, step); if (x > last || x < first) return null; const b = $(`.d[data-d="${iso(x)}"]`, wrap); if (b) return b; } return null; };
  wrap.addEventListener('keydown', e => {
    const b = e.target.closest && e.target.closest('.d[data-d]'); if (!b) return;
    const k = e.key.toLowerCase(), mv = { arrowright: 1, arrowleft: -1, arrowdown: 7, arrowup: -7 }[k];
    if (mv) { e.preventDefault(); const nb = near(b.dataset.d, mv) || (Math.abs(mv) === 7 ? near(b.dataset.d, Math.sign(mv)) : null); if (nb) nb.focus(); }
    else if (k === 'y' || k === 'm' || k === 'n' || k === 'backspace' || k === 'delete') { e.preventDefault(); setV(b.dataset.d, { y: 'yes', m: 'maybe' }[k] || null); afterTap(); }
  });
  body.onkeydown = e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); send(); } };
  async function send(none) {
    if (!none && !P.days.some(d => A.votes[d])) { toast("Tap the days you're free, or press Can't make any."); return; }
    if (!A.name && !(await askName(true))) return;
    const out = {}; P.days.forEach(d => { out[d] = A.votes[d] || 'no'; });
    save.disabled = true; save.textContent = 'Saving...';
    try {
      const r = await rpc('sl_answer', { p_id: P.id, p_name: A.name, p_days: out, p_picks: A.picks, p_answer: mine ? mine.answer : null, p_key: mine ? mine.key : null });
      store.set('sl.a.' + P.id, { answer: r.answer, key: r.key, name: A.name }); store.set('sl.me', A.name);
      P = await loadPlan(P.id); JUST = true; go(`?p=${P.id}&v=wait`, true);
    } catch (e) { save.disabled = false; save.textContent = 'Try again'; toast(e.message === 'plan is locked' ? 'The host just locked the date.' : e.message); }
  }
  return root;
}

/* ---------- waiting room ---------- */
function snapKey() { return 'sl.s.' + P.id; }
function sinceLine(st) {
  const snap = store.get(snapKey()); if (!snap) return null;
  const me = myAns(P.id);
  const fresh = P.answers.filter(a => (!me || a.id !== me.answer) && (!snap.ids[a.id] || snap.ids[a.id] !== a.updated_at)).map(a => a.name);
  const parts = [];
  if (fresh.length) parts.push(`${listNames(fresh)} ${fresh.length === 1 ? 'answered' : 'answered'}.`);
  if (st.lead && snap.lead !== st.lead) parts.push(`${short(st.lead)} took the lead.`);
  return parts.length ? 'Since you left: ' + parts.join(' ') : 'Nothing new since you last looked.';
}
const listNames = a => a.length <= 2 ? a.join(' and ') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`;
function saveSnap(st) { store.set(snapKey(), { ids: Object.fromEntries(P.answers.map(a => [a.id, a.updated_at])), lead: st.lead }); }
let BOARD_MODE = 'rank', SHOW_ALL = false, JUST = false;
const yourTurn = () => h('a', { class: 'row turn', href: BASE, style: { textDecoration: 'none', color: 'inherit' } }, h('img', { src: `${BASE}a/${KINDS[Object.keys(KINDS)[Math.floor(Math.random() * 6)]].obj}.webp`, alt: '', style: { width: '56px', height: '56px', objectFit: 'contain' } }), h('span', { class: 'grow' }, h('b', { text: 'Your turn next.' }), h('div', { class: 'meta', text: 'Plan a hangout in 20 seconds. Free, no account.' })), h('b', { text: '->' }));
function tzNote() { const tz = P && P.look && P.look.tz, me = Intl.DateTimeFormat().resolvedOptions().timeZone; if (!tz || tz === me || !/^[A-Za-z_]+\/[A-Za-z_\/-]+$/.test(tz)) return null; return h('p', { class: 'meta', text: `All days are in ${tz.split('/').pop().replace(/_/g, ' ')} time.` }); }
function viewWait(host) {
  const st = stats(P), me = myAns(P.id);
  const since = sinceLine(st); saveSnap(st);
  WATCH = { lead: st.lead, ids: new Set(P.answers.map(a => a.id)) };
  const headline = st.pending.length ? `${cap(word(st.answered))} in, ${word(st.pending.length)} to go` : st.answered ? `${cap(word(st.answered))} answered` : 'Waiting for answers';
  const dl = P.answer_by ? `They have until ${longd(P.answer_by)}. Then the leader is picked.` : host ? 'No deadline. You lock it when you are happy.' : 'The host locks it when everyone is in.';
  const roster = h('div', { class: 'roster', id: 'roster' });
  const drawRoster = () => roster.replaceChildren(...P.answers.map(a => h('button', { class: 'person', 'data-n': a.name, onmouseenter: () => hl(a.name), onmouseleave: () => hl(null), onfocus: () => hl(a.name), onblur: () => hl(null) }, face(a.name), a.name)),
    ...stats(P).pending.map(n => h('button', { class: 'person', 'data-n': n, 'aria-label': `${n} has not answered. Poke them`, onclick: () => poke(n) }, h('span', { class: 'qface', text: '?' }), n)));
  drawRoster();
  const nudgeText = () => { const s = stats(P); return `${s.pending.length ? listNames(s.pending) + ', ' : ''}${P.title}: which days work? Tap your name, takes ten seconds. ${shareLink(P.id)}`; };
  const controls = host ? h('div', { class: 'stack' }, h('button', { class: 'btn wide', text: 'Nudge everyone', onclick: async e => { const b = e.currentTarget; if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text: nudgeText() }); return; } catch (er) { if (er.name === 'AbortError') return; } } copy(nudgeText(), b, 'Copied, paste it in the chat'); } }),
    h('button', { class: 'btn out wide', text: 'Copy link', onclick: e => copy(shareLink(P.id), e.currentTarget) }),
    h('div', { class: 'opt' }, h('button', { class: 'link', text: 'Share page', onclick: () => go(`?p=${P.id}&v=share`) }), h('span', { class: 'sp', style: { flex: 1 } }), h('button', { class: 'link', text: me ? 'Change my answer' : 'Add my own answer', onclick: () => go(`?p=${P.id}&v=answer`) })))
    : h('div', { class: 'stack' }, h('button', { class: 'btn wide', text: me ? 'Change my answer' : 'Answer', onclick: () => go(`?p=${P.id}&v=answer`) }), h('button', { class: 'btn out wide', text: 'Copy link for the group', onclick: e => copy(shareLink(P.id), e.currentTarget) }));
  const saved = JUST && !host; JUST = false;
  const main = h('section', { class: 'main' },
    saved ? h('div', { class: 'stack' }, h('div', { class: 'since' }, h('h3', { text: st.pending.length ? `You're in. Waiting on ${word(st.pending.length)} more.` : "You're in." }), h('p', { class: 'meta', text: 'Change your answer any time from this link. On another phone or computer, use your edit link.' }),
      me ? h('button', { class: 'btn out sm', text: 'Copy my edit link', onclick: e => copy(editLink(P.id, me), e.currentTarget) }) : null), h('div', { class: 'gcard' }, calBlock(false)), yourTurn(),
      h('div', { class: 'gcard getapp-card' }, h('h3', { text: 'Your turn to plan one?' }), h('p', { class: 'meta', text: 'Make the next plan in the Say Less app. Your friends answer like you just did.' }), appButton('sm'))) : null,
    h('div', { class: 'bhead' }, h('h2', { text: 'Leading' }), h('span', { class: 'live', id: 'live', text: `Live, ${st.answered} answered` }), h('span', { class: 'sp' }),
      h('div', { class: 'tabs', role: 'tablist' }, [['rank', 'Ranked'], ['grid', 'Full grid']].map(([k, t]) => h('button', { class: BOARD_MODE === k ? 'on' : '', role: 'tab', 'aria-selected': String(BOARD_MODE === k), text: t, onclick: () => { BOARD_MODE = k; renderPlan(P.id, 'wait'); } })))),
    since || (me && !host && !saved) ? h('div', { class: 'since', id: 'since', text: [me && !host && !saved ? `Welcome back, ${me.name}.` : '', since || ''].join(' ').trim() }) : null,
    h('div', { id: 'boardwrap' }, BOARD_MODE === 'grid' ? gridTable() : boardEl(st, host)),
    P.options && P.options.length ? h('div', { class: 'stack', id: 'optres' }, optResults()) : null);
  const stage = stageEl({ kicker: P.title, title: headline, sub: dl, nomark: true }); $('.gtitle', stage).id = 'headline';
  return h('div', { class: 'gpage wait' }, bar(true, host ? h('span', { class: 'micro', text: 'You are the host' }) : null), stage,
    h('main', { class: 'cols' }, h('aside', { class: 'side' }, h('div', { class: 'box' }, h('span', { class: 'micro', text: 'Who is in' }), roster, controls)), main));
}
function boardEl(st, host) {
  if (!st.answered) return h('div', { class: 'empty' }, h('h3', { text: 'No answers yet' }), h('p', { class: 'meta', text: 'Send the link to the group. The nights line up here as people answer.' }));
  const prev = WATCH.prevRank || {};
  const rows = (SHOW_ALL ? st.rows : st.rows.filter(r => r.s > 0).slice(0, 4));
  const b = h('div', { class: 'board', id: 'board' }, rows.map((r, i) => {
    const was = prev[r.d], arrow = was == null || was === i ? null : was > i ? h('i', { class: 'up', 'aria-label': 'moved up', text: '▲' }) : h('i', { class: 'dn', 'aria-label': 'moved down', text: '▼' });
    const yW = st.answered ? r.y.length / st.answered * 100 : 0, mW = st.answered ? r.m.length / st.answered * 100 : 0;
    return h('div', { class: 'lrow' + (i === 0 ? ' first' : '') + (gold(st, r, i) ? ' gold' : ''), 'data-d': r.d, onclick: host ? e => { if (matchMedia('(max-width: 767px)').matches && !e.target.closest('button')) lockAsk(r.d); } : null, 'data-yes': r.y.map(a => a.name).join('\n'), onmouseenter: () => hlRow(r), onmouseleave: () => hl(null) },
      h('span', { class: 'rk tab' }, String(i + 1), arrow),
      h('span', { class: 'dt' }, h('b', { class: 'tab', text: short(r.d).split(' ').slice(0, 2).join(' ') }), h('span', { class: 'meta', text: MON[pd(r.d).getMonth()] })),
      h('div', { class: 'bars' }, h('div', { class: 'track' }, h('span', { class: 'y', style: { width: yW + '%' } }), h('span', { class: 'm', style: { width: mW + '%' } })), h('div', { class: 'faces' }, r.y.slice(0, 8).map(a => face(a.name)))),
      h('div', { class: 'tally' }, h('b', { class: 'tab', text: `${r.y.length} free${r.m.length ? `, ${r.m.length} maybe` : ''}` }),
        host ? h('button', { class: 'btn sm lockbtn', text: 'Lock this day', onclick: () => lockAsk(r.d) }) : null), host ? h('button', { class: 'btn out sm lockrow', text: `Lock ${short(r.d).split(' ').slice(0, 2).join(' ')}`, onclick: () => lockAsk(r.d) }) : null);
  }));
  WATCH.prevRank = Object.fromEntries(st.rows.map((r, i) => [r.d, i]));
  const more = st.rows.length > 4 ? h('button', { class: 'link', text: SHOW_ALL ? 'Show the top 4' : `Show all ${st.rows.length} days`, onclick: () => { SHOW_ALL = !SHOW_ALL; renderPlan(P.id, 'wait'); } }) : null;
  return h('div', { class: 'stack' }, b, more);
}
function gridTable() {
  if (!P.answers.length) return h('div', { class: 'empty' }, h('p', { class: 'meta', text: 'No answers yet.' }));
  const lab = { yes: DA ? 'J' : 'Y', maybe: '?', no: '-' };
  return h('div', { class: 'grid-table' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}), P.days.map(d => h('th', { scope: 'col', class: 'tab', text: short(d).split(' ').slice(0, 2).join(' ') })))),
    h('tbody', {}, P.answers.map(a => h('tr', {}, h('th', { scope: 'row', class: 'nm' }, face(a.name), a.name), P.days.map(d => { const v = a.days[d] || 'none'; return h('td', { class: v, 'aria-label': `${a.name}, ${short(d)}: ${v === 'none' ? 'no answer' : v}`, text: lab[v] || '' }); }))))));
}
function optResults() {
  const n = P.answers.length, c = P.options.map((o, i) => ({ o, k: P.answers.filter(a => a.picks.includes(i)).length })).sort((a, b) => b.k - a.k);
  return [h('h2', { text: 'What to do' }), h('div', { class: 'optres' }, c.map((x, i) => h('div', { class: 'row' + (i === 0 && x.k ? ' first' : '') }, h('b', { class: 'grow', text: x.o }), h('span', { class: 'meta tab', text: `${x.k} of ${n} picked it` }))))];
}
function hl(name) {
  $$('.person').forEach(p => p.classList.toggle('dim', !!name && p.dataset.n !== name));
  $$('.lrow').forEach(r => { const on = name && r.dataset.yes.split('\n').includes(name); r.classList.toggle('hl', !!on); r.classList.toggle('dim', !!name && !on); });
}
function hlRow(r) { const yes = new Set(r.y.map(a => a.name)); $$('.person').forEach(p => p.classList.toggle('dim', !yes.has(p.dataset.n))); }
function poke(n) {
  const lines = ROAST.map(f => f(n)); let k = Math.floor(Math.random() * lines.length);
  const q = h('p', { class: 'quote', 'aria-live': 'polite', text: lines[k] });
  sheet(`Poke ${n}`, q, h('button', { class: 'btn', text: 'Copy for the group chat', onclick: e => copy(`${q.textContent} ${shareLink(P.id)}`, e.currentTarget) }), h('button', { class: 'link', text: 'Another one', onclick: () => { k = (k + 1) % lines.length; q.textContent = lines[k]; } }));
}
function lockAsk(d) {
  const st = stats(P), r = st.rows.find(x => x.d === d);
  const s = sheet(`Lock ${longd(d)}?`, h('p', { class: 'lead', text: `${r.y.length} yes${r.m.length ? `, ${r.m.length} maybe` : ''}. Everyone with the link sees the date. You can unlock it again.` }),
    h('button', { class: 'btn', text: 'Lock it', onclick: async e => { e.currentTarget.disabled = true; try { P = await rpc('sl_host', { p_id: P.id, p_key: hostKey(P.id), p: { locked_day: d } }).then(fix); s.close(); renderPlan(P.id, 'locked'); } catch (er) { toast(er.message); e.currentTarget.disabled = false; } } }),
    h('button', { class: 'link', text: 'Not yet', onclick: () => s.close() }));
}
const fix = p => { p.answers = (p.answers || []).map(a => ({ ...a, days: a.days || {}, picks: Array.isArray(a.picks) ? a.picks : [] })); return p; };
function updateWait(old) {
  const host = !!hostKey(P.id), st = stats(P);
  const before = Object.fromEntries($$('.lrow').map(r => [r.dataset.d, r.getBoundingClientRect().top]));
  const wrap = $('#boardwrap'); if (!wrap) return;
  wrap.replaceChildren(BOARD_MODE === 'grid' ? gridTable() : boardEl(st, host));
  if (!RM) $$('.lrow').forEach(r => { const b = before[r.dataset.d]; if (b == null) { r.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }); return; } const dy = b - r.getBoundingClientRect().top; if (dy) r.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }); });
  const oldIds = new Set(old.answers.map(a => a.id));
  const roster = $('#roster'); if (roster) {
    roster.replaceChildren(...P.answers.map(a => h('button', { class: 'person' + (oldIds.has(a.id) ? '' : ' bust-in'), 'data-n': a.name, onmouseenter: () => hl(a.name), onmouseleave: () => hl(null) }, face(a.name), a.name)),
      ...st.pending.map(n => h('button', { class: 'person', 'data-n': n, onclick: () => poke(n) }, h('span', { class: 'qface', text: '?' }), n)));
  }
  const hd = $('#headline'); if (hd) hd.textContent = st.pending.length ? `${cap(word(st.answered))} in, ${word(st.pending.length)} to go` : `${cap(word(st.answered))} answered`;
  const lv = $('#live'); if (lv) lv.textContent = `Live, ${st.answered} answered`;
  const or = $('#optres'); if (or) or.replaceChildren(...optResults());
  const fresh = P.answers.filter(a => !oldIds.has(a.id));
  if (st.lead && WATCH.lead && st.lead !== WATCH.lead && !document.hidden) { toast(`New leader: ${longd(st.lead)}`); blip(); }
  else if (fresh.length && !document.hidden) toast(`${listNames(fresh.map(a => a.name))} just answered.`);
  WATCH.lead = st.lead; if (!document.hidden) saveSnap(st);
}

/* ---------- locked ---------- */
function viewLocked(host) {
  const d = P.locked_day, dd = pd(d), A = P.answers;
  const yes = A.filter(a => a.days[d] === 'yes'), maybe = A.filter(a => a.days[d] === 'maybe');
  const n = diff(today(), dd), cd = n === 0 ? 'Tonight' : n === 1 ? 'Tomorrow' : n > 1 ? `${n} days to go` : 'That was a good one';
  // the stage (30/11): the app's locked header. Weekday and month big, the day in clay digits, stickers for the moment
  const L = lookOf(P), obj = L.kind !== 'letters' && L.kind !== 'photo' ? KINDS[L.kind].obj : null;
  const digits = h('div', { class: 'digits', 'aria-hidden': 'true' }, String(dd.getDate()).split('').map(x => h('img', { src: `${BASE}a/d_${x}.webp`, alt: '' })));
  const stage = h('header', { class: 'gstage lk' + (L.kind === 'photo' ? ' photo' : ''), style: L.kind === 'photo' ? { backgroundImage: `linear-gradient(rgba(0,0,0,.35), rgba(0,0,0,.55)), url("${L.photo}")` } : null },
    // a crew's own clay mark replaces the moment's stickers: the crew's sign on every night it has
    ...(crewOn() && CREW.mark ? [sticker(CREW.mark, '#FFFFFF', 's1'), sticker(CREW.mark, crewAcc(), 's2'), sticker(CREW.mark, '#FFFFFF', 's4')]
      : [sticker('star', '#FFFFFF', 's1'), sticker('ring', '#FFD23F', 's2'), sticker('squiggle', '#FFD23F', 's3'), sticker('sparkle', '#FFFFFF', 's4')]),
    h('div', { class: 'gst-in' },
      crewOn() && CREW.name ? h('p', { class: 'gkick crewname' }, h('span', { 'data-no-tr': '', text: CREW.name }), h('span', { class: 'gkick2' }, obj ? h('img', { src: `${BASE}a/${obj}.webp`, alt: '' }) : null, h('span', { text: P.title })))
        : h('p', { class: 'gkick' }, obj ? h('img', { src: `${BASE}a/${obj}.webp`, alt: '' }) : null, h('span', { text: P.title })),
      h('div', { class: 'lkrow' }, h('h1', { class: 'gtitle lkwhen' + (crewOn() && CREW.mark ? ' marked' : '') }, h('span', { text: WDL[dd.getDay()] }), h('span', {}, h('span', { text: MON[dd.getMonth()] }), crewMark('t'))), digits),
      h('span', { class: 'vh', text: `${longd(d)} ${dd.getFullYear()}` }),
      h('div', { class: 'lkfoot' }, h('b', { class: 'lkcd', text: P.start_time ? `${cd}, ${P.start_time}` : cd }), h('div', { class: 'faces' }, yes.slice(0, 6).map(a => face(a.name))))));
  // the pick (an option friends voted on) is the place: directions go there
  const win = P.options && P.options.length && A.length ? P.options.map((o, i) => ({ o, k: A.filter(a => a.picks.includes(i)).length })).sort((a, b) => b.k - a.k)[0] : null;
  const place = win && win.k ? win.o : null;
  const maps = q => (/iPhone|iPad|Macintosh/.test(navigator.userAgent) ? 'https://maps.apple.com/?q=' : 'https://www.google.com/maps/search/?api=1&query=') + encodeURIComponent(q);
  const chip = (icon, label, a) => h(a.href ? 'a' : 'button', { class: 'chipbtn', ...a }, svgIcon(icon), h('span', { text: label }));
  const body = h('div', { class: 'gbody' },
    crewKept() ? keeperLine() : null,
    h('section', { class: 'gcard' }, calBlock(true),
      h('div', { class: 'chiprow' }, P.link && /^https?:\/\//.test(P.link) ? chip(I_ARROW, 'Tickets & info', { href: P.link, target: '_blank', rel: 'noopener noreferrer nofollow' }) : null, place ? chip(I_PIN, 'Directions', { href: maps(place), target: '_blank', rel: 'noopener noreferrer' }) : null,
        chip(I_CAL, 'Other calendars', { onclick: calMenu }), chip(I_ARROW, 'Download card', { onclick: e => png(e.currentTarget) }))),
    place ? h('section', { class: 'gcard row2' }, h('span', { class: 'micro', text: 'The pick' }), h('h3', { text: place }), h('span', { class: 'meta', text: `${win.k} of ${A.length} picked it` })) : null,
    // the host's plan for the night (stops): each place opens in Maps (Gemini 1/12: "where do we meet?")
    Array.isArray(P.stops) && P.stops.length ? h('section', { class: 'gcard' }, h('h2', { text: 'The plan' }),
      h('div', { class: 'stack' }, P.stops.map(st => h('div', { class: 'opt' }, h('b', { text: st.t || '·' }), h('span', { class: 'sp', text: st.what, style: { flex: 1 } }),
        h('a', { class: 'link', href: maps(st.what), target: '_blank', rel: 'noopener noreferrer', text: 'Map' }))))) : null,
    h('section', { class: 'gcard' }, h('h2', { text: "Who's in" }), yes.length || maybe.length ? h('div', { class: 'roster' }, yes.map(a => h('span', { class: 'person' }, face(a.name), a.name)), maybe.map(a => h('span', { class: 'person' }, face(a.name), `${a.name} (maybe)`))) : h('p', { class: 'meta', text: 'Nobody said yes to this day yet.' }),
      h('div', { class: 'opt' }, h('button', { class: 'btn out sm', text: 'Copy plan text', onclick: e => copy(`${P.title}: ${longd(d)}${P.start_time ? ' at ' + P.start_time : ''}. ${shareLink(P.id)}`, e.currentTarget) }),
        host ? h('button', { class: 'link', style: { marginLeft: '16px' }, text: 'Unlock the date', onclick: async () => { const was = P.locked_day; try { P = fix(await rpc('sl_host', { p_id: P.id, p_key: hostKey(P.id), p: { locked_day: '' } })); renderPlan(P.id, 'wait');
          toast('Date unlocked. Friends can vote again.', { label: 'Undo', run: async () => { try { P = fix(await rpc('sl_host', { p_id: P.id, p_key: hostKey(P.id), p: { locked_day: was } })); renderPlan(P.id); } catch (e) { toast(e.message); } } }); } catch (e) { toast(e.message); } } }) : null)));
  const [bill, list] = extrasEls();
  body.append(list, bill, albumEl(), keepLines()); // who brings what, split the bill, album (each shows only when it has something), then the calm way out
  [...body.children].forEach((c, i) => c.style.setProperty('--i', i));
  // the first time this browser sees the date locked: clay confetti from the date
  if (store.get('sl.lk.' + P.id) !== d) { store.set('sl.lk.' + P.id, d); setTimeout(() => { if (stage.isConnected) { confetti(digits); blip(); buzz(20); } }, RM ? 0 : 450); }
  return h('div', { class: 'gpage locked-page' }, bar(true, host ? h('span', { class: 'micro', text: 'You are the host' }) : null), stage, body);
}
/* ---------- shared album: after the day, everyone adds their photos (worker ALBUM-API.md) ---------- */
const ORIGIN = API.replace(/\/rpc\/?$/, '');
const photoUrl = id => `${ORIGIN}/photo/${P.id}/${id}`;
function albumToken() { // this browser's secret for its own photos; the server keeps only a hash
  let t = store.get('sl.pt');
  if (!t || !/^[A-Za-z0-9_-]{16,64}$/.test(t)) { t = [...crypto.getRandomValues(new Uint8Array(24))].map(x => 'abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789-_'[x % 60]).join(''); store.set('sl.pt', t); }
  return t;
}
async function albumCall(method, path, headers = {}, body) {
  let r;
  const hk = hostKey(P.id);
  try { r = await fetch(ORIGIN + path, { method, headers: { 'x-sl-token': albumToken(), ...(hk ? { 'x-sl-host-key': hk } : {}), ...headers }, body, referrerPolicy: 'no-referrer', cache: 'no-store' }); }
  catch (e) { throw new Error('No connection. Try again in a moment.'); }
  const j = await r.json().catch(() => null);
  if (!r.ok) { const m = String((j && j.message) || '');
    throw new Error(/full/.test(m) ? 'The album is full.' : /too large/.test(m) ? 'That photo is too big.' : /jpeg/i.test(m) ? 'That file is not a photo.' : /opens on the day/.test(m) ? 'The album opens on the day.' : /closed/.test(m) ? 'The album is closed.' : nice(m)); }
  return j;
}
// long edge max 1600 px, JPEG 0.82 (a bit lower only if a huge photo still comes out over 2.5 MB)
function albumShrink(file) {
  return new Promise((ok, no) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(u);
      const s = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = h('canvas', { width: Math.max(1, Math.round(im.naturalWidth * s)), height: Math.max(1, Math.round(im.naturalHeight * s)) });
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      const go = q => c.toBlob(b => !b ? no() : b.size > 2.5 * 1024 * 1024 && q > .5 ? go(q - .12) : ok({ blob: b, w: c.width, h: c.height }), 'image/jpeg', q);
      go(.82);
    };
    im.onerror = () => { URL.revokeObjectURL(u); no(new Error('That file is not a photo.')); };
    im.src = u;
  });
}
function albumName(then) {
  const known = (myAns(P.id) || {}).name || (hostKey(P.id) && P.host_name) || store.get('sl.me');
  if (known) return then(String(known));
  const f = h('input', { class: 'field', type: 'text', maxlength: 40, placeholder: 'Your name', autocomplete: 'given-name' });
  const s = sheet('Who are you?', h('p', { class: 'lead', text: 'Your friends see your name on your photos.' }), f,
    h('button', { class: 'btn wide', text: 'Add photos', onclick: () => { const n = f.value.trim(); if (!n) return toast('Write your name first.'); store.set('sl.me', n); s.close(); then(n); } }));
}
function albumEl() {
  const sec = h('section', { class: 'box album', hidden: true, 'aria-labelledby': 'album-h' });
  const grid = h('div', { class: 'agrid' }), line = h('p', { class: 'meta', role: 'status', 'aria-live': 'polite' }), keep = h('p', { class: 'meta akeep' });
  const input = h('input', { type: 'file', accept: 'image/*', multiple: true, class: 'vh', tabindex: '-1', 'aria-hidden': 'true' });
  const addBtn = h('button', { class: 'btn wide', text: 'Add photos', onclick: () => albumName(() => input.click()) });
  let list = [], busy = false;
  const draw = () => {
    grid.replaceChildren(...list.map((p, i) => h('button', { class: 'acell' + (p.reported ? ' flag' : ''), 'aria-label': `Photo by ${p.name}`, onclick: () => open(i) },
      h('img', { src: photoUrl(p.id), alt: '', loading: 'lazy', decoding: 'async', draggable: false }))));
    grid.hidden = !list.length;
  };
  async function load() {
    try {
      const r = await albumCall('GET', '/photos/' + P.id);
      list = r.photos; draw();
      sec.hidden = !(r.can_add || list.length);
      addBtn.hidden = !r.can_add;
      // calm, never an alarm: the keeper keeps them, or how many days they are still here
      const left = r.keep_until ? Math.max(1, diff(today(), pd(r.keep_until))) : 0;
      keep.replaceChildren(...(crewKept() ? [keeperLine(true)] : left ? [h('span', { text: `Photos are kept for ${left} more ${left === 1 ? 'day' : 'days'}` })] : []));
      keep.hidden = !crewKept() && !left;
      if (!list.length && r.can_add) line.textContent = 'Nobody has added a photo yet. Be the first.';
      else if (!busy) line.textContent = '';
    } catch (e) {}
  }
  input.addEventListener('change', () => albumName(async name => {
    const files = [...input.files]; input.value = ''; if (!files.length) return;
    busy = true; addBtn.disabled = true; let ok = 0, err = '';
    for (let i = 0; i < files.length; i++) {
      line.textContent = files.length > 1 ? `Adding ${i + 1} of ${files.length}...` : 'Adding your photo...';
      try {
        const s = await albumShrink(files[i]);
        await albumCall('POST', '/photos/' + P.id, { 'content-type': 'image/jpeg', 'x-sl-name': encodeURIComponent(name), 'x-sl-w': String(s.w), 'x-sl-h': String(s.h) }, s.blob);
        ok++;
      } catch (e) { err = e.message || 'Something went wrong. Try again.'; if (/full|closed|opens|connection|Lots/.test(err)) break; }
    }
    busy = false; addBtn.disabled = false;
    await load();
    line.textContent = err ? (ok ? `${ok} added. ${err}` : err) : ok === 1 ? 'Added. Thank you.' : `${ok} photos added. Thank you.`;
    if (ok) buzz(8);
  }));
  function open(i) {
    const p = list[i]; if (!p) return;
    const host = !!hostKey(P.id);
    const img = h('img', { class: 'afull', src: photoUrl(p.id), alt: `Photo by ${p.name}` });
    const save = h('button', { class: 'btn', text: 'Save', onclick: async e => { const b = e.currentTarget; b.disabled = true;
      try { const r = await fetch(photoUrl(p.id), { referrerPolicy: 'no-referrer' }); if (!r.ok) throw 0; download(`${P.title.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'photo'} ${i + 1}.jpg`, await r.blob()); }
      catch (er) { toast('Could not save it. Press and hold the photo instead.'); } b.disabled = false; } });
    const del = (p.mine || host) ? h('button', { class: 'btn out', text: 'Delete', onclick: async e => { if (!confirm(p.mine ? 'Delete your photo?' : `Delete ${p.name}'s photo for everyone?`)) return; e.currentTarget.disabled = true;
      try { await albumCall('DELETE', `/photo/${P.id}/${p.id}`); s.close(); toast('Photo deleted.'); load(); } catch (er) { toast(er.message); e.currentTarget.disabled = false; } } }) : null;
    const rep = !p.mine && !host ? h('button', { class: 'link', text: 'Report', onclick: async e => { if (!confirm('Report this photo? It goes away for you, and the host sees it.')) return; e.currentTarget.disabled = true;
      try { await albumCall('POST', `/photo/${P.id}/${p.id}/report`); s.close(); toast('Thanks. The host sees it and can take it down.'); load(); } catch (er) { toast(er.message); e.currentTarget.disabled = false; } } }) : null;
    const s = sheet(p.mine ? 'Your photo' : `Added by ${p.name}`, img, p.reported ? h('p', { class: 'flagline', text: p.reports === 1 ? 'A friend reported this photo. Only you as host see this.' : `${p.reports} friends reported this photo. Only you as host see this.` }) : null, h('div', { class: 'acts' }, save, del, rep));
  }
  sec.append(h('div', {}, h('h2', { id: 'album-h', text: 'Album' }), h('p', { class: 'lead', text: 'Everyone’s photos from the day, in one place.' })), addBtn, input, line, grid, keep);
  load();
  return sec;
}

/* ---------- split the bill + who brings what: the host turns them on in the app (worker EXTRAS-API.md) ---------- */
const money = (cents, cur) => { try { return new Intl.NumberFormat(DA ? 'da-DK' : 'en-GB', { style: 'currency', currency: cur || 'DKK' }).format(cents / 100); } catch (e) { return (cents / 100).toFixed(2) + ' ' + (cur || ''); } };
// "106,67", "106.67", "1.234,50", "1,234.50", "120 kr" -> cents; null when it is not an amount
function toCents(s) {
  let t = String(s).replace(/[^\d.,]/g, ''); if (!t) return null;
  const dec = Math.max(t.lastIndexOf(','), t.lastIndexOf('.'));
  if (dec >= 0 && t.length - dec - 1 <= 2) t = t.slice(0, dec).replace(/[.,]/g, '') + '.' + t.slice(dec + 1); else t = t.replace(/[.,]/g, '');
  const c = Math.round(parseFloat(t) * 100);
  return Number.isFinite(c) && c >= 1 && c <= 10000000 ? c : null;
}
async function extrasCall(method, path, name, body) {
  try { return await albumCall(method, path, { ...(name ? { 'x-sl-name': encodeURIComponent(name) } : {}), ...(body ? { 'content-type': 'application/json' } : {}) }, body ? JSON.stringify(body) : undefined); }
  catch (e) { const m = e.message || '';
    throw new Error(/is off/.test(m) ? 'The host turned this off.' : /^taken$/.test(m) ? 'Someone just took that one.' : /not yours/.test(m) ? 'Only the one who added it, or the host, can remove it.' : /bill is full/.test(m) ? 'The bill is full.' : /list is full/.test(m) ? 'The list is full.' : m); }
}
// everyone who came (the host's list after the day), else everyone who said yes to the day, plus the host and me
function crowd(me) {
  const out = [], seen = new Set(), push = n => { const s = String(n || '').trim(), k = s.toLowerCase(); if (s && !seen.has(k)) { seen.add(k); out.push(s); } };
  push(me); push(P.host_name);
  (Array.isArray(P.came) ? P.came : P.answers.filter(a => a.days[P.locked_day] === 'yes').map(a => a.name)).forEach(push);
  return out;
}
function extrasEls() {
  const bill = h('section', { class: 'box extras', hidden: true, 'aria-labelledby': 'bill-h' }), list = h('section', { class: 'box extras', hidden: true, 'aria-labelledby': 'list-h' });
  let X = null;
  async function load() {
    try { X = await albumCall('GET', '/extras/' + P.id); } catch (e) { return; }
    bill.hidden = !X.bill; list.hidden = !X.list && !(hostKey(P.id) && X.items.length);
    if (X.bill) drawBill(); if (!list.hidden) drawList();
  }
  const host = () => !!hostKey(P.id);
  function drawBill() {
    const cur = X.currency;
    const rows = X.expenses.map(e => h('div', { class: 'xrow' },
      h('span', { class: 'grow' }, h('b', { class: 'xw', text: e.what }), h('span', { class: 'meta', text: e.split.length === 1 ? `Paid by ${e.paid_by}, for ${e.split[0]}` : `Paid by ${e.paid_by}, split ${e.split.length} ways` })),
      h('b', { class: 'tab xm', text: money(e.cents, cur) }),
      e.mine || host() ? h('button', { class: 'x', 'aria-label': `Remove ${e.what}`, text: '×', onclick: async ev => { if (!confirm(e.mine ? `Remove ${e.what}?` : `Remove ${e.name}'s ${e.what} for everyone?`)) return; ev.currentTarget.disabled = true; try { await extrasCall('DELETE', `/expense/${P.id}/${e.id}`); load(); } catch (er) { toast(er.message); ev.currentTarget.disabled = false; } } }) : null));
    const settle = X.settle.map(s => { const line = DA ? `${s.from} betaler ${s.to} ${money(s.cents, cur)}` : `${s.from} pays ${s.to} ${money(s.cents, cur)}`;
      return h('div', { class: 'xrow pay' }, h('span', { class: 'grow' }, h('b', { text: `${s.from} pays ${s.to}` })), h('b', { class: 'tab xm', text: money(s.cents, cur) }), h('button', { class: 'btn sm out', text: 'Copy', onclick: ev => copy(line, ev.currentTarget) })); });
    bill.replaceChildren(
      h('div', {}, h('h2', { id: 'bill-h', text: 'Split the bill' }), h('p', { class: 'lead', text: X.expenses.length ? `Total ${money(X.total, cur)}` : 'Add what you paid, and we work out who pays whom.' })),
      X.expenses.length ? h('div', { class: 'xlist' }, rows) : null,
      X.expenses.length ? h('div', { class: 'stack xpay' }, h('h3', { text: 'Who pays whom' }), settle.length ? h('div', { class: 'xlist' }, settle) : h('p', { class: 'meta', text: 'Everyone is square.' })) : null,
      h('button', { class: 'btn wide', text: 'Add what you paid', onclick: () => albumName(addSheet) }));
  }
  function addSheet(me) {
    const people = crowd(me), on = new Set(people.map(n => n.toLowerCase()));
    const what = h('input', { class: 'field', type: 'text', maxlength: 60, placeholder: 'What for? Court, beers, taxi...', 'aria-label': 'What for' });
    const amt = h('input', { class: 'field', type: 'text', inputmode: 'decimal', maxlength: 12, placeholder: money(32000, X.currency), 'aria-label': 'Amount' });
    const payer = h('select', { class: 'field', 'aria-label': 'Who paid' }, people.map(n => h('option', { value: n, text: n === me ? `${n} (me)` : n })));
    const chips = h('div', { class: 'chips xsplit', role: 'group', 'aria-label': 'Split between' }, people.map(n => h('button', { class: 'xchip on', type: 'button', 'aria-pressed': 'true', text: n, onclick: e => { const k = n.toLowerCase(), b = e.currentTarget; on.has(k) ? on.delete(k) : on.add(k); b.classList.toggle('on', on.has(k)); b.setAttribute('aria-pressed', String(on.has(k))); } })));
    const go = h('button', { class: 'btn wide', text: 'Add', onclick: async e => {
      const w = what.value.trim(), c = toCents(amt.value), split = people.filter(n => on.has(n.toLowerCase()));
      if (!w) return toast('Write what it was for.'); if (!c) return toast('Write the amount.'); if (!split.length) return toast('Pick at least one person.');
      e.currentTarget.disabled = true;
      try { await extrasCall('POST', '/expenses/' + P.id, me, { what: w, cents: c, paid_by: payer.value, split }); s.close(); buzz(8); toast('Added.'); load(); } catch (er) { toast(er.message); e.currentTarget.disabled = false; } } });
    const s = sheet('Add what you paid', what, amt, h('label', { class: 'xlab' }, h('span', { class: 'micro', text: 'Who paid' }), payer), h('div', { class: 'xlab' }, h('span', { class: 'micro', text: 'Split between' }), chips), go);
  }
  function drawList() {
    const items = X.items.map(i => {
      const state = i.claimed_by_me ? 'You bring it' : i.who ? `${i.who} brings it` : 'Free. Tap to take it';
      return h('div', { class: 'xrow item' + (i.who ? ' took' : '') + (i.claimed_by_me ? ' me' : '') },
        h('button', { class: 'grow xtake', 'aria-label': `${i.what}: ${state}`, onclick: e => take(i, e.currentTarget) }, h('b', { class: 'xw', text: i.what }), h('span', { class: 'meta', text: state })),
        i.mine || host() ? h('button', { class: 'x', 'aria-label': `Remove ${i.what}`, text: '×', onclick: async ev => { ev.currentTarget.disabled = true; try { await extrasCall('DELETE', `/item/${P.id}/${i.id}`); load(); } catch (er) { toast(er.message); ev.currentTarget.disabled = false; } } }) : null);
    });
    list.replaceChildren(
      h('div', {}, h('h2', { id: 'list-h', text: 'Who brings what' }), h('p', { class: 'lead', text: X.items.length ? 'Tap one to take it.' : 'Nothing on the list yet.' })),
      X.items.length ? h('div', { class: 'xlist' }, items) : null,
      X.list ? h('button', { class: 'btn wide', text: 'I’ll bring something', onclick: () => albumName(bringSheet) }) : null);
  }
  function take(i, b) {
    if (i.who && !i.claimed_by_me) return toast(`${i.who} already brings that.`);
    albumName(async me => { b.disabled = true; try { await extrasCall('POST', `/item/${P.id}/${i.id}/claim`, me, { claim: !i.claimed_by_me }); if (!i.claimed_by_me) buzz(8); } catch (er) { toast(er.message); } load(); });
  }
  function bringSheet(me) {
    const f = h('input', { class: 'field', type: 'text', maxlength: 60, placeholder: 'Balls, speaker, snacks...', 'aria-label': 'What will you bring?' });
    const s = sheet('What will you bring?', f, h('button', { class: 'btn wide', text: 'I’ll bring it', onclick: async e => {
      const w = f.value.trim(); if (!w) return toast('Write what you will bring.');
      e.currentTarget.disabled = true;
      try { const r = await extrasCall('POST', '/items/' + P.id, me, { what: w }); await extrasCall('POST', `/item/${P.id}/${r.id}/claim`, me, { claim: true }); s.close(); buzz(8); load(); } catch (er) { toast(er.message); e.currentTarget.disabled = false; } } }));
  }
  load();
  return [bill, list];
}

function planText() { const d = P.locked_day; return `${P.title}${P.subtitle ? ': ' + P.subtitle : ''}\n${longd(d)} ${pd(d).getFullYear()}${P.start_time ? ', ' + P.start_time : ''}\n${friendLink(P.id)}`; }
function calMenu() {
  const d = P.locked_day.replace(/-/g, ''), tz = P.look && P.look.tz;
  let dates; if (P.start_time && /^\d\d:\d\d$/.test(P.start_time)) { const s = pd(P.locked_day); const e = new Date(s.getFullYear(), s.getMonth(), s.getDate(), +P.start_time.slice(0, 2) + 3, +P.start_time.slice(3)); dates = `${d}T${P.start_time.replace(':', '')}00/${iso(e).replace(/-/g, '')}T${String(e.getHours()).padStart(2, '0')}${String(e.getMinutes()).padStart(2, '0')}00`; } else dates = `${d}/${iso(add(pd(P.locked_day), 1)).replace(/-/g, '')}`;
  const g = 'https://calendar.google.com/calendar/render?' + new URLSearchParams({ action: 'TEMPLATE', text: P.title, dates, details: (P.subtitle ? P.subtitle + '\n' : '') + friendLink(P.id), ...(tz ? { ctz: tz } : {}) });
  const feed = ORIGIN.replace(/^https?:/, 'webcal:') + '/cal/' + P.id + '.ics'; // subscribed: a moved date moves in the calendar too
  const s = sheet('Add to calendar', h('a', { class: 'btn wide', href: feed, text: 'Subscribe in your calendar' }), h('p', { class: 'meta xnote', text: 'It moves by itself if the date changes.' }), h('a', { class: 'btn out wide', href: g, target: '_blank', rel: 'noopener noreferrer', text: 'Google Calendar' }), h('button', { class: 'btn out wide', text: 'Apple or Outlook (.ics file)', onclick: () => { ics(); s.close(); } }), h('button', { class: 'btn out wide', text: 'Copy plan details', onclick: e => copy(planText(), e.currentTarget) }));
}
function download(name, blob) { const u = URL.createObjectURL(blob), a = h('a', { href: u, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 2000); }
function ics() {
  if (!/^\d{4}-\d\d-\d\d$/.test(P.locked_day || '')) return;
  const d = P.locked_day.replace(/-/g, ''), esc = s => String(s).replace(/\r\n|\r|\n/g, '\n').replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, '').replace(/[\\;,]/g, m => '\\' + m).replace(/\n/g, '\\n');
  let dt;
  if (P.start_time && /^\d\d:\d\d$/.test(P.start_time)) { const t = P.start_time.replace(':', '') + '00', e = pd(P.locked_day); const end = new Date(e.getFullYear(), e.getMonth(), e.getDate(), +P.start_time.slice(0, 2) + 3, +P.start_time.slice(3)); dt = `DTSTART:${d}T${t}\r\nDTEND:${iso(end).replace(/-/g, '')}T${String(end.getHours()).padStart(2, '0')}${String(end.getMinutes()).padStart(2, '0')}00`; }
  else dt = `DTSTART;VALUE=DATE:${d}\r\nDTEND;VALUE=DATE:${iso(add(pd(P.locked_day), 1)).replace(/-/g, '')}`;
  const body = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Say Less//EN', 'BEGIN:VEVENT', `UID:${P.id}-${d}@sayless.webspind.com`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`, dt, `SUMMARY:${esc(P.title)}`, `DESCRIPTION:${esc((P.subtitle ? P.subtitle + '\n' : '') + friendLink(P.id))}`, 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  download(`${P.title.replace(/[^\w\- ]+/g, '').trim() || 'plan'}.ics`, new Blob([body], { type: 'text/calendar' }));
}
async function png(btn) {
  btn.disabled = true;
  try {
    await document.fonts.load('900 80px Rubik'); const L = lookOf(P), W = 1080, H = 1350, c = h('canvas', { width: W, height: H }), x = c.getContext('2d'), dd = pd(P.locked_day);
    const sv = isSilver(L.col) && L.kind !== 'photo';
    if (sv) { const g = x.createLinearGradient(0, 0, W, H); [[0, '#D9DCE1'], [.22, '#F4F5F7'], [.48, '#AEB3BC'], [.7, '#EEF0F3'], [1, '#B9BEC6']].forEach(([o, c]) => g.addColorStop(o, c)); x.fillStyle = g; } else x.fillStyle = L.col; x.fillRect(0, 0, W, H);
    const load = s => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = s; });
    if (L.kind === 'photo') { const i = await load(L.photo); if (i) { const s = Math.max(W / i.width, H / i.height); x.drawImage(i, (W - i.width * s) / 2, (H - i.height * s) / 2, i.width * s, i.height * s); x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 0, W, H); } }
    else if (L.kind !== 'letters') { const i = await load(`${BASE}a/${KINDS[L.kind].obj}.webp`); if (i) { const s = 560 * objSize(P).w / 63 / Math.max(i.width, i.height); x.drawImage(i, (W - i.width * s) / 2, 150, i.width * s, i.height * s); } }
    x.fillStyle = sv ? '#16171C' : '#fff'; x.textBaseline = 'alphabetic';
    x.font = '900 92px Rubik'; wrap(x, P.title, 80, 880, W - 160, 92);
    x.font = '800 54px Rubik'; x.fillText(`${WDL[dd.getDay()]} ${dd.getDate()} ${MON[dd.getMonth()]}${P.start_time ? ', ' + P.start_time : ''}`, 80, 1190);
    x.font = '700 34px Jakarta, sans-serif'; x.fillText('Say Less', 80, 1270);
    c.toBlob(b => { download(`${P.title.replace(/[^\w\- ]+/g, '').trim() || 'plan'}.png`, b); btn.disabled = false; }, 'image/png');
  } catch (e) { btn.disabled = false; toast('Could not make the card.'); }
}
function wrap(x, t, X, Y, w, lh) { const words = t.split(/\s+/), lines = []; let l = ''; for (const wd of words) { const tt = l ? l + ' ' + wd : wd; if (x.measureText(tt).width > w && l) { lines.push(l); l = wd; } else l = tt; } lines.push(l); lines.slice(0, 3).forEach((s, i) => x.fillText(s, X, Y - (Math.min(lines.length, 3) - 1 - i) * lh)); }

/* ---------- QR (byte mode, ECC level M, versions 1 to 10). Small self-made encoder, no third-party code. ---------- */
function qrCanvas(text) {
  const data = new TextEncoder().encode(text);
  const CAP = [0, 16, 28, 44, 64, 86, 108, 124, 154, 182, 216]; // data codewords, level M
  const EC = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26]; // ec codewords per block
  const BL = [0, [1, 0], [1, 0], [1, 0], [2, 0], [2, 0], [4, 0], [4, 0], [2, 2], [3, 2], [4, 1]]; // [g1 blocks, g2 blocks]
  let v = 1; while (v <= 10 && CAP[v] < data.length + 3) v++; if (v > 10) return null;
  const bits = []; const put = (n, l) => { for (let i = l - 1; i >= 0; i--) bits.push((n >> i) & 1); };
  put(4, 4); put(data.length, v < 10 ? 8 : 16); data.forEach(b => put(b, 8)); put(0, Math.min(4, CAP[v] * 8 - bits.length));
  while (bits.length % 8) bits.push(0);
  const cw = []; for (let i = 0; i < bits.length; i += 8) cw.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let p = 0; cw.length < CAP[v]; p++) cw.push(p % 2 ? 17 : 236);
  const EXP = [], LOG = []; for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 285; }
  const mul = (a, b) => a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0;
  const gen = n => { let g = [1]; for (let i = 0; i < n; i++) { const ng = Array(g.length + 1).fill(0); g.forEach((c, j) => { ng[j] ^= c; ng[j + 1] ^= mul(c, EXP[i]); }); g = ng; } return g; };
  const ecOf = (blk, n) => { const g = gen(n), r = blk.concat(Array(n).fill(0)); for (let i = 0; i < blk.length; i++) { const c = r[i]; if (c) g.forEach((gc, j) => { r[i + j] ^= mul(gc, c); }); } return r.slice(blk.length); };
  const [g1, g2] = BL[v], nb = g1 + g2, base = Math.floor(CAP[v] / nb), blocks = [];
  let off = 0; for (let b = 0; b < nb; b++) { const len = base + (b >= g1 ? 1 : 0); blocks.push(cw.slice(off, off + len)); off += len; }
  const ecs = blocks.map(b => ecOf(b, EC[v])), out = [];
  for (let i = 0; i < base + 1; i++) blocks.forEach(b => { if (i < b.length) out.push(b[i]); });
  for (let i = 0; i < EC[v]; i++) ecs.forEach(e => out.push(e[i]));
  const N = v * 4 + 17, M = [...Array(N)].map(() => Array(N).fill(null)), R = [...Array(N)].map(() => Array(N).fill(false));
  const set = (r, c, val) => { M[r][c] = val; R[r][c] = true; };
  const finder = (r, c) => { for (let i = -1; i <= 7; i++) for (let j = -1; j <= 7; j++) { const rr = r + i, cc = c + j; if (rr < 0 || cc < 0 || rr >= N || cc >= N) continue; set(rr, cc, i >= 0 && i <= 6 && j >= 0 && j <= 6 && (i === 0 || i === 6 || j === 0 || j === 6 || (i >= 2 && i <= 4 && j >= 2 && j <= 4))); } };
  finder(0, 0); finder(0, N - 7); finder(N - 7, 0);
  for (let i = 8; i < N - 8; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
  const AP = [[], [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]][v];
  const LA = AP.length - 1; AP.forEach((r, ri) => AP.forEach((c, ci) => { if ((ri === 0 && ci === 0) || (ri === 0 && ci === LA) || (ri === LA && ci === 0)) return; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) set(r + i, c + j, Math.max(Math.abs(i), Math.abs(j)) !== 1); }));
  for (let i = 0; i < 9; i++) { R[8][i] = R[i][8] = true; } for (let i = 0; i < 8; i++) { R[8][N - 1 - i] = R[N - 1 - i][8] = true; }
  set(N - 8, 8, true);
  if (v >= 7) { let vb = v << 12, rem = v; for (let i = 0; i < 12; i++) rem = (rem << 1) ^ ((rem >> 11) * 0x1F25); vb |= rem; for (let i = 0; i < 18; i++) { const b = ((vb >> i) & 1) === 1, a = Math.floor(i / 3), c = i % 3 + N - 11; set(a, c, b); set(c, a, b); } }
  const ab = []; out.forEach(b => { for (let i = 7; i >= 0; i--) ab.push((b >> i) & 1); });
  let k = 0, up = true;
  for (let c = N - 1; c > 0; c -= 2) { if (c === 6) c--; for (let t = 0; t < N; t++) { const r = up ? N - 1 - t : t; for (let d = 0; d < 2; d++) { const cc = c - d; if (!R[r][cc]) { M[r][cc] = k < ab.length ? ab[k] === 1 : false; k++; } } } up = !up; }
  const mask = (r, c) => (r + c) % 2 === 0;
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (!R[r][c] && mask(r, c)) M[r][c] = !M[r][c];
  let f = (0 << 3) | 0; let rem = f; for (let i = 0; i < 10; i++) rem = (rem << 1) ^ ((rem >> 9) * 0x537); f = ((f << 10) | rem) ^ 0x5412;
  const fb = i => ((f >> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) M[i][8] = fb(i); M[7][8] = fb(6); M[8][8] = fb(7); M[8][7] = fb(8); for (let i = 9; i < 15; i++) M[8][14 - i] = fb(i);
  for (let i = 0; i < 8; i++) M[8][N - 1 - i] = fb(i); for (let i = 8; i < 15; i++) M[N - 15 + i][8] = fb(i);
  const q = 4, sc = 8, cv = h('canvas', { width: (N + q * 2) * sc, height: (N + q * 2) * sc, 'aria-label': 'QR code for the link', role: 'img' }), x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#0A0B0F';
  for (let r = 0; r < N; r++) for (let c = 0; c < N; c++) if (M[r][c]) x.fillRect((c + q) * sc, (r + q) * sc, sc, sc);
  return cv;
}

/* ---------- router ---------- */
function go(q, replace) { history[replace ? 'replaceState' : 'pushState'](null, '', BASE + q); route(); }
// Phone keyboard: mark <html class=kb> while the on-screen keyboard is up, keep the focused field in view,
// and give every text field a fitting Enter key label.
(() => {
  const vv = window.visualViewport; if (!vv) return;
  const up = () => document.documentElement.classList.toggle('kb', innerHeight - vv.height > 150 && !!document.activeElement && document.activeElement.matches('input, textarea'));
  vv.addEventListener('resize', up); addEventListener('focusout', () => setTimeout(up, 50));
  addEventListener('focusin', e => { if (!e.target.matches('input, textarea')) return; if (!e.target.hasAttribute('enterkeyhint')) e.target.setAttribute('enterkeyhint', e.target.closest('.opt, .stack') && e.target.type !== 'email' ? 'next' : 'done'); setTimeout(() => { up(); if (matchMedia('(pointer: coarse)').matches) e.target.scrollIntoView({ block: 'center', behavior: RM ? 'auto' : 'smooth' }); }, 300); });
})();
function route() {
  clearInterval(POLL);
  const u = new URLSearchParams(location.search), id = u.get('p');
  const m = /[#&]h=([a-z0-9]{10,40})/.exec(location.hash);
  if (id && m) {
    history.replaceState(null, '', location.pathname + location.search);
    // only keep a host key the server accepts, and never replace one that already works
    if (m[1] !== hostKey(id)) { rpc('sl_host', { p_id: id, p_key: m[1], p: {} }).then(() => { store.set('sl.h.' + id, m[1]); if (P && P.id === id) renderPlan(id); }, () => toast('That host link is not valid for this plan.')); }
  }
  const ma = /[#&]a=([A-Za-z0-9_-]{4,40})\.([A-Za-z0-9_-]{10,80})/.exec(location.hash);
  if (id && ma) { history.replaceState(null, '', location.pathname + location.search); const old = myAns(id);
    // never silently replace an answer this browser already holds; the server checks the key on every save
    if (!old) PEND[id] = { answer: ma[1], key: ma[2] }; // kept in memory only, until the person confirms the name
    else if (old.answer !== ma[1]) setTimeout(() => toast(`This browser already answers as ${old.name || 'someone'}. Tap Switch first, then open the edit link again.`), 600); }
  const cid = u.get('c');
  if (!id && cid && /^[a-z0-9]{10}$/.test(cid)) { renderCrew(cid, u.get('v')); return; }
  if (id && /^[a-z0-9]{6,20}$/.test(id)) { const v = u.get('v'); renderPlan(id, ['share', 'answer', 'wait'].includes(v) ? v : null); }
  else { P = null; VIEW = 'getapp'; document.body.classList.remove('guest'); $('#app').replaceChildren(renderGetApp()); }
}
// ?c=<crew>: one standing link for a group; it opens whichever plan the crew points at now (the URL stays the same)
async function renderCrew(cid, v) {
  const app = $('#app'), msg = (t, l) => app.replaceChildren(bar(false), h('div', { class: 'center' }, h('div', { class: 'stack' }, h('h1', { text: t }), h('p', { class: 'lead', text: l }), appButton())));
  app.replaceChildren(bar(false), h('div', { class: 'center' }, h('p', { class: 'meta', text: 'Loading the plan...' })));
  let c;
  try { const r = await fetch(API.replace(/\/rpc\/?$/, '') + '/crew/' + cid, { referrerPolicy: 'no-referrer', cache: 'no-store' }); if (r.status === 404) return msg('This crew link is gone', 'The link may be mistyped.'); if (!r.ok) throw 0; c = await r.json(); }
  catch (e) { return msg('Could not load the plan', 'No connection. Try again in a moment.'); }
  if (!c.plan_id) return msg('The next one is on its way', `${c.title || 'Your crew'} gets its next plan soon. Open this link again in a few days.`);
  renderPlan(c.plan_id, ['share', 'answer', 'wait'].includes(v) ? v : null);
}
addEventListener('popstate', e => {
  if (VIEW === 'create' && !new URLSearchParams(location.search).get('p') && window.CREATE_STEP) { const st = e.state && e.state.step != null ? e.state.step : 0; window.CREATE_STEP(st); return; }
  route();
});
route();
