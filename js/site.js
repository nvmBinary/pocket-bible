// What a phone app would do itself: saving and loading notes, bar colour, back button, reading offline.
window.Phone = {
  bars(color) { document.querySelector('meta[name=theme-color]').content = color; },
  copy: t => navigator.clipboard.writeText(t),
  paste: () => navigator.clipboard.readText().catch(() => ''),
  save(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); window.__saved(); },
  load() { const i = document.createElement('input'); i.type = 'file'; i.accept = '.json,application/json,text/plain'; i.onchange = async () => { const f = i.files[0]; if (f) window.__load(f.size < 2e7 ? await f.text() : ''); }; i.click(); }
};
// the back button closes a page or a book before it leaves the site
addEventListener('pointerdown', () => { if (!history.state?.book) history.pushState({ book: 1 }, ''); }, true);
addEventListener('popstate', () => { if (window.__back?.()) history.pushState({ book: 1 }, ''); });
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
