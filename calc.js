'use strict';

// Single-source-of-truth adapter delegating all Norway 2025/26 & 2026/27 Foreldrepenger
// (100% 49w/245d vs 80% 61w+1d/306d, 1G/6G May 1 uprating, 0.5G gate, Engangsstønad,
// NAV 12w/15w 10.2% feriepenger, multiples flerbarnsdager & optional employer top-up)
// exact BigInt calculations to calculator-kit v1.1.0 + calc-descriptor.js.
const NoForeldrepengerCalc = (() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);
const DESCRIPTOR = isNodeCjs
  ? require('./calc-descriptor.js')
  : (typeof CalculatorDescriptor !== 'undefined' ? CalculatorDescriptor : null);

if (!CK || !DESCRIPTOR) {
  throw new Error('CalculatorKit runtime and CalculatorDescriptor must be loaded before calc.js');
}

const kitEngine = CK.createCalculatorEngine(DESCRIPTOR);
const NO_2026 = DESCRIPTOR.params.no2026_05;
const NO_2025 = DESCRIPTOR.params.no2025_05;

const LAW_META = Object.freeze({
  region: 'NO',
  jurisdiction: DESCRIPTOR.LAW_META.jurisdiction,
  taxYear: Number(DESCRIPTOR.LAW_META.taxYear),
  effectiveFrom: DESCRIPTOR.LAW_META.effectiveFrom,
  effectiveTo: DESCRIPTOR.LAW_META.effectiveTo,
  reviewDue: DESCRIPTOR.LAW_META.reviewDue,
  timeZone: DESCRIPTOR.LAW_META.timeZone,
  authority: DESCRIPTOR.LAW_META.authority,
  officialUrl: DESCRIPTOR.LAW_META.officialUrl
});

function isLawReviewDue(now = new Date()) {
  if (!(now instanceof Date) || Number.isNaN(now.getTime())) {
    throw new TypeError('isLawReviewDue requires a valid Date');
  }
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone: LAW_META.timeZone || 'Europe/Oslo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).formatToParts(now).map(p => [p.type, p.value])
  );
  const localDay = Number(`${parts.year}${parts.month}${parts.day}`);
  return localDay >= Number(LAW_META.reviewDue.replaceAll('-', ''));
}

const MAX_ANNUAL_NOK = Number(NO_2026.maxAnnualNok); // 10,000,000 NOK
const ONE_G_2026_NOK = Number(NO_2026.oneGNok); // 136,549
const SIX_G_2026_NOK = Number(NO_2026.sixGNok); // 819,294
const ONE_G_2025_NOK = Number(NO_2025.oneGNok); // 130,160
const SIX_G_2025_NOK = Number(NO_2025.sixGNok); // 780,960
const ENGANGSSTONAD_PER_CHILD_NOK = Number(NO_2026.engangsstonadPerChildNok); // 92,648

const VALID_G_PERIODS = Object.freeze(['2026-05-01', '2025-05-01']);
const VALID_CHILDREN_COUNTS = Object.freeze(['1', '2', '3']);
const VALID_BOOL_FLAGS = Object.freeze(['0', '1']);
const VALID_EMPLOYMENT_TYPES = Object.freeze(['employee', 'self_employed']);
const VALID_EMPLOYER_FERIE_RATES = Object.freeze(['nav_only', '10.2', '12.0']);

const DEFAULT_EVAL_DATE_2026 = '2026-06-15';
const DEFAULT_EVAL_DATE_2025 = '2026-01-15';

const RUNTIME_STATE_ALLOWED_KEYS = Object.freeze([
  'gPeriod',
  'childrenCount',
  'motherAnnualNok',
  'motherWorked6Of10',
  'motherEmployment',
  'motherEligibleEngangsstonad',
  'fatherAnnualNok',
  'fatherWorked6Of10',
  'fatherEmployment',
  'motherSharedPct',
  'fatherInitialWeeksInFirst12',
  'motherEmployerTopUp',
  'fatherEmployerTopUp',
  'employerFeriepengerRate'
]);
const RUNTIME_STATE_KEY_SET = new Set(RUNTIME_STATE_ALLOWED_KEYS);

const RUNTIME_DRAFT_ALLOWED_KEYS = Object.freeze([
  'motherAnnualNok',
  'fatherAnnualNok',
  'motherSharedPct',
  'fatherInitialWeeksInFirst12'
]);
const RUNTIME_DRAFT_KEY_SET = new Set(RUNTIME_DRAFT_ALLOWED_KEYS);

const COMPUTE_INPUT_ALLOWED_KEYS = Object.freeze([
  ...RUNTIME_STATE_ALLOWED_KEYS,
  'evaluationDate'
]);
const COMPUTE_INPUT_KEY_SET = new Set(COMPUTE_INPUT_ALLOWED_KEYS);

const OPTIONS_ALLOWED_KEYS = Object.freeze(['evaluationDate', 'now']);
const OPTIONS_KEY_SET = new Set(OPTIONS_ALLOWED_KEYS);

const HASH_ALLOWED_KEYS = Object.freeze([
  'gp', 'ch', 'ma', 'mw', 'me', 'mg', 'fa', 'fw', 'fe', 'sp', 'fi', 'mt', 'ft', 'ef'
]);
const HASH_KEY_SET = new Set(HASH_ALLOWED_KEYS);

const DEFAULT_STATE = Object.freeze({
  gPeriod: '2026-05-01',
  childrenCount: '1',
  motherAnnualNok: 650000,
  motherWorked6Of10: '1',
  motherEmployment: 'employee',
  motherEligibleEngangsstonad: '1',
  fatherAnnualNok: 650000,
  fatherWorked6Of10: '1',
  fatherEmployment: 'employee',
  motherSharedPct: 100,
  fatherInitialWeeksInFirst12: 0,
  motherEmployerTopUp: '0',
  fatherEmployerTopUp: '0',
  employerFeriepengerRate: 'nav_only'
});

const SCENARIO_PRESETS = Object.freeze({
  equal650k: DEFAULT_STATE,
  above6GCap: Object.freeze({
    ...DEFAULT_STATE,
    motherAnnualNok: 950000,
    fatherAnnualNok: 1100000,
    motherSharedPct: 50
  }),
  unequal80Wins: Object.freeze({
    ...DEFAULT_STATE,
    motherAnnualNok: 390000,
    fatherAnnualNok: 780000,
    motherSharedPct: 100
  }),
  twins2026: Object.freeze({
    ...DEFAULT_STATE,
    childrenCount: '2',
    motherAnnualNok: 520000,
    fatherAnnualNok: 520000,
    motherSharedPct: 100
  })
});

function fmtNok(nok) {
  return CK.formatMinorCurrencyBigInt(nok, {
    digits: 0,
    decimal: ',',
    group: ' ',
    symbol: 'kr',
    symbolPosition: 'suffix',
    space: ' ',
    signed: false
  });
}

function fmtSignedNok(nok) {
  return CK.formatMinorCurrencyBigInt(nok, {
    digits: 0,
    decimal: ',',
    group: ' ',
    symbol: 'kr',
    symbolPosition: 'suffix',
    space: ' ',
    signed: true
  });
}

function formatNokForInput(nok) {
  return CK.formatMinorCurrencyBigInt(nok, {
    digits: 0,
    decimal: ',',
    group: '',
    symbol: '',
    signed: false
  });
}

function parseNokStrict(raw, { min = 0, max = MAX_ANNUAL_NOK } = {}) {
  if (raw === undefined || raw === null) return null;
  const str = typeof raw === 'number' && Number.isSafeInteger(raw) ? String(raw) : raw;
  if (typeof str !== 'string') return null;
  const parsed = CK.parseStrictInputNumber(str, {
    digits: 0,
    decimal: ',',
    group: ' ',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') return null;
  return Number(parsed.value);
}

function parseIntStrict(raw, { min = 0, max = 100 } = {}) {
  if (raw === undefined || raw === null) return null;
  const str = typeof raw === 'number' && Number.isSafeInteger(raw) ? String(raw) : raw;
  if (typeof str !== 'string') return null;
  const parsed = CK.parseStrictInputNumber(str, {
    digits: 0,
    decimal: ',',
    group: ' ',
    allowGrouping: false,
    allowSpaceGrouping: false,
    signed: false,
    min: BigInt(min),
    max: BigInt(max)
  });
  if (parsed.status !== 'ok') return null;
  return Number(parsed.value);
}

function assertSafeIntInRange(val, min, max, label) {
  if (typeof val !== 'number' || !Number.isSafeInteger(val) || val < min || val > max) {
    throw new RangeError(`${label} must be a safe integer in [${min}, ${max}]`);
  }
  return val;
}

function normalizeStateRuntime(input = {}) {
  CK.assertPlainObjectKeys(input, RUNTIME_STATE_KEY_SET, {
    allowUndefinedValues: false,
    rejectAccessors: true,
    label: 'state'
  });
  const m = { ...DEFAULT_STATE, ...input };
  if (!VALID_G_PERIODS.includes(m.gPeriod)) throw new RangeError(`Invalid gPeriod: ${m.gPeriod}`);
  if (!VALID_CHILDREN_COUNTS.includes(m.childrenCount)) throw new RangeError(`Invalid childrenCount: ${m.childrenCount}`);
  if (!VALID_BOOL_FLAGS.includes(m.motherWorked6Of10)) throw new RangeError(`Invalid motherWorked6Of10: ${m.motherWorked6Of10}`);
  if (!VALID_EMPLOYMENT_TYPES.includes(m.motherEmployment)) throw new RangeError(`Invalid motherEmployment: ${m.motherEmployment}`);
  if (!VALID_BOOL_FLAGS.includes(m.motherEligibleEngangsstonad)) throw new RangeError(`Invalid motherEligibleEngangsstonad: ${m.motherEligibleEngangsstonad}`);
  if (!VALID_BOOL_FLAGS.includes(m.fatherWorked6Of10)) throw new RangeError(`Invalid fatherWorked6Of10: ${m.fatherWorked6Of10}`);
  if (!VALID_EMPLOYMENT_TYPES.includes(m.fatherEmployment)) throw new RangeError(`Invalid fatherEmployment: ${m.fatherEmployment}`);
  if (!VALID_BOOL_FLAGS.includes(m.motherEmployerTopUp)) throw new RangeError(`Invalid motherEmployerTopUp: ${m.motherEmployerTopUp}`);
  if (!VALID_BOOL_FLAGS.includes(m.fatherEmployerTopUp)) throw new RangeError(`Invalid fatherEmployerTopUp: ${m.fatherEmployerTopUp}`);
  if (!VALID_EMPLOYER_FERIE_RATES.includes(m.employerFeriepengerRate)) throw new RangeError(`Invalid employerFeriepengerRate: ${m.employerFeriepengerRate}`);

  assertSafeIntInRange(m.motherAnnualNok, 0, MAX_ANNUAL_NOK, 'motherAnnualNok');
  assertSafeIntInRange(m.fatherAnnualNok, 0, MAX_ANNUAL_NOK, 'fatherAnnualNok');
  assertSafeIntInRange(m.motherSharedPct, 0, 100, 'motherSharedPct');
  assertSafeIntInRange(m.fatherInitialWeeksInFirst12, 0, 6, 'fatherInitialWeeksInFirst12');

  return Object.freeze({
    gPeriod: m.gPeriod,
    childrenCount: m.childrenCount,
    motherAnnualNok: m.motherAnnualNok,
    motherWorked6Of10: m.motherWorked6Of10,
    motherEmployment: m.motherEmployment,
    motherEligibleEngangsstonad: m.motherEligibleEngangsstonad,
    fatherAnnualNok: m.fatherAnnualNok,
    fatherWorked6Of10: m.fatherWorked6Of10,
    fatherEmployment: m.fatherEmployment,
    motherSharedPct: m.motherSharedPct,
    fatherInitialWeeksInFirst12: m.fatherInitialWeeksInFirst12,
    motherEmployerTopUp: m.motherEmployerTopUp,
    fatherEmployerTopUp: m.fatherEmployerTopUp,
    employerFeriepengerRate: m.employerFeriepengerRate
  });
}

function encodeScenarioHash(stateInput) {
  const s = normalizeStateRuntime(stateInput);
  const parts = [
    `gp=${encodeURIComponent(s.gPeriod)}`,
    `ch=${encodeURIComponent(s.childrenCount)}`,
    `ma=${encodeURIComponent(String(s.motherAnnualNok))}`,
    `mw=${encodeURIComponent(s.motherWorked6Of10)}`,
    `me=${encodeURIComponent(s.motherEmployment)}`,
    `mg=${encodeURIComponent(s.motherEligibleEngangsstonad)}`,
    `fa=${encodeURIComponent(String(s.fatherAnnualNok))}`,
    `fw=${encodeURIComponent(s.fatherWorked6Of10)}`,
    `fe=${encodeURIComponent(s.fatherEmployment)}`,
    `sp=${encodeURIComponent(String(s.motherSharedPct))}`,
    `fi=${encodeURIComponent(String(s.fatherInitialWeeksInFirst12))}`,
    `mt=${encodeURIComponent(s.motherEmployerTopUp)}`,
    `ft=${encodeURIComponent(s.fatherEmployerTopUp)}`,
    `ef=${encodeURIComponent(s.employerFeriepengerRate)}`
  ];
  return '#' + parts.join('&');
}

function parseScenarioHashStatus(rawHash) {
  const parsed = CK.parseStrictScenarioHash(rawHash, HASH_KEY_SET);
  if (parsed.status === 'empty') return { status: 'empty', state: null, reason: null };
  if (parsed.status !== 'valid') return { status: 'invalid', state: null, reason: parsed.reason || 'invalid-hash' };

  const p = parsed.params;
  const has = k => Object.prototype.hasOwnProperty.call(p, k);
  const next = { ...DEFAULT_STATE };

  if (has('gp')) {
    if (!VALID_G_PERIODS.includes(p.gp)) return { status: 'invalid', state: null, reason: 'invalid-g-period' };
    next.gPeriod = p.gp;
  }
  if (has('ch')) {
    if (!VALID_CHILDREN_COUNTS.includes(p.ch)) return { status: 'invalid', state: null, reason: 'invalid-children-count' };
    next.childrenCount = p.ch;
  }
  if (has('ma')) {
    const v = parseNokStrict(p.ma, { min: 0, max: MAX_ANNUAL_NOK });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-mother-annual' };
    next.motherAnnualNok = v;
  }
  if (has('mw')) {
    if (!VALID_BOOL_FLAGS.includes(p.mw)) return { status: 'invalid', state: null, reason: 'invalid-mother-worked' };
    next.motherWorked6Of10 = p.mw;
  }
  if (has('me')) {
    if (!VALID_EMPLOYMENT_TYPES.includes(p.me)) return { status: 'invalid', state: null, reason: 'invalid-mother-emp' };
    next.motherEmployment = p.me;
  }
  if (has('mg')) {
    if (!VALID_BOOL_FLAGS.includes(p.mg)) return { status: 'invalid', state: null, reason: 'invalid-mother-engangs' };
    next.motherEligibleEngangsstonad = p.mg;
  }
  if (has('fa')) {
    const v = parseNokStrict(p.fa, { min: 0, max: MAX_ANNUAL_NOK });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-father-annual' };
    next.fatherAnnualNok = v;
  }
  if (has('fw')) {
    if (!VALID_BOOL_FLAGS.includes(p.fw)) return { status: 'invalid', state: null, reason: 'invalid-father-worked' };
    next.fatherWorked6Of10 = p.fw;
  }
  if (has('fe')) {
    if (!VALID_EMPLOYMENT_TYPES.includes(p.fe)) return { status: 'invalid', state: null, reason: 'invalid-father-emp' };
    next.fatherEmployment = p.fe;
  }
  if (has('sp')) {
    const v = parseIntStrict(p.sp, { min: 0, max: 100 });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-shared-pct' };
    next.motherSharedPct = v;
  }
  if (has('fi')) {
    const v = parseIntStrict(p.fi, { min: 0, max: 6 });
    if (v === null) return { status: 'invalid', state: null, reason: 'invalid-father-init-weeks' };
    next.fatherInitialWeeksInFirst12 = v;
  }
  if (has('mt')) {
    if (!VALID_BOOL_FLAGS.includes(p.mt)) return { status: 'invalid', state: null, reason: 'invalid-mother-topup' };
    next.motherEmployerTopUp = p.mt;
  }
  if (has('ft')) {
    if (!VALID_BOOL_FLAGS.includes(p.ft)) return { status: 'invalid', state: null, reason: 'invalid-father-topup' };
    next.fatherEmployerTopUp = p.ft;
  }
  if (has('ef')) {
    if (!VALID_EMPLOYER_FERIE_RATES.includes(p.ef)) return { status: 'invalid', state: null, reason: 'invalid-employer-ferie' };
    next.employerFeriepengerRate = p.ef;
  }

  return { status: 'valid', state: Object.freeze(next), reason: null };
}

function parseScenarioHash(rawHash) {
  const res = parseScenarioHashStatus(rawHash);
  return res.status === 'valid' ? res.state : null;
}

function failResult(errorField, reason) {
  return Object.freeze({
    ok: false,
    actionsAllowed: false,
    errorField: errorField || null,
    reason: reason || 'invalid-input'
  });
}

function resolveIntField(rawInput, key, min, max, defaultVal) {
  if (!Object.prototype.hasOwnProperty.call(rawInput, key)) {
    return { ok: true, str: String(defaultVal), num: defaultVal };
  }
  const v = rawInput[key];
  const parsed = parseIntStrict(v, { min, max });
  if (parsed === null) return { ok: false, field: key, reason: `invalid-${key}` };
  return { ok: true, str: String(parsed), num: parsed };
}

function computeNoForeldrepenger(rawInput = {}, options = {}) {
  try {
    CK.assertPlainObjectKeys(rawInput, COMPUTE_INPUT_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'input'
    });
    CK.assertPlainObjectKeys(options, OPTIONS_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'options'
    });
  } catch (err) {
    return failResult(null, err.message);
  }

  const has = k => Object.prototype.hasOwnProperty.call(rawInput, k);
  const explicitGPeriod = has('gPeriod');
  const gPeriod = explicitGPeriod ? rawInput.gPeriod : DEFAULT_STATE.gPeriod;
  if (typeof gPeriod !== 'string' || !VALID_G_PERIODS.includes(gPeriod)) {
    return failResult('gPeriod', 'invalid-g-period');
  }

  const fallbackDate = gPeriod === '2025-05-01' ? DEFAULT_EVAL_DATE_2025 : DEFAULT_EVAL_DATE_2026;
  const dateRes = CK.resolveEvaluationDateStrict(rawInput.evaluationDate, options.evaluationDate, fallbackDate);
  if (!dateRes.ok) return failResult('evaluationDate', dateRes.reason);

  const parsedIso = CK.parseStrictIsoDate(dateRes.date);
  if (parsedIso.status !== 'ok') return failResult('evaluationDate', parsedIso.reason || 'invalid-date');
  const isoDate = parsedIso.value.iso;

  const evalIs2026 = isoDate >= '2026-05-01';
  const hasExplicitDate = has('evaluationDate') || Object.prototype.hasOwnProperty.call(options, 'evaluationDate');
  if (explicitGPeriod && hasExplicitDate) {
    if ((gPeriod === '2025-05-01' && evalIs2026) || (gPeriod === '2026-05-01' && !evalIs2026)) {
      return failResult('gPeriod', 'conflicting-g-period-and-date');
    }
  }

  const childrenCount = has('childrenCount') ? rawInput.childrenCount : DEFAULT_STATE.childrenCount;
  if (!VALID_CHILDREN_COUNTS.includes(childrenCount)) return failResult('childrenCount', 'invalid-children-count');
  const motherWorked6Of10 = has('motherWorked6Of10') ? rawInput.motherWorked6Of10 : DEFAULT_STATE.motherWorked6Of10;
  if (!VALID_BOOL_FLAGS.includes(motherWorked6Of10)) return failResult('motherWorked6Of10', 'invalid-mother-worked');
  const motherEmployment = has('motherEmployment') ? rawInput.motherEmployment : DEFAULT_STATE.motherEmployment;
  if (!VALID_EMPLOYMENT_TYPES.includes(motherEmployment)) return failResult('motherEmployment', 'invalid-mother-emp');
  const motherEligibleEngangsstonad = has('motherEligibleEngangsstonad') ? rawInput.motherEligibleEngangsstonad : DEFAULT_STATE.motherEligibleEngangsstonad;
  if (!VALID_BOOL_FLAGS.includes(motherEligibleEngangsstonad)) return failResult('motherEligibleEngangsstonad', 'invalid-mother-engangs');
  const fatherWorked6Of10 = has('fatherWorked6Of10') ? rawInput.fatherWorked6Of10 : DEFAULT_STATE.fatherWorked6Of10;
  if (!VALID_BOOL_FLAGS.includes(fatherWorked6Of10)) return failResult('fatherWorked6Of10', 'invalid-father-worked');
  const fatherEmployment = has('fatherEmployment') ? rawInput.fatherEmployment : DEFAULT_STATE.fatherEmployment;
  if (!VALID_EMPLOYMENT_TYPES.includes(fatherEmployment)) return failResult('fatherEmployment', 'invalid-father-emp');
  const motherEmployerTopUp = has('motherEmployerTopUp') ? rawInput.motherEmployerTopUp : DEFAULT_STATE.motherEmployerTopUp;
  if (!VALID_BOOL_FLAGS.includes(motherEmployerTopUp)) return failResult('motherEmployerTopUp', 'invalid-mother-topup');
  const fatherEmployerTopUp = has('fatherEmployerTopUp') ? rawInput.fatherEmployerTopUp : DEFAULT_STATE.fatherEmployerTopUp;
  if (!VALID_BOOL_FLAGS.includes(fatherEmployerTopUp)) return failResult('fatherEmployerTopUp', 'invalid-father-topup');
  const employerFeriepengerRate = has('employerFeriepengerRate') ? rawInput.employerFeriepengerRate : DEFAULT_STATE.employerFeriepengerRate;
  if (!VALID_EMPLOYER_FERIE_RATES.includes(employerFeriepengerRate)) return failResult('employerFeriepengerRate', 'invalid-employer-ferie');

  const ma = resolveIntField(rawInput, 'motherAnnualNok', 0, MAX_ANNUAL_NOK, DEFAULT_STATE.motherAnnualNok);
  if (!ma.ok) return failResult(ma.field, ma.reason);
  const fa = resolveIntField(rawInput, 'fatherAnnualNok', 0, MAX_ANNUAL_NOK, DEFAULT_STATE.fatherAnnualNok);
  if (!fa.ok) return failResult(fa.field, fa.reason);
  const sp = resolveIntField(rawInput, 'motherSharedPct', 0, 100, DEFAULT_STATE.motherSharedPct);
  if (!sp.ok) return failResult(sp.field, sp.reason);
  const fi = resolveIntField(rawInput, 'fatherInitialWeeksInFirst12', 0, 6, DEFAULT_STATE.fatherInitialWeeksInFirst12);
  if (!fi.ok) return failResult(fi.field, fi.reason);

  // Strict cross-field contradiction check (zero silent clamping):
  // fatherInitialWeeksInFirst12 > 0 is only meaningful when BOTH parents qualify for foreldrepenger.
  const activeOneG = evalIs2026 ? ONE_G_2026_NOK : ONE_G_2025_NOK;
  const preMotherElig = motherWorked6Of10 === '1' && ma.num * 2 >= activeOneG;
  const preFatherElig = fatherWorked6Of10 === '1' && fa.num * 2 >= activeOneG;
  if (fi.num > 0 && !(preMotherElig && preFatherElig)) {
    return failResult('fatherInitialWeeksInFirst12', 'father-initial-weeks-requires-both-eligible');
  }

  const engineInput = {
    childrenCount,
    motherAnnualNok: ma.str,
    motherWorked6Of10,
    motherEmployment,
    motherEligibleEngangsstonad,
    fatherAnnualNok: fa.str,
    fatherWorked6Of10,
    fatherEmployment,
    motherSharedPct: sp.str,
    fatherInitialWeeksInFirst12: fi.str,
    motherEmployerTopUp,
    fatherEmployerTopUp,
    employerFeriepengerRate
  };

  const res = kitEngine.evaluate(engineInput, { evaluationDate: isoDate });
  if (!res.actionsAllowed) {
    return failResult(res.errorField, res.reason);
  }

  const out = res.snapshot.outputs;
  const toNum = v => (typeof v === 'bigint' ? Number(v) : v);

  const motherEligible = Boolean(out.motherEligible);
  const fatherEligible = Boolean(out.fatherEligible);
  const eligibilityMode = motherEligible && fatherEligible
    ? 'BOTH_ELIGIBLE'
    : (motherEligible ? 'ONLY_MOTHER' : (fatherEligible ? 'ONLY_FATHER' : 'NEITHER_ELIGIBLE'));

  return Object.freeze({
    ok: true,
    actionsAllowed: true,
    errorField: null,
    reason: null,
    ruleSetId: res.ruleSetId,
    evaluationDate: isoDate,
    eligibilityMode,
    oneGNok: toNum(out.oneGNok),
    sixGNok: toNum(out.sixGNok),
    motherEligible,
    fatherEligible,
    motherDaily100: toNum(out.motherDaily100),
    motherDaily80: toNum(out.motherDaily80),
    fatherDaily100: toNum(out.fatherDaily100),
    fatherDaily80: toNum(out.fatherDaily80),
    motherDays100: toNum(out.motherDays100),
    fatherDays100: toNum(out.fatherDays100),
    totalDays100: toNum(out.totalDays100),
    motherDays80: toNum(out.motherDays80),
    fatherDays80: toNum(out.fatherDays80),
    totalDays80: toNum(out.totalDays80),
    motherGross100: toNum(out.motherGross100),
    fatherGross100: toNum(out.fatherGross100),
    householdGross100: toNum(out.householdGross100),
    motherGross80: toNum(out.motherGross80),
    fatherGross80: toNum(out.fatherGross80),
    householdGross80: toNum(out.householdGross80),
    delta80Minus100: toNum(out.delta80Minus100),
    engangsstonadTotal: toNum(out.engangsstonadTotal),
    combinedStatutory100: toNum(out.combinedStatutory100),
    combinedStatutory80: toNum(out.combinedStatutory80),
    navFeriepenger100: toNum(out.navFeriepenger100),
    navFeriepenger80: toNum(out.navFeriepenger80),
    employerSalaryTopUp100: toNum(out.employerSalaryTopUp100),
    employerSalaryTopUp80: toNum(out.employerSalaryTopUp80),
    employerFerieTopUp100: toNum(out.employerFerieTopUp100),
    employerFerieTopUp80: toNum(out.employerFerieTopUp80),
    employerPolicyTotal100: toNum(out.employerPolicyTotal100),
    employerPolicyTotal80: toNum(out.employerPolicyTotal80),
    snapshot: res.snapshot
  });
}

function evaluateRuntimeWithDrafts(stateInput = {}, drafts = {}, options = {}) {
  try {
    CK.assertPlainObjectKeys(stateInput, RUNTIME_STATE_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'state'
    });
    CK.assertPlainObjectKeys(drafts, RUNTIME_DRAFT_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'drafts'
    });
    CK.assertPlainObjectKeys(options, OPTIONS_KEY_SET, {
      allowUndefinedValues: false,
      rejectAccessors: true,
      label: 'options'
    });
  } catch (err) {
    return failResult(null, err.message);
  }

  let norm;
  try {
    norm = normalizeStateRuntime(stateInput);
  } catch (err) {
    return failResult(null, err.message);
  }

  const has = k => Object.prototype.hasOwnProperty.call(drafts, k);
  const ci = {
    gPeriod: norm.gPeriod,
    childrenCount: norm.childrenCount,
    motherAnnualNok: has('motherAnnualNok') ? drafts.motherAnnualNok : norm.motherAnnualNok,
    motherWorked6Of10: norm.motherWorked6Of10,
    motherEmployment: norm.motherEmployment,
    motherEligibleEngangsstonad: norm.motherEligibleEngangsstonad,
    fatherAnnualNok: has('fatherAnnualNok') ? drafts.fatherAnnualNok : norm.fatherAnnualNok,
    fatherWorked6Of10: norm.fatherWorked6Of10,
    fatherEmployment: norm.fatherEmployment,
    motherSharedPct: has('motherSharedPct') ? drafts.motherSharedPct : norm.motherSharedPct,
    fatherInitialWeeksInFirst12: has('fatherInitialWeeksInFirst12') ? drafts.fatherInitialWeeksInFirst12 : norm.fatherInitialWeeksInFirst12,
    motherEmployerTopUp: norm.motherEmployerTopUp,
    fatherEmployerTopUp: norm.fatherEmployerTopUp,
    employerFeriepengerRate: norm.employerFeriepengerRate
  };

  return computeNoForeldrepenger(ci, options);
}

return {
  LAW_META,
  isLawReviewDue,
  MAX_ANNUAL_NOK,
  ONE_G_2026_NOK,
  SIX_G_2026_NOK,
  ONE_G_2025_NOK,
  SIX_G_2025_NOK,
  ENGANGSSTONAD_PER_CHILD_NOK,
  VALID_G_PERIODS,
  VALID_CHILDREN_COUNTS,
  VALID_BOOL_FLAGS,
  VALID_EMPLOYMENT_TYPES,
  VALID_EMPLOYER_FERIE_RATES,
  DEFAULT_STATE,
  SCENARIO_PRESETS,
  fmtNok,
  fmtSignedNok,
  formatNokForInput,
  parseNokStrict,
  parseIntStrict,
  normalizeStateRuntime,
  encodeScenarioHash,
  parseScenarioHash,
  parseScenarioHashStatus,
  computeNoForeldrepenger,
  evaluateRuntimeWithDrafts
};
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = NoForeldrepengerCalc;
}
