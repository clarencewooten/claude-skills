// declutter: number the proposed changes on the live page for the BEFORE screenshot.
// Paste into the browser's JavaScript tool as-is, then:
//
//   __declutter.load(CHANGES)  CHANGES = [{ id: 1, before: "catalog text", cut: true|false }, …]
//                              → [{ id, found }]: which changes are on this screen
//   __declutter.mark()         outline each match with its number (red = cut, amber = changed)
//   __declutter.reset()        remove the marks
//
// It only adds outlines and badges to the DOM. Nothing is saved, deployed or sent; a reload clears it.
// `before` is the catalog string: {name} placeholders match any text, <tag>…</tag> markers match their
// inner text, curly and straight quotes match each other. ICU plural/select strings are skipped (found: 0).
(() => {
  const norm = (s) => String(s ?? '').replace(/[’‘]/g, "'").replace(/[“”]/g, '"').replace(/\s+/g, ' ').trim();
  const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = (before) => {
    if (/\{\w+,\s*(plural|select)/.test(before)) return null;
    const src = esc(norm(String(before).replace(/<\/?[a-zA-Z]+>/g, ''))).replace(/\\\{\w+\\\}/g, '(.+?)');
    return new RegExp('^' + src + '$');
  };
  const S = { changes: [], hits: new Map(), undo: [], badges: [] };

  const find = (c) => {
    const re = pattern(c.before);
    if (!re) return [];
    const out = [];
    for (const el of document.body.querySelectorAll('*')) {
      if (el.closest('[data-declutter-badge]') || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName)) continue;
      if (['placeholder', 'aria-label', 'title'].some((a) => el.hasAttribute(a) && re.test(norm(el.getAttribute(a))))) { out.push(el); continue; }
      if (re.test(norm(el.textContent)) && ![...el.children].some((k) => re.test(norm(k.textContent)))) out.push(el);
    }
    return out;
  };

  const badge = (el, id, color) => {
    const r = el.getBoundingClientRect();
    const b = document.createElement('div');
    b.dataset.declutterBadge = '1';
    b.textContent = id;
    Object.assign(b.style, {
      position: 'absolute', left: `${r.left + window.scrollX - 12}px`, top: `${r.top + window.scrollY - 12}px`,
      zIndex: 2147483647, minWidth: '22px', height: '22px', padding: '0 6px', borderRadius: '11px',
      background: color, color: '#fff', font: '700 12px/22px system-ui, sans-serif', textAlign: 'center',
      boxShadow: '0 0 0 2px rgba(0,0,0,.4)', pointerEvents: 'none',
    });
    document.body.appendChild(b);
    S.badges.push(b);
  };

  const api = {
    load(changes) { api.reset(); S.changes = changes; S.hits = new Map(changes.map((c) => [c.id, find(c)])); return api.report(); },
    report() { return S.changes.map((c) => ({ id: c.id, found: (S.hits.get(c.id) || []).length })); },
    mark() {
      api.reset();
      for (const c of S.changes) for (const el of S.hits.get(c.id) || []) {
        const color = c.cut ? '#d6453d' : '#b8892b';
        S.undo.push([el, el.style.outline, el.style.outlineOffset]);
        el.style.outline = `2px solid ${color}`;
        el.style.outlineOffset = '3px';
        badge(el, c.id, color);
      }
      return api.report();
    },
    reset() {
      for (const [el, o, off] of S.undo) { el.style.outline = o; el.style.outlineOffset = off; }
      for (const b of S.badges) b.remove();
      S.undo = []; S.badges = [];
      if (S.changes.length) S.hits = new Map(S.changes.map((c) => [c.id, find(c)]));
      return true;
    },
  };
  window.__declutter = api;
  return 'declutter marks ready';
})();
