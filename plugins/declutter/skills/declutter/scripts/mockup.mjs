#!/usr/bin/env node
/**
 * declutter mockup — builds the before/after review page the skill user approves before any file changes.
 *
 *   node <skill>/scripts/mockup.mjs <manifest.json> <out-dir>
 *
 * Writes <out-dir>/index.html and <out-dir>/shots/*. Open index.html in a browser, or publish the
 * folder (index.html + every file in shots/) wherever your session can share a page privately.
 * No dependencies; no network requests (system fonts only).
 *
 * Manifest (paths relative to the manifest file or absolute):
 * {
 *   "surface": "Settings",                       // page or feature name
 *   "env": "staging.example.com", "captured": "2026-12-09",
 *   "appTheme": "dark",                          // the theme the screenshots were taken in; the mockup matches it
 *   "kit": { "bg": "#0f1115", "card": "#171a21", "field": "#11141a", "line": "rgba(255,255,255,.09)",
 *            "text": "#e7e9ee", "text2": "#b4bac6", "muted": "#8b93a3", "accent": "#5b8cff",
 *            "onAccent": "#fff", "font": "Inter, system-ui, sans-serif", "radius": "10px" },
 *                                                // optional: the app's own tokens, so the mockup reads as the app.
 *                                                // Any key left out keeps the neutral default (light or dark).
 *   "sections": [{ "id": "profile", "name": "Profile",
 *                  "before": ["a.png", "b.png"],    // marked screenshot(s) of the live page, top to bottom
 *                  "after": "after/profile.html" }],// mockup fragment, written with the kit classes below
 *   "changes": [{ "id": 1, "section": "profile", "before": "…", "after": "…" | null,
 *                 "verdict": "Cut|Shorten|Convert|Disclose|Hide", "rule": "C3", "why": "…" }],
 *   "proposals": [{ "id": "P1", "before": "…", "after": "…" | null, "rule": "C3", "why": "…" }],   // protected copy
 *   "kept": [{ "text": "…", "rule": "P7", "why": "…" }]
 * }
 *
 * Fragment kit (dark/light follow the viewer): .app frame · .a-h2 .a-sub section header · .a-card .a-card-h .a-card-d
 * .a-body .a-foot · .a-label .a-input .a-textarea · .a-btn .a-btn2 · .a-row .a-row-name .a-row-desc · .a-pill
 * .a-seg (child .on) · .a-switch (.on) · .a-radio (.on) · .a-muted · .a-grid2.
 * Mark a changed element with data-change="7". Show removed copy as <div class="a-cut" data-change="3">old text</div>:
 * it renders only while "Show changes" is on, struck through.
 */
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, extname, isAbsolute, join, resolve } from 'node:path';

const [manifestPath, outDir] = process.argv.slice(2);
if (!manifestPath || !outDir) { console.error('usage: mockup.mjs <manifest.json> <out-dir>'); process.exit(2); }
const base = dirname(resolve(manifestPath));
const abs = (p) => (isAbsolute(p) ? p : join(base, p));
const M = JSON.parse(readFileSync(manifestPath, 'utf8'));
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const words = (s) => (String(s ?? '').match(/[\p{L}\p{N}'’$%-]+/gu) ?? []).length;

mkdirSync(join(outDir, 'shots'), { recursive: true });
const sections = M.sections.map((s) => {
  const shots = [].concat(s.before).map((p, i) => {
    const shot = `shots/${s.id}-${i + 1}${extname(p) || '.png'}`;
    copyFileSync(abs(p), join(outDir, shot));
    return shot;
  });
  return { ...s, shots, html: readFileSync(abs(s.after), 'utf8') };
});
const KIT_VARS = { bg: '--a-bg', card: '--a-card', field: '--a-field', line: '--a-line', text: '--a-c1', text2: '--a-c2',
  muted: '--a-c3', accent: '--a-accent', onAccent: '--a-on-accent', font: '--a-font', radius: '--a-radius' };
const cssValue = (v) => String(v).replace(/[;{}<>]/g, '');
const kitStyle = Object.entries(M.kit ?? {}).filter(([k]) => KIT_VARS[k]).map(([k, v]) => `${KIT_VARS[k]}:${cssValue(v)}`);
if (M.appTheme === 'dark' || M.appTheme === 'light') kitStyle.unshift(`color-scheme:${M.appTheme}`);
const appScheme = kitStyle.length ? ` style="${esc(kitStyle.join(';'))}"` : '';
const changes = M.changes ?? [];
const proposals = M.proposals ?? [];
const kept = M.kept ?? [];
const wb = changes.reduce((n, c) => n + words(c.before), 0);
const wa = changes.reduce((n, c) => n + words(c.after), 0);
const cut = changes.filter((c) => c.after == null).length;

const row = (c, on) => `<li class="ch" data-id="${esc(c.id)}">
  <label class="tick"><input type="checkbox" ${on ? 'checked' : ''} data-id="${esc(c.id)}" aria-label="Approve change ${esc(c.id)}"><span class="num ${c.after == null ? 'cutn' : ''}">${esc(c.id)}</span></label>
  <div class="txt"><p class="was">${esc(c.before)}</p>${c.after == null ? '<p class="now gone">Removed</p>' : `<p class="now">${esc(c.after)}</p>`}</div>
  <p class="why"><b>${esc(c.verdict ?? 'Proposal')} · ${esc(c.rule)}</b> ${esc(c.why)}</p></li>`;

const html = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(M.surface)} declutter review</title>
<meta name="claude:search" content="${esc(`A before and after review of the copy on the ${M.surface} screen. Each section shows a screenshot of the live page beside a mockup of the redesign, with every change numbered and a checkbox to approve it. Copy approval produces the line to send back. Also called a copy review, redline or design sign-off.`)}">
<style>
/* VOICE work: a design sign-off sheet, calm and exact
   IDEA a redline: the live page on the left, the redesign on the right, every mark numbered
   PICTURE each section's screenshot and mockup side by side at the same width
   COLOUR warm paper ground, ink, amber for changed, red for removed
   TYPE the system UI font throughout, the system monospace for small labels
   LAYOUT title and totals, sticky approval bar, then one band per section; stacked below 900px */
:root{color-scheme:light dark;--bg:light-dark(#faf8f4,#0f0f10);--ink:light-dark(#1c1a16,#ededf0);--ink2:light-dark(#5b554b,#a3a3ad);--rule:light-dark(rgba(0,0,0,.1),rgba(255,255,255,.1));--panel:light-dark(#ffffff,#17171a);--gold:light-dark(#9a6412,#d9a441);--red:light-dark(#c2382f,#e5574e);--chip:light-dark(#f2ede4,#1f1f23)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;overflow-x:clip}
.band{padding:clamp(24px,3.5vw,48px) max(4vw,16px)}
.wrap{max-width:1320px;margin:0 auto}
h1{font-size:clamp(30px,4vw,44px);line-height:1.05;letter-spacing:-.02em;margin:0 0 10px;text-wrap:balance;font-weight:600}
.lede{margin:0;color:var(--ink2);max-width:70ch}
.totals{display:flex;flex-wrap:wrap;gap:12px 28px;margin-top:22px}
.tot b{display:block;font-size:clamp(24px,3vw,32px);line-height:1.1;font-weight:600;font-variant-numeric:tabular-nums}
.tot span{color:var(--ink2);font-size:14px}
.bar{position:sticky;top:0;z-index:5;background:color-mix(in srgb,var(--bg) 92%,transparent);backdrop-filter:blur(8px);border-block:1px solid var(--rule)}
.bar .wrap{display:flex;flex-wrap:wrap;align-items:center;gap:10px 18px;padding:10px max(4vw,16px)}
.bar .count{font-weight:600}
.bar .hint{color:var(--ink2);font-size:14px;flex:1 1 220px}
button.go{font:inherit;font-weight:600;background:var(--gold);color:light-dark(#fff,#111);border:0;border-radius:8px;padding:10px 16px;min-height:44px;cursor:pointer}
button.ghost{font:inherit;background:transparent;color:var(--ink);border:1px solid var(--rule);border-radius:8px;padding:9px 14px;min-height:44px;cursor:pointer}
button:focus-visible,input:focus-visible{outline:2px solid var(--gold);outline-offset:2px}
#out{display:none;width:100%;font:14px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;padding:10px;border:1px solid var(--rule);border-radius:8px;background:var(--panel);color:var(--ink)}
#out.show{display:block}
.sec{border-top:1px solid var(--rule)}
.sec h2{font-size:26px;line-height:1.15;margin:0 0 4px;font-weight:600}
.sec .meta{color:var(--ink2);margin:0 0 18px;font-size:15px}
.pair{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:20px;align-items:start}
.side>p{margin:0 0 8px;font-size:14px;font-weight:600;color:var(--ink2)}
.shots{display:grid;gap:12px}
.shot{display:block;width:100%;height:auto;border-radius:10px;border:1px solid var(--rule)}
ol.list{list-style:none;margin:20px 0 0;padding:0;display:grid;gap:8px}
.ch{display:grid;grid-template-columns:auto minmax(0,1.4fr) minmax(0,1fr);gap:14px;align-items:start;background:var(--panel);border:1px solid var(--rule);border-radius:10px;padding:12px 14px}
.tick{display:flex;align-items:center;gap:8px;cursor:pointer;min-height:24px}
.tick input{width:20px;height:20px;accent-color:var(--gold);margin:0}
.num{display:inline-block;min-width:26px;text-align:center;border-radius:13px;background:var(--gold);color:light-dark(#fff,#111);font-weight:700;font-size:13px;line-height:24px;padding:0 6px}
.num.cutn{background:var(--red)}
.txt p{margin:0}
.was{color:var(--ink2);text-decoration:line-through;text-decoration-color:color-mix(in srgb,var(--red) 60%,transparent)}
.now{margin-top:4px!important}
.now.gone{color:var(--red);font-weight:600;font-size:14px}
.why{margin:0;font-size:14px;color:var(--ink2)}
.why b{color:var(--ink);font-weight:600;white-space:nowrap}
.ch.off{opacity:.55}
details{margin-top:6px}
summary{cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}
.kept{margin:0;padding-left:18px;color:var(--ink2)}
.kept li{margin:6px 0}
.kept b{color:var(--ink)}
@media(max-width:900px){.pair{grid-template-columns:minmax(0,1fr)}.ch{grid-template-columns:auto minmax(0,1fr)}.why{grid-column:2}}

/* ---------- app mockup kit: a neutral product UI; the manifest's "kit" sets the app's own tokens ---------- */
.app{--a-bg:light-dark(#f4f5f7,#111318);--a-card:light-dark(#ffffff,#1a1d24);--a-line:light-dark(rgba(0,0,0,.1),rgba(255,255,255,.09));--a-field:light-dark(#f9fafb,#14171d);--a-c1:light-dark(#16181d,#eceef2);--a-c2:light-dark(#3b4150,#b4bac6);--a-c3:light-dark(#6b7280,#8b93a3);--a-accent:light-dark(#2f5bea,#6b8cff);--a-on-accent:#fff;--a-font:system-ui,-apple-system,'Segoe UI',Roboto,sans-serif;--a-radius:10px;background:var(--a-bg);color:var(--a-c1);border-radius:var(--a-radius);border:1px solid var(--rule);padding:22px 20px;font:14px/1.5 var(--a-font)}
.app .a-h2{font-size:20px;font-weight:600;margin:0 0 6px;line-height:1.3}
.app .a-sub{font-size:14px;color:var(--a-c3);margin:0 0 20px;max-width:42em}
.app .a-h2+:not(.a-sub){margin-top:18px}
.app .a-card{background:var(--a-card);border:1px solid var(--a-line);border-radius:var(--a-radius);margin-bottom:16px;box-shadow:0 1px 3px rgba(0,0,0,.08)}
.app .a-card-h{font-size:14px;font-weight:600;margin:0;padding:18px 18px 0}
.app .a-card-d{font-size:12px;color:var(--a-c3);margin:4px 0 0;padding:0 18px;max-width:36em}
.app .a-body{padding:14px 18px 16px}
.app .a-foot{display:flex;justify-content:flex-end;gap:10px;padding:12px 18px;border-top:1px solid var(--a-line)}
.app .a-label{display:block;font:500 12px/1.4 var(--a-font);color:var(--a-c2);margin:0 0 6px}
.app .a-input,.app .a-textarea{display:block;width:100%;background:var(--a-field);border:1px solid var(--a-line);border-radius:8px;padding:9px 12px;color:var(--a-c1);font-size:13px;margin-bottom:14px;min-height:38px}
.app .a-textarea{min-height:72px}
.app .a-ph{color:var(--a-c3)}
.app .a-btn,.app .a-btn2{display:inline-flex;align-items:center;gap:6px;border-radius:8px;padding:7px 14px;font-size:12px;font-weight:500;white-space:nowrap}
.app .a-btn{background:var(--a-accent);color:var(--a-on-accent)}
.app .a-btn2{border:1px solid var(--a-line);color:var(--a-c2)}
.app .a-row{display:flex;align-items:center;gap:12px;background:var(--a-card);border:1px solid var(--a-line);border-radius:var(--a-radius);padding:12px 14px;margin-bottom:8px}
.app .a-row>div{flex:1}
.app .a-row-name{font-size:13px;font-weight:500;display:block}
.app .a-row-desc{font-size:11px;color:var(--a-c3);display:block}
.app .a-icon{width:28px;height:28px;border-radius:8px;border:1px solid var(--a-line);display:grid;place-items:center;font-size:12px;color:var(--a-c2);flex:none}
.app .a-pill{display:inline-block;font:500 11px/1.6 var(--a-font);padding:1px 8px;border-radius:999px;vertical-align:1px;margin-left:4px;border:1px solid var(--a-line);color:var(--a-c3)}
.app .a-pill.ok{color:light-dark(#2f7a46,#6fcf8f);border-color:currentColor}
.app .a-seg{display:flex;flex-wrap:wrap;gap:6px}
.app .a-seg span{border:1px solid var(--a-line);border-radius:8px;padding:6px 12px;font-size:12px;color:var(--a-c2)}
.app .a-seg .on{border-color:var(--a-accent);color:var(--a-accent);background:color-mix(in srgb,var(--a-accent) 12%,transparent)}
.app .a-switch{width:30px;height:17px;border-radius:9px;background:var(--a-line);position:relative;flex:none}
.app .a-switch::after{content:'';position:absolute;top:2px;left:2px;width:13px;height:13px;border-radius:50%;background:var(--a-c3)}
.app .a-switch.on{background:var(--a-accent)}.app .a-switch.on::after{left:15px;background:#fff}
.app .a-radio{display:flex;gap:10px;padding:10px 0;border-top:1px solid var(--a-line)}
.app .a-radio::before{content:'';width:14px;height:14px;border-radius:50%;border:1.5px solid var(--a-c3);flex:none;margin-top:3px}
.app .a-radio.on::before{border-color:var(--a-accent);box-shadow:inset 0 0 0 3px var(--a-card),inset 0 0 0 8px var(--a-accent)}
.app .a-muted{color:var(--a-c3);font-size:12px}
.app .a-grid2{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:0 14px}
.app .a-cut{display:none}
.marks .app [data-change]{position:relative;outline:2px solid color-mix(in srgb,var(--gold) 70%,transparent);outline-offset:3px;border-radius:4px}
.marks .app [data-change]::before{content:attr(data-change);position:absolute;left:-13px;top:-13px;z-index:2;min-width:22px;height:22px;padding:0 6px;border-radius:11px;background:var(--gold);color:light-dark(#fff,#111);font:700 12px/22px system-ui,sans-serif;text-align:center}
.marks .app .a-cut{display:block;color:var(--red);text-decoration:line-through;font-size:12px;opacity:.85;outline-color:color-mix(in srgb,var(--red) 70%,transparent);margin:4px 0 10px}
.marks .app .a-cut::before{background:var(--red)}
</style></head>
<body class="marks">
<header class="band"><div class="wrap">
<h1>${esc(M.surface)}: before and after</h1>
<p class="lede">Left is the live page on ${esc(M.env)}, captured ${esc(M.captured)}. Right is the redesign as it would ship. Nothing changes in the code until you approve. Untick anything you want left as it is, then copy the approval and send it back.</p>
<div class="totals">
<div class="tot"><b>${changes.length}</b><span>changes in ${sections.length} sections</span></div>
<div class="tot"><b>${wb} → ${wa}</b><span>words in the changed copy</span></div>
<div class="tot"><b>${cut}</b><span>strings removed</span></div>
<div class="tot"><b>${proposals.length}</b><span>protected-copy proposals, off by default</span></div>
</div></div></header>
<div class="bar"><div class="wrap">
<span class="count" id="count"></span>
<span class="hint">Numbers match the marks on both sides.</span>
<button class="ghost" id="marks" type="button" aria-pressed="true">Hide marks</button>
<button class="go" id="copy" type="button">Copy approval</button>
<input id="out" readonly aria-label="Approval text">
</div></div>
<main>
${sections.map((s) => {
  const list = changes.filter((c) => c.section === s.id);
  return `<section class="band sec" id="${esc(s.id)}"><div class="wrap">
<h2>${esc(s.name)}</h2><p class="meta">${list.length} change${list.length === 1 ? '' : 's'}: ${list.map((c) => '#' + esc(c.id)).join(', ')}</p>
<div class="pair"><div class="side"><p>Before · live screenshot</p><div class="shots">${s.shots.map((src, i) => `<img class="shot" src="${esc(src)}" alt="${esc(s.name)} as it is live${s.shots.length > 1 ? `, part ${i + 1}` : ''}, with each proposed change numbered">`).join('')}</div></div>
<div class="side"><p>After · mockup</p><div class="app"${appScheme}>${s.html}</div></div></div>
<ol class="list">${list.map((c) => row(c, true)).join('')}</ol></div></section>`;
}).join('\n')}
${proposals.length ? `<section class="band sec" id="proposals"><div class="wrap"><h2>Protected copy: proposals</h2><p class="meta">Billing, consent, delete and sign-in copy is never changed by default. Tick one only if you want it applied.</p><ol class="list">${proposals.map((p) => row({ ...p, verdict: 'Proposal' }, false)).join('')}</ol></div></section>` : ''}
${kept.length ? `<section class="band sec" id="kept"><div class="wrap"><h2>Kept on purpose</h2><details><summary>${kept.length} strings stay as they are, each with its reason</summary><ul class="kept">${kept.map((k) => `<li><b>${esc(k.rule)}</b> ${esc(k.text)}: ${esc(k.why)}</li>`).join('')}</ul></details></div></section>` : ''}
</main>
<script>
{
  const boxes = [...document.querySelectorAll('.tick input')];
  const surface = ${JSON.stringify(String(M.surface))};
  const total = boxes.filter((b) => !String(b.dataset.id).startsWith('P')).length;
  const update = () => {
    const ch = boxes.filter((b) => !String(b.dataset.id).startsWith('P'));
    const on = ch.filter((b) => b.checked).length;
    const props = boxes.filter((b) => String(b.dataset.id).startsWith('P') && b.checked).length;
    document.getElementById('count').textContent = on + ' of ' + total + ' changes approved' + (props ? ', ' + props + ' proposal' + (props > 1 ? 's' : '') : '');
    for (const b of boxes) b.closest('.ch').classList.toggle('off', !b.checked);
  };
  const text = () => {
    const ch = boxes.filter((b) => !String(b.dataset.id).startsWith('P'));
    const skip = ch.filter((b) => !b.checked).map((b) => '#' + b.dataset.id);
    const props = boxes.filter((b) => String(b.dataset.id).startsWith('P') && b.checked).map((b) => b.dataset.id);
    const on = ch.length - skip.length;
    let t = 'Approve /declutter ' + surface + ': ' + (skip.length ? on + ' of ' + ch.length + ' changes, skip ' + skip.join(', ') : 'all ' + ch.length + ' changes');
    t += props.length ? '. Also apply proposals ' + props.join(', ') + '.' : '. No proposals.';
    return t;
  };
  for (const b of boxes) b.addEventListener('change', update);
  document.getElementById('copy').addEventListener('click', async () => {
    const out = document.getElementById('out');
    out.value = text();
    out.classList.add('show');
    try { await navigator.clipboard.writeText(out.value); document.getElementById('copy').textContent = 'Copied'; }
    catch { out.select(); document.getElementById('copy').textContent = 'Select and copy'; }
  });
  document.getElementById('marks').addEventListener('click', (e) => {
    const on = document.body.classList.toggle('marks');
    e.currentTarget.textContent = on ? 'Hide marks' : 'Show marks';
    e.currentTarget.setAttribute('aria-pressed', String(on));
  });
  update();
}
</script>
</body></html>`;
writeFileSync(join(outDir, 'index.html'), html);
console.log(`wrote ${join(outDir, 'index.html')}: ${sections.length} sections, ${changes.length} changes, ${proposals.length} proposals, ${kept.length} kept`);
