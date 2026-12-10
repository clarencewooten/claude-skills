#!/usr/bin/env node
/**
 * declutter inventory — every string a person sees on a page or feature, with
 * where it lives, which element shows it, its word count and rule flags.
 *
 *   node <skill>/scripts/inventory.mjs <file|dir>... [options]      (run from the project root)
 *
 *   --follow N        follow local component imports N levels deep (default 2, 0 = only the targets)
 *   --messages PATH   the English catalog: a directory of namespace files or one JSON file
 *                     (default: found automatically — messages/en, locales/en, public/locales/en, src/i18n/en, en.json, …)
 *   --locale L        catalog locale to look for when finding it automatically (default en)
 *   --json PATH       also write the full inventory as JSON (use it for --compare)
 *   --md PATH         write the markdown table to PATH instead of stdout
 *   --compare A B     compare two --json inventories (before → after) and print the diff
 *
 * Sources it reads (React / JSX in .tsx, .jsx, .ts, .js):
 *   - JSX text, and string literals / template literals in JSX children
 *   - copy attributes (placeholder, aria-label, title, alt, label, description, …) and any
 *     other string attribute that reads like prose
 *   - translation calls resolved to the English catalog: next-intl (useTranslations, getTranslations,
 *     t.rich / t.markup / t.raw), react-i18next / i18next (useTranslation, `ns:key`, i18n.t, _one/_other
 *     plurals). ICU is flattened, plural/select show their `other` branch; dynamic keys are listed as such
 *   - toast.*('…') literals, and copy-named object keys (title:, description:, cta:, …)
 *
 * Needs `typescript` (the project's copy, else any installed one). `@formatjs/icu-messageformat-parser`
 * is optional; without it ICU is flattened with a simpler fallback.
 *
 * It finds candidates; it does not decide. The verdicts are the skill's job.
 */
import { createRequire } from 'node:module';
import { existsSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, extname } from 'node:path';

const ROOT = process.cwd();
const requireFrom = [createRequire(join(ROOT, 'package.json')), createRequire(import.meta.url)];
const load = (name) => {
  for (const r of requireFrom) { try { return r(name); } catch { /* next */ } }
  return null;
};
const ts = load('typescript');
if (!ts) {
  console.error('inventory.mjs needs the typescript package. Run it from a project that has it, or: npm i -D typescript');
  process.exit(2);
}
const icu = load('@formatjs/icu-messageformat-parser'); // optional

// ─── args ────────────────────────────────────────────────────────────────────
const argv = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 ? argv[i + 1] : fallback;
};
if (argv.includes('--compare')) {
  const i = argv.indexOf('--compare');
  compare(argv[i + 1], argv[i + 2]);
  process.exit(0);
}
const FOLLOW = Number(opt('follow', '2'));
const LOCALE = opt('locale', 'en');
const JSON_OUT = opt('json');
const MD_OUT = opt('md');
const valueFlags = new Set(['--follow', '--json', '--md', '--messages', '--locale']);
const targets = argv.filter((a, i) => !a.startsWith('--') && !valueFlags.has(argv[i - 1]));
if (!targets.length) {
  console.error('usage: inventory.mjs <file|dir>... [--follow N] [--json out.json] [--md out.md] | --compare before.json after.json');
  process.exit(2);
}

// ─── catalogs ────────────────────────────────────────────────────────────────
function findCatalog() {
  const given = opt('messages');
  if (given) return resolve(ROOT, given);
  const L = LOCALE;
  const bases = ['messages', 'locales', 'public/locales', 'lang', 'i18n', 'translations',
    'src/messages', 'src/locales', 'src/i18n', 'src/i18n/locales', 'src/lang', 'src/translations', 'app/i18n/locales'];
  for (const b of bases) for (const c of [join(b, L), join(b, `${L}.json`), join(b, L, 'translation.json')]) {
    const p = join(ROOT, c);
    if (existsSync(p)) return p.endsWith('translation.json') ? dirname(p) : p;
  }
  return null;
}
const MESSAGES = findCatalog();
const CATALOG_IS_FILE = MESSAGES ? statSync(MESSAGES).isFile() : false;

function walk(node, keyPath) {
  for (const k of keyPath) {
    if (node == null || typeof node !== 'object' || !(k in node)) return undefined;
    node = node[k];
  }
  return node;
}

/** Resolve a translation key (ns.key, ns:key or key) to { file, keyPath, value }, or null with no catalog. */
function lookupMessage(fullPath) {
  if (!MESSAGES) return null;
  const tries = [fullPath.replace(':', '.')];
  if (!fullPath.includes(':')) tries.push(`translation.${fullPath}`, `common.${fullPath}`); // i18next default namespaces
  let first = null;
  for (const t of tries) {
    for (const k of [t, `${t}_other`, `${t}_one`]) {
      const hit = lookupPath(k);
      if (hit && hit.value !== undefined) return hit;
      if (hit && !first) first = hit;
    }
  }
  return first;
}

function lookupPath(fullPath) {
  const parts = fullPath.split('.');
  if (CATALOG_IS_FILE) {
    const value = walk(loadJson(MESSAGES), parts);
    return { file: rel(MESSAGES), keyPath: fullPath, value };
  }
  let dir = MESSAGES;
  for (let i = 0; i < parts.length; i++) {
    const asFile = join(dir, `${parts[i]}.json`);
    if (existsSync(asFile)) {
      const keyPath = parts.slice(i + 1);
      return { file: rel(asFile), keyPath: keyPath.join('.'), value: walk(loadJson(asFile), keyPath) };
    }
    const asDir = join(dir, parts[i]);
    if (existsSync(asDir) && statSync(asDir).isDirectory()) { dir = asDir; continue; }
    return null;
  }
  return null;
}
const jsonCache = new Map();
function loadJson(p) {
  if (!jsonCache.has(p)) jsonCache.set(p, JSON.parse(readFileSync(p, 'utf8')));
  return jsonCache.get(p);
}

/** ICU message → plain text a person reads (placeholders as {name}). */
function flattenIcu(msg) {
  if (typeof msg !== 'string') return null;
  if (icu) {
    try {
      const render = (els) => els.map((el) => {
        switch (el.type) {
          case 0: return el.value;                       // literal
          case 1: return `{${el.value}}`;                // argument
          case 2: case 3: case 4: return `{${el.value}}`; // number/date/time
          case 5: case 6: {                              // select / plural
            const o = el.options.other ?? Object.values(el.options)[0];
            return o ? render(o.value) : '';
          }
          case 7: return '#';                            // pound
          case 8: return render(el.children);            // tag
          default: return '';
        }
      }).join('');
      return render(icu.parse(msg, { ignoreTag: false })).replace(/\s+/g, ' ').trim();
    } catch { /* fall through */ }
  }
  return msg.replace(/<\/?[a-zA-Z]+>/g, '').replace(/\s+/g, ' ').trim();
}

// ─── file discovery and import following ─────────────────────────────────────
const rel = (p) => relative(ROOT, p);
const SRC_EXT = ['.tsx', '.ts', '.jsx', '.js'];
const skipFile = (p) => /\.(test|spec|stories)\.[jt]sx?$/.test(p) || p.includes('node_modules') || /\.d\.ts$/.test(p);

function listDir(dir) {
  return readdirSync(dir).flatMap((name) => {
    const full = join(dir, name);
    if (name === 'node_modules' || name.startsWith('.')) return [];
    if (statSync(full).isDirectory()) return listDir(full);
    return SRC_EXT.includes(extname(name)) && !skipFile(full) ? [full] : [];
  });
}

/** tsconfig/jsconfig `paths` aliases, e.g. "@/*" → ["./src/*"]. Falls back to "@/" and "~/" → project root or src/. */
const ALIASES = (() => {
  const out = [];
  for (const name of ['tsconfig.json', 'jsconfig.json']) {
    const p = join(ROOT, name);
    if (!existsSync(p)) continue;
    const { config } = ts.parseConfigFileTextToJson(p, readFileSync(p, 'utf8'));
    const co = config?.compilerOptions ?? {};
    const baseUrl = resolve(ROOT, co.baseUrl ?? '.');
    for (const [k, v] of Object.entries(co.paths ?? {})) {
      if (!Array.isArray(v) || !v.length) continue;
      out.push({ prefix: k.replace(/\*$/, ''), target: resolve(baseUrl, String(v[0]).replace(/\*$/, '')) });
    }
    break;
  }
  const src = existsSync(join(ROOT, 'src')) ? join(ROOT, 'src') : ROOT;
  if (!out.some((a) => a.prefix === '@/')) out.push({ prefix: '@/', target: existsSync(join(ROOT, 'components')) || existsSync(join(ROOT, 'app')) ? ROOT : src });
  if (!out.some((a) => a.prefix === '~/')) out.push({ prefix: '~/', target: src });
  return out.sort((a, b) => b.prefix.length - a.prefix.length);
})();

// Follow components and pages; skip primitives (a ui/ folder) and logic folders, which are not surfaces.
const NOT_SURFACE = /(^|\/)(ui|lib|utils?|helpers|hooks|api|server|services|store|stores|slices|types|styles|config|constants|__tests__|tests?)\//;
const SURFACE_DIR = /(^|\/)(app|pages|components|features|views|screens|routes|modules|layouts|sections|widgets)\//;

function resolveImport(fromFile, spec) {
  let base = null;
  if (spec.startsWith('.')) base = resolve(dirname(fromFile), spec);
  else for (const a of ALIASES) if (a.prefix && spec.startsWith(a.prefix)) { base = join(a.target, spec.slice(a.prefix.length)); break; }
  if (!base) return null;
  for (const c of [base, ...SRC_EXT.map((e) => base + e), ...SRC_EXT.map((e) => join(base, 'index' + e))]) {
    if (!existsSync(c) || !statSync(c).isFile() || skipFile(c)) continue;
    const r = rel(c);
    if (r.startsWith('..') || NOT_SURFACE.test(r)) return null;
    if (/\.(tsx|jsx)$/.test(c) || SURFACE_DIR.test(r)) return c;
    return null;
  }
  return null;
}

// ─── extraction ──────────────────────────────────────────────────────────────
const COPY_ATTRS = new Set([
  'placeholder', 'aria-label', 'aria-description', 'aria-placeholder', 'aria-roledescription', 'title', 'alt',
  'label', 'description', 'helperText', 'hint', 'tooltip', 'subtitle', 'heading', 'caption', 'emptyText',
  'emptyMessage', 'message', 'confirmText', 'cancelText', 'confirmLabel', 'cancelLabel', 'buttonText', 'ctaLabel',
  'cta', 'summary', 'body', 'eyebrow', 'badge', 'note', 'footer', 'intro', 'text', 'content', 'prompt',
]);
const NON_COPY_ATTRS = /^(className|class|href|src|srcSet|id|key|type|variant|size|name|role|style|as|target|rel|method|action|htmlFor|for|value|defaultValue|ref|tabIndex|autoComplete|inputMode|pattern|sizes|loading|align|side|position|color|icon|width|height|viewBox|d|fill|stroke|xmlns|transform|mode|layout|data-[\w-]+|on[A-Z]\w*|testId|data-testid|lang|dir|accept|form|slot|orientation|asChild|path|route|query|locale|namespace|event|scope|tone|kind|status|intent|weight|level)$/;
const COPY_KEYS = new Set([
  'title', 'subtitle', 'description', 'label', 'helperText', 'hint', 'tooltip', 'placeholder', 'cta', 'ctaLabel',
  'buttonText', 'body', 'heading', 'eyebrow', 'summary', 'message', 'emptyText', 'emptyMessage', 'caption', 'note',
  'confirmText', 'cancelText', 'intro', 'tagline', 'blurb',
]);
const TOAST = /^toast(\.(success|error|message|warning|info|loading|promise))?$/;

const looksLikeClasses = (s) => {
  const toks = s.trim().split(/\s+/);
  return toks.every((t) => /^[!a-z0-9:\[\]\/\.\-#%_()&>*=,'"]+$/.test(t)) && toks.some((t) => /[-:\[]/.test(t));
};
const isProse = (s) => /[A-Za-z]/.test(s) && !looksLikeClasses(s) && !/^(https?:|\/|#|mailto:|tel:)/.test(s.trim()) && !/^[A-Z0-9_]+$/.test(s.trim()) && !/^[\w.-]+\.(png|jpe?g|svg|webp|gif|mp4|json|ts|tsx)$/.test(s.trim());

function tagName(node) {
  for (let n = node; n; n = n.parent) {
    if (ts.isJsxElement(n)) return n.openingElement.tagName.getText();
    if (ts.isJsxSelfClosingElement(n) || ts.isJsxOpeningElement(n)) return n.tagName.getText();
  }
  return null;
}
function attrName(node) {
  for (let n = node.parent; n; n = n.parent) {
    if (ts.isJsxAttribute(n)) return n.name.getText();
    if (ts.isJsxElement(n) || ts.isJsxSelfClosingElement(n)) return null;
  }
  return null;
}
/** Rendered directly: only conditionals, parentheses, ?? / || / && / + and template spans between it and the JSX. */
function inJsx(node) {
  let child = node;
  for (let n = node.parent; n; child = n, n = n.parent) {
    if (ts.isJsxExpression(n) || ts.isJsxAttribute(n)) return true;
    if (ts.isConditionalExpression(n)) { if (child === n.condition) return false; continue; }
    if (ts.isParenthesizedExpression(n) || ts.isTemplateSpan(n) || ts.isTemplateExpression(n) || ts.isAsExpression(n)) continue;
    if (ts.isBinaryExpression(n) && /^(\?\?|\|\||&&|\+)$/.test(n.operatorToken.getText())) continue;
    return false; // call argument, object property, array element, comparison, variable…
  }
  return false;
}
const templateText = (n) => ts.isNoSubstitutionTemplateLiteral(n)
  ? n.text
  : [n.head.text, ...n.templateSpans.map((s) => `{…}${s.literal.text}`)].join('');

function extract(file) {
  const src = readFileSync(file, 'utf8');
  const sf = ts.createSourceFile(file, src, ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const out = [];
  const imports = [];
  /** translator name → namespace, in source order (nearest preceding binding wins). */
  const bindings = [];
  const line = (n) => sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
  const push = (n, kind, text, extra = {}) => {
    const clean = (text ?? '').replace(/\s+/g, ' ').trim();
    if (!clean || !/[A-Za-z]/.test(clean)) return;
    out.push({ file: rel(file), line: line(n), kind, el: tagName(n), attr: attrName(n), text: clean, ...extra });
  };
  const nsFor = (name, pos) => {
    let ns;
    for (const b of bindings) if (b.name === name && b.pos <= pos) ns = b.ns;
    return ns;
  };

  // pass 1: translator bindings
  const nsArg = (a) => {
    if (!a) return '';
    if (ts.isStringLiteralLike(a)) return a.text;
    if (ts.isArrayLiteralExpression(a) && a.elements[0] && ts.isStringLiteralLike(a.elements[0])) return a.elements[0].text;
    if (ts.isObjectLiteralExpression(a)) {
      const p = a.properties.find((p) => ts.isPropertyAssignment(p) && p.name.getText() === 'namespace');
      if (p && ts.isStringLiteralLike(p.initializer)) return p.initializer.text;
    }
    return '';
  };
  const bind = (n) => {
    if (ts.isVariableDeclaration(n) && n.initializer) {
      let call = n.initializer;
      if (ts.isAwaitExpression(call)) call = call.expression;
      if (ts.isCallExpression(call) && ts.isIdentifier(call.expression)) {
        const fn = call.expression.text;
        const ns = nsArg(call.arguments[0]);
        // next-intl: const t = useTranslations('ns') / await getTranslations('ns')
        if (/^(useTranslations|getTranslations|getTranslator)$/.test(fn) && ts.isIdentifier(n.name)) {
          bindings.push({ name: n.name.text, ns, pos: n.getStart(sf) });
        }
        // react-i18next: const { t } = useTranslation('ns'), const { t: tx } = useTranslation()
        if (/^(useTranslation|getFixedT)$/.test(fn) && ts.isObjectBindingPattern(n.name)) {
          for (const el of n.name.elements) {
            const prop = el.propertyName ? el.propertyName.getText() : el.name.getText();
            if (prop === 't' && ts.isIdentifier(el.name)) bindings.push({ name: el.name.text, ns: ns ? `${ns}:` : '', pos: n.getStart(sf) });
          }
        }
        if (fn === 'getFixedT' && ts.isIdentifier(n.name)) bindings.push({ name: n.name.text, ns: ns ? `${ns}:` : '', pos: n.getStart(sf) });
      }
    }
    ts.forEachChild(n, bind);
  };
  bind(sf);
  // a bare t imported from i18next, or i18n.t / i18next.t
  bindings.unshift({ name: '__i18n.t', ns: '', pos: 0 });

  const visit = (n) => {
    if (ts.isImportDeclaration(n) && ts.isStringLiteral(n.moduleSpecifier)) imports.push(n.moduleSpecifier.text);
    if ((ts.isExportDeclaration(n)) && n.moduleSpecifier && ts.isStringLiteral(n.moduleSpecifier)) imports.push(n.moduleSpecifier.text);
    if (ts.isCallExpression(n) && n.expression.getText() === 'import' && n.arguments[0] && ts.isStringLiteralLike(n.arguments[0])) imports.push(n.arguments[0].text);

    if (ts.isJsxText(n)) { push(n, 'jsx', n.text); return; }

    if (ts.isCallExpression(n)) {
      const callee = n.expression;
      let tName = null;
      if (ts.isIdentifier(callee)) tName = callee.text;
      else if (ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression) && /^(i18n|i18next)$/.test(callee.expression.text) && callee.name.text === 't') tName = '__i18n.t';
      else if (ts.isPropertyAccessExpression(callee) && ts.isIdentifier(callee.expression) && /^(rich|markup|raw|has)$/.test(callee.name.text)) tName = callee.expression.text;
      const ns = tName != null ? nsFor(tName, n.getStart(sf)) : undefined;
      if (ns !== undefined && !(ts.isPropertyAccessExpression(callee) && callee.name.text === 'has')) {
        const a = n.arguments[0];
        if (a && ts.isStringLiteralLike(a)) {
          const full = !ns ? a.text : ns.endsWith(':') ? (a.text.includes(':') ? a.text : ns + a.text) : `${ns}.${a.text}`;
          const hit = lookupMessage(full);
          const value = hit?.value;
          if (typeof value === 'string') push(n, 't', flattenIcu(value), { key: full, catalog: hit.file, keyPath: hit.keyPath });
          else if (value && typeof value === 'object') push(n, 't-branch', `[${Object.keys(value).length} keys under ${full}]`, { key: full, catalog: hit.file, keyPath: hit.keyPath });
          else if (hit === null) push(n, 't-nocatalog', `[key ${full}: no catalog found, pass --messages]`, { key: full });
          else push(n, 't-missing', `[missing key ${full}]`, { key: full });
        } else if (a && (ts.isTemplateExpression(a))) {
          const pre = !ns ? '' : ns.endsWith(':') ? ns : ns + '.';
          push(n, 't-dynamic', `[dynamic key ${pre}${templateText(a)}]`, { key: `${pre}${templateText(a)}` });
        }
        ts.forEachChild(n, visit);
        return;
      }
      if (TOAST.test(callee.getText()) && n.arguments[0] && (ts.isStringLiteralLike(n.arguments[0]))) {
        push(n.arguments[0], 'toast', n.arguments[0].text);
      }
    }

    if (ts.isJsxAttribute(n) && n.initializer) {
      const name = n.name.getText();
      const init = n.initializer;
      const lit = ts.isStringLiteral(init) ? init
        : ts.isJsxExpression(init) && init.expression && (ts.isStringLiteralLike(init.expression) || ts.isTemplateExpression(init.expression)) ? init.expression : null;
      if (lit && !NON_COPY_ATTRS.test(name)) {
        const text = ts.isTemplateExpression(lit) ? templateText(lit) : lit.text;
        if (COPY_ATTRS.has(name) ? /[A-Za-z]/.test(text) : (isProse(text) && /\s/.test(text.trim()))) push(lit, 'attr', text);
        return;
      }
      if (NON_COPY_ATTRS.test(name) && !/^on[A-Z]/.test(name)) return; // className={cn(...)} etc.
    }

    // literals in JSX children: {'…'}, {x ? 'a' : 'b'}, {`${n} items`}
    if ((ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n) || ts.isTemplateExpression(n)) && inJsx(n) && !attrName(n)) {
      const text = ts.isTemplateExpression(n) || ts.isNoSubstitutionTemplateLiteral(n) ? templateText(n) : n.text;
      if (isProse(text)) push(n, 'jsx-literal', text);
      if (ts.isTemplateExpression(n)) ts.forEachChild(n, visit);
      return;
    }

    // copy-named object keys anywhere in the file
    if (ts.isPropertyAssignment(n) && COPY_KEYS.has(n.name.getText().replace(/['"]/g, '')) && (ts.isStringLiteralLike(n.initializer) || ts.isTemplateExpression(n.initializer))) {
      const text = ts.isTemplateExpression(n.initializer) ? templateText(n.initializer) : n.initializer.text;
      if (isProse(text)) push(n.initializer, `const:${n.name.getText().replace(/['"]/g, '')}`, text);
      return;
    }
    ts.forEachChild(n, visit);
  };
  visit(sf);
  return { strings: out, imports };
}

// ─── flags ───────────────────────────────────────────────────────────────────
// Ids match the rule groups in references/rules.md.
const FLAGS = [
  ['protect?', /(US\$|\$)\s?\d|\bper (month|year|seat)\b|\/(mo|yr)\b|\bbill(ed|ing)\b|\brenew|\btrial\b|\bcancel|\brefund|\bdelet|\bpermanent|\b(can'?t|cannot) be undone\b|\bconsent\b|\bprivacy\b|\bterms\b|\bcharge|\bsubscri|\bpayment|\bcard\b|\binvoice/i],
  ['happy-talk', /^(welcome( to| back)?\b|here you can\b|here'?s where\b|this (page|section|screen|tab|panel|is where)\b|on this (page|screen)\b|let'?s\b|get started by\b)|\bhere you can\b/i],
  ['instructs', /\b(click|tap|press)\b|\bhit (the|enter|save)\b|\b(button|link|field) (below|above)\b|\buse the \w+ (to|below|above)\b/i],
  ['filler', /\b(just|simply|really|very|easily|quickly|basically|actually|seamlessly|effortlessly|truly)\b/i],
  ['boilerplate', /\byou can\b|\bthere (is|are)\b|\bplease\b|^(oops|uh-oh|whoops)\b|^invalid\b|\bin order to\b|\bable to\b/i],
  ['generic-link', /^(learn more|more|read more|click here|here|details|see more|find out more)\.?$/i],
  ['abbrev', /\b(mgmt|acct|cfg|qty)\b/i],
];
const CTA_TAGS = /^(Button|button|a|Link|DropdownMenuItem|MenuItem|AlertDialogAction|AlertDialogCancel|TabsTrigger)$/;
const words = (s) => (s.match(/[\p{L}\p{N}'’$#%-]+/gu) ?? []).length;

function flag(s) {
  const f = [];
  for (const [id, re] of FLAGS) if (re.test(s.text)) f.push(id);
  if (s.text.split(/(?<=[.!?])\s+/).some((sent) => words(sent) > 25)) f.push('long-sentence');
  const cta = (s.el && CTA_TAGS.test(s.el) && !s.attr) || /^(cta|ctaLabel|buttonText|confirmText|cancelText|confirmLabel|cancelLabel)$/.test(s.attr ?? '') || s.kind === 'const:cta';
  if (cta && words(s.text) > 2) f.push('cta>2w');
  if (s.attr === 'placeholder' && words(s.text) > 4) f.push('placeholder-instructs');
  if (/^(Tooltip|TooltipContent|HoverCardContent|PopoverContent)$/.test(s.el ?? '') || s.attr === 'tooltip') f.push('tooltip');
  if (s.kind.startsWith('t-') && s.kind !== 't') f.push(s.kind);
  return f;
}

// ─── run ─────────────────────────────────────────────────────────────────────
const queue = [];
for (const t of targets) {
  const p = resolve(ROOT, t);
  if (!existsSync(p)) { console.error(`not found: ${t}`); process.exit(2); }
  for (const f of statSync(p).isDirectory() ? listDir(p) : [p]) queue.push([f, 0]);
}
const seen = new Set();
const strings = [];
while (queue.length) {
  const [file, depth] = queue.shift();
  if (seen.has(file)) continue;
  seen.add(file);
  const { strings: s, imports } = extract(file);
  strings.push(...s);
  if (depth < FOLLOW) for (const spec of imports) {
    const r = resolveImport(file, spec);
    if (r && !seen.has(r)) queue.push([r, depth + 1]);
  }
}
for (const s of strings) { s.words = s.kind === "t" || !s.kind.startsWith("t-") ? words(s.text) : 0; s.flags = flag(s); }

const byFile = new Map();
for (const s of strings) {
  if (!byFile.has(s.file)) byFile.set(s.file, []);
  byFile.get(s.file).push(s);
}
const total = strings.reduce((a, s) => a + s.words, 0);
const flagCounts = {};
for (const s of strings) for (const f of s.flags) flagCounts[f] = (flagCounts[f] ?? 0) + 1;

const esc = (s) => String(s ?? '').replace(/\|/g, '\\|');
const where = (s) => s.catalog ? `${s.catalog} → \`${s.keyPath}\`` : `${s.file}:${s.line}`;
let md = `# Copy inventory\n\nTargets: ${targets.join(', ')} · followed imports ${FOLLOW} deep · ${seen.size} files · ${strings.length} strings · **${total} words**\n\nCatalog: ${MESSAGES ? rel(MESSAGES) || '.' : 'none found (pass --messages if the project has one)'}\n\n`;
md += `Flags: ${Object.entries(flagCounts).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(' · ') || 'none'}\n\n`;
md += `Source-level count: conditional branches, every state and every plural are all listed, so it is higher than any one rendered screen. Measure what renders with the browser.\n\n`;
for (const [file, list] of [...byFile].sort((a, b) => b[1].reduce((x, s) => x + s.words, 0) - a[1].reduce((x, s) => x + s.words, 0))) {
  const w = list.reduce((x, s) => x + s.words, 0);
  md += `## ${file} — ${list.length} strings, ${w} words\n\n| # | line | element | words | flags | text | edit at |\n|---|---|---|---|---|---|---|\n`;
  list.forEach((s, i) => {
    const el = [s.el && `<${s.el}>`, s.attr && `@${s.attr}`, s.kind !== 'jsx' && s.kind !== 'attr' ? s.kind : null].filter(Boolean).join(' ');
    md += `| ${i + 1} | ${s.line} | ${esc(el)} | ${s.words} | ${s.flags.join(', ')} | ${esc(s.text.length > 160 ? s.text.slice(0, 157) + '…' : s.text)} | ${esc(where(s))} |\n`;
  });
  md += '\n';
}

if (JSON_OUT) writeFileSync(resolve(ROOT, JSON_OUT), JSON.stringify({ targets, follow: FOLLOW, files: [...seen].map(rel), total, flagCounts, strings }, null, 2));
if (MD_OUT) { writeFileSync(resolve(ROOT, MD_OUT), md); console.log(`${strings.length} strings, ${total} words in ${seen.size} files → ${MD_OUT}`); console.log(`Flags: ${JSON.stringify(flagCounts)}`); }
else process.stdout.write(md);

// ─── compare ─────────────────────────────────────────────────────────────────
function compare(a, b) {
  const A = JSON.parse(readFileSync(a, 'utf8'));
  const B = JSON.parse(readFileSync(b, 'utf8'));
  const id = (s) => s.key ? `key:${s.key}` : `${s.file}|${s.kind}|${s.attr ?? ''}|${s.text}`;
  const mapA = new Map(A.strings.map((s) => [id(s), s]));
  const mapB = new Map(B.strings.map((s) => [id(s), s]));
  const removed = A.strings.filter((s) => !mapB.has(id(s)));
  const added = B.strings.filter((s) => !mapA.has(id(s)));
  const changed = B.strings.filter((s) => s.key && mapA.has(id(s)) && mapA.get(id(s)).text !== s.text);
  const pct = A.total ? Math.round(((B.total - A.total) / A.total) * 100) : 0;
  console.log(`# Copy diff\n\nWords: ${A.total} → ${B.total} (${pct >= 0 ? '+' : ''}${pct}%) · strings: ${A.strings.length} → ${B.strings.length}\n`);
  const files = new Set([...A.strings, ...B.strings].map((s) => s.file));
  console.log('| file | before | after |\n|---|---|---|');
  for (const f of files) {
    const w = (S) => S.strings.filter((s) => s.file === f).reduce((x, s) => x + s.words, 0);
    if (w(A) !== w(B)) console.log(`| ${f} | ${w(A)} | ${w(B)} |`);
  }
  const show = (title, list, fmt) => { if (list.length) { console.log(`\n## ${title} (${list.length})\n`); for (const s of list) console.log(fmt(s)); } };
  show('Removed', removed, (s) => `- ${s.file}:${s.line} — ${s.text}`);
  show('Changed', changed, (s) => `- \`${s.key}\`\n  - before: ${mapA.get(id(s)).text}\n  - after: ${s.text}`);
  show('Added', added, (s) => `- ${s.file}:${s.line} — ${s.text}`);
}
