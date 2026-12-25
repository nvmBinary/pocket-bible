// Typesetting: breaks a whole Bible book into justified pages. Every word keeps a key: chapter*1e6 + verse*1e3 + word.
const CODES = 'GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');
const CHAPS = [50, 40, 27, 36, 34, 24, 21, 4, 31, 24, 22, 25, 29, 36, 10, 13, 10, 42, 150, 31, 12, 8, 66, 52, 5, 48, 12, 14, 3, 9, 1, 4, 7, 3, 3, 3, 2, 14, 4, 28, 16, 24, 21, 28, 16, 16, 13, 6, 6, 4, 4, 5, 3, 6, 4, 3, 1, 13, 5, 5, 3, 5, 1, 1, 1, 22];
// German Bibles count Joel in 4 chapters and Malachi in 3, English ones the other way round
const chaps = (b, tr) => tr === 'de' && b === 28 ? 4 : tr === 'de' && b === 38 ? 3 : CHAPS[b];
const NAMES = {
  de: '1. Mose,2. Mose,3. Mose,4. Mose,5. Mose,Josua,Richter,Ruth,1. Samuel,2. Samuel,1. Könige,2. Könige,1. Chronik,2. Chronik,Esra,Nehemia,Esther,Hiob,Psalmen,Sprüche,Prediger,Hoheslied,Jesaja,Jeremia,Klagelieder,Hesekiel,Daniel,Hosea,Joel,Amos,Obadja,Jona,Micha,Nahum,Habakuk,Zephanja,Haggai,Sacharja,Maleachi,Matthäus,Markus,Lukas,Johannes,Apostelgeschichte,Römer,1. Korinther,2. Korinther,Galater,Epheser,Philipper,Kolosser,1. Thessalonicher,2. Thessalonicher,1. Timotheus,2. Timotheus,Titus,Philemon,Hebräer,Jakobus,1. Petrus,2. Petrus,1. Johannes,2. Johannes,3. Johannes,Judas,Offenbarung'.split(','),
  en: 'Genesis,Exodus,Leviticus,Numbers,Deuteronomy,Joshua,Judges,Ruth,1 Samuel,2 Samuel,1 Kings,2 Kings,1 Chronicles,2 Chronicles,Ezra,Nehemiah,Esther,Job,Psalms,Proverbs,Ecclesiastes,Song of Solomon,Isaiah,Jeremiah,Lamentations,Ezekiel,Daniel,Hosea,Joel,Amos,Obadiah,Jonah,Micah,Nahum,Habakkuk,Zephaniah,Haggai,Zechariah,Malachi,Matthew,Mark,Luke,John,Acts,Romans,1 Corinthians,2 Corinthians,Galatians,Ephesians,Philippians,Colossians,1 Thessalonians,2 Thessalonians,1 Timothy,2 Timothy,Titus,Philemon,Hebrews,James,1 Peter,2 Peter,1 John,2 John,3 John,Jude,Revelation'.split(',')
};
const Layout = (() => {
  const mc = document.createElement('canvas').getContext('2d'), BIG = '"Red Hat Display",sans-serif', UI = '"Red Hat Text",sans-serif', SHY = '\u00ad';
  const vn_ = g => Math.max(8, g.fn * .56); // verse numbers stay readable in small print
  const cache = new Map();
  function measure(f, s) { const k = f + s; let w = cache.get(k); if (w === undefined) { if (mc.font !== f) mc.font = f; w = mc.measureText(s).width; cache.set(k, w); if (cache.size > 6e4) cache.clear(); } return w; }
  // Total-fit line breaking (after Knuth and Plass): looks at the whole paragraph, so that gaps stay even.
  // Words may be broken at soft hyphens and stretched or squeezed by up to 2.5 percent.
  function fit(words, f, sp, width, classes) {
    const n = words.length, W = [0]; for (let i = 0; i < n; i++) W.push(W[i] + words[i].vw + measure(f, words[i].full));
    const pre = (i, j) => measure(f, hy(words[i].p.slice(0, j))) + words[i].vw, suf = (i, j) => measure(f, words[i].p.slice(j).join('')), mid = (i, j, k) => measure(f, hy(words[i].p.slice(j, k)));
    let act = [{ i: 0, j: 0, line: 0, d: 0, prev: null, hy: 0 }];
    const nat = (a, i, j) => { let t, g; if (a.i === i) { t = a.j ? mid(i, a.j, j) : pre(i, j); g = 0; } else { t = W[i] - W[a.i + 1] + (a.j ? suf(a.i, a.j) : W[a.i + 1] - W[a.i]) + (j ? pre(i, j) : 0); g = i - a.i - 1 + (j ? 1 : 0); } return [t, g]; };
    const at = (i, j, last) => { const best = new Map(); const keep = []; let dead = null;
      for (const a of act) { const L = width(a.line), [t, g] = nat(a, i, j), slack = L - t - g * sp; const min = g * sp * .22 + t * .025; if (slack < -min) { dead = a; continue; } keep.push(a); let r; if (last && slack >= 0) r = 0; else r = slack >= 0 ? slack / (g * sp * .75 + t * .02 + .01) : -slack / min; const bad = 100 * Math.min(r, 9) ** 3; let d = a.d + (12 + bad) ** 2 + (j ? 1800 : 0) + (j && a.hy ? 6000 : 0); if (last && !a.j && a.i === n - 1 && n > 4) d += 2500; const k = Math.min(a.line + 1, classes); if (!best.has(k) || best.get(k).d > d) best.set(k, { i, j, line: a.line + 1, d, prev: a, hy: j ? 1 : 0 }); }
      if (!keep.length && !best.size && dead) best.set(0, { i, j, line: dead.line + 1, d: dead.d + 1e9, prev: dead, hy: j ? 1 : 0 });
      act = keep.concat([...best.values()]); return best; };
    for (let i = 0; i < n; i++) { if (i) at(i, 0, false); for (let j = 1; j < words[i].p.length; j++) at(i, j, false); }
    const end = [...at(n, 0, true).values()].sort((a, b) => a.d - b.d)[0]; const out = []; for (let e = end; e?.prev; e = e.prev) out.unshift([e.prev, e]); return out;
  }
  const hy = parts => { const t = parts.join(''); return /[-–]$/.test(t) ? t : t + '-'; };
  function book(bi, rows, g) {
    const fs = g.fs, lh = g.lh, f = `${fs}px ${g.font}`, fi = `italic ${fs * .94}px ${g.font}`, fv = `600 ${vn_(g)}px ${UI}`, x0 = g.mx, W = g.w - 2 * g.mx, top = g.top, bottom = g.h - g.bot;
    const sp = measure(f, ' ') * .96, pages = [{ title: true, lines: [], ch: 1, v: 1 }], code = CODES[bi]; let pg, y, drop = null, ch = 1, lastV = 1;
    const newPage = () => { pg = { lines: [], ch, v: lastV }; pages.push(pg); y = top; };
    const put = (fr, k = 1) => { if (y + lh > bottom + 1) { newPage(); drop = null; } pg.lines.push({ y: y + lh * .74, k, fr: fr.map(a => ({ ...a, x: a.x + x0 })) }); y += lh; if (drop && --drop.n <= 0) drop = null; };
    const frag = (w, s, x, wd, first, sp_, more) => ({ s, x, w: wd, key: w.key, sp: sp_, vn: first ? w.vn : 0, vx: first ? w.vw : 0, hy: more });
    // prose: justified, first line indented
    const prose = (words, indent) => {
      if (!words.length) return; const dn = drop ? drop.n : 0, dw = drop ? drop.w : 0, ind = indent && !dn ? fs * .95 : 0, L = i => W - (i < dn ? dw : 0) - (i ? 0 : ind), lines = fit(words, f, sp, L, dn + 1), N = lines.length;
      // no lonely last line at the top of a page, and none at the foot
      const room = Math.floor((bottom + 1 - y) / lh); if (!dn && N > 1 && room === 1) newPage();
      lines.forEach(([a, b], li) => {
        const fr = [], x1 = (li < dn ? dw : 0) + (li ? 0 : ind); let t = 0; const add = (i, s, first, more) => { const w = words[i], wd = measure(f, s); fr.push(frag(w, s, 0, wd, first, fr.length > 0, more)); t += wd + (first ? w.vw : 0); };
        if (a.i === b.i) add(a.i, hy(words[a.i].p.slice(a.j, b.j)), !a.j, 1); else { add(a.i, a.j ? words[a.i].p.slice(a.j).join('') : words[a.i].full, !a.j, 0); for (let i = a.i + 1; i < b.i; i++) add(i, words[i].full, true, 0); if (b.j) add(b.i, hy(words[b.i].p.slice(0, b.j)), true, 1); }
        const gaps = fr.length - 1, slack = L(li) - t - gaps * sp, lastL = li === N - 1; let k = 1, gap = sp; if (slack < 0) { k = Math.max(.965, 1 + slack * .5 / t); gap = gaps ? (L(li) - t * k) / gaps : 0; } else if (!lastL) { k = 1 + Math.min(.022, slack * .4 / t); gap = gaps ? (L(li) - t * k) / gaps : 0; if (gap > sp * 7) gap = sp * 1.5; }
        let x = x1; for (const q of fr) { x += q.vx * k; q.x = x; q.w *= k; q.vx *= k; x += q.w + gap; } put(fr, k);
      });
    };
    // verse lines: ragged, continuation lines hang
    const verse = (words, m) => { if (!words.length) return; const base = m === 2 ? fs * .95 : 0, hang = base + fs * 1.25; let fr = [], x = 0, first = true; const line = () => { put(fr); fr = []; first = false; x = 0; }, off = () => drop ? drop.w : first ? base : hang;
      for (const w of words) { let j = 0; for (let guard = 0; guard < 9; guard++) { const o = off(), lead = fr.length ? sp : 0, vw = j ? 0 : w.vw, s = j ? w.p.slice(j).join('') : w.full, wd = measure(f, s); if (o + x + lead + vw + wd <= W + .5 || (!fr.length && w.p.length - j < 2)) { fr.push(frag(w, s, o + x + lead + vw, wd, !j, !!lead, 0)); x += lead + vw + wd; break; }
        let cut = 0; if (wd > W * .30) for (let q = w.p.length - 1; q > j; q--) { const h = hy(w.p.slice(j, q)), hw = measure(f, h); if (o + x + lead + vw + hw <= W) { fr.push(frag(w, h, o + x + lead + vw, hw, !j, !!lead, 1)); cut = q; break; } } if (cut) j = cut; if (fr.length) line(); else break; } } if (fr.length) line(); };
    newPage();
    for (const [c, vs] of rows) {
      ch = c; const mo = Worlds.at(code, c); drop = null;
      if (mo) { if (!pg.lines.length && !pg.plate) pages.pop(); pages.push({ plate: mo.id, lines: [], ch: c, v: 1 }); lastV = 1; newPage(); }
      else if (pg.lines.length) y += lh;
      let started = false, mode = 0, buf = [], indent = false;
      // the chapter number: large and plain, as tall as nl lines
      const dropIn = () => { const n = String(c), nl = g.nl; if (y + lh * (nl + 1) > bottom + 1) newPage(); if (!pg.lines.length) { pg.ch = c; pg.v = 1; } mc.font = `800 100px ${BIG}`; const m = mc.measureText('0'), cap = m.actualBoundingBoxAscent / 100, base = y + lh * .74 + lh * (nl - 1), h = lh * (nl - 1) + fs * .68, z = h / cap, F = `800 ${z}px ${BIG}`; drop = { n: nl, w: measure(F, n) + fs * .42 }; (pg.drops = pg.drops || []).push({ n, x: x0 - z * .03, base, F, c }); started = true; };
      const flush = () => { if (!buf.length) return; if (!started) { dropIn(); indent = false; } lastV = buf[0].v; if (mode) verse(buf, mode); else prose(buf, indent); buf = []; indent = true; };
      for (const [v, text] of vs) {
        if (!v) { flush(); if (y + lh * 4 > bottom) newPage(); let fr = [], x = 0; for (const s of text.replaceAll(SHY, '').split(' ')) { const w = measure(fi, s); if (x + w > W && fr.length) { put(fr); fr = []; x = 0; } fr.push({ s, x, w, it: 1, key: 0 }); x += w + sp; } if (fr.length) put(fr); indent = false; continue; }
        let wi = 0; for (const tok of text.split(' ')) { const m = tok.length === 1 ? '¶‖‗¤'.indexOf(tok) : -1; if (m >= 0) { flush(); if (m === 3) { if (pg.lines.length) y += lh * .5; indent = false; } else mode = m; continue; } const p = tok.split(SHY), vn = !wi && v > 1 ? v : 0; buf.push({ p, full: p.join(''), key: c * 1e6 + v * 1e3 + wi++, vn, vw: vn ? measure(fv, String(vn)) + fs * .13 : 0, v }); }
      }
      flush();
    }
    if (!pg.lines.length && pages.length > 2) pages.pop();
    if (g.spread && pages.length % 2) pages.push({ blank: true, lines: [], ch, v: lastV });
    for (const p of pages) { const k = p.lines.flatMap(l => l.fr).filter(a => a.key); p.k0 = k.length ? k[0].key : p.title ? 0 : p.plate ? p.ch * 1e6 + 1 : 1e12; p.k1 = k.length ? k[k.length - 1].key : p.k0; }
    return pages;
  }
  function spans(p, a, b) { const o = []; for (const l of p.lines) { const f = l.fr.filter(z => z.key && z.key >= a && z.key <= b); if (f.length) { const s = f[0].x, e = f[f.length - 1]; o.push({ x: s, w: e.x + e.w - s, y: l.y }); } } return o; }
  const lines_ = (t, F, z, w) => { const L = ['']; let k = 0; for (const s of t.split(' ')) { const n = L[k] ? L[k] + ' ' + s : s; if (L[k] && measure(F(z), n) > w) L[++k] = s; else L[k] = n; } return L; };
  // Draw one page. th: paper, ink, mute, acc (book colour for text), pens; o.q: colours of the book
  function draw(c, p, g, th, o) {
    const fs = g.fs, lh = g.lh, W = g.w, small = g.bot < 40, D = z => `800 ${z}px ${BIG}`; c.textBaseline = 'alphabetic'; c.textAlign = 'left';
    if (p?.plate) { // only the lettering, as a mask: the living scene is painted behind it
      c.fillStyle = '#000'; c.fillRect(0, 0, W, g.h); c.fillStyle = c.strokeStyle = '#fff'; const m = Worlds.by(p.plate).name[g.lang]; let z = Math.min(46, W * .104); const w = W - 2 * g.mx; for (const s of m.split(' ')) z = Math.min(z, z * w / measure(D(z), s)); const L = lines_(m, D, z, w), y = g.h - 74 - (L.length - 1) * z * 1.04; c.font = D(z); L.forEach((t, i) => c.fillText(t, g.mx, y + i * z * 1.04)); c.font = `600 ${fs}px ${UI}`; c.fillText(`${o.name} ${p.ch}`, g.mx, y - z * .98 - 4);
      const r = 17, X = g.mx + r, Y = g.h - 34; c.beginPath(); c.arc(X, Y, r, 0, 7); c.fill(); c.globalCompositeOperation = 'source-over'; c.fillStyle = '#000'; c.beginPath(); c.moveTo(X - 5, Y - 7.5); c.lineTo(X + 8, Y); c.lineTo(X - 5, Y + 7.5); c.fill(); c.fillStyle = '#fff'; c.font = `600 ${fs}px ${UI}`; c.fillText(o.enter, X + r + 10, Y + fs * .34); return; }
    c.fillStyle = th.paper; c.fillRect(0, 0, W, g.h); if (!p) return;
    if (p.title) { // the opening page: the cover picture and the name, very large
      c.fillStyle = o.q.g; c.fillRect(0, 0, W, g.h); c.fillStyle = o.q.t; const tall = g.h / W > 1.7, n = o.name; if (tall) { const L = g.h - W * 1.18 - g.mx * 2; let z = W * .62; z = Math.min(z, z * L / measure(D(z), n)); c.save(); c.translate(W / 2 + z * .34, g.mx * 1.3 + L); c.rotate(-Math.PI / 2); c.font = D(z); c.fillText(n, 0, 0); c.restore(); c.save(); c.beginPath(); c.rect(0, g.h - W * 1.16, W, W * 1.16); c.clip(); Covers.art(c, o.b, 0, g.h - W * 1.24, W); c.restore(); c.fillStyle = o.q.g; c.fillRect(0, g.h - W * .06, W, W * .06); }
      else { c.save(); c.beginPath(); c.rect(0, 0, W, g.h); c.clip(); const a = Math.min(W, (g.h - 90) / 1.05); Covers.art(c, o.b, (W - a) / 2, g.h - a * 1.18, a); c.restore(); let z = Math.min(64, W * .16); z = Math.min(z, z * (W - 2 * g.mx) / measure(D(z), n)); c.fillStyle = o.q.t; c.font = D(z); c.fillText(n, g.mx, g.mx * .8 + z * .8); } return; }
    if (p.blank) return;
    const notes = [];
    for (const h of o.marks) { if (h.b < p.k0 || h.a > p.k1) continue; const S = spans(p, h.a, h.b), tot = S.reduce((s, r) => s + r.w, 0); let left = tot * (h.anim ?? 1); for (const r of S) { const w = Math.min(r.w, left); left -= w; if (w <= 0) continue; if (h.color === 'pen') { c.fillStyle = th.acc; c.beginPath(); c.roundRect(r.x, r.y + fs * .20, w, 2, 1); c.fill(); } else { c.fillStyle = th.pens[h.color]; c.beginPath(); c.roundRect(r.x - 3, r.y - fs * .86, w + 6, fs * 1.2, 4); c.fill(); } }
      if (h.note && S.length) { notes.push(h); c.fillStyle = th.acc; c.beginPath(); c.arc(g.mx * .46, S[0].y - fs * .28, Math.min(3.4, g.mx * .2), 0, 7); c.fill(); } }
    if (o.sel) { c.fillStyle = th.sel; for (const r of spans(p, o.sel[0], o.sel[1])) { c.beginPath(); c.roundRect(r.x - 3, r.y - fs * .86, r.w + 6, fs * 1.2, 4); c.fill(); } }
    c.fillStyle = th.acc; for (const d of p.drops || []) { c.font = d.F; c.fillText(d.n, d.x, d.base); }
    const f = `${fs}px ${g.font}`, fi = `italic ${fs * .94}px ${g.font}`, fv = `600 ${vn_(g)}px ${UI}`;
    c.fillStyle = th.ink; c.font = f; for (const l of p.lines) for (const a of l.fr) if (!a.it) { if (l.k && l.k !== 1) { c.save(); c.translate(a.x, l.y); c.scale(l.k, 1); c.fillText(a.s, 0, 0); c.restore(); } else c.fillText(a.s, a.x, l.y); }
    c.font = fi; c.fillStyle = th.mute; for (const l of p.lines) for (const a of l.fr) if (a.it) c.fillText(a.s, a.x, l.y);
    c.font = fv; c.fillStyle = th.acc; for (const l of p.lines) for (const a of l.fr) if (a.vn) c.fillText(a.vn, a.x - a.vx, l.y - fs * .34);
    const nf = `500 ${small ? 13.5 : 14}px ${UI}`, by = g.h - g.bot * .36; if (notes.length) { let t = notes.map(n => n.note.replace(/\s+/g, ' ')).join('  ·  '); const mw = W - 2 * g.mx - 12; c.font = nf; if (c.measureText(t).width > mw) { while (t && c.measureText(t + '…').width > mw) t = t.slice(0, -1); t = t.trimEnd() + '…'; } c.fillStyle = th.acc; c.beginPath(); c.arc(g.mx + 3, by - 4.6, 3, 0, 7); c.fill(); c.fillText(t, g.mx + 12, by); } else { c.font = nf; c.fillStyle = th.mute; c.textAlign = o.side === 'L' ? 'left' : o.side === 'R' ? 'right' : 'center'; c.fillText(String(o.no), o.side === 'L' ? g.mx : o.side === 'R' ? W - g.mx : W / 2, by); c.textAlign = 'left'; }
    if (o.ribbon) { const w = Math.min(14, g.mx * .7), x = W - g.mx + (g.mx - w) / 2; c.fillStyle = o.q.g === '#1f2333' ? '#ef6a4e' : o.q.g; c.beginPath(); c.roundRect(x, -6, w, 58, [0, 0, w / 2, w / 2]); c.fill(); }
  }
  function hit(p, g, x, y) { let bl = null, bd = 1e9; const lh = g.lh; for (const l of p.lines) { const d = Math.abs(l.y - g.fs * .3 - y); if (d < bd) { bd = d; bl = l; } } if (!bl) return null; let bf = null, d2 = 1e9; for (const a of bl.fr) { if (!a.key) continue; const d = x < a.x ? a.x - x : x > a.x + a.w ? x - a.x - a.w : 0; if (d < d2) { d2 = d; bf = a; } } return bf && { key: bf.key, near: bd < lh && d2 < 30 }; }
  function text(p, a, b) { let o = '', last = 0; for (const l of p.lines) for (const f of l.fr) { if (!f.key || f.key < a || f.key > b) continue; if (f.key === last) o = o.replace(/-$/, '') + f.s; else o += (o ? ' ' : '') + f.s; last = f.key; } return o; }
  return { book, draw, hit, text, spans };
})();
