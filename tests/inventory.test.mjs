// Runs the declutter inventory against small fixture projects and checks what it finds.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, '..', 'plugins', 'declutter', 'skills', 'declutter', 'scripts', 'inventory.mjs');
const out = mkdtempSync(join(tmpdir(), 'declutter-'));

function inventory(fixture, target, extra = []) {
  const json = join(out, `${fixture}.json`);
  execFileSync('node', [script, target, '--json', json, '--md', join(out, `${fixture}.md`), ...extra], { cwd: join(here, 'fixtures', fixture) });
  return JSON.parse(readFileSync(json, 'utf8'));
}
const byText = (inv, text) => inv.strings.find((s) => s.text === text);

test('next-intl: resolves keys through namespaces, aliases and nested components', () => {
  const inv = inventory('next-intl', 'app/settings');
  assert.deepEqual(inv.files.sort(), ['app/settings/page.tsx', 'components/NotificationsCard.tsx']);
  assert.ok(byText(inv, 'Weekly digest'), 'nested namespace settings.notifications');
  assert.equal(byText(inv, 'Weekly digest').catalog, 'messages/en/settings.json');
  assert.equal(byText(inv, '# notifications').kind, 't', 'ICU plural flattened to its other branch');
  assert.ok(inv.strings.some((s) => s.kind === 't-dynamic'), 'template-literal key is listed as dynamic');
  assert.ok(!inv.strings.some((s) => /ui primitives/.test(s.text)), 'components/ui is skipped');
});

test('next-intl: flags', () => {
  const inv = inventory('next-intl', 'app/settings');
  const f = (t) => byText(inv, t).flags;
  assert.ok(f('Welcome to your settings! Here you can manage your account, notifications and plan.').includes('happy-talk'));
  assert.ok(f('Click here to save all of your changes').includes('instructs'));
  assert.ok(f('Click here to save all of your changes').includes('cta>2w'));
  assert.ok(f('Your Pro plan renews on {date} for $29/month.').includes('protect?'));
  assert.ok(f('Simply toggle this switch to turn the weekly digest on or off.').includes('filler'));
  assert.ok(f('Please enter the email address where you would like to receive updates').includes('placeholder-instructs'));
});

test('react-i18next: useTranslation, ns:key, default namespace, i18n.t and _other plurals', () => {
  const inv = inventory('i18next', 'src');
  assert.equal(byText(inv, 'Billing').catalog, 'public/locales/en/billing.json');
  assert.equal(byText(inv, '{{count}} invoices').keyPath, 'items_other');
  assert.equal(byText(inv, 'Cancel subscription').catalog, 'public/locales/en/common.json');
  assert.equal(byText(inv, 'Learn more').catalog, 'public/locales/en/translation.json');
  assert.ok(byText(inv, 'Learn more').flags.includes('generic-link'));
  assert.ok(byText(inv, 'You can cancel your subscription at any time.'), 'i18n.t with ns:key');
});

test('no catalog: plain literals, attributes, toasts and copy-named keys', () => {
  const inv = inventory('plain', 'src');
  for (const t of ['No projects yet', 'Projects you create will appear here.', 'Create a new project', 'Create project', 'Oops! Invalid project name']) {
    assert.ok(byText(inv, t), t);
  }
  assert.equal(byText(inv, 'Oops! Invalid project name').kind, 'toast');
  assert.ok(byText(inv, 'You can easily create a new project by using the button below.').flags.includes('instructs'));
});

test('--compare reports removed and changed strings', () => {
  const before = join(out, 'next-intl.json');
  inventory('next-intl', 'app/settings');
  const a = JSON.parse(readFileSync(before, 'utf8'));
  const b = { ...a, strings: a.strings.filter((s) => s.key !== 'settings.intro').map((s) => s.key === 'settings.save' ? { ...s, text: 'Save', words: 1 } : s) };
  b.total = b.strings.reduce((n, s) => n + s.words, 0);
  const after = join(out, 'after.json');
  execFileSync('node', ['-e', `require('fs').writeFileSync(${JSON.stringify(after)}, ${JSON.stringify(JSON.stringify(b))})`]);
  const diff = execFileSync('node', [script, '--compare', before, after], { encoding: 'utf8' });
  assert.match(diff, /## Removed \(1\)/);
  assert.match(diff, /## Changed \(1\)/);
  assert.match(diff, /after: Save/);
});
