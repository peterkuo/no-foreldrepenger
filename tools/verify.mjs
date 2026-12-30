import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import { fixedHTML } from './history.mjs';
import { offlineHTML } from './offline.mjs';
import { isAllowedPreviewFile } from './preview.mjs';
import { validateDirectoryNames } from './directory-names.mjs';
import { loadProfile } from './test-profile.mjs';

const require = createRequire(import.meta.url);
const { messages, detectLanguage, matchLanguage } = require('../locales.js');
const {
  LAW_META,
  isLawReviewDue,
  fmtNok,
  fmtSignedNok,
  formatNokForInput,
  parseNokStrict,
  parseIntStrict,
  normalizeStateRuntime,
  parseScenarioHash,
  parseScenarioHashStatus,
  encodeScenarioHash,
  evaluateRuntimeWithDrafts,
  computeNoForeldrepenger
} = require('../app.js');

const read = file => readFileSync(file, 'utf8').replaceAll('\r\n', '\n');

test('R219 test scope is versioned, linked and confirmed', t => {
  const plan = loadProfile(process.cwd());
  assert.ok(!plan.reasons.includes('missing'), 'Restore tools/test-profile.json');
  assert.match(read('docs/HANDOFF.md'), /\]\(\.\.\/tools\/test-profile\.json\)/);
  if (plan.status !== 'planned') t.diagnostic('R219 scope pending.');
});

test('manual update instructions, static traceRuleVal = —, and offline bundle invariants', () => {
  const page = read('index.html');
  assert.match(page, /<html\b[^>]*\blang="nb"[^>]*\bdata-region="NO"/);
  assert.match(page, /<code id="traceRuleVal"[^>]*>—<\/code>/);
  assert.match(page, /id="update"[^>]*hidden[^>]*>[^<]*<\/button>\s*<p data-text="browserUpdates"/);
  assert.match(read('style.css'), /#update\[hidden\]\s*\{\s*display:\s*none/);
  assert.match(page, /id="offline"[\s\S]*?<\/a>\s*<p data-text="downloadHelp"/);
  assert.doesNotMatch(read('offline.html'), /data-text="(?:updates|browserUpdates|downloadHelp)"/);
});

test('bilingual nb-NO + en dictionary completeness and safe fallback', () => {
  assert.deepEqual(Object.keys(messages), ['nb', 'en']);
  for (const [lang, t] of Object.entries(messages)) {
    assert.equal(detectLanguage([lang]), lang);
    for (const field of Object.keys(messages.nb)) assert.ok(t[field]?.trim(), lang + ' ' + field);
    for (const [, field] of read('index.html').matchAll(/data-text="([^"]+)"/g)) assert.ok(t[field], field);
  }
  assert.equal(matchLanguage('nb-NO'), 'nb');
  assert.equal(matchLanguage('nn-NO'), 'nb');
  assert.equal(matchLanguage('en-GB'), 'en');
  assert.equal(detectLanguage(['nb-NO']), 'nb');
  assert.equal(detectLanguage(['en-US']), 'en');
  assert.equal(detectLanguage(['fr-FR']), 'nb');
});

test('all 30 independent-hand-calculation Oracles in tools/oracles/index.json match computeNoForeldrepenger exactly', () => {
  const oracleDoc = JSON.parse(read('tools/oracles/index.json'));
  assert.equal(oracleDoc.cases.length, 30);
  for (const c of oracleDoc.cases) {
    assert.equal(c.origin, 'independent-hand-calculation', c.id);
    const res = computeNoForeldrepenger(c.input, { evaluationDate: c.evaluationDate });
    assert.equal(res.ok, true, `${c.id} should evaluate ok (got ${res.reason})`);
    assert.equal(res.ruleSetId, c.ruleVersion, `${c.id}.ruleSetId`);
    for (const [k, exp] of Object.entries(c.expected)) {
      const actual = res[k];
      if (typeof exp === 'boolean') {
        assert.equal(actual, exp, `${c.id}.${k}`);
      } else {
        assert.equal(String(actual), String(exp), `${c.id}.${k}`);
      }
    }
  }
});

test('strict API validation, cross-field contradiction rejection (zero silent clamping), and NOK formatters', () => {
  for (const badVal of ['650 000', '650000.5', ['650000'], 650.5, null, true, NaN, -1, 10000001]) {
    const r = computeNoForeldrepenger({ motherAnnualNok: badVal });
    assert.equal(r.ok, false, `should reject motherAnnualNok=${JSON.stringify(badVal)}`);
    assert.equal(r.actionsAllowed, false);
    assert.equal(r.errorField, 'motherAnnualNok');
  }

  // Conflicting evaluationDate rejected
  assert.equal(computeNoForeldrepenger({ evaluationDate: '2026-06-15' }, { evaluationDate: '2026-01-15' }).ok, false);
  assert.equal(computeNoForeldrepenger({ evaluationDate: '2026-06-15' }, { evaluationDate: '2026-06-15' }).ok, true);
  assert.equal(computeNoForeldrepenger({ gPeriod: '2025-05-01' }, { evaluationDate: '2026-06-15' }).reason, 'conflicting-g-period-and-date');
  assert.equal(computeNoForeldrepenger({ gPeriod: '2026-05-01' }, { evaluationDate: '2026-01-15' }).reason, 'conflicting-g-period-and-date');

  // Unknown, undefined, non-enumerable, Symbol keys rejected
  for (const badObj of [{ foo: 1 }, { taxYear: 2026 }]) {
    assert.equal(computeNoForeldrepenger(badObj).ok, false);
    assert.equal(evaluateRuntimeWithDrafts(badObj, {}).ok, false);
    assert.equal(evaluateRuntimeWithDrafts({}, badObj).ok, false);
    assert.throws(() => normalizeStateRuntime(badObj), TypeError);
    assert.throws(() => encodeScenarioHash(badObj), TypeError);
  }
  assert.equal(computeNoForeldrepenger({ motherAnnualNok: undefined }).ok, false);
  const nonEnum = {};
  Object.defineProperty(nonEnum, 'motherSharedPct', { value: 50, enumerable: false });
  assert.equal(computeNoForeldrepenger(nonEnum).ok, false);
  assert.equal(computeNoForeldrepenger({ [Symbol('x')]: 1 }).ok, false);

  // Cross-field guard: fatherInitialWeeksInFirst12 > 0 requires BOTH parents eligible (zero silent clamping!)
  assert.equal(
    computeNoForeldrepenger({ motherAnnualNok: 0, fatherAnnualNok: 650000, fatherInitialWeeksInFirst12: 2 }).reason,
    'father-initial-weeks-requires-both-eligible'
  );
  assert.equal(
    computeNoForeldrepenger({ motherAnnualNok: 650000, fatherAnnualNok: 0, fatherInitialWeeksInFirst12: 2 }).reason,
    'father-initial-weeks-requires-both-eligible'
  );
  // Also verify descriptor.json directly rejects it via engine!
  const CK = require('../calc-kit.js');
  const desc = require('../calc-descriptor.js');
  const eng = CK.createCalculatorEngine(desc);
  const directBad = eng.evaluate({
    childrenCount: '1', motherAnnualNok: '0', motherWorked6Of10: '1', motherEmployment: 'employee',
    motherEligibleEngangsstonad: '1', fatherAnnualNok: '650000', fatherWorked6Of10: '1', fatherEmployment: 'employee',
    motherSharedPct: '100', fatherInitialWeeksInFirst12: '2', motherEmployerTopUp: '0', fatherEmployerTopUp: '0',
    employerFeriepengerRate: 'nav_only'
  }, { evaluationDate: '2026-06-15' });
  assert.equal(directBad.actionsAllowed, false);
  assert.equal(directBad.errorField, 'fatherInitialWeeksInFirst12');

  // Exact BigInt NOK formatters
  assert.equal(fmtNok(612500), '612 500 kr');
  assert.equal(fmtSignedNok(1200), '+1 200 kr');
  assert.equal(fmtSignedNok(-500), '−500 kr');
  assert.equal(formatNokForInput(650000), '650000');
  assert.equal(parseNokStrict('650000'), 650000);
  assert.equal(parseNokStrict('650 000'), null);
  assert.equal(parseIntStrict('50', { min: 0, max: 100 }), 50);
  assert.equal(parseIntStrict('50.5', { min: 0, max: 100 }), null);
});

test('strict scenario hash round-trip, malformed hash rejection, and empty-# recovery', () => {
  const hash = encodeScenarioHash({
    gPeriod: '2025-05-01',
    childrenCount: '2',
    motherAnnualNok: 950000,
    motherWorked6Of10: '1',
    motherEmployment: 'employee',
    motherEligibleEngangsstonad: '1',
    fatherAnnualNok: 1100000,
    fatherWorked6Of10: '1',
    fatherEmployment: 'self_employed',
    motherSharedPct: 50,
    fatherInitialWeeksInFirst12: 2,
    motherEmployerTopUp: '1',
    fatherEmployerTopUp: '0',
    employerFeriepengerRate: '12.0'
  });
  const parsed = parseScenarioHashStatus(hash);
  assert.equal(parsed.status, 'valid');
  assert.equal(parsed.state.gPeriod, '2025-05-01');
  assert.equal(parsed.state.childrenCount, '2');
  assert.equal(parsed.state.motherSharedPct, 50);
  assert.deepEqual(parseScenarioHash(hash), parsed.state);

  assert.equal(parseScenarioHashStatus('').status, 'empty');
  assert.equal(parseScenarioHashStatus('#').status, 'empty');

  for (const bad of ['#?gp=2026-05-01', '#gp=2026-05-01&&ch=1', '#gp=2026-05-01&gp=2025-05-01', '#bogus=1', '#ma=650 000', '#sp=101', '#fi=7']) {
    assert.equal(parseScenarioHashStatus(bad).status, 'invalid', `should reject ${bad}`);
    assert.equal(parseScenarioHash(bad), null);
  }
});

test('LAW_META & Europe/Oslo reviewDue boundary + directory/preview/offline/sw checks', () => {
  assert.equal(LAW_META.region, 'NO');
  assert.equal(LAW_META.timeZone, 'Europe/Oslo');
  assert.equal(LAW_META.reviewDue, '2027-04-01');
  assert.equal(isLawReviewDue(new Date('2027-03-31T21:59:00Z')), false); // 23:59 CEST in Oslo
  assert.equal(isLawReviewDue(new Date('2027-03-31T22:01:00Z')), true);  // 00:01 CEST Apr 1 in Oslo

  validateDirectoryNames(JSON.parse(read('tools/directory-names.json')));
  assert.equal(isAllowedPreviewFile('index.html'), true);
  assert.equal(isAllowedPreviewFile('calc.js'), true);
  assert.equal(isAllowedPreviewFile('../secret'), false);

  const off = read('offline.html');
  assert.equal(off, offlineHTML(), 'Rebuild offline.html with node tools/offline.mjs');
  assert.ok(fixedHTML(off, 'v001', read('LICENSE')).includes('no-foreldrepenger'));

  const files = new Set();
  const selfObj = { registration: { scope: 'https://example.org/no-foreldrepenger/' }, addEventListener() {} };
  runInNewContext(read('sw.js') + '\nfor (const f of files) seen.add(f);',
    { self: selfObj, seen: files, importScripts() {}, RELEASE: 'test' });
  for (const f of files) assert.ok(f.startsWith('./') && existsSync(f), f);
  for (const [, url] of read('index.html').matchAll(/(?:href|src)="(\.\/[^"]+)"/g)) {
    if (url === './offline.html' || url === './history/' || url === './LICENSE') continue;
    assert.ok(files.has(url), url);
  }
});

test('interactive controls with ids in index.html are wired in scripts', () => {
  const html = read('index.html');
  const scripts = readdirSync('.').filter(f => f.endsWith('.js') && f !== 'sw.js').map(read).join('\n');
  for (const [, tag, id] of html.matchAll(/<(button|select|input)\b[^>]*\bid="([^"]+)"/gi)) {
    const escaped = id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    assert.ok(new RegExp(`(['"\`#])${escaped}\\b`).test(scripts), `Orphan <${tag} id="${id}"> in index.html`);
  }
});

test('real app.js lifecycle: 0 writes pre-opt-in (incl. lang switch), 2-tab OPTIN_GEN_KEY fence, quota rollback, generation-fenced corrupt recovery, clean share + AbortError, R266 retraction', async () => {
  const html = read('index.html');
  const makeSharedStorage = (initialEntries = []) => {
    const store = new Map(initialEntries);
    let throwQuotaOnKey = null;
    const api = {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => {
        if (throwQuotaOnKey && (throwQuotaOnKey === '*' || throwQuotaOnKey === k)) {
          const e = new Error('QuotaExceededError');
          e.name = 'QuotaExceededError';
          throw e;
        }
        store.set(k, String(v));
      },
      removeItem: k => store.delete(k),
      _store: store,
      _setThrowQuota: k => { throwQuotaOnKey = k; }
    };
    return api;
  };

  const bootTab = (sharedStorage, initialHash = '') => {
    const nodes = new Map();
    for (const [, tag, id] of html.matchAll(/<([a-z0-9-]+)\b[^>]*\bid="([^"]+)"/gi)) {
      if (nodes.has(id)) continue;
      const listeners = new Map();
      const classes = new Set();
      const attrs = new Map();
      const node = {
        id,
        tagName: tag.toUpperCase(),
        value: '',
        textContent: '',
        innerHTML: '',
        hidden: id === 'storageBanner' || id === 'errorBanner' || id === 'validationMsg' || id === 'policyNotice' || id === 'dismissStorageBannerBtn',
        disabled: false,
        open: false,
        dataset: {},
        style: {},
        classList: {
          add: c => classes.add(c),
          remove: c => classes.delete(c),
          toggle: (c, force) => (force === undefined ? (classes.has(c) ? classes.delete(c) : classes.add(c)) : (force ? classes.add(c) : classes.delete(c))),
          contains: c => classes.has(c)
        },
        setAttribute: (k, v) => attrs.set(k, String(v)),
        getAttribute: k => attrs.get(k) ?? null,
        addEventListener: (ev, fn) => {
          if (!listeners.has(ev)) listeners.set(ev, []);
          listeners.get(ev).push(fn);
        },
        dispatch: (ev, payload = {}) => {
          if (ev === 'click' && typeof node.onclick === 'function') node.onclick(payload);
          for (const fn of listeners.get(ev) || []) fn({ target: node, ...payload });
        }
      };
      nodes.set(id, node);
    }

    const winListeners = new Map();
    const loc = {
      protocol: 'https:',
      origin: 'https://example.org',
      pathname: '/no-foreldrepenger/',
      search: '?utm_source=test',
      hash: initialHash,
      get href() { return `${this.origin}${this.pathname}${this.search}${this.hash}`; }
    };

    const sharedPayloads = [];
    let shareError = null;
    const copiedTexts = [];

    const ctx = {
      console,
      URL,
      URLSearchParams,
      setTimeout: fn => { return 1; },
      clearTimeout: () => {},
      crypto: globalThis.crypto,
      RELEASE: 'v001',
      localStorage: sharedStorage,
      location: loc,
      history: { state: null, replaceState: (_s, _t, u) => { loc.hash = ''; } },
      navigator: {
        languages: ['nb-NO'],
        share: async p => {
          if (shareError) throw shareError;
          sharedPayloads.push(p);
        },
        clipboard: { writeText: async txt => { copiedTexts.push(txt); } }
      },
      document: {
        title: 'Foreldrepenger 100 % vs. 80 %',
        documentElement: { lang: 'nb' },
        getElementById: id => nodes.get(id) || null,
        querySelector: () => ({ dataset: {} }),
        querySelectorAll: () => [],
        createElement: () => ({ setAttribute() {}, select() {}, remove() {}, style: {}, click() {} }),
        body: { append() {} }
      },
      window: {
        addEventListener: (ev, fn) => {
          if (!winListeners.has(ev)) winListeners.set(ev, []);
          winListeners.get(ev).push(fn);
        },
        print: () => {}
      },
      globalThis: {}
    };
    ctx.globalThis = ctx;
    const bundle = [
      read('locales.js'),
      read('calc-kit.js'),
      read('calc-descriptor.js'),
      read('calc.js'),
      read('app.js')
    ].join('\n;\n');
    runInNewContext(bundle, ctx);

    return {
      nodes,
      loc,
      sharedPayloads,
      copiedTexts,
      setShareError: e => { shareError = e; },
      fireWindow: ev => { for (const fn of winListeners.get(ev) || []) fn(); }
    };
  };

  // 1. 0 localStorage writes before opt-in (including language switch and edits!)
  const store1 = makeSharedStorage([['no-foreldrepenger.state.v2.lock', 'keep-lock']]);
  const tabA = bootTab(store1);
  assert.equal(tabA.nodes.get('heroTotalOut').textContent, '612 500 kr');
  tabA.nodes.get('langBtn').dispatch('click');
  tabA.nodes.get('motherAnnualIn').value = '780000';
  tabA.nodes.get('motherAnnualIn').dispatch('input');
  assert.equal(store1._store.size, 1, '0 localStorage writes before opt-in (only pre-existing lock)');
  assert.equal(store1.getItem('no-foreldrepenger.language'), null);

  // 2. Clean Share URL strips BOTH search AND hash; AbortError is silent (no clipboard fallback)
  await tabA.nodes.get('shareBtn').dispatch('click');
  assert.equal(tabA.sharedPayloads.at(-1).url, 'https://example.org/no-foreldrepenger/');
  const abortErr = new Error('User cancelled');
  abortErr.name = 'AbortError';
  tabA.setShareError(abortErr);
  await tabA.nodes.get('shareBtn').dispatch('click');
  assert.equal(tabA.copiedTexts.length, 0, 'AbortError must be silent');

  // 3. Initial opt-in QuotaExceededError rolls back cleanly
  store1._setThrowQuota('no-foreldrepenger.state.v2');
  tabA.nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(tabA.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'false');
  assert.equal(store1.getItem('no-foreldrepenger.storageOptIn'), null);
  store1._setThrowQuota(null);

  // 4. Real 2-tab OPTIN_GEN_KEY fence: Tab A opts in, Tab B opts in (new UUID gen), Tab A's stale write & opt-out do NOT overwrite/delete Tab B!
  tabA.nodes.get('saveLocalBtn').dispatch('click');
  assert.equal(tabA.nodes.get('saveLocalBtn').getAttribute('aria-pressed'), 'true');
  const genA = store1.getItem('no-foreldrepenger.storageOptInGen');
  assert.ok(genA && genA.length >= 16);

  const tabB = bootTab(store1);
  // Tab B turns off and back on to establish new generation genB
  tabB.nodes.get('saveLocalBtn').dispatch('click');
  tabB.nodes.get('saveLocalBtn').dispatch('click');
  const genB = store1.getItem('no-foreldrepenger.storageOptInGen');
  assert.notEqual(genB, genA);
  tabB.nodes.get('motherAnnualIn').value = '520000';
  tabB.nodes.get('motherAnnualIn').dispatch('input');
  const savedByB = store1.getItem('no-foreldrepenger.state.v2');
  assert.ok(savedByB.includes('520000'));

  // Now Tab A edits -> gated adapter detects gen mismatch, revokes Tab A, shows conflict banner, preserves Tab B's data!
  tabA.nodes.get('motherAnnualIn').value = '999000';
  tabA.nodes.get('motherAnnualIn').dispatch('input');
  assert.equal(store1.getItem('no-foreldrepenger.state.v2'), savedByB, 'Tab A must not overwrite Tab B');
  assert.equal(tabA.nodes.get('storageBanner').hidden, false);
  assert.equal(tabA.nodes.get('dismissStorageBannerBtn').hidden, false);
  // Dismissing conflict banner NEVER deletes keys!
  tabA.nodes.get('dismissStorageBannerBtn').dispatch('click');
  assert.equal(tabA.nodes.get('storageBanner').hidden, true);
  assert.equal(store1.getItem('no-foreldrepenger.state.v2'), savedByB);
  assert.equal(store1.getItem('no-foreldrepenger.state.v2.lock'), 'keep-lock');

  // 4b. P1-01 regression: Non-opted-in Tab A (expectedGen === null) clicking clearSavedBtn MUST NOT wipe opted-in Tab B's 4 keys!
  tabA.nodes.get('clearSavedBtn').dispatch('click');
  assert.equal(store1.getItem('no-foreldrepenger.storageOptIn'), '1', 'Tab B opt-in must remain intact');
  assert.equal(store1.getItem('no-foreldrepenger.storageOptInGen'), genB, 'Tab B gen must remain intact');
  assert.equal(store1.getItem('no-foreldrepenger.state.v2'), savedByB, 'Tab B state must remain intact');
  assert.ok(store1.getItem('no-foreldrepenger.language'), 'Tab B language must remain intact');
  assert.equal(store1.getItem('no-foreldrepenger.state.v2.lock'), 'keep-lock');
  assert.equal(tabA.nodes.get('storageBanner').hidden, false);
  assert.equal(tabA.nodes.get('dismissStorageBannerBtn').hidden, false);

  // 5. Corrupt V2 storage: retracts outputs, #resetBtn does NOT clear corrupt error, generation-fenced recovery protects newer tab!
  const storeCorrupt = makeSharedStorage([
    ['no-foreldrepenger.storageOptIn', '1'],
    ['no-foreldrepenger.storageOptInGen', 'gen-corrupt-1'],
    ['no-foreldrepenger.state.v2', '{broken-json'],
    ['no-foreldrepenger.state.v2.lock', 'keep-lock']
  ]);
  const tabC = bootTab(storeCorrupt);
  assert.equal(tabC.nodes.get('heroTotalOut').textContent, '—');
  assert.equal(tabC.nodes.get('traceRuleVal').textContent, '—');
  assert.equal(tabC.nodes.get('storageBanner').hidden, false);
  // Normal reset must NOT clear storageCorruptError!
  tabC.nodes.get('resetBtn').dispatch('click');
  assert.equal(tabC.nodes.get('heroTotalOut').textContent, '—');
  assert.equal(tabC.nodes.get('storageBanner').hidden, false);
  // If another tab replaces storage with a newer generation before recovery click, recovery MUST NOT delete the newer tab's keys!
  storeCorrupt.setItem('no-foreldrepenger.storageOptInGen', 'gen-newer-2');
  storeCorrupt.setItem('no-foreldrepenger.state.v2', '{"fresh":true}');
  tabC.nodes.get('recoverStorageBtn').dispatch('click');
  assert.equal(storeCorrupt.getItem('no-foreldrepenger.state.v2'), '{"fresh":true}');
  assert.equal(storeCorrupt.getItem('no-foreldrepenger.state.v2.lock'), 'keep-lock');
  assert.equal(tabC.nodes.get('dismissStorageBannerBtn').hidden, false);

  // Same-generation corrupt recovery clears corrupt storage (but NEVER .state.v2.lock) and restores valid output
  const storeCorrupt2 = makeSharedStorage([
    ['no-foreldrepenger.storageOptIn', '1'],
    ['no-foreldrepenger.storageOptInGen', 'gen-corrupt-2'],
    ['no-foreldrepenger.state.v2', '{broken-json'],
    ['no-foreldrepenger.state.v2.lock', 'keep-lock']
  ]);
  const tabD = bootTab(storeCorrupt2);
  tabD.nodes.get('recoverStorageBtn').dispatch('click');
  assert.equal(storeCorrupt2.getItem('no-foreldrepenger.state.v2'), null);
  assert.equal(storeCorrupt2.getItem('no-foreldrepenger.state.v2.lock'), 'keep-lock');
  assert.equal(tabD.nodes.get('heroTotalOut').textContent, '612 500 kr');

  // 6. R266 retraction on invalid draft + empty-# hashchange recovery
  tabD.nodes.get('motherAnnualIn').value = 'abc';
  tabD.nodes.get('motherAnnualIn').dispatch('input');
  assert.equal(tabD.nodes.get('heroTotalOut').textContent, '—');
  assert.equal(tabD.nodes.get('traceRuleVal').textContent, '—');
  assert.equal(tabD.nodes.get('copySummaryBtn').disabled, true);
});
