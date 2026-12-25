{
const $ = id => document.getElementById(id), canvas = $('gl'), clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t * t * (3 - 2 * t), part = (t, a, b) => ease(clamp((t - a) / (b - a), 0, 1));
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, FOV = .26, HC = 1.5;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem('pb.' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('pb.' + k, JSON.stringify(v)); } catch {} } };
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const set = Object.assign({ tr: navigator.language.startsWith('de') ? 'de' : 'en', size: 1, mode: 'two', paper: 'white', sound: true, pen: 'sun' }, store.get('set', {}));
// reading fonts; k makes their small letters equally tall
const FONTS = { literata: ['Literata', 'Literata', 1], garamond: ['EB Garamond', 'Garamond', 1.18], merri: ['Merriweather', 'Merriweather', .92], bitter: ['Bitter', 'Bitter', .96], nunito: ['Nunito', 'Nunito', 1.04], atkinson: ['Atkinson Hyperlegible', 'Atkinson', 1.02] }, SIZES = [.62, .70, .78, .88, 1, 1.12, 1.26, 1.42, 1.6];
const font = () => FONTS[set.font] || FONTS.literata, family = f => `"${f[0]}",${f === FONTS.nunito || f === FONTS.atkinson ? 'sans-serif' : 'Georgia,serif'}`, fontReady = () => Promise.race([Promise.all(['', 'italic '].map(s => document.fonts.load(`${s}17px "${font()[0]}"`, 'Aäß1').catch(() => {}))), new Promise(r => setTimeout(r, 3000))]);
if (set.step === undefined) set.step = [3, 4, 5, 7, 8][set.size] ?? 4;
const old = store.get('pos', null), places = store.get('places', old ? { [old.b]: old.key } : {}), ribbons = store.get('ribbons', {}); let lastVol = store.get('last', old ? old.b : null), vol = lastVol ?? 41, pos = { b: vol, key: places[vol] || 0 }, found = new Set(store.get('found', [])), ribbon = null;
{ const r = store.get('ribbon', null); if (r && r.tr && !ribbons[`${r.tr}/${r.b}`]) ribbons[`${r.tr}/${r.b}`] = r; }
let marks = store.get('marks', null) || [
  { id: 1, tr: 'de', b: 41, a: 2010009, z: 2010014, color: 'sun', note: 'Beispielnotiz: Freude für alle, nicht nur für wenige.', t: 0 },
  { id: 2, tr: 'en', b: 41, a: 2010010, z: 2010017, color: 'sun', note: 'Sample note: joy for everyone, not just a few.', t: 0 }];
const saveMarks = () => store.set('marks', marks), saveSet = () => store.set('set', set);
const PENS = { sun: '#ffe06a', rose: '#ffc0d1', sky: '#b9dcff', leaf: '#bdf0cb' };
const TH = {
  white: { bg: '#ffffff', paper: '#ffffff', ink: '#15171c', mute: '#747b89', sel: '#dbe3f5', pens: PENS, night: 0, acc: q => q.x, tint: q => mixHex('#ffffff', q.g, q.id === 'revelation' ? .13 : .22), board: q => q.g, sh: .20 },
  warm: { bg: '#fffaf0', paper: '#fdf5e4', ink: '#2a241c', mute: '#84795f', sel: '#e6dcc4', pens: PENS, night: 0, acc: q => q.x, tint: q => mixHex('#f8eedb', q.g, .16), board: q => q.g, sh: .20 },
  night: { bg: '#14161b', paper: '#1b1e25', ink: '#d9dde6', mute: '#8b93a3', sel: '#3a4252', pens: { sun: '#6b5710', rose: '#6e2c44', sky: '#234f7d', leaf: '#23603b' }, night: 1, acc: q => q.id === 'revelation' ? '#ffd166' : mixHex(q.g, '#ffffff', .25), tint: q => mixHex('#0e1014', q.d, .20), board: q => q.d, sh: .5 } };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), hex = c => '#' + c.map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join('');
function mixHex(a, b, t) { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => lerp(v, B[i], t))); }
const th = () => TH[set.paper] || TH.white, Q = () => Covers.group(vol);

/* ---- words of the interface, in the language of the chosen Bible ---- */
const WORDS = {
  de: { pick: 'Wähle ein Buch', find: 'Buch oder Stelle, z. B. Lukas 2', findL: 'Buch oder Stelle suchen', which: 'Welche Bibel', cont: 'Weiterlesen', today: 'Für heute, Weihnachten', start: 'Fang hier an', chap: 'Kapitel', scenes: 'Lebendige Szenen', scenesT: (a, b) => `Geh hinein, und das Bild folgt den Versen. ${a} von ${b} hast du ganz gesehen.`, notes: 'Meine Notizen', notesIn: b => `Notizen in ${b}`, allNotes: 'Notizen aus allen Büchern', copyAll: 'Diese Notizen kopieren', bk: 'Notizen mitnehmen', bkWeb: 'Für die Android-App kopieren', bkSave: 'Als Datei sichern', bkLoad: 'Aus Datei laden', bkPaste: 'Kopierte Notizen einfügen', bkCopied: 'Kopiert. In der App: Notizen, dann „Kopierte Notizen einfügen“.', bkSaved: 'Notizen gesichert', bkNew: n => n === 1 ? '1 neue Notiz geladen' : `${n} neue Notizen geladen`, bkBad: 'Darin sind keine Notizen aus dieser Bibel.', none: 'Noch nichts markiert. Halte ein Wort gedrückt und zieh dann über den Text.', ex: 'Beispiel', enter: 'Hineingehen', back: 'Zurück', next: 'Weiter', read: 'Weiterlesen', done: (a, b) => `Szene ${a} von ${b} ganz gesehen`, end: b => `Hier endet ${b}.`, other: 'Anderes Buch', fail: 'Das Buch konnte nicht geladen werden. Prüf deine Verbindung.', mark: 'Zum Lesezeichen: Kapitel', hint2: 'Tippe auf eine Seite, um sie zu vergrößern.', hint1: 'Wische zum Blättern. Halte ein Wort, um es zu markieren.', look: 'Darstellung', paper: 'Papier', white: 'Weiß', warm: 'Warm', night: 'Nacht', view: 'Ansicht', two: 'Zwei Seiten', one: 'Eine Seite', zoom: 'Zoom', zless: 'Kleiner', zmore: 'Größer', zbook: 'Ganzes Buch', zpage: 'Ganze Seite', size: 'Schriftgröße', less: 'Schrift kleiner', more: 'Schrift größer', font: 'Schriftart', sample: 'Am Anfang schuf Gott Himmel und Erde.', sound: 'Ton', on: 'An', off: 'Aus', ot: 'Altes Testament', nt: 'Neues Testament', no: 'Kein Buch mit diesem Namen.', note: 'Notiz', copy: 'Kopieren', del: 'Entfernen', high: 'Markiert', under: 'Unterstrichen', gone: 'Entfernt', undo: 'Zurücknehmen', copied: 'Kopiert', nocopy: 'Kopieren ist hier gesperrt.', save: 'Sichern', cancel: 'Abbrechen', write: 'Schreib dir etwas auf …', pens: { sun: 'Gelb', rose: 'Rosa', sky: 'Blau', leaf: 'Grün', pen: 'Unterstreichen' }, a: { close: 'Zurück zu den Büchern', where: 'Kapitel wählen', aa: 'Darstellung', prev: 'Vorige Seite', next: 'Nächste Seite', marker: 'Markieren', ribbon: 'Lesezeichen', zi: 'Zoom einstellen', x: 'Schließen', live: 'Lebendige Szene', nogl: 'Dieses Gerät kann das Buch nicht zeichnen. Bitte versuch es mit einem neueren Browser.' } },
  en: { pick: 'Choose a book', find: 'Book or passage, like Luke 2', findL: 'Find a book or passage', which: 'Which Bible', cont: 'Continue reading', today: 'For today, Christmas', start: 'Start here', chap: 'chapters', scenes: 'Living scenes', scenesT: (a, b) => `Step inside and the picture follows the verses. You have seen ${a} of ${b} to the end.`, notes: 'My notes', notesIn: b => `Notes in ${b}`, allNotes: 'Notes from all books', copyAll: 'Copy these notes', bk: 'Take your notes along', bkWeb: 'Copy for the Android app', bkSave: 'Save to a file', bkLoad: 'Load from a file', bkPaste: 'Paste copied notes', bkCopied: 'Copied. In the app: notes, then “Paste copied notes”.', bkSaved: 'Notes saved', bkNew: n => n === 1 ? '1 new note loaded' : `${n} new notes loaded`, bkBad: 'There are no notes from this Bible in it.', none: 'Nothing marked yet. Press and hold a word, then drag across the text.', ex: 'Example', enter: 'Step inside', back: 'Back', next: 'Continue', read: 'Keep reading', done: (a, b) => `Scene ${a} of ${b} seen to the end`, end: b => `This is the end of ${b}.`, other: 'Another book', fail: 'This book could not be loaded. Check your connection.', mark: 'Go to my bookmark: chapter', hint2: 'Tap a page to enlarge it.', hint1: 'Swipe to turn the page. Hold a word to mark it.', look: 'Display', paper: 'Paper', white: 'White', warm: 'Warm', night: 'Night', view: 'View', two: 'Two pages', one: 'One page', zoom: 'Zoom', zless: 'Smaller', zmore: 'Larger', zbook: 'Whole book', zpage: 'Whole page', size: 'Text size', less: 'Smaller text', more: 'Larger text', font: 'Font', sample: 'In the beginning, God created the heavens and the earth.', sound: 'Sound', on: 'On', off: 'Off', ot: 'Old Testament', nt: 'New Testament', no: 'No book by that name.', note: 'Note', copy: 'Copy', del: 'Remove', high: 'Highlighted', under: 'Underlined', gone: 'Removed', undo: 'Undo', copied: 'Copied', nocopy: 'Copying is blocked here.', save: 'Save', cancel: 'Cancel', write: 'Write to yourself…', pens: { sun: 'Yellow', rose: 'Pink', sky: 'Blue', leaf: 'Green', pen: 'Underline' }, a: { close: 'Back to the books', where: 'Choose a chapter', aa: 'Display', prev: 'Previous page', next: 'Next page', marker: 'Highlight', ribbon: 'Bookmark', zi: 'Adjust zoom', x: 'Close', live: 'Living scene', nogl: 'This device cannot draw the book. Please try a newer browser.' } } };
const L = k => WORDS[set.tr][k];
function speak() { const w = WORDS[set.tr]; document.documentElement.lang = set.tr; for (const k of ['close', 'where', 'aa', 'prev', 'next', 'marker', 'ribbon', 'zi', 'x']) $(k).setAttribute('aria-label', w.a[k]); $('notes').setAttribute('aria-label', w.notes); $('snotes').setAttribute('aria-label', w.notes); $('moments').setAttribute('aria-label', w.scenes); $('sscenes').setAttribute('aria-label', w.scenes); $('dive').setAttribute('aria-label', w.a.live); $('bibles').setAttribute('aria-label', w.which); $('q').setAttribute('aria-label', w.findL); $('q').placeholder = w.find; $('st').textContent = w.pick; $('zs').setAttribute('aria-label', w.zoom); $('zm').setAttribute('aria-label', w.zless); $('zp').setAttribute('aria-label', w.zmore); $('zb').textContent = w.zbook; $('zf').textContent = w.zpage; $('db').textContent = w.back; $('save').textContent = w.save; $('cancel').textContent = w.cancel; $('note').placeholder = w.write; }
let ground = [1, 1, 1];
function dress() { const t = th(), q = Q(), b = document.documentElement; b.classList.toggle('night', !!t.night); b.style.setProperty('--bg', t.bg); b.style.setProperty('--acc', t.acc(q)); ground = rgb(t.tint(q)); b.style.setProperty('--tint', t.tint(q)); }

/* ---- geometry ---- */
let barT = 48, barB = 54, res = 3, slow = 0, vw, vh, dpr, G, S = 1, PT = false, spreadP = false, pw, cy, H, baseD, CR;
function sizeCanvas() { canvas.width = Math.round(vw * Math.min(dpr, res)); canvas.height = Math.round(vh * Math.min(dpr, res)); }
function measure() {
  vw = innerWidth; vh = innerHeight; dpr = Math.min(devicePixelRatio || 1, 3); sizeCanvas();
  const tb = barT = $('top').offsetHeight, bb = barB = $('bot').offsetHeight, aw = vw, ah = vh - tb - bb - 8, short = vh < 520;
  PT = vw < vh * .95; S = set.mode === 'one' && !(vw >= 860 && vw / vh > 1.05) ? 1 : 2; spreadP = S === 2 && PT;
  pw = S === 1 ? Math.min(aw - 20, ah / 1.22, 620) : PT ? (aw - 8) / 2 : Math.min((aw - 60) / 2, ah / (short ? .80 : 1.28), 600); const ph = Math.min(ah, pw * (S === 1 ? 1.86 : PT ? Math.min(1.6, ah / (aw - 10)) : 1.5)); // upright: one enlarged page fills the screen exactly
  pw = Math.round(pw * 2) / 2; cy = tb + 3 + ah * .5; H = ph / pw; baseD = vh / (2 * pw * Math.tan(FOV / 2)); { const w = Math.round(Math.min(vw * .56, vh * .70 / HC, 340)); CR = { w, x: (vw - w) / 2, y: (vh - w * HC) / 2 }; }
  const book = spreadP, gw = short && S === 2 ? Math.round(pw * 1.25) : Math.max(pw, book ? 356 : 268), gk = gw / pw; // small pages are typeset like large ones, then seen from further away
  const fn = (gw < 420 ? book ? 17 : 18 : 18.5) * SIZES[set.step], fs = Math.round(fn * font()[2] * 4) / 4;
  const gh = Math.round(ph * gk), tp = book ? 38 : short ? 26 : 44, bt = book ? 46 : short ? 42 : 56, nLines = Math.max(4, Math.round((gh - tp - bt) / (fn * (book ? 1.5 : 1.55))));
  G = { w: gw, h: gh, mx: book ? 28 : Math.round(clamp(gw * .085, 22, 56)), top: tp, bot: bt, fs, fn, font: family(font()), lh: (gh - tp - bt) / nLines, nl: 3, spread: S === 2, lang: set.tr };
}

/* ---- text ---- */
const PACK = [0, 3, 7, 12, 17, 20, 25, 39, 41, 44, 66], raw = new Map(), pagesOf = new Map(), pending = new Map();
const pk = b => `${set.tr}/${b}`;
function load(b) {
  if (b < 0 || b > 65) return Promise.resolve(null); const k = pk(b); if (raw.has(k)) return Promise.resolve(raw.get(k));
  const g = PACK.findIndex(n => n > b) - 1, f = `t/${set.tr}-${g}.json`, tr = set.tr;
  if (!pending.has(f)) pending.set(f, fetch(f).then(r => { if (!r.ok) throw 0; return r.json(); }).then(d => { const m = new Map(); for (const [n, c, v] of d) { if (!m.has(n)) m.set(n, []); m.get(n).push([c, v]); } m.forEach((v, n) => raw.set(`${tr}/${n}`, v)); }).finally(() => pending.delete(f)));
  return pending.get(f).then(() => raw.get(k));
}
function pages(b) { const k = pk(b); if (!pagesOf.has(k)) { const d = raw.get(k); if (!d) return null; pagesOf.set(k, Layout.book(b, d, G)); if (pagesOf.size > 4) pagesOf.delete(pagesOf.keys().next().value); } return pagesOf.get(k); }
function find(b, key) { const P = pages(b); if (!key) return 0; const c = Math.floor(key / 1e6); let i = P.findIndex(p => !p.title && !p.blank && p.k1 >= key); if (i < 0) i = P.length - 1; if (key % 1e6 === 1000 && P[i - 1]?.plate) i--; else if (key % 1e6 <= 1000 && !P[i].plate && P[i].k0 > key && P[i].ch !== c && i > 1) { i = P.findIndex(p => p.ch >= c && !p.title); } return S === 2 ? i & ~1 : i; }

/* ---- sheets: c = number of turned sheets; each flying sheet has t from 0 (right) to 1 (left) ---- */
let c = 100, anchor = { k: 100, b: pos.b, i: 0 }, flights = new Map(), oF = new Map(), oB = new Map(), leftOn = false;
function P(k) { let { b, i } = anchor; i += (k - anchor.k) * S; for (let g = 0; g < 70; g++) { if (b < 0 || b > 65) return null; const p = pages(b); if (!p) return { b, wait: 1 }; return i < 0 || i >= p.length ? null : { b, i }; } return null; }
const plus = (a, n) => a && !a.wait ? { b: a.b, i: a.i + n } : null;
const front = k => oF.has(k) ? oF.get(k) : S === 2 ? plus(P(k), 1) : P(k);
const back = k => oB.has(k) ? oB.get(k) : S === 2 ? P(k + 1) : null;

/* ---- page textures ---- */
const tx = new Map(), pad = document.createElement('canvas'), pc = pad.getContext('2d'); let blank, frame = 0, sel = null, zq = 1, jacket = null, lining = null;
// a word can be split over two pages: the bookmark belongs to the second
const ribbonOn = a => { const A = pages(a.b), p = A?.[a.i], n = A?.[a.i + 1]; return !!p && p.k0 <= ribbon.key && p.k1 >= ribbon.key && !(n && n.k0 === ribbon.key); };
const idOf = a => a && !a.wait ? `${a.b}/${a.i}` : '';
function paint(a, q) {
  const p = a && pages(a.b)?.[a.i], t = th(), g = a ? Covers.group(a.b) : Q(); pad.width = Math.round(G.w * q); pad.height = Math.round(G.h * q); pc.setTransform(pad.width / G.w, 0, 0, pad.height / G.h, 0, 0);
  Layout.draw(pc, p, G, { ...t, acc: t.acc(g) }, p ? { name: NAMES[set.tr][a.b], enter: L('enter'), b: a.b, q: g, no: a.i, side: S === 2 ? (a.i % 2 ? 'R' : 'L') : '', marks: marks.filter(m => m.tr === set.tr && m.b === a.b).map(m => ({ ...m, b: m.z })), sel: sel && sel.id === idOf(a) ? sel.r : null, ribbon: ribbon && ribbon.tr === set.tr && ribbon.b === a.b && ribbonOn(a) } : {});
}
const baseQ = () => { const q = Math.max(1.6, pw * dpr / G.w * 1.25); return Math.min(q, 1500 / G.w, 3000 / G.h); };
function face(a, now) {
  const id = idOf(a); if (!id) { if (!blank) { paint(null, .2); blank = { tex: Scene.upload(null, pad) }; } return blank; }
  let e = tx.get(id); const want = zq > 1 ? Math.min(baseQ() * (now ? zq : Math.min(zq, 2)), (now ? 2600 : 1800) / G.w, 3900 / G.h) : baseQ();
  if (!e || e.dirty || (now && e.q < want - .05)) { paint(a, want); e = e || {}; e.tex = Scene.upload(e.tex, pad); e.dirty = false; e.q = want; const p = pages(a.b)?.[a.i]; e.plate = p?.plate; e.solid = p?.title || p?.plate; if (e.plate) e.ink = rgb(Worlds.ink[e.plate] || '#ffffff'); tx.set(id, e); }
  e.used = frame; return e;
}
function trim(max = 9) { if (tx.size <= max) return; [...tx].filter(([, e]) => e.used < frame - 1).sort((a, b) => a[1].used - b[1].used).slice(0, tx.size - max).forEach(([k, e]) => { Scene.free(e.tex); tx.delete(k); }); }
function wipe() { tx.forEach(e => Scene.free(e.tex)); tx.clear(); if (blank) Scene.free(blank.tex); blank = null; }
const dirtyAll = () => { tx.forEach(e => e.dirty = true); wake(); };
let warmT; function warm() { clearTimeout(warmT); warmT = setTimeout(() => { if (flights.size || drag) return; for (const a of [front(c + 1), back(c), front(c - 1), back(c - 2)]) { const id = idOf(a); if (id && !tx.has(id)) { const e = face(a); if (e.plate) Scene.world(e.plate); warm(); return; } } }, 60); }
// the cover as a picture, for the shelf and for the book itself
function coverPic(b, w, cn = document.createElement('canvas')) { cn.width = Math.round(w); cn.height = Math.round(w * HC); const nm = NAMES[set.tr][b], put = () => Covers.draw(cn.getContext('2d'), cn.width, cn.height, b, nm); put(); if (!Covers.ready(b)) Covers.load(b).then(put).catch(() => {}); return cn; }
function bind() { jacket = { tex: Scene.upload(jacket?.tex, coverPic(vol, Math.min(1000, CR.w * dpr))) }; const cn = document.createElement('canvas'); cn.width = cn.height = 4; const x = cn.getContext('2d'); x.fillStyle = th().board(Q()); x.fillRect(0, 0, 4, 4); lining = { tex: Scene.upload(lining?.tex, cn) }; const v = vol; if (!Covers.ready(v)) Covers.load(v).then(() => { if (vol === v && !onShelf) { bind(); dirtyAll(); } }).catch(() => {}); }

/* ---- turning: a soft, heavy sheet that comes to rest without swinging ---- */
const K = 54, C = 14.7, bendK = .78, edge = []; for (let i = 0; i <= 100; i++) { const t = i / 100; let x = 0, z = 0; for (let s = 0; s < 30; s++) { const u = (s + .5) / 30, q = clamp(t * (1 + bendK) - bendK * (1 - u), 0, 1), f = Math.PI * q * q * (3 - 2 * q); x += Math.cos(f) / 30; z += Math.sin(f) / 30; } edge.push([x, z]); }
const edgeAt = t => { const i = clamp(t, 0, 1) * 100, a = Math.floor(i), b = Math.min(100, a + 1); return [lerp(edge[a][0], edge[b][0], i - a), lerp(edge[a][1], edge[b][1], i - a)]; };
const tForEdge = x => { let a = 0, b = 100; while (b - a > 1) { const m = (a + b) >> 1; edge[m][0] > x ? a = m : b = m; } return (a + (edge[a][0] - x) / Math.max(1e-6, edge[a][0] - edge[b][0])) / 100; };
async function ready(d) { const a = P(c + d); if (!a) return false; if (a.wait) { try { await load(a.b); } catch { tip(L('fail')); return false; } return !!P(c + d); } return true; }
async function turn(d) {
  if (!reading || cv < .9) return; if (!(await ready(d))) { if (d > 0) tip(L('end')(NAMES[set.tr][vol]), L('other'), toShelf, 7000); return; } closePop();
  if (calm) { c += d; settle(); return; }
  if (d > 0) { const f = flights.get(c) || { t: 0, v: 0, skew: .3 }; f.to = 1; f.drag = 0; flights.set(c, f); c++; } else { const f = flights.get(c - 1) || { t: 1, v: 0, skew: .3 }; f.to = 0; f.drag = 0; flights.set(c - 1, f); c--; }
  rustle(.8); updateBar(); wake();
}
// a jump, however far, is a single turn of the page
async function go(b, key) {
  try { await load(b); } catch { tip(L('fail')); return; }
  const cur = P(c), i = find(b, key); if (cur && cur.b === b && cur.i === i) return; if (cur && cur.b === b && Math.abs(cur.i - i) === S) return turn(Math.sign(i - cur.i));
  const near = goal.z >= 1.3, sd = sideFor(pages(b), i, key); flights.clear(); oF.clear(); oB.clear(); near ? focusPage(sd, goal.z) : resetZoom(); if (calm) { anchor = { k: c, b, i }; settle(); return; }
  const fw = !cur || i > cur.i, R = front(c), Lf = back(c - 1), to = fw ? c + 1 : c - 1; anchor = { k: to, b, i }; oF.set(c, R); oB.set(c - 1, Lf);
  flights.set(fw ? c : c - 1, { t: fw ? 0 : 1, v: 0, to: fw ? 1 : 0, skew: .3 }); c = to; rustle(1); updateBar(); wake();
}
let hold = null; const sideFor = (A, i, key) => key && A[i + 1] && !A[i + 1].blank && A[i].k1 < key ? 1 : 0;
function settle() {
  hold = null;
  const a = P(c); if (!a || a.wait) return; anchor = { k: c, ...a }; oF.clear(); oB.clear(); const p = pages(a.b)[a.i], q = S === 2 ? pages(a.b)[a.i + 1] : null, key = q && (q.drops || q.plate) && !p.drops && !p.plate ? q.k0 : p.k0;
  pos = { b: a.b, key: p.title ? 0 : key % 1e6 === 1000 ? key + 1 : key }; places[a.b] = pos.key; lastVol = a.b; store.set('places', places); store.set('last', lastVol); updateBar(); warm();
  if (diveNext && plateHere()?.p.plate === diveNext) { const id = diveNext; diveNext = null; setTimeout(() => enterDive(id), 350); }
  $('live').textContent = [p, q].filter(Boolean).map(z => z.title ? NAMES[set.tr][a.b] : Layout.text(z, 0, 1e12)).join(' ');
}
const shown = () => { const a = P(c); if (!a || a.wait) return []; return S === 2 ? [{ a, x: -1 }, { a: plus(a, 1), x: 0 }] : [{ a, x: 0 }]; };
function updateBar() { const a = P(c); if (!a || a.wait) return; const all = pages(a.b), p = all[a.i], q = S === 2 && all[a.i + 1], ps = [p, q].filter(o => o && !o.title && !o.blank), lo = ps.length ? ps[0].plate ? ps[0].ch : Math.floor(ps[0].k0 / 1e6) : 0, e = ps[ps.length - 1], hi = ps.length ? e.plate ? e.ch : Math.floor(e.k1 / 1e6) : 0;
  $('moments').hidden = !Worlds.LIST.some(m => m.b === a.b); const w = $('wt'); w.textContent = NAMES[set.tr][a.b] + (lo ? ' ' + lo + (hi > lo ? '–' + hi : '') : ''); w.style.fontSize = ''; if (w.scrollWidth > w.clientWidth && w.clientWidth) w.style.fontSize = Math.max(14, 20 * w.clientWidth / w.scrollWidth - .6) + 'px';
  $('prog').firstChild.style.transform = `scaleX(${clamp((a.i + S) / all.length, 0, 1)})`; $('ribbon').setAttribute('aria-pressed', ribbonHere()); }
const plateHere = () => shown().map(({ a, x }) => ({ a, x, p: a && pages(a.b)?.[a.i] })).find(o => o.p?.plate);
const ribbonHere = () => !!ribbon && ribbon.tr === set.tr && shown().some(({ a }) => { return a && ribbon.b === a.b && ribbonOn(a); });

/* ---- sound: everything is synthesised, nothing is downloaded ---- */
let ac, master, noiseB, amb = null, ambId = '';
function audio() { if (!set.sound) return null; try { if (!ac) { ac = new AudioContext(); master = ac.createGain(); master.connect(ac.destination); noiseB = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate); let d = noiseB.getChannelData(0), l = 0; for (let i = 0; i < d.length; i++) { l = l * .7 + (Math.random() * 2 - 1) * .3; d[i] = l; } }
  if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } }
function rustle(v) { const A = audio(); if (!A) return; const t = A.currentTime, len = .62, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(); s.buffer = noiseB; f.type = 'bandpass'; f.Q.value = .5; f.frequency.setValueAtTime(700, t); f.frequency.linearRampToValueAtTime(2300 * (.9 + Math.random() * .2), t + len * .4); f.frequency.linearRampToValueAtTime(600, t + len); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.15 * v, t + len * .3); g.gain.exponentialRampToValueAtTime(.001, t + len); s.connect(f).connect(g).connect(master); s.start(t, Math.random() * 3); s.stop(t + len + .05); }
function bell(chord, v = 1, len = 3.5) { const A = audio(); if (!A) return; const t = A.currentTime; chord.forEach((h, i) => { const o = A.createOscillator(), g = A.createGain(), t0 = t + i * .09; o.frequency.value = h; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.05 * v / (1 + i * .2), t0 + .02); g.gain.exponentialRampToValueAtTime(.0004, t0 + len); o.connect(g).connect(master); o.start(t0); o.stop(t0 + len + .1); }); }
// the air of a living scene: a little wind or water, and one soft held chord
function mood() { const id = !set.sound || document.hidden || !dive.on ? '' : dive.id; if (id === ambId) return; fadeAmb(); ambId = ''; if (!id) return; const A = audio(); if (!A) return; ambId = id;
  const G = A.createGain(), t = A.currentTime, N = [], m = Worlds.by(id).sound, s = A.createBufferSource(), f = A.createBiquadFilter(), g = A.createGain(), l = A.createOscillator(), lg = A.createGain(); G.gain.setValueAtTime(0, t); G.connect(master); s.buffer = noiseB; s.loop = true; f.type = 'lowpass'; f.frequency.value = m.hz * 1.6; f.Q.value = m.q; g.gain.value = m.g * .6; l.frequency.value = m.lfo; lg.gain.value = m.g * .33; l.connect(lg).connect(g.gain); s.connect(f).connect(g).connect(G); s.start(); l.start(); N.push(s, l);
  const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; lp.connect(G); m.chord.slice(1).forEach((h, i) => { for (const dt of [-4, 5]) { const o = A.createOscillator(), og = A.createGain(), v = A.createOscillator(), vg = A.createGain(); o.type = 'triangle'; o.frequency.value = h; o.detune.value = dt; og.gain.value = .032; v.frequency.value = .05 + i * .021; vg.gain.value = .018; v.connect(vg).connect(og.gain); o.connect(og).connect(lp); o.start(); v.start(); N.push(o, v); } });
  G.gain.linearRampToValueAtTime(1, t + 2.6); amb = { G, N, lp }; }
function fadeAmb() { if (!amb || !ac) return; const { G, N } = amb, t = ac.currentTime; amb = null; G.gain.cancelScheduledValues(t); G.gain.setValueAtTime(G.gain.value, t); G.gain.linearRampToValueAtTime(0, t + 1.1); N.forEach(n => n.stop(t + 1.2)); }
function swell() { if (amb?.lp && ac) { const t = ac.currentTime, f = amb.lp.frequency; f.cancelScheduledValues(t); f.setValueAtTime(f.value, t); f.linearRampToValueAtTime(2400, t + .7); f.linearRampToValueAtTime(700, t + 5); } }

/* ---- zoom ---- */
let reading = false, cv = 0, view = { z: 1, x: 0, y: 0 }, goal = { z: 1, x: 0, y: 0 };
const cxp = () => S === 2 ? 0 : .5;
function bound(g) { const w = pw * (S === 2 ? 2.06 : 1.02) * g.z, h = pw * H * g.z, mx = Math.max(0, (w - vw) / 2 + 12), my = Math.max(0, (h - (vh - 106)) / 2 + 12); g.x = clamp(g.x, -mx, mx); g.y = clamp(g.y, -my, my); return g; }
function zoomTo(z, sx = vw / 2, sy = cy, snap) { z = clamp(z, .85, 5); const k = z / goal.z; goal.x = (goal.x - (sx - vw / 2)) * k + (sx - vw / 2); goal.y = (goal.y - (sy - cy)) * k + (sy - cy); goal.z = z; if (z <= 1) { goal.x = goal.y = 0; if (spreadP && marker) setMarker(false); } bound(goal); if (snap) Object.assign(view, goal); zoomed(); }
function zoomed() { closePop(); showZoom(); sharpen(); wake(); }
// bring one page of the open book close: side 0 left, 1 right
// fitZ: one page exactly as wide as an upright phone. big: the size this reader chose last.
const fitZ = () => (vw - 10) / pw, tiny = () => spreadP && goal.z < 1.3, snug = () => spreadP && goal.z >= 1.3 && goal.z <= fitZ() + .04, sideOf = x => x > 0 ? 0 : 1, big = () => spreadP ? set.zp || fitZ() : set.zl || 1.8;
const keepZoom = () => { if (goal.z >= 1.3) { set[spreadP ? 'zp' : 'zl'] = Math.abs(goal.z - fitZ()) < .04 && spreadP ? 0 : +goal.z.toFixed(2); saveSet(); } };
// show one page from its beginning: in the middle if it fits, otherwise from its top left corner
function focusPos(side, z) { const w = pw * z, wide = w > vw - 8; return bound({ z, x: S === 1 ? wide ? (w - vw) / 2 + 5 : 0 : side ? wide ? 5 - vw / 2 : -w / 2 : wide ? 5 + w - vw / 2 : w / 2, y: w * H > vh - barT - barB - 4 ? 1e4 : 0 }); }
function focusPage(side, z = big()) { goal = focusPos(side, z); zoomed(); }
async function step(d, gx = goal.x) { if (goal.z < 1.3) return turn(d); const z = goal.z, two = S === 2 && 2 * pw * z > vw + 20, side = sideOf(gx); if (two && (d > 0 ? !side : side)) return focusPage(d > 0 ? 1 : 0, z); const k = c; await turn(d); if (c !== k) focusPage(two && d < 0 ? 1 : 0, z); }
// the zoom panel: the page being read stays in view while it grows
const ZMAX = 4; let zside = 0;
function slideTo(z) {
  z = clamp(z, 1, ZMAX); if (goal.z >= 1.3 && Math.abs(goal.x) > 2) zside = sideOf(goal.x);
  const p = focusPos(zside, goal.z), moved = goal.z > 1.02 && Math.hypot(p.x - goal.x, p.y - goal.y) > 4; // the reader has moved the page: grow around what is in view
  z < 1.02 ? zoomTo(1) : moved ? zoomTo(z) : focusPage(zside, z); keepZoom();
}
function showZoom() { const p = Math.round(goal.z * 100); $('zs').value = clamp(p, 100, ZMAX * 100); $('zs').style.setProperty('--p', clamp((p - 100) / (ZMAX - 1), 0, 100) + '%'); $('zs').setAttribute('aria-valuetext', p + ' %'); $('zv').textContent = p + ' %'; $('zm').disabled = p <= 100; $('zp').disabled = p >= ZMAX * 100; $('zb').setAttribute('aria-pressed', p <= 100); $('zf').setAttribute('aria-pressed', spreadP && Math.abs(goal.z - fitZ()) < .04); $('zf').hidden = !spreadP; }
function zoomPanel(on) { if (on) { closePop(); setMarker(false); zside = goal.z < 1.3 ? firstSide() : sideOf(goal.x); $('tip').hidden = true; showZoom(); } $('zoom').hidden = !on; $('zi').setAttribute('aria-expanded', on); }
$('zs').oninput = () => slideTo($('zs').value / 100); $('zm').onclick = () => slideTo(Math.round(goal.z * 10 - 1) / 10); $('zp').onclick = () => slideTo(Math.round(goal.z * 10 + 1) / 10); $('zb').onclick = () => zoomTo(1); $('zf').onclick = () => slideTo(fitZ());
function resetZoom() { goal = { z: 1, x: 0, y: 0 }; showZoom(); sharpen(); }
let shT; function sharpen() { clearTimeout(shT); shT = setTimeout(() => { zq = clamp(goal.z, 1, 4); wake(); }, 180); }
const toPage = (sx, sy) => ({ x: cxp() + (sx - vw / 2 - view.x) / (pw * view.z), y: (sy - cy - view.y) / (pw * view.z) + H / 2 });
const toScreen = (x, y) => ({ x: vw / 2 + view.x + (x - cxp()) * pw * view.z, y: cy + view.y + (y - H / 2) * pw * view.z });
function at(sx, sy) { const p = toPage(sx, sy); for (const s of shown()) if (s.a && p.x >= s.x && p.x < s.x + 1 && p.y > -.02 && p.y < H + .02) return { a: s.a, sx: s.x, p: pages(s.a.b)?.[s.a.i], x: (p.x - s.x) * G.w, y: p.y * G.w, u: p.x }; return null; }

/* ---- living scenes: K is the state of the picture, eased towards the verse being read ---- */
let dive = { on: false, v: 0, p: 0, i: 0, id: null, lines: [], x: 0 }, diveNext = null; const worlds = {};
const worldOf = id => worlds[id] ||= { K: [...Worlds.by(id).rest], to: [...Worlds.by(id).rest], pulse: 0 };
function linesOf(m) { const out = []; let vi = 0; for (const [ch, a, b] of m[set.tr]) { const row = raw.get(pk(m.b))?.find(r => r[0] === ch); if (!row) continue; for (const [v, t] of row[1]) { if (v < a || v > b || !v) continue; const txt = t.replaceAll('\u00ad', '').split(' ').filter(w => !/^[¶‖‗¤]$/.test(w)).join(' '); let parts = ['']; for (const p of txt.split(/(?<=[;:.!?,][”"’]?) /)) { const l = parts.length - 1; if ((parts[l] + ' ' + p).length > 118 && parts[l].length > 28) parts.push(p); else parts[l] = (parts[l] + ' ' + p).trim(); } parts.forEach((s, j) => out.push({ s, ch, v, vi, first: !j, last: j === parts.length - 1 })); vi++; } } return out; }
// where the picture sits: everything that the text panel leaves free
function region() { const p = $('pan'), top = p.offsetTop, left = p.offsetLeft, m = 10; return top > 40 ? { x: m, y: m, w: vw - 2 * m, h: top - m } : { x: m, y: m, w: left - 2 * m, h: vh - 2 * m }; }
async function enterDive(id) {
  if (dive.on || !reading) return; const m = Worlds.by(id), h = plateHere(); if (h?.p.plate !== id) return; closePop(); zoomPanel(false); setMarker(false); if (goal.z !== 1) resetZoom(); $('tip').hidden = true;
  Object.assign(dive, { on: true, id, m, x: h.x, lines: linesOf(m), i: -1 }); document.body.classList.add('diving'); $('dive').classList.add('on'); dive.r = region(); $('seg').innerHTML = dive.lines.map(() => '<i></i>').join(''); $('line').innerHTML = ''; mood(); rustle(.5); wake(); setTimeout(() => dive.on && dive.id === id && dive.i < 0 && say(0), calm ? 50 : 720); $('dn').focus({ preventScroll: true });
}
function say(i) {
  if (!dive.on || i < 0) return; if (i >= dive.lines.length) { const plateRight = S === 2 && dive.x === 0; leaveDive(); if (S === 1 || plateRight) setTimeout(() => turn(1), calm ? 60 : 850); return; }
  const m = dive.m, l = dive.lines[i], w = worldOf(dive.id), fwd = i > dive.i; dive.i = i; w.to = [...(l.last && m.last?.[l.vi] || m.k[Math.min(l.vi, m.k.length - 1)])];
  const hit = m.last?.[l.vi] ? l.last && m.flash === l.vi : l.first && (m.flash === l.vi || m.flash2 === l.vi); if (hit && fwd) { w.pulse = 1; bell(m.sound.chord.map(h => h * 4).slice(1), 1.1, 5); swell(); } else if (fwd && i) bell([m.sound.chord[3 + i % 2] * 2], .4, 2.5);
  let k = 0; $('line').innerHTML = `<small>${esc(NAMES[set.tr][m.b])} ${l.ch}${set.tr === 'de' ? ',' : ':'}${l.v}</small><p>${l.s.split(' ').map(t => `<b style="animation-delay:${(k++ * .055).toFixed(2)}s">${esc(t)}</b>`).join(' ')}</p>`; $('line').scrollTop = 0;
  [...$('seg').children].forEach((e, j) => e.classList.toggle('d', j <= i)); const end = i === dive.lines.length - 1; $('dn').textContent = L(end ? 'read' : 'next'); if (end && !found.has(dive.id)) { found.add(dive.id); store.set('found', [...found]); setTimeout(() => { if (dive.on) tip(L('done')(found.size, Worlds.LIST.length)); }, 2200); } wake();
}
function leaveDive() { if (!dive.on) return; $('tip').hidden = true; dive.on = false; worldOf(dive.id).to = [...dive.m.rest]; document.body.classList.remove('diving'); $('dive').classList.remove('on'); $('line').innerHTML = ''; mood(); rustle(.5); wake(); }
$('dn').onclick = e => { e.stopPropagation(); say(dive.i + 1); }; $('db').onclick = e => { e.stopPropagation(); leaveDive(); }; $('dive').onclick = e => say(dive.i + (e.clientX < vw * .24 ? -1 : 1));
function stepDive(dt) { let live = false; const g = dive.on ? 1 : 0; if (dive.p !== g) { dive.p = calm ? g : clamp(dive.p + Math.sign(g - dive.p) * dt / .8, 0, 1); live = true; } dive.v = ease(dive.p); if (dive.on) live = true;
  for (const id in worlds) { const w = worlds[id]; for (let i = 0; i < 4; i++) { const d = w.to[i] - w.K[i]; if (Math.abs(d) > .001) { w.K[i] += d * (calm ? 1 : 1 - Math.exp(-dt * 1.3)); if (dive.on || dive.p) live = true; } else w.K[i] = w.to[i]; } w.pulse = Math.max(0, w.pulse - dt / 2.6); }
  return live; }

/* ---- frame ---- */
let raf = 0, last = 0, time = 0, busyTill = 0, tick = 0, onShut = null;
function wake(ms = 0) { busyTill = Math.max(busyTill, performance.now() + ms); if (!raf) { last = performance.now(); raf = requestAnimationFrame(loop); } }
function loop(now) {
  raf = 0; const gap = now - last, dt = Math.min(.034, gap / 1000); last = now; time += calm ? 0 : dt; let live = false;
  if ((flights.size || dive.p === 1) && res > 1.5) { slow = slow * .94 + Math.min(gap, 90) * .06; if (slow > 25) { res = res > 2 ? 2 : 1.5; slow = 0; sizeCanvas(); } }
  for (const [k, f] of [...flights].sort((a, b) => a[0] - b[0])) {
    if (f.drag) { f.t += (f.want - f.t) * (1 - Math.exp(-dt * 26)); live = true; continue; }
    for (let i = 0; i < 4; i++) { f.v += (K * (f.to - f.t) - C * f.v) * dt / 4; f.t += f.v * dt / 4; }
    if (f.to ? f.t > .9965 : f.t < .0035) { flights.delete(k); if (!flights.size) settle(); } live = true;
  }
  const ks = [...flights.keys()].sort((a, b) => a - b); for (let i = ks.length - 2; i >= 0; i--) { const a = flights.get(ks[i]), b = flights.get(ks[i + 1]); if (a.t < b.t) a.t = b.t; }
  const g = reading ? 1 : 0; if (cv !== g) { cv = calm ? g : clamp(cv + Math.sign(g - cv) * dt / (g ? 1.15 : .8), 0, 1); live = true; if (cv === 0 && onShut) { const f = onShut; onShut = null; setTimeout(f, 0); } }
  const zs = calm ? 1 : 1 - Math.exp(-dt * 14); for (const k of ['z', 'x', 'y']) { const d = goal[k] - view[k]; if (Math.abs(d) > (k === 'z' ? .0008 : .15)) { view[k] += d * zs; live = true; } else view[k] = goal[k]; }
  for (const m of marks) if (m.anim !== undefined && m.anim < 1) { m.anim = Math.min(1, m.anim + dt / .28); if (m.anim >= 1) delete m.anim; for (const s of shown()) { const e = tx.get(idOf(s.a)); if (e) e.dirty = true; } live = true; }
  if (drag || sel?.drag) live = true; if (stepDive(dt)) live = true; if (onShelf) return; const alive = !calm && !!plateHere(); tick++;
  if (live || now < busyTill || !(tick % 2)) draw(); if (!raf && (live || now < busyTill || alive)) raf = requestAnimationFrame(loop);
}
const mapFor = (cx, cy_, w, h) => [cx, cy_, Math.min(w * 1.67, h / .9)];
// on a page the lettering needs room below the figures; returns [height of the middle, scale]
const plateMap = (w, h) => { const b = Math.min(h * .42, 172 * w / G.w), s = Math.min(w * 1.67, (h - b) / .8); return [Math.max(h / 2, b + .42 * s), s]; };
function draw() {
  frame++; const t = th(), q = Q(), ks = [...flights.keys()].sort((a, b) => a - b), m = ks.length ? ks[0] : c, M = ks.length ? ks[ks.length - 1] : c - 1, still = !ks.length, list = [], o = ease(cv), Hr = lerp(HC, H, part(cv, .34, .92)), ink = part(cv, .62, 1), ex = .016 * part(cv, .5, 1);
  const wrap = e => e && (e.solid || cv === 1 ? e : { ...e, rev: ink });
  const add = (k, tt, bend, skew = 0) => list.push({ t: tt, k: bend, skew, front: tt < 1 ? wrap(face(front(k), still)) : null, back: tt > 0 ? wrap(face(back(k), still)) : null });
  if (cv > 0) add(M + 1, 0, bendK); const jac = { t: cv, k: 0, ex, rad: .045, front: jacket, back: lining }, lf = () => cv === 1 ? add(m - 1, 1, bendK) : list.push({ t: cv, k: 0, back: wrap(face(back(m - 1), still)) });
  if (cv < 1) { list.push(jac); if (cv > .5) lf(); } else lf();
  const sh = new Float32Array(16); if (cv > 0 && cv < 1) { const f = Math.PI * o; sh.set([Math.cos(f), Math.sin(f), 1, 0]); }
  ks.map(k => [k, clamp(flights.get(k).t, .0004, .9996)]).sort((a, b) => (a[1] < .5 ? -a[0] : a[0]) - (b[1] < .5 ? -b[0] : b[0])).forEach(([k, tt], i) => { add(k, tt, bendK, flights.get(k).skew); if (i < 4) { const [x, z] = edgeAt(tt); sh.set([x, z, 1, 0], i * 4); } });
  // living pictures that are visible on a page right now
  const px = Math.min(dpr, res), slots = new Map(), plates = [], sc = lerp(CR.w, pw * view.z, o);
  if (dive.v < .999) for (const g of list) for (const e of [g.front, g.back]) if (e?.plate) { if (!slots.has(e.plate) && slots.size < 2) { const sl = slots.size ? 'pb' : 'pa', w = worldOf(e.plate); slots.set(e.plate, sl); const W = Math.round(Math.min(720, pw * px * Math.min(view.z, 1.6))), h = Math.round(W * H); plates.push({ slot: sl, id: e.plate, w: W, h, s: plateMap(W, h)[1], cy: plateMap(W, h)[0], t: time, k: w.K, pulse: w.pulse }); } e.slot = slots.get(e.plate); }
  const X = lerp(vw / 2, vw / 2 + view.x, o), Y = lerp(vh / 2, cy + view.y, o), cx = lerp(.5, cxp(), o), V = [2 * sc / vw, 2 * sc / vh, 2 * X / vw - 1 - cx * 2 * sc / vw, 1 - 2 * Y / vh];
  // shadow, boards and the edges of the pages below
  const x0 = -part(cv, .5, 1) * (1 + ex), e = ex, h2 = Hr / 2 + e, bd = [...rgb(t.board(q)), 1], flats = [{ r: [x0, -h2 - .05, 1 + e, h2 - .05], c: [.06, .08, .15, t.sh], soft: .11, rad: .05 }, { r: [x0, -h2 - .012, 1 + e, h2 - .012], c: [.06, .08, .15, t.sh * .6], soft: .025, rad: .03 }];
  if (cv > .02) flats.push({ r: [x0, -h2, 1 + e, h2], c: bd, rad: .03 }); if (cv > .5) { const pe = [...rgb(mixHex(t.paper, t.ink, .14)), 1], n = (P(c)?.i || 0) / Math.max(1, (pages(vol)?.length || 1) - 1); flats.push({ r: [cv === 1 ? -1 - e * .75 * n : 0, -Hr / 2, 1 + e * .75 * (1 - n), Hr / 2], c: pe, rad: .02 }); }
  let D = { v: 0 }; if (dive.p > 0) { const w = worldOf(dive.id), v = dive.v, r = dive.r, A = toScreen(dive.x + .5, H / 2), a = { x: A.x - pw / 2, y: A.y - pw * H / 2, w: pw, h: pw * H }, R = {}; for (const k in a) R[k] = lerp(a[k], r[k], v) * px; const pm = plateMap(a.w, a.h), mx = R.x + R.w / 2, my = canvas.height - R.y - R.h / 2; D = { v, id: dive.id, rect: [mx, my, R.w / 2, R.h / 2], rad: lerp(4, 26, v) * px, map: [mx, my + lerp((pm[0] - a.h / 2) * px, 0, v), lerp(pm[1], mapFor(0, 0, r.w, r.h)[2], v) * px], t: time, k: w.K, pulse: w.pulse }; }
  const bg = rgb(t.bg), gd = ground.map((v, i) => lerp(lerp(bg[i], v, 1), bg[i], dive.v));
  Scene.render({ w: canvas.width, h: canvas.height, ground: gd, V, H: Hr, dist: baseD, flats, shadows: sh, pages: list, plates, night: t.night, paper: rgb(t.paper), rad: .025, dive: D, bars: cv === 1 && view.z > 1.01 ? [Math.round(barT * px), Math.round(barB * px)] : null }); trim();
}

/* ---- the library: choose one book, read only that one ---- */
let onShelf = true, busy = false, tile = null; const tiles = new Map();
const xmas = (() => { const d = new Date(); return d.getMonth() === 11 && d.getDate() >= 24 && d.getDate() <= 26; })();
const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.800 14.600 9l6.600.5-5 4.300 1.500 6.500-5.700-3.500-5.700 3.500 1.500-6.500-5-4.300L9.400 9z"/></svg>', snaps = {}, snap = id => snaps[id] ||= Scene.snap(id, 440, 550, 610);
function setVolume(b, key) { vol = b; pos = { b, key: key ?? places[b] ?? 0 }; ribbon = ribbons[`${set.tr}/${b}`] || null; flights.clear(); oF.clear(); oB.clear(); c = 100; anchor = { k: c, b, i: 0 }; reading = false; cv = 0; Object.assign(view, { z: 1, x: 0, y: 0 }); resetZoom(); pagesOf.clear(); wipe(); dress(); measure(); bind(); bare(); }
const bare = () => Scene.render({ w: canvas.width, h: canvas.height, ground, plates: [], flats: [], pages: [], V: [1, 1, 0, 0], H: 1, dist: 9, night: 0, paper: [1, 1, 1], shadows: new Float32Array(16), rad: 0, dive: { v: 0 } });
// a picture of the cover travels between its place in the library and the middle of the screen
function fly(from, to, ms) { const el = document.createElement('div'); el.className = 'fly'; el.style.width = CR.w + 'px'; el.style.height = CR.w * HC + 'px'; el.append(coverPic(vol, Math.min(1000, CR.w * dpr))); document.body.append(el); const f = r => `translate(${r.x}px,${r.y}px) scale(${r.w / CR.w})`; el.style.transform = f(to); const an = el.animate([{ transform: f(from), opacity: from.o ?? 1 }, { transform: f(to), opacity: to.o ?? 1 }], { duration: ms, easing: 'cubic-bezier(.3,.0,.1,1)' }); return { el, done: an.finished.catch(() => {}) }; }
const rectOf = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width }; }, small = () => ({ x: CR.x + CR.w * .06, y: CR.y + CR.w * .09, w: CR.w * .88, o: 0 });
async function pick(b, key, scene) {
  if (busy) return; busy = true; audio(); rustle(.6); $('tip').hidden = true; setVolume(b, key); diveNext = scene || null; const t = onShelf ? tiles.get(b) : null, r = t && t.offsetParent ? rectOf(t) : null, seen = r && r.y > -r.w && r.y < vh; let f = null;
  if (!calm) { f = fly(seen ? r : small(), CR, seen ? 520 : 380); if (seen) t.style.visibility = 'hidden'; } $('shelf').classList.add('gone'); await new Promise(r => setTimeout(r, 30));
  try { await Promise.all([load(b), fonts, Covers.load(b).catch(() => {})]); } catch { f?.el.remove(); if (t) t.style.visibility = ''; onShelf = true; shelfOpen(); busy = false; tip(L('fail')); return; }
  bind(); pages(b); anchor = { k: c, b, i: find(b, pos.key) }; await f?.done; onShelf = false; $('shelf').hidden = true; if (t) t.style.visibility = ''; draw(); f && requestAnimationFrame(() => requestAnimationFrame(() => f.el.remove()));
  reading = true; document.body.classList.add('reading'); updateBar(); rustle(1); bell([392, 523.3, 659.3], .7, 3); wake(); setTimeout(() => { if (reading) settle(); busy = false; if (reading && !dive.on && !diveNext && !scene && !store.get('hint5', 0)) { tip(L(spreadP ? 'hint2' : 'hint1'), '', null, 6500); store.set('hint5', 1); } }, calm ? 40 : 1250);
}
function shut_(then) { if (dive.on) leaveDive(); zoomPanel(false); $('tip').hidden = true; closePop(); setMarker(false); resetZoom(); if (flights.size) { flights.clear(); settle(); } reading = false; document.body.classList.remove('reading'); rustle(.8); onShut = then; wake(); }
function shelfOpen() { shelf(); $('shelf').hidden = false; void $('shelf').offsetWidth; $('shelf').classList.remove('gone'); }
function toShelf() {
  if (!reading || busy) return; busy = true; shut_(async () => { shelf(); const sf = $('shelf'); sf.hidden = false; const t = tiles.get(vol); let r = rectOf(t); if (r.y < 70 || r.y + r.w * 1.5 > vh) { sf.scrollTop += r.y - (vh - r.w * 1.5) / 2; r = rectOf(t); } if (calm) { sf.classList.remove('gone'); onShelf = true; busy = false; return; }
    t.style.visibility = 'hidden'; const f = fly(CR, r, 480); requestAnimationFrame(() => requestAnimationFrame(bare)); void sf.offsetWidth; sf.classList.remove('gone'); await f.done; t.style.visibility = ''; f.el.remove(); onShelf = true; busy = false; });
}
// open a passage from anywhere: turn there, or put this book back and take the right one
function openAt(b, key, scene) { if (!onShelf && reading && vol === b) { diveNext = scene || null; go(b, key); } else if (onShelf) pick(b, key, scene); else shut_(() => { pick(b, key, scene); }); }
let coverT; function shelf() {
  const de = set.tr === 'de', N = NAMES[set.tr]; speak(); dress(); document.querySelectorAll('#bibles button').forEach(b => b.setAttribute('aria-pressed', b.dataset.tr === set.tr));
  const place = b => { const k = Math.floor((places[b] || 0) / 1e6); return N[b] + (k ? ' ' + k : ''); }, s = xmas ? 'LUK2' : lastVol === null ? 'GEN1' : null, m = s && Worlds.by(s);
  $('pins').innerHTML = (m ? `<button class="feat" data-p="${m.b}" data-k="${m.ch * 1e6 + 1000}" data-s="${s}"><canvas></canvas><span><small>${L(xmas ? 'today' : 'start')}</small>${esc(m.name[set.tr])}</span></button>` : '') + (lastVol !== null ? (q => `<button class="cont" data-p="${lastVol}" style="--g:${q.g};--t:${q.t}"><canvas></canvas><span><small>${L('cont')}</small>${esc(place(lastVol))}</span></button>`)(Covers.group(lastVol)) : '');
  $('chips').innerHTML = Covers.GROUPS.map(g => `<button data-j="${g.id}"><i style="--c:${g.g}"></i>${g[set.tr]}</button>`).join('');
  $('rows').innerHTML = Covers.GROUPS.map(g => `<section id="g-${g.id}"><h2>${g[set.tr]}</h2><div class="set">${N.slice(g.from, g.to).map((n, i) => { const b = g.from + i, m = Worlds.LIST.find(m => m.b === b); return `<button data-p="${b}" aria-label="${esc(n)}, ${chaps(b, set.tr)} ${L('chap')}"><canvas></canvas>${m ? `<span class="st ${found.has(m.id) ? 'got' : ''}">${STAR}</span>` : ''}${ribbons[`${set.tr}/${b}`] ? '<i class="bm"></i>' : ''}</button>`; }).join('')}</div></section>`).join('');
  tiles.clear(); const L_ = [...$('rows').querySelectorAll('.set button')]; L_.forEach(e => tiles.set(+e.dataset.p, e)); if (lastVol !== null) L_.sort((a, b) => Math.abs(a.dataset.p - vol) - Math.abs(b.dataset.p - vol)); const w = (innerWidth >= 700 ? 160 : 118) * Math.min(devicePixelRatio || 1, 2.5); clearTimeout(coverT); let i = 0; const some = n => { for (; n-- && i < L_.length; i++) coverPic(+L_[i].dataset.p, w, L_[i].querySelector('canvas')); if (i < L_.length) coverT = setTimeout(() => some(8), 12); }; some(onShelf && lastVol === null ? 16 : 12);
  const fc = $('pins').querySelector('.feat canvas'); if (fc) { const r = fc.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, 2), w = Math.round((r.width || 328) * k), h = Math.round((r.height || 172) * k), key = `${s}/${w}/${h}`, im = snaps[key] ||= Scene.snap(s, w, h, h / .84, w * .74); fc.width = w; fc.height = h; const x = fc.getContext('2d'); x.drawImage(im, 0, 0); const gr = x.createLinearGradient(0, 0, w * .9, 0); gr.addColorStop(0, '#0a0c2a99'); gr.addColorStop(1, '#0a0c2a00'); x.fillStyle = gr; x.fillRect(0, 0, w, h); }
  const cc = $('pins').querySelector('.cont canvas'); if (cc) coverPic(lastVol, 110 * Math.min(devicePixelRatio || 1, 2.5), cc);
  search();
}
function search() { const v = $('q').value.trim(); $('hits').hidden = !v; $('rows').hidden = $('pins').hidden = $('chips').hidden = !!v; if (v) $('hits').innerHTML = `<div class="bk">${books(v)}</div>`; }
$('q').oninput = search; $('q').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('hits').querySelector('button')?.click(); } };
$('shelf').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.tr) { if (d.tr !== set.tr) { set.tr = d.tr; saveSet(); shelf(); } } else if (d.j) $('g-' + d.j).scrollIntoView({ behavior: calm ? 'auto' : 'smooth' }); else if (d.p) pick(+d.p, d.k ? +d.k : undefined, d.s); else if (d.b) { const i = +d.b; $('q').value = ''; $('q').blur(); search(); pick(i, d.c ? Math.min(+d.c, chaps(i, set.tr)) * 1e6 + +d.v * 1e3 : undefined); } });
$('snotes').onclick = () => { audio(); notesPanel(true); }; $('sscenes').onclick = () => { audio(); scenes(); };

/* ---- pointer ---- */
let drag = null, ptr = new Map(), pinch = null, press = null, holdT, marker = false, lastTap = 0;
function setMarker(on) { marker = on; $('marker').setAttribute('aria-pressed', on); canvas.classList.toggle('mark', on); if (on) showPens(); else if (!$('pop').hidden && $('pop').dataset.k === 'pens') closePop(); }
function beginSel(h, e) { const r = Layout.hit(h.p, G, h.x, h.y); if (!r || !h.p.lines.length) return false; closePop(); sel = { id: idOf(h.a), a: h.a, sx: h.sx, from: r.key, r: [r.key, r.key], drag: true }; tx.get(sel.id).dirty = true; wake(); try { navigator.vibrate?.(8); } catch {} return true; }
function moveSel(e) { const p = toPage(e.clientX, e.clientY - (e.pointerType === 'touch' && !marker ? 14 : 0)), h = Layout.hit(pages(sel.a.b)[sel.a.i], G, clamp(p.x - sel.sx, 0, 1) * G.w, p.y * G.w); if (h) { const r = [Math.min(sel.from, h.key), Math.max(sel.from, h.key)]; if (r[0] !== sel.r[0] || r[1] !== sel.r[1]) { sel.r = r; tx.get(sel.id).dirty = true; wake(); } } }
canvas.addEventListener('pointerdown', e => {
  if (dive.on || !reading || cv < 1) return; if (e.button) return; try { canvas.setPointerCapture(e.pointerId); } catch {} ptr.set(e.pointerId, e); clearTimeout(holdT);
  if (ptr.size === 2) { cancelDrag(); if (sel?.drag) { sel = null; dirtyAll(); } press = null; const [a, b] = [...ptr.values()]; pinch = { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), z: goal.z, mx: (a.clientX + b.clientX) / 2, my: (a.clientY + b.clientY) / 2 }; closePop(); return; }
  if (ptr.size > 2) return; const h = at(e.clientX, e.clientY); press = { x: e.clientX, y: e.clientY, t: performance.now(), h, gx: goal.x, gy: goal.y, vx: 0, lx: e.clientX, lt: e.timeStamp };
  if (flights.size) return; if (marker && h) { if (beginSel(h, e)) { press.sel = 1; } return; }
  if (e.pointerType === 'touch' && !tiny()) holdT = setTimeout(() => { if (press && !drag && press.h && Layout.hit(press.h.p, G, press.h.x, press.h.y)?.near && beginSel(press.h, e)) press.sel = 1; }, 360);
});
canvas.addEventListener('pointermove', e => {
  if (!reading) return; if (ptr.has(e.pointerId)) ptr.set(e.pointerId, e);
  if (pinch && ptr.size >= 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), mx = (a.clientX + b.clientX) / 2, my = (a.clientY + b.clientY) / 2; goal.x += mx - pinch.mx; goal.y += my - pinch.my; pinch.mx = mx; pinch.my = my; zoomTo(pinch.z * d / pinch.d, mx, my, true); return; }
  if (!press) { if (e.pointerType === 'mouse' && !marker) { const h = at(e.clientX, e.clientY); canvas.classList.toggle('text', !!(h && inText(h) && Layout.hit(h.p, G, h.x, h.y)?.near)); } return; }
  if (press.sel) { moveSel(e); return; }
  const dx = e.clientX - press.x, dy = e.clientY - press.y; if (!drag && !press.pan && Math.hypot(dx, dy) < 8) return; clearTimeout(holdT);
  const ddt = Math.max(1, e.timeStamp - press.lt); press.vx = press.vx * .6 + (e.clientX - press.lx) / ddt * .4; press.lx = e.clientX; press.lt = e.timeStamp;
  if (!drag && !press.pan && !press.dead && snug() && Math.abs(dx) > Math.abs(dy) && (dx < 0) === (sideOf(press.gx) === 1)) { if (e.pointerType !== 'mouse' || !(press.h && inText(press.h))) { startDrag(dx < 0 ? 1 : -1, e); press.lift = 1; } }
  if (view.z > 1.02 && !press.lift) { if (e.pointerType === 'mouse' && !press.pan && press.h && inText(press.h) && Layout.hit(press.h.p, G, press.h.x, press.h.y)?.near && beginSel(press.h, e)) { press.sel = 1; return; } press.pan = 1; goal.x = press.gx + dx; goal.y = press.gy + (snug() ? 0 : dy); bound(goal); view.x = goal.x; view.y = goal.y; closePop(); wake(); return; }
  if (!drag && !press.dead) { if (e.pointerType === 'mouse' && !tiny() && press.h && inText(press.h) && Layout.hit(press.h.p, G, press.h.x, press.h.y)?.near) { if (beginSel(press.h, e)) press.sel = 1; return; } if (Math.abs(dy) > Math.abs(dx) * 1.4) { press.dead = 1; return; } startDrag(dx < 0 ? 1 : -1, e); }
  if (drag && drag.f) { const span = S === 2 ? Math.max(.55, Math.abs(toPage(press.x, 0).x)) : .78, u = (e.clientX - press.x) / (pw * view.z) / span; drag.f.want = clamp(drag.d > 0 ? tForEdge(clamp(1 + u, -1, 1)) : tForEdge(clamp(-1 + u, -1, 1)), .002, .998); wake(); }
});
const inText = h => h.p && h.p.lines.length && h.x > G.mx - 4 && h.x < G.w - G.mx + 4;
const follow = d => { if (spreadP && goal.z >= 1.3) focusPage(d > 0 ? 0 : 1, goal.z); };
// has the page been moved as far as it goes in this direction?
const atEdge = (d, gx) => { const w = pw * goal.z, page = S === 2 && goal.z >= 1.3 && 2 * w > vw + 20, side = sideOf(gx), l = vw / 2 + gx - (page ? side ? 0 : w : S === 2 ? w : w / 2), r = l + (page || S === 1 ? w : 2 * w); return d > 0 ? r <= vw + 16 : l >= -16; };
function startDrag(d, e) { if (calm) { press.dead = 1; step(d, press.gx); return; } drag = { d }; const me = drag; ready(d).then(ok => { if (drag !== me) { if (ok && me.flick) turn(d).then(() => follow(d)); return; } if (!ok) { drag = null; if (d > 0) tip(L('end')(NAMES[set.tr][vol]), L('other'), toShelf, 7000); return; } closePop(); const k = d > 0 ? c : c - 1, h = toPage(press.x, press.y), f = { t: d > 0 ? .002 : .998, want: d > 0 ? .01 : .99, v: 0, drag: 1, skew: clamp((h.y / H - .5) * 3.4, -1.4, 1.4) }; flights.set(k, f); me.f = f; me.k = k; rustle(.35); wake(); }); }
function cancelDrag() { if (drag?.f) { drag.f.drag = 0; drag.f.to = drag.d > 0 ? 0 : 1; } drag = null; }
function up(e) {
  clearTimeout(holdT); if (!reading) { press = null; return; } ptr.delete(e.pointerId);
  if (pinch) { if (ptr.size < 2) { pinch = null; press = null; if (goal.z < 1.08) zoomTo(1); else keepZoom(); } return; } const p = press; press = null; if (!p) return;
  if (p.sel && sel) { sel.drag = false; if (marker) { addMark(set.pen); sel = null; } else showSel(); return; }
  if (drag) { if (e.timeStamp - p.lt > 90) p.vx = 0; const f = drag.f, d = drag.d, fast = p.vx * -d; if (!f) { drag.flick = fast > .15; drag = null; return; } const go_ = fast > .28 || (fast > -.2 && (d > 0 ? f.want : 1 - f.want) > .3); f.drag = 0; f.v = clamp(-p.vx * 1000 / pw * .55, -7, 7); f.to = d > 0 ? +go_ : +!go_; drag = null; if (go_) { c += d; follow(d); updateBar(); rustle(.7); } wake(); return; }
  if (p.pan && !snug()) { const dx = e.clientX - p.x, d = dx < 0 ? 1 : -1; if (Math.abs(p.vx) > .4 && e.timeStamp - p.lt < 90 && Math.abs(dx) > 1.5 * Math.abs(e.clientY - p.y) && atEdge(d, p.gx)) step(d, p.gx); return; }
  if (p.pan && snug()) { const dx = e.clientX - p.x, quick = Math.abs(p.vx) > .35 && e.timeStamp - p.lt < 90; if (Math.abs(dx) > vw * .24 || (quick && Math.abs(dx) > 20)) step(dx < 0 ? 1 : -1, p.gx); else focusPage(sideOf(p.gx), goal.z); return; }
  if (p.pan || p.dead || performance.now() - p.t > 500) return; tap(e, p);
}
function tap(e, p) {
  if (!$('zoom').hidden) { zoomPanel(false); return; }
  if (sel) { sel = null; dirtyAll(); closePop(); return; } if (!$('pop').hidden && $('pop').dataset.k !== 'pens') { closePop(); return; } if (flights.size) { const x = e.clientX / vw; if (x > .78) turn(1); else if (x < .22) turn(-1); return; }
  if (tiny()) { const h = p.h, now = performance.now(); if (!h || h.p?.blank || now - lastTap < 320) return; lastTap = now; return h.p.plate ? enterDive(h.p.plate) : focusPage(h.sx < 0 ? 0 : 1); }
  const h = p.h, r = h && h.p.lines.length ? Layout.hit(h.p, G, h.x, h.y) : null; const m = r?.near && marks.find(m => m.tr === set.tr && m.b === h.a.b && m.a <= r.key && m.z >= r.key), foot = h && h.y > G.h - G.bot && marks.find(m => m.note && m.tr === set.tr && m.b === h.a.b && m.a <= h.p.k1 && m.z >= h.p.k0);
  if (foot) return editNote(foot); if (h?.p?.plate && e.clientX > vw * .17 && e.clientX < vw * .83 && (view.z < 1.05 || snug())) return enterDive(h.p.plate); const now = performance.now(); if (spreadP) { if (now - lastTap < 320) return; lastTap = now; if (m) return showMark(m, h); const x = e.clientX / vw; if (x > .86 && atEdge(1, goal.x)) step(1); else if (x < .14 && atEdge(-1, goal.x)) step(-1); else zoomTo(1); return; } if (now - lastTap < 320 && view.z >= 1) { lastTap = 0; clearTimeout(tapT); view.z > 1.1 ? zoomTo(1) : zoomTo(big(), e.clientX, e.clientY); return; } lastTap = now;
  if (m) { showMark(m, h); return; } if (view.z > 1.05) return; const x = e.clientX / vw; if (x > .8) turn(1); else if (x < .2) turn(-1);
}
let tapT; canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', e => { ptr.delete(e.pointerId); clearTimeout(holdT); cancelDrag(); pinch = press = null; if (sel?.drag) { sel = null; dirtyAll(); } });
canvas.addEventListener('contextmenu', e => e.preventDefault());
canvas.addEventListener('wheel', e => { e.preventDefault(); if (!reading) return; if (e.ctrlKey || e.metaKey) zoomTo(goal.z * Math.exp(-e.deltaY * .008), e.clientX, e.clientY); else if (view.z > 1.02) { goal.x -= e.deltaX; goal.y -= e.deltaY; bound(goal); wake(); } else { const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY, n = performance.now(); if (Math.abs(d) > 12 && n - wheelT > 320) { wheelT = n; turn(Math.sign(d)); } } }, { passive: false }); let wheelT = 0;
document.addEventListener('gesturestart', e => e.preventDefault());

/* ---- marks and notes ---- */
const pop = $('pop'); function closePop() { if (pop.hidden) return; pop.hidden = true; if (sel && !sel.drag) { sel = null; dirtyAll(); } }
function place(box) { pop.hidden = false; const r = pop.getBoundingClientRect(); let y = box.y0 - r.height - 14; if (y < 60) y = box.y1 + 14; pop.style.left = clamp((box.x0 + box.x1) / 2 - r.width / 2, 8, vw - r.width - 8) + 'px'; pop.style.top = clamp(y, 60, vh - r.height - 64) + 'px'; }
function boxOf(a, sx, r) { const S_ = Layout.spans(pages(a.b)[a.i], r[0], r[1]); if (!S_.length) return { x0: vw / 2, x1: vw / 2, y0: cy, y1: cy }; const A = toScreen(sx + Math.min(...S_.map(s => s.x)) / G.w, (S_[0].y - G.fs) / G.w), B = toScreen(sx + Math.max(...S_.map(s => s.x + s.w)) / G.w, (S_[S_.length - 1].y + G.fs * .3) / G.w); return { x0: A.x, y0: A.y, x1: B.x, y1: B.y }; }
const dots = on => Object.keys(PENS).map(k => `<button data-c="${k}" aria-label="${L('pens')[k]}" aria-pressed="${on === k}"><i style="background:${PENS[k]}"></i></button>`).join('') + `<button data-c="pen" aria-label="${L('pens').pen}" aria-pressed="${on === 'pen'}"><i style="background:linear-gradient(#0000 60%,var(--acc) 60% 74%,#0000 74%),var(--soft)"></i></button>`;
function showSel() { pop.dataset.k = 'sel'; pop.innerHTML = dots() + `<button data-a="note">${L('note')}</button><button data-a="copy">${L('copy')}</button>`; place(boxOf(sel.a, sel.sx, sel.r)); }
let curMark; function showMark(m, h) { curMark = m; pop.dataset.k = 'mark'; pop.innerHTML = dots(m.color) + `<button data-a="note">${L('note')}</button><button data-a="del" aria-label="${L('del')}"><svg class="i"><path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/></svg></button>`; place(boxOf(h.a, h.sx, [m.a, m.z])); }
function showPens() { pop.dataset.k = 'pens'; pop.innerHTML = dots(set.pen); pop.hidden = false; const r = pop.getBoundingClientRect(); pop.style.left = (vw - r.width) / 2 + 'px'; pop.style.top = vh - r.height - parseFloat(getComputedStyle($('bot')).height) - 10 + 'px'; }
function addMark(color, quiet) { const old = marks; const [a, z] = sel.r, b = sel.a.b, cut = marks.filter(m => !(m.tr === set.tr && m.b === b && m.a >= a && m.z <= z && !m.note)); const m = { id: Date.now(), tr: set.tr, b, a, z, color, note: '', t: Date.now(), anim: calm ? 1 : 0 }; marks = [...cut, m]; saveMarks(); if (color !== 'pen' || !marker) { set.pen = color; saveSet(); } dirtyAll(); if (!quiet) tip(L(color === 'pen' ? 'under' : 'high'), L('undo'), () => { marks = old; saveMarks(); dirtyAll(); }); return m; }
const rangeText = m => { const d = raw.get(`${m.tr}/${m.b}`); if (!d) return ''; let o = []; for (const [ch, vs] of d) for (const [v, t] of vs) if (v) { let w = 0; for (const k of t.split(' ')) { if (/^[¶‖‗¤]$/.test(k)) continue; const key = ch * 1e6 + v * 1e3 + w++; if (key >= m.a && key <= m.z) o.push(k); } } return o.join(' ').replaceAll('\u00ad', ''); };
const ref = m => { const f = k => [Math.floor(k / 1e6), Math.floor(k / 1e3) % 1000], [c1, v1] = f(m.a), [c2, v2] = f(m.z), s = m.tr === 'de' ? ',' : ':'; return `${NAMES[m.tr][m.b]} ${c1}${s}${v1}${c2 !== c1 ? '–' + c2 + s + v2 : v2 !== v1 ? '–' + v2 : ''}`; };
async function copy(t, said = L('copied')) { try { PHONE ? PHONE.copy(t) : await navigator.clipboard.writeText(t); tip(said, '', null, said.length > 30 ? 7000 : 3600); } catch { tip(L('nocopy')); } }
pop.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const k = pop.dataset.k, col = b.dataset.c, a = b.dataset.a;
  if (k === 'pens') { set.pen = col; saveSet(); showPens(); return; }
  if (k === 'sel') { const s = sel; if (col) { addMark(col); sel = null; closePop(); } else if (a === 'copy') { const m = { tr: set.tr, b: s.a.b, a: s.r[0], z: s.r[1] }; copy(`${rangeText(m)} (${ref(m)})`); closePop(); } else { const m = addMark(set.pen === 'pen' ? 'pen' : set.pen, true); sel = null; closePop(); editNote(m, true); } return; }
  const m = curMark; if (col) { m.color = col; saveMarks(); dirtyAll(); closePop(); } else if (a === 'note') { closePop(); editNote(m); } else { const old = marks; marks = marks.filter(x => x !== m); saveMarks(); dirtyAll(); closePop(); tip(L('gone'), L('undo'), () => { marks = old; saveMarks(); dirtyAll(); }); } });
let noteFor, back_; function modal(id) { back_ = document.activeElement; $('veil').hidden = false; $(id).hidden = false; } function shut() { $('veil').hidden = $('sheet').hidden = $('card').hidden = true; back_?.focus?.(); wake(); }
function editNote(m) { closePop(); noteFor = m; $('nl').textContent = ref(m); $('note').value = m.note; modal('card'); $('note').focus(); }
$('save').onclick = () => { noteFor.note = $('note').value.trim(); saveMarks(); dirtyAll(); shut(); }; $('cancel').onclick = $('veil').onclick = $('x').onclick = shut;
let tipT, tipF; function tip(t, b = '', f = null, ms = 3600) { $('tip').children[0].textContent = t; $('tip').children[1].textContent = b; tipF = f; $('tip').hidden = false; clearTimeout(tipT); tipT = setTimeout(() => $('tip').hidden = true, ms); }
$('tip').children[1].onclick = () => { tipF?.(); $('tip').hidden = true; };

/* ---- panels ---- */
function sheet(t, h) { closePop(); zoomPanel(false); $('sh').textContent = t; $('sb').innerHTML = h; modal('sheet'); $('sb').scrollTop = 0; $('x').focus({ preventScroll: true }); }
function books(q = '') { const N = NAMES[set.tr], n = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f. ]/g, ''), m = q.trim().match(/^(.*?\D)\s*(\d+)?(?:[,:]\s*(\d+))?$/), f = n(m ? m[1] : q); const item = i => `<button data-b="${i}" style="--g:${Covers.group(i).g};--t:${Covers.group(i).t}" ${m?.[2] ? `data-c="${m[2]}" data-v="${m[3] || 1}"` : ''}>${N[i]}${m?.[2] ? ' ' + Math.min(m[2], chaps(i, set.tr)) + (m[3] ? (set.tr === 'de' ? ',' : ':') + m[3] : '') : ''}</button>`; const g = (a, b) => N.map((_, i) => i).filter(i => i >= a && i < b && (!f || n(N[i]).includes(f))).map(item).join(''); const o = g(0, 39), w = g(39, 66); return (o ? `<h3>${L('ot')}</h3>${o}` : '') + (w ? `<h3>${L('nt')}</h3>${w}` : '') || `<p>${L('no')}</p>`; }
const chapters = b => `<div class="ch">${Array.from({ length: chaps(b, set.tr) }, (_, n) => `<button data-go="${b}.${n + 1}" class="${Math.floor(pos.key / 1e6) === n + 1 ? 'on' : ''}">${n + 1}</button>`).join('')}</div>`;
$('where').onclick = () => sheet(NAMES[set.tr][vol], `${ribbon ? `<button class="wide" data-r="1" style="margin:0 0 12px">${L('mark')} ${Math.floor(ribbon.key / 1e6) || 1}</button>` : ''}${chapters(vol)}<button class="wide" data-shelf="1" style="margin-top:14px">${L('other')}</button>`);
// notes, bookmarks and places as one text, to move them between the web page and the Android app
const PHONE = window.Phone || null;
const backup = () => JSON.stringify({ app: 'pocket-bible', v: 1, marks: marks.filter(m => m.t).map(({ anim, ...m }) => m), ribbons, places, last: lastVol, found: [...found] });
function restore(text) {
  let d; try { d = JSON.parse(text); } catch {} if (d?.app !== 'pocket-bible' || !Array.isArray(d.marks)) { tip(L('bkBad')); return; }
  const num = v => Number.isFinite(v), okB = b => Number.isInteger(b) && b >= 0 && b < 66, okT = t => t === 'de' || t === 'en', same = (x, m) => x.tr === m.tr && x.b === m.b && x.a === m.a && x.z === m.z && x.note === m.note; let n = 0, id = Date.now();
  for (const m of d.marks.slice(0, 20000)) { if (!m || !okT(m.tr) || !okB(m.b) || !num(m.a) || !num(m.z) || !(m.color === 'pen' || Object.hasOwn(PENS, m.color))) continue; const q = { id: id++, tr: m.tr, b: m.b, a: m.a, z: m.z, color: m.color, note: String(m.note || '').slice(0, 20000), t: num(m.t) && m.t ? m.t : id }; if (marks.some(x => same(x, q))) continue; marks.push(q); n++; }
  for (const [k, r] of Object.entries(d.ribbons || {})) if (/^(de|en)\/\d+$/.test(k) && !ribbons[k] && r && okT(r.tr) && okB(r.b) && num(r.key)) ribbons[k] = { tr: r.tr, b: r.b, key: r.key };
  for (const [b, k] of Object.entries(d.places || {})) if (okB(+b) && num(k) && !places[b]) places[b] = k; if (lastVol === null && okB(d.last)) lastVol = d.last; for (const f of Array.isArray(d.found) ? d.found : []) if (Worlds.by(f)) found.add(f);
  saveMarks(); store.set('ribbons', ribbons); store.set('places', places); store.set('last', lastVol); store.set('found', [...found]); ribbon = ribbons[`${set.tr}/${vol}`] || null; dirtyAll(); if (onShelf) shelf(); notesPanel(true); tip(L('bkNew')(n));
}
window.__load = restore; window.__saved = () => tip(L('bkSaved'));
// the back button of an Android phone: close what is open, then the page, then the book
window.__back = () => { if (!$('veil').hidden) shut(); else if (!$('pop').hidden) closePop(); else if (!$('zoom').hidden) zoomPanel(false); else if (dive.on) leaveDive(); else if (!onShelf) { if (busy) return true; goal.z > 1.05 ? zoomTo(1) : toShelf(); } else if ($('q').value) { $('q').value = ''; $('q').blur(); search(); } else if (busy) return true; else return false; return true; };
if (PHONE) { const tone = () => { const c = document.body.classList, t = th(); PHONE.bars(c.contains('reading') && !c.contains('diving') ? t.tint(Q()) : t.bg, !!t.night); }, o = new MutationObserver(tone); o.observe(document.body, { attributeFilter: ['class'] }); o.observe(document.documentElement, { attributeFilter: ['class', 'style'] }); }
function notesPanel(all) { all = all === true || onShelf; const A = marks.filter(m => m.tr === set.tr && (all || m.b === vol)).sort((a, b) => a.b - b.b || a.a - b.a); Promise.all([...new Set(A.map(m => m.b))].map(b => load(b).catch(() => 0))).then(() => sheet(all ? L('notes') : L('notesIn')(NAMES[set.tr][vol]), (A.length ? A.map(m => `<button class="n" data-m="${m.id}"><b>${esc(ref(m))}</b> ${m.t ? '' : `<small>${L('ex')}</small>`}<q><span ${m.color === 'pen' ? 'class="u"' : `style="--c:${PENS[m.color]}"`}>${esc(rangeText(m))}</span></q>${m.note ? `<em dir="auto">${esc(m.note)}</em>` : ''}</button>`).join('') + `<button class="wide" data-copy="${all ? 'all' : 'one'}">${L('copyAll')}</button>` : `<p>${L('none')}</p>`) + (all ? '' : `<button class="wide" data-all="1">${L('allNotes')}</button>`) + `<h3 class="bkh">${L('bk')}</h3>` + (PHONE ? ['bkSave', 'bkLoad', 'bkPaste'] : ['bkWeb']).map(k => `<button class="wide" data-bk="${k}">${L(k)}</button>`).join(''))); }
$('notes').onclick = notesPanel;
function scenes() { sheet(L('scenes'), `<p>${L('scenesT')(found.size, Worlds.LIST.length)}</p><div id="cards">${Worlds.LIST.map(m => `<button data-mo="${m.id}" ><canvas id="t-${m.id}"></canvas>${found.has(m.id) ? `<i class="st">${STAR}</i>` : ''}<span><small>${esc(NAMES[set.tr][m.b])} ${m.ch}</small>${esc(m.name[set.tr])}</span></button>`).join('')}</div>`); let i = 0; const next = () => { const m = Worlds.LIST[i++]; if (!m || $('sheet').hidden) return; const s = snap(m.id), t = $('t-' + m.id); if (t) { t.width = s.width; t.height = s.height; t.getContext('2d').drawImage(s, 0, 0); } setTimeout(next, 30); }; setTimeout(next, 60); }
$('moments').onclick = scenes;
function aa() { const s = (k, o) => `<div class="opt" role="group">${o.map(([v, t]) => `<button data-s="${k}" data-v="${v}" aria-pressed="${String(set[k]) === String(v)}">${t}</button>`).join('')}</div>`; const f = font(), px = 17 * SIZES[set.step] * f[2];
  return `<div class="row"><span id="szl">${L('size')}</span><div class="stp" role="group" aria-labelledby="szl"><button data-step="-1" aria-label="${L('less')}" ${set.step ? '' : 'disabled'}><b style="font-size:16px">A</b><svg class="i" viewBox="0 0 24 24"><path d="M5 12h14"/></svg></button><output aria-live="polite">${Math.round(SIZES[set.step] * 100)} %</output><button data-step="1" aria-label="${L('more')}" ${set.step < SIZES.length - 1 ? '' : 'disabled'}><b style="font-size:23px">A</b><svg class="i" viewBox="0 0 24 24"><path d="M5 12h14M12 5v14"/></svg></button></div></div>
  <p id="smp" style="font:${px}px/1.45 ${family(f).replaceAll('"', "'")}">${L('sample')}</p>
  <div class="row fr"><span id="fol">${L('font')}</span><div class="fnt" role="group" aria-labelledby="fol">${Object.entries(FONTS).map(([k, v]) => `<button data-s="font" data-v="${k}" aria-pressed="${f === v}" style="font:400 ${17 * v[2]}px/1 ${family(v).replaceAll('"', "'")}">${v[1]}</button>`).join('')}</div></div><div class="row"><span>${L('paper')}</span>${s('paper', ['white', 'warm', 'night'].map(k => [k, L(k)]))}</div>${vw >= 860 && vw / vh > 1.05 ? '' : `<div class="row"><span>${L('view')}</span>${s('mode', [['two', L('two')], ['one', L('one')]])}</div>`}<div class="row"><span>${L('sound')}</span>${s('sound', [[true, L('on')], [false, L('off')]])}</div>`; }
$('aa').onclick = () => sheet(L('look'), aa());
// changing the size resets the whole book, so wait until the taps stop
let reT; const relaySoon = () => { clearTimeout(reT); reT = setTimeout(async () => { await fontReady(); if (reading) relay(); }, 280); };
// set the book again; `hold` remembers the exact word, so that many small changes never lose the place
async function relay() {
  const near = goal.z >= 1.3, z = goal.z, b = pos.b, sp = near && shown()[sideOf(goal.x)], pg = sp?.a && pages(sp.a.b)?.[sp.a.i], k = hold ?? (pg && !pg.title && !pg.blank ? pg.k0 : pos.key);
  flights.clear(); oF.clear(); oB.clear(); pagesOf.clear(); wipe(); dress(); measure(); await load(b).catch(() => {}); anchor = { k: c, b, i: 0 };
  const A = pages(b); if (A) { const i = anchor.i = find(b, k); settle(); hold = k; if (near) { focusPage(sideFor(A, i, k), z); Object.assign(view, goal); } } wake();
}
$('sheet').addEventListener('click', async e => { const b = e.target.closest('[data-m],[data-s],[data-r],[data-copy],[data-go],[data-mo],[data-shelf],[data-all],[data-step],[data-bk]'); if (!b) return; const d = b.dataset;
  if (d.bk) { const t = backup(); if (d.bk === 'bkWeb') copy(t, L('bkCopied')); else if (d.bk === 'bkSave') PHONE.save('Pocket-Bible-Notizen.json', t); else if (d.bk === 'bkLoad') PHONE.load(); else restore(await PHONE.paste()); return; }
  if (d.step) { set.step = clamp(set.step + +d.step, 0, SIZES.length - 1); saveSet(); $('sb').innerHTML = aa(); const n = $('sb').querySelector(`[data-step="${d.step}"]`); (n.disabled ? $('x') : n).focus({ preventScroll: true }); relaySoon(); return; }
  if (d.mo) { const m = Worlds.by(d.mo); shut(); const h = !onShelf && plateHere(); if (h?.p?.plate === m.id) enterDive(m.id); else openAt(m.b, m.ch * 1e6 + 1000, m.id); } else if (d.shelf) { shut(); toShelf(); } else if (d.go) { const [bk, ch] = d.go.split('.').map(Number); shut(); go(bk, ch * 1e6 + 1e3); } else if (d.r) { shut(); go(ribbon.b, ribbon.key); }
  else if (d.m) { const m = marks.find(m => m.id == d.m); shut(); openAt(m.b, m.a); } else if (d.all) notesPanel(true); else if (d.copy) copy(marks.filter(m => m.tr === set.tr && (d.copy === 'all' || m.b === vol)).sort((a, b) => a.b - b.b || a.a - b.a).map(m => `${ref(m)}\n“${rangeText(m)}”${m.note ? '\n' + m.note : ''}`).join('\n\n'));
  else if (d.s) { const v = d.v === 'true' ? true : d.v === 'false' ? false : isNaN(d.v) ? d.v : +d.v; set[d.s] = v; saveSet(); const top = $('sb').scrollTop; $('sb').innerHTML = aa(); $('sb').scrollTop = top; if (d.s === 'font') relaySoon(); else if (d.s === 'paper') { dress(); bind(); if (blank) { Scene.free(blank.tex); blank = null; } dirtyAll(); wake(400); } else if (d.s !== 'sound') { if (d.s === 'mode') resetZoom(); await relay(); } else { if (set.sound) rustle(1); mood(); } } });
$('ribbon').onclick = () => { if (ribbonHere()) ribbon = null; else { const s = shown().map(({ a }) => ({ a, p: pages(a.b)[a.i] })).filter(o => !o.p.title && !o.p.blank).pop(); if (!s) return; ribbon = { tr: set.tr, b: s.a.b, key: s.p.k0 + (s.p.k0 % 1e6 === 1000 ? 1 : 0) }; } ribbon ? ribbons[`${set.tr}/${vol}`] = ribbon : delete ribbons[`${set.tr}/${vol}`]; store.set('ribbons', ribbons); updateBar(); dirtyAll(); };
// the page to read first: skip a cover or an empty page
const firstSide = () => { const s = shown(), p = s[0]?.a && pages(s[0].a.b)[s[0].a.i]; return !p || p.title || p.blank || p.plate ? 1 : 0; };
$('prev').onclick = () => step(-1); $('next').onclick = () => step(1); $('zi').onclick = () => zoomPanel($('zoom').hidden); $('marker').onclick = () => { zoomPanel(false); if (!marker && tiny()) focusPage(firstSide()); setMarker(!marker); }; $('close').onclick = toShelf;
addEventListener('keydown', e => { if (e.target.id === 'zs' && e.key !== 'Escape') return; if (e.key === 'Escape' && !$('zoom').hidden && $('veil').hidden) { zoomPanel(false); $('zi').focus({ preventScroll: true }); return; } if (onShelf && $('veil').hidden) return; if (!$('veil').hidden) { if (e.key === 'Escape') shut(); if (e.key === 'Tab') { const box = $('card').hidden ? $('sheet') : $('card'), f = [...box.querySelectorAll('button,input,textarea')]; const i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } } return; } if (dive.on) { const k = e.key; if (k === 'Escape') leaveDive(); else if (k === 'ArrowRight' || k === ' ' || k === 'Enter') { if (document.activeElement?.closest?.('#dbar') && k !== 'ArrowRight') return; e.preventDefault(); say(dive.i + 1); } else if (k === 'ArrowLeft') say(dive.i - 1); return; } if (!reading) return; const k = e.key; if (k === 'Enter' && plateHere() && (document.activeElement === document.body)) return enterDive(plateHere().p.plate); if (k === 'ArrowRight' || k === 'PageDown') step(1); else if (k === 'ArrowLeft' || k === 'PageUp') step(-1); else if (k === '+' || k === '=') $('zp').click(); else if (k === '-') $('zm').click(); else if (k === '0') zoomTo(1); else if (k === 'Escape') { if (marker) setMarker(false); else closePop(); } });

/* ---- start ---- */
speak(); dress(); measure(); const fonts = Promise.race([Promise.all([`17px "${font()[0]}"`, `italic 17px "${font()[0]}"`, '800 40px "Red Hat Display"', '700 18px "Red Hat Display"', '600 14px "Red Hat Text"', '500 14px "Red Hat Text"'].map(f => document.fonts.load(f, 'Aäß1').catch(() => {}))), new Promise(r => setTimeout(r, 4000))]);
let okGL = false; try { okGL = Scene.init(canvas); } catch (e) { console.error(e); }
if (!okGL) $('pins').outerHTML = `<p>${WORDS[set.tr].a.nogl}</p>`;
else { fonts.then(shelf); let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (innerWidth === vw && innerHeight === vh) return; if (document.activeElement === $('note') || document.activeElement === $('q')) return; if (dive.on) { measure(); dive.r = region(); wake(); return void relay(); } if (onShelf) { measure(); shelf(); } else relay().then(() => { bind(); resetZoom(); wake(); }); }, 120); }); document.addEventListener('visibilitychange', () => { mood(); document.hidden || wake(); }); }
window.__book = { get s() { return { c, pos, cv, flights: [...flights].map(([k, f]) => [k, +f.t.toFixed(3)]), goal, tx: tx.size, S, H, G, pw, reading, onShelf, busy }; }, pick, turn, go, wake, enter: id => enterDive(id), say: i => say(i), get d() { return dive; } };
}
