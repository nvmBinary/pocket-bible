// The 66 covers: glass objects, made in 3D and kept as pictures in c/. The names are written on them here, in the language of the reader.
const Covers = (() => {
  // g colour of the group, d deep, p pale, k accent, t text on g, x text on white paper; bg and ink belong to the glass pictures
  const GROUPS = [
    { id: 'law', bg: '#ffdccf', ink: '#7a1c0c', from: 0, to: 5, de: 'Mose', en: 'The Law', g: '#ef6a4e', d: '#b93a2b', p: '#ffd8c7', k: '#ffc857', t: '#ffffff', x: '#c23f27' },
    { id: 'history', bg: '#ffeebd', ink: '#5a3600', from: 5, to: 17, de: 'Geschichte', en: 'History', g: '#f8c046', d: '#e08a1e', p: '#fff0c4', k: '#ef6a4e', t: '#2b1d05', x: '#a86200' },
    { id: 'wisdom', bg: '#e4dbff', ink: '#32198f', from: 17, to: 22, de: 'Weisheit', en: 'Wisdom', g: '#8a70e0', d: '#5a41b0', p: '#ddd2ff', k: '#ffc857', t: '#ffffff', x: '#5f45bb' },
    { id: 'prophets', bg: '#d5e3ff', ink: '#0d2a7d', from: 22, to: 39, de: 'Propheten', en: 'Prophets', g: '#3f72e8', d: '#2349ad', p: '#c5daff', k: '#ff9d7a', t: '#ffffff', x: '#2453c4' },
    { id: 'gospels', bg: '#c9f1e1', ink: '#04503c', from: 39, to: 44, de: 'Evangelien', en: 'Gospels', g: '#1fa583', d: '#0c6c57', p: '#c6f1df', k: '#ffd166', t: '#ffffff', x: '#0b7a5e' },
    { id: 'letters', bg: '#ffd9e5', ink: '#7d1238', from: 44, to: 65, de: 'Briefe', en: 'Letters', g: '#f79ab4', d: '#dd5681', p: '#ffe3eb', k: '#3f72e8', t: '#3d0c1f', x: '#c23767' },
    { id: 'revelation', bg: '#e2e4f4', ink: '#1f2333', from: 65, to: 66, de: 'Offenbarung', en: 'Revelation', g: '#5b67d8', d: '#3a449f', p: '#dfe2ff', k: '#ef6a4e', t: '#ffffff', x: '#3f49b0' }];
  const group = b => GROUPS.find(q => b >= q.from && b < q.to), F = z => `800 ${z}px "Red Hat Display",sans-serif`;
  const LIGHT = new Set([0, 1, 31, 32, 38, 41, 43, 44, 55]); // covers with a deep colour behind the name
  const files = new Map(), pics = new Map(), wait = new Map();
  // the picture of a book; only the last few stay unpacked in memory
  function load(b) {
    if (pics.has(b)) { const p = pics.get(b); pics.delete(b); pics.set(b, p); return Promise.resolve(p); } if (wait.has(b)) return wait.get(b);
    const w = (files.has(b) ? Promise.resolve(files.get(b)) : fetch(`c/${b}.webp`).then(r => { if (!r.ok) throw 0; return r.blob(); })).then(f => { files.set(b, f); return createImageBitmap(f); }).then(p => { pics.set(b, p); while (pics.size > 10) pics.delete(pics.keys().next().value); return p; }).finally(() => wait.delete(b));
    wait.set(b, w); return w;
  }
  const ready = b => pics.has(b), ink = b => LIGHT.has(b) ? '#ffffff' : group(b).ink;
  // fill a rectangle with the picture; what does not fit is cut off evenly
  function art(c, b, x, y, w, h) { const q = group(b), p = pics.get(b); c.fillStyle = q.bg; c.fillRect(x, y, w, h); if (!p) return; const k = Math.max(w / p.width, h / p.height), W = p.width * k, H = p.height * k; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.imageSmoothingQuality = 'high'; c.drawImage(p, x + (w - W) / 2, y + (h - H) * .46, W, H); c.restore(); }
  function draw(c, w, h, b, name) { art(c, b, 0, 0, w, h); c.fillStyle = ink(b); c.textAlign = 'left'; c.textBaseline = 'alphabetic'; let z = w * .165; c.font = F(z); const m = c.measureText(name).width; if (m > w * .85) z *= w * .85 / m; c.font = F(z); c.fillText(name, w * .08, h - w * .10); }
  return { GROUPS, group, draw, art, load, ready, ink };
})();
