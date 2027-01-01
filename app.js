'use strict';

(() => {
const isNodeCjs = typeof module !== 'undefined' && typeof require === 'function';
const calcMod = isNodeCjs
  ? require('./calc.js')
  : (typeof NoForeldrepengerCalc !== 'undefined' ? NoForeldrepengerCalc : null);
const CK = isNodeCjs
  ? require('./calc-kit.js')
  : (typeof CalculatorKit !== 'undefined' ? CalculatorKit : null);
const locMod = isNodeCjs
  ? require('./locales.js')
  : (typeof messages !== 'undefined' ? { messages, detectLanguage, matchLanguage } : null);

if (!calcMod || !CK) {
  throw new Error('NoForeldrepengerCalc (calc.js) and CalculatorKit (calc-kit.js) must be loaded before app.js');
}

const {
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
} = calcMod;

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);

  const OPTIN_KEY = 'no-foreldrepenger.storageOptIn';
  const OPTIN_GEN_KEY = 'no-foreldrepenger.storageOptInGen';
  const STORAGE_V2_KEY = 'no-foreldrepenger.state.v2';
  const STORAGE_V1_KEY = 'no-foreldrepenger.state.v1';
  const STORAGE_MIRROR_KEY = 'no-foreldrepenger.state.v2.mirror';
  const LANG_KEY = 'no-foreldrepenger.language';

  // R266 guardrail: EVERY derived output node (including #traceRuleVal) retracts to '—' on invalid state/draft/hash/corrupt storage.
  const DERIVED_OUTPUT_IDS = Object.freeze([
    'heroTotalOut', 'heroSubOut',
    'bar100Val', 'bar80Val', 'barFerieVal', 'barEmpVal',
    'kpi100Out', 'kpi100Sub',
    'kpi80Out', 'kpi80Sub',
    'kpiFerieOut', 'kpiFerieSub',
    'kpiEngangsOut', 'kpiEngangsSub',
    'capCheckOut', 'motherDetailOut', 'fatherDetailOut', 'deltaDetailOut', 'empPolicyOut',
    'traceRuleVal'
  ]);

  // Strict v1.1.0 schema using `options: [...]` for all enum fields
  const stateSchema = CK.createStrictStateSchema({
    gPeriod: { type: 'enum', options: [...VALID_G_PERIODS], default: DEFAULT_STATE.gPeriod },
    childrenCount: { type: 'enum', options: [...VALID_CHILDREN_COUNTS], default: DEFAULT_STATE.childrenCount },
    motherAnnualNok: { type: 'int', min: 0, max: MAX_ANNUAL_NOK, default: DEFAULT_STATE.motherAnnualNok, v2String: true },
    motherWorked6Of10: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.motherWorked6Of10 },
    motherEmployment: { type: 'enum', options: [...VALID_EMPLOYMENT_TYPES], default: DEFAULT_STATE.motherEmployment },
    motherEligibleEngangsstonad: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.motherEligibleEngangsstonad },
    fatherAnnualNok: { type: 'int', min: 0, max: MAX_ANNUAL_NOK, default: DEFAULT_STATE.fatherAnnualNok, v2String: true },
    fatherWorked6Of10: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.fatherWorked6Of10 },
    fatherEmployment: { type: 'enum', options: [...VALID_EMPLOYMENT_TYPES], default: DEFAULT_STATE.fatherEmployment },
    motherSharedPct: { type: 'int', min: 0, max: 100, default: DEFAULT_STATE.motherSharedPct },
    fatherInitialWeeksInFirst12: { type: 'int', min: 0, max: 6, default: DEFAULT_STATE.fatherInitialWeeksInFirst12 },
    motherEmployerTopUp: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.motherEmployerTopUp },
    fatherEmployerTopUp: { type: 'enum', options: [...VALID_BOOL_FLAGS], default: DEFAULT_STATE.fatherEmployerTopUp },
    employerFeriepengerRate: { type: 'enum', options: [...VALID_EMPLOYER_FERIE_RATES], default: DEFAULT_STATE.employerFeriepengerRate }
  });

  const dictMap = (locMod && locMod.messages) || { nb: {}, en: {} };
  let currentLang = 'nb';
  let storageOptIn = false;
  let optInGen = null;
  let storageCorruptError = false;
  let corruptSeenGen = null;
  let storageBannerMode = 'none'; // 'none' | 'corrupt' | 'conflict'
  let shareIncludeScenario = false;
  let state = { ...DEFAULT_STATE };
  let drafts = {};
  let editingDomId = null;
  let activeHashError = null;
  let lastValidResult = null;
  let toastUndoSnapshot = null;
  let toastTimer = null;

  function t(key) {
    const dict = dictMap[currentLang] || dictMap.nb || {};
    return dict[key] ?? (dictMap.nb && dictMap.nb[key]) ?? key;
  }

  function newGenToken() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      return Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    }
    return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
  }

  function syncStorageBanner() {
    const banner = el('storageBanner');
    const txt = el('storageBannerText');
    const recBtn = el('recoverStorageBtn');
    const disBtn = el('dismissStorageBannerBtn');
    if (!banner) return;
    if (storageBannerMode === 'none') {
      banner.hidden = true;
      return;
    }
    banner.hidden = false;
    if (storageBannerMode === 'corrupt') {
      if (txt) txt.textContent = t('storageCorruptMsg');
      if (recBtn) recBtn.hidden = false;
      if (disBtn) disBtn.hidden = true;
    } else if (storageBannerMode === 'conflict') {
      if (txt) txt.textContent = t('storageConflictMsg');
      if (recBtn) recBtn.hidden = true;
      if (disBtn) disBtn.hidden = false;
    }
  }

  function applyStaticLocale() {
    document.documentElement.lang = currentLang;
    for (const node of document.querySelectorAll('[data-text]')) {
      const k = node.getAttribute('data-text');
      if (k && t(k) !== undefined) node.textContent = t(k);
    }
    syncStorageBanner();
  }

  function createGatedAdapter(ctrlGen) {
    return {
      isLive() {
        try {
          return localStorage.getItem(OPTIN_KEY) === '1' && localStorage.getItem(OPTIN_GEN_KEY) === ctrlGen;
        } catch {
          return false;
        }
      },
      write(key, value) {
        if (!this.isLive()) return { ok: false, reason: 'fence-mismatch' };
        try {
          localStorage.setItem(key, value);
          return { ok: true, reason: null };
        } catch (err) {
          return { ok: false, reason: (err && err.name) || 'write-error' };
        }
      }
    };
  }

  function handleCrossTabRevoke() {
    storageOptIn = false;
    optInGen = null;
    if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', 'false');
    clearAllHistory(state);
    storageBannerMode = 'conflict';
    syncStorageBanner();
  }

  // Strict opt-in persistence: 0 localStorage writes before user opts in!
  // Returns { ok, reason } so callers can rollback initial QuotaExceededError or warn on subsequent failures.
  function persistIfOptIn() {
    if (!storageOptIn || !optInGen) return { ok: true, reason: 'not-opted-in' };
    if (!lastValidResult || !lastValidResult.ok || activeHashError || storageCorruptError || Object.keys(drafts).length > 0) {
      return { ok: true, reason: 'skipped-invalid' };
    }
    const adapter = createGatedAdapter(optInGen);
    if (!adapter.isLive()) {
      handleCrossTabRevoke();
      return { ok: false, reason: 'fence-mismatch' };
    }
    const resState = adapter.write(STORAGE_V2_KEY, JSON.stringify(stateSchema.runtimeToV2(state)));
    if (!resState.ok) {
      if (resState.reason === 'fence-mismatch') handleCrossTabRevoke();
      return resState;
    }
    const resLang = adapter.write(LANG_KEY, currentLang);
    if (!resLang.ok) {
      if (resLang.reason === 'fence-mismatch') handleCrossTabRevoke();
      return resLang;
    }
    return { ok: true, reason: null };
  }

  // NEVER delete .state.v2.lock
  function clearAllAppStorage() {
    try {
      for (const k of [OPTIN_KEY, OPTIN_GEN_KEY, STORAGE_V2_KEY, STORAGE_V1_KEY, STORAGE_MIRROR_KEY, LANG_KEY]) {
        localStorage.removeItem(k);
      }
    } catch { /* ignore */ }
  }

  function loadInitialStorageAndHash() {
    try {
      if (localStorage.getItem(OPTIN_KEY) === '1') {
        const savedLang = localStorage.getItem(LANG_KEY);
        if (savedLang === 'nb' || savedLang === 'en') currentLang = savedLang;
        const liveGen = localStorage.getItem(OPTIN_GEN_KEY);
        const raw = localStorage.getItem(STORAGE_V2_KEY);
        if (raw !== null) {
          const parsed = JSON.parse(raw);
          if (stateSchema.isValidV2(parsed)) {
            const candidate = { ...stateSchema.v2ToRuntime(parsed) };
            if (computeNoForeldrepenger(candidate).ok) {
              state = candidate;
              storageOptIn = true;
              optInGen = liveGen || newGenToken();
            } else {
              storageCorruptError = true;
              corruptSeenGen = liveGen;
              storageBannerMode = 'corrupt';
            }
          } else {
            storageCorruptError = true;
            corruptSeenGen = liveGen;
            storageBannerMode = 'corrupt';
          }
        } else {
          storageOptIn = true;
          optInGen = liveGen || newGenToken();
        }
      } else if (typeof navigator !== 'undefined' && Array.isArray(navigator.languages) && locMod && typeof locMod.detectLanguage === 'function') {
        currentLang = locMod.detectLanguage(navigator.languages);
      }
    } catch {
      storageCorruptError = true;
      try { corruptSeenGen = localStorage.getItem(OPTIN_GEN_KEY); } catch { corruptSeenGen = null; }
      storageBannerMode = 'corrupt';
    }

    const initHash = parseScenarioHashStatus(location.hash);
    if (initHash.status === 'invalid') {
      activeHashError = initHash.reason || 'invalid-hash';
    } else if (initHash.status === 'valid' && initHash.state) {
      state = { ...initHash.state };
    }
  }

  loadInitialStorageAndHash();

  const historyStack = CK.createHistoryStack({
    limit: 50,
    initial: { state: { ...state }, drafts: {} }
  });

  function syncUndoButtons() {
    if (el('undoStepBtn')) el('undoStepBtn').disabled = !historyStack.canUndo();
    if (el('redoStepBtn')) el('redoStepBtn').disabled = !historyStack.canRedo();
  }

  function clearAllHistory(cleanState) {
    toastUndoSnapshot = null;
    if (el('undoBtn')) el('undoBtn').hidden = true;
    historyStack.clear({ state: { ...cleanState }, drafts: {} });
    syncUndoButtons();
  }

  function showToast(msg, { withUndo = false } = {}) {
    const toast = el('toast');
    const txt = el('toastText');
    const uBtn = el('undoBtn');
    if (!toast || !txt) return;
    txt.textContent = String(msg ?? '');
    if (uBtn) uBtn.hidden = !withUndo;
    if (typeof toast.showPopover === 'function') {
      try { if (!toast.matches(':popover-open')) toast.showPopover(); } catch {}
    }
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toast.classList.remove('show');
      if (typeof toast.hidePopover === 'function') {
        try { if (toast.matches(':popover-open')) toast.hidePopover(); } catch {}
      }
    }, 2800);
  }

  function clearHashErrorOnUserAction() {
    if (activeHashError) {
      activeHashError = null;
      if (typeof history !== 'undefined' && typeof history.replaceState === 'function' && location.hash) {
        try { history.replaceState(history.state, '', location.pathname + location.search); } catch {}
      }
    }
  }

  const PRESET_BTN_MAP = [
    ['equal650k', 'presetEqualBtn'],
    ['above6GCap', 'preset6GBtn'],
    ['unequal80Wins', 'presetUnequalBtn'],
    ['twins2026', 'presetTwinsBtn']
  ];

  function statesMatch(a, b) {
    for (const k of Object.keys(DEFAULT_STATE)) {
      if (a[k] !== b[k]) return false;
    }
    return true;
  }

  function fmtWeeksDays(days) {
    const w = Math.floor(days / 5);
    const d = days % 5;
    if (currentLang === 'en') {
      return d > 0 ? `${w}w + ${d}d` : `${w}w`;
    }
    return d > 0 ? `${w}u + ${d}d` : `${w}u`;
  }

  function syncControlsFromState() {
    const setSel = (id, v) => { if (el(id)) el(id).value = String(v); };
    setSel('gPeriodIn', state.gPeriod);
    setSel('childrenCountIn', state.childrenCount);
    setSel('motherWorkedIn', state.motherWorked6Of10);
    setSel('motherEmpIn', state.motherEmployment);
    setSel('motherEngangsIn', state.motherEligibleEngangsstonad);
    setSel('fatherWorkedIn', state.fatherWorked6Of10);
    setSel('fatherEmpIn', state.fatherEmployment);
    setSel('motherTopUpIn', state.motherEmployerTopUp);
    setSel('fatherTopUpIn', state.fatherEmployerTopUp);
    setSel('employerFerieIn', state.employerFeriepengerRate);

    const syncInt = (domId, draftKey, valInt) => {
      const inp = el(domId);
      if (!inp) return;
      if (editingDomId !== domId && !Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = String(valInt);
      }
      inp.classList.toggle('is-invalid', Object.prototype.hasOwnProperty.call(drafts, draftKey));
    };

    syncInt('motherAnnualIn', 'motherAnnualNok', state.motherAnnualNok);
    syncInt('fatherAnnualIn', 'fatherAnnualNok', state.fatherAnnualNok);
    syncInt('motherSharedPctIn', 'motherSharedPct', state.motherSharedPct);
    syncInt('fatherInitWeeksIn', 'fatherInitialWeeksInFirst12', state.fatherInitialWeeksInFirst12);

    if (el('saveLocalBtn')) el('saveLocalBtn').setAttribute('aria-pressed', storageOptIn ? 'true' : 'false');
    if (el('shareIncludeScenarioBtn')) el('shareIncludeScenarioBtn').setAttribute('aria-pressed', shareIncludeScenario ? 'true' : 'false');

    const hasDraft = Object.keys(drafts).length > 0;
    for (const [presetKey, btnId] of PRESET_BTN_MAP) {
      el(btnId)?.classList.toggle('is-active', !activeHashError && !storageCorruptError && !hasDraft && statesMatch(state, SCENARIO_PRESETS[presetKey]));
    }
  }

  function setRetracted(message) {
    lastValidResult = null;
    for (const id of DERIVED_OUTPUT_IDS) {
      const node = el(id);
      if (node) node.textContent = '—';
    }
    const pill = el('statusPill');
    if (pill) {
      pill.textContent = t('statusInvalid');
      pill.dataset.status = 'error';
    }
    for (const id of ['bar100Fill', 'bar80Fill', 'barFerieFill', 'barEmpFill']) {
      const bar = el(id);
      if (bar) bar.style.width = '0%';
    }
    const msgEl = el('validationMsg');
    if (msgEl) {
      msgEl.textContent = message;
      msgEl.hidden = false;
    }
    if (el('policyNotice')) el('policyNotice').hidden = true;
    for (const id of ['copySummaryBtn', 'exportCsvBtn', 'printBtn', 'shareBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = true;
    }
  }

  function errorMessageForReason(reason) {
    switch (reason) {
      case 'father-initial-weeks-requires-both-eligible': return t('errFatherInitRequiresBoth');
      case 'conflicting-g-period-and-date': return t('errConflictDate');
      default: return t('errInvalidInput');
    }
  }

  function render() {
    syncControlsFromState();
    syncUndoButtons();
    syncStorageBanner();

    if (storageCorruptError) {
      setRetracted(t('errCorruptStorage'));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }
    if (activeHashError) {
      setRetracted(t('errInvalidHash'));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }

    const res = evaluateRuntimeWithDrafts(state, drafts);
    if (!res.ok) {
      setRetracted(errorMessageForReason(res.reason));
      return { ok: false, actionsAllowed: false, snapshot: null };
    }

    lastValidResult = res;
    if (el('validationMsg')) {
      el('validationMsg').textContent = '';
      el('validationMsg').hidden = true;
    }
    for (const id of ['copySummaryBtn', 'exportCsvBtn', 'printBtn', 'shareBtn']) {
      const btn = el(id);
      if (btn) btn.disabled = false;
    }

    if (el('traceRuleVal')) el('traceRuleVal').textContent = `${res.snapshot.ruleSetId} · 6G ${fmtNok(res.sixGNok)}`;

    const pill = el('statusPill');
    const notice = el('policyNotice');
    if (res.eligibilityMode === 'BOTH_ELIGIBLE') {
      pill.textContent = t('statusBoth');
      pill.dataset.status = 'ok';
      if (notice) {
        if (res.delta80Minus100 > 0) {
          notice.textContent = currentLang === 'en'
            ? `80% coverage pays ${fmtSignedNok(res.delta80Minus100)} MORE gross than 100% under this income & quota split (+${res.totalDays80 - res.totalDays100} extra weekdays).`
            : `80 % dekning gir ${fmtSignedNok(res.delta80Minus100)} MER brutto enn 100 % med denne inntekts- og kvotefordelingen (+${res.totalDays80 - res.totalDays100} ekstra virkedager).`;
          notice.hidden = false;
        } else {
          notice.textContent = '';
          notice.hidden = true;
        }
      }
    } else if (res.eligibilityMode === 'ONLY_MOTHER') {
      pill.textContent = t('statusOnlyMother');
      pill.dataset.status = 'info';
      if (notice) {
        notice.textContent = currentLang === 'en'
          ? 'Only mother qualifies: mother receives the entire period with no activity requirement on father.'
          : 'Kun mor har opptjent rett: mor overtar hele stønadsperioden uten aktivitetskrav til far/medmor.';
        notice.hidden = false;
      }
    } else if (res.eligibilityMode === 'ONLY_FATHER') {
      pill.textContent = t('statusOnlyFather');
      pill.dataset.status = 'info';
      if (notice) {
        const af = state.childrenCount === '3' ? '46u / 57u 3d' : (state.childrenCount === '2' ? '17u / 21u 1d' : '10u');
        notice.textContent = currentLang === 'en'
          ? `Father-only entitlement (§ 14-14): assumes mother meets § 14-13 activity from Week 7 beyond activity-free weeks (${af}). Mother Engangsstønad: ${fmtNok(res.engangsstonadTotal)}.`
          : `Kun far/medmor har rett (§ 14-14): forutsetter mors aktivitet (§ 14-13) fra uke 7 utover aktivitetsfrie uker (${af}). Engangsstønad til mor: ${fmtNok(res.engangsstonadTotal)}.`;
        notice.hidden = false;
      }
    } else {
      pill.textContent = t('statusNeither');
      pill.dataset.status = 'warn';
      if (notice) {
        notice.textContent = res.engangsstonadTotal > 0
          ? (currentLang === 'en'
            ? `Neither parent meets § 14-6 (≥ 0.5G & ≥ 6/10m). Tax-free Engangsstønad: ${fmtNok(res.engangsstonadTotal)}.`
            : `Ingen oppfyller § 14-6 (≥ 0,5G og ≥ 6 av 10 mnd). Skattefri engangsstønad: ${fmtNok(res.engangsstonadTotal)}.`)
          : (currentLang === 'en'
            ? 'Neither parent qualifies for foreldrepenger and mother lacks 12-month Folketrygden membership for Engangsstønad.'
            : 'Ingen har rett til foreldrepenger, og mor oppfyller ikke 12 mnd medlemskap for engangsstønad.');
        notice.hidden = false;
      }
    }

    const heroBest100 = res.combinedStatutory100;
    const heroBest80 = res.combinedStatutory80;
    el('heroTotalOut').textContent = fmtNok(heroBest100);
    el('heroSubOut').textContent = currentLang === 'en'
      ? `100% (${fmtWeeksDays(res.totalDays100)}) vs 80%: ${fmtNok(heroBest80)} (${fmtWeeksDays(res.totalDays80)} · ${fmtSignedNok(res.delta80Minus100)})`
      : `100 % (${fmtWeeksDays(res.totalDays100)}) vs. 80 %: ${fmtNok(heroBest80)} (${fmtWeeksDays(res.totalDays80)} · ${fmtSignedNok(res.delta80Minus100)})`;

    const maxBar = Math.max(heroBest100, heroBest80, res.navFeriepenger100, res.employerPolicyTotal100, 1);
    const pct = v => (maxBar > 0 ? `${Math.min(100, Math.max(0, (v / maxBar) * 100)).toFixed(1)}%` : '0%');
    el('bar100Val').textContent = fmtNok(heroBest100);
    el('bar80Val').textContent = fmtNok(heroBest80);
    el('barFerieVal').textContent = fmtNok(res.navFeriepenger100);
    el('barEmpVal').textContent = fmtNok(res.employerPolicyTotal100);
    el('bar100Fill').style.width = pct(heroBest100);
    el('bar80Fill').style.width = pct(heroBest80);
    el('barFerieFill').style.width = pct(res.navFeriepenger100);
    el('barEmpFill').style.width = pct(res.employerPolicyTotal100);

    el('kpi100Out').textContent = fmtNok(res.householdGross100);
    el('kpi100Sub').textContent = `${res.totalDays100}d (${fmtWeeksDays(res.totalDays100)})`;

    el('kpi80Out').textContent = fmtNok(res.householdGross80);
    el('kpi80Sub').textContent = `${res.totalDays80}d (${fmtWeeksDays(res.totalDays80)})`;

    el('kpiFerieOut').textContent = fmtNok(res.navFeriepenger100);
    el('kpiFerieSub').textContent = currentLang === 'en'
      ? `12w (100%) · 15w (80%): ${fmtNok(res.navFeriepenger80)}`
      : `12u (100 %) · 15u (80 %): ${fmtNok(res.navFeriepenger80)}`;

    el('kpiEngangsOut').textContent = fmtNok(res.engangsstonadTotal);
    el('kpiEngangsSub').textContent = res.engangsstonadTotal > 0
      ? `${state.childrenCount} × ${fmtNok(ENGANGSSTONAD_PER_CHILD_NOK)}`
      : (res.motherEligible
        ? (currentLang === 'en' ? 'Mother qualifies for foreldrepenger' : 'Mor har rett til foreldrepenger')
        : (currentLang === 'en' ? 'Requires ≥ 12m membership' : 'Krever ≥ 12 mnd medlemskap'));

    el('capCheckOut').textContent = `1G ${fmtNok(res.oneGNok)} · 6G ${fmtNok(res.sixGNok)}`;
    el('motherDetailOut').textContent = `100 %: ${fmtNok(res.motherDaily100)} × ${res.motherDays100}d · 80 %: ${fmtNok(res.motherDaily80)} × ${res.motherDays80}d`;
    el('fatherDetailOut').textContent = `100 %: ${fmtNok(res.fatherDaily100)} × ${res.fatherDays100}d · 80 %: ${fmtNok(res.fatherDaily80)} × ${res.fatherDays80}d`;
    el('deltaDetailOut').textContent = currentLang === 'en'
      ? `${fmtSignedNok(res.delta80Minus100)} (+${res.totalDays80 - res.totalDays100} extra weekdays)`
      : `${fmtSignedNok(res.delta80Minus100)} (+${res.totalDays80 - res.totalDays100} ekstra virkedager)`;
    el('empPolicyOut').textContent = `100 %: ${fmtNok(res.employerPolicyTotal100)} · 80 %: ${fmtNok(res.employerPolicyTotal80)}`;

    return { ok: true, actionsAllowed: true, snapshot: res.snapshot, result: res };
  }

  function buildSummaryText() {
    if (!lastValidResult) return '';
    const r = lastValidResult;
    return [
      `Norway Foreldrepenger (${r.snapshot.ruleSetId} · 1G ${fmtNok(r.oneGNok)} · 6G ${fmtNok(r.sixGNok)})`,
      `100% (${r.totalDays100}d): ${fmtNok(r.householdGross100)} (Mother ${fmtNok(r.motherGross100)} + Father ${fmtNok(r.fatherGross100)})`,
      `80% (${r.totalDays80}d): ${fmtNok(r.householdGross80)} (Mother ${fmtNok(r.motherGross80)} + Father ${fmtNok(r.fatherGross80)})`,
      `Delta 80% − 100%: ${fmtSignedNok(r.delta80Minus100)}`,
      `NAV Feriepenger (10.2%): 100% ${fmtNok(r.navFeriepenger100)} · 80% ${fmtNok(r.navFeriepenger80)}`,
      `Engangsstønad (tax-free): ${fmtNok(r.engangsstonadTotal)}`,
      `Combined Statutory: 100% ${fmtNok(r.combinedStatutory100)} · 80% ${fmtNok(r.combinedStatutory80)}`,
      `Employer Policy Top-Up (Optional): 100% ${fmtNok(r.employerPolicyTotal100)} · 80% ${fmtNok(r.employerPolicyTotal80)}`
    ].join('\n');
  }

  // Clean share URL: strips BOTH search AND hash!
  function buildCleanUrl() {
    if (!/^https?:$/.test(location.protocol)) return '';
    try {
      const u = new URL(location.href);
      u.search = '';
      u.hash = '';
      return u.toString();
    } catch {
      return `${location.origin}${location.pathname}`;
    }
  }

  async function copyTextSafe(text, successMsg) {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      try {
        await navigator.clipboard.writeText(text);
        showToast(successMsg);
        return true;
      } catch { /* fallback below */ }
    }
    try {
      const area = document.createElement('textarea');
      area.value = text;
      area.setAttribute('readonly', '');
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.append(area);
      area.select();
      const ok = typeof document.execCommand === 'function' ? document.execCommand('copy') : false;
      area.remove();
      showToast(ok ? successMsg : t('shareFailed'));
      return ok;
    } catch {
      showToast(t('shareFailed'));
      return false;
    }
  }

  function exportCsv() {
    if (!lastValidResult) return;
    const r = lastValidResult;
    const rows = [
      [{ kind: 'text', value: 'Metric' }, { kind: 'text', value: 'Value' }, { kind: 'text', value: 'Unit' }],
      [{ kind: 'text', value: 'Rule Set' }, { kind: 'text', value: r.snapshot.ruleSetId }, { kind: 'text', value: 'code' }],
      [{ kind: 'text', value: '1G Base Amount' }, { kind: 'validated-number', minor: BigInt(r.oneGNok), digits: 0 }, { kind: 'text', value: 'NOK' }],
      [{ kind: 'text', value: '6G Annual Cap' }, { kind: 'validated-number', minor: BigInt(r.sixGNok), digits: 0 }, { kind: 'text', value: 'NOK' }],
      [{ kind: 'text', value: '100% Household Gross' }, { kind: 'validated-number', minor: BigInt(r.householdGross100), digits: 0 }, { kind: 'text', value: 'NOK' }],
      [{ kind: 'text', value: '80% Household Gross' }, { kind: 'validated-number', minor: BigInt(r.householdGross80), digits: 0 }, { kind: 'text', value: 'NOK' }],
      [{ kind: 'text', value: 'Delta 80% - 100%' }, { kind: 'validated-number', minor: BigInt(r.delta80Minus100), digits: 0 }, { kind: 'text', value: 'NOK' }],
      [{ kind: 'text', value: 'NAV Feriepenger (100% / 12w)' }, { kind: 'validated-number', minor: BigInt(r.navFeriepenger100), digits: 0 }, { kind: 'text', value: 'NOK' }],
      [{ kind: 'text', value: 'NAV Feriepenger (80% / 15w)' }, { kind: 'validated-number', minor: BigInt(r.navFeriepenger80), digits: 0 }, { kind: 'text', value: 'NOK' }],
      [{ kind: 'text', value: 'Engangsstonad (Tax-Free)' }, { kind: 'validated-number', minor: BigInt(r.engangsstonadTotal), digits: 0 }, { kind: 'text', value: 'NOK' }],
      [{ kind: 'text', value: 'Employer Policy Top-Up (100%)' }, { kind: 'validated-number', minor: BigInt(r.employerPolicyTotal100), digits: 0 }, { kind: 'text', value: 'NOK' }],
      [{ kind: 'text', value: 'Employer Policy Top-Up (80%)' }, { kind: 'validated-number', minor: BigInt(r.employerPolicyTotal80), digits: 0 }, { kind: 'text', value: 'NOK' }]
    ];
    const csvText = CK.serializeCsvWithBom(rows);
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `no-foreldrepenger-${r.snapshot.ruleSetId}.csv`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t('csvDownloaded'));
  }

  function tryPersistAndWarn() {
    const p = persistIfOptIn();
    if (!p.ok && p.reason !== 'fence-mismatch') {
      showToast(t('toastQuotaError'));
    }
  }

  // Mutate state while PRESERVING any active invalid numeric drafts!
  function commitStatePatch(patch, mergeKey = null) {
    clearHashErrorOnUserAction();
    state = { ...state, ...patch };
    historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey });
    const out = render();
    if (out.ok && Object.keys(drafts).length === 0) tryPersistAndWarn();
  }

  function wireIntInput(domId, draftKey, stateKey, min, max) {
    const inp = el(domId);
    if (!inp) return;
    inp.addEventListener('focus', () => { editingDomId = domId; });
    inp.addEventListener('input', e => {
      editingDomId = domId;
      clearHashErrorOnUserAction();
      const raw = e.target.value;
      const parsed = parseIntStrict(raw, { min, max });
      if (parsed === null) {
        drafts = { ...drafts, [draftKey]: raw };
      } else {
        const nextDrafts = { ...drafts };
        delete nextDrafts[draftKey];
        drafts = nextDrafts;
        state = { ...state, [stateKey]: parsed };
      }
      historyStack.push({ state: { ...state }, drafts: { ...drafts } }, 'edit', { mergeKey: `in-${draftKey}` });
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) tryPersistAndWarn();
    });
    inp.addEventListener('blur', () => {
      if (editingDomId === domId) editingDomId = null;
      if (!Object.prototype.hasOwnProperty.call(drafts, draftKey)) {
        inp.value = String(state[stateKey]);
      }
    });
  }

  function wireEvents() {
    el('langBtn')?.addEventListener('click', () => {
      currentLang = currentLang === 'nb' ? 'en' : 'nb';
      applyStaticLocale();
      render();
      // 0 localStorage writes before opt-in! Only write LANG_KEY if storageOptIn is active.
      if (storageOptIn) tryPersistAndWarn();
    });

    el('gPeriodIn')?.addEventListener('change', e => commitStatePatch({ gPeriod: e.target.value }, 'gPeriod'));
    el('childrenCountIn')?.addEventListener('change', e => commitStatePatch({ childrenCount: e.target.value }, 'childrenCount'));
    el('motherWorkedIn')?.addEventListener('change', e => commitStatePatch({ motherWorked6Of10: e.target.value }, 'motherWorked6Of10'));
    el('motherEmpIn')?.addEventListener('change', e => commitStatePatch({ motherEmployment: e.target.value }, 'motherEmployment'));
    el('motherEngangsIn')?.addEventListener('change', e => commitStatePatch({ motherEligibleEngangsstonad: e.target.value }, 'motherEligibleEngangsstonad'));
    el('fatherWorkedIn')?.addEventListener('change', e => commitStatePatch({ fatherWorked6Of10: e.target.value }, 'fatherWorked6Of10'));
    el('fatherEmpIn')?.addEventListener('change', e => commitStatePatch({ fatherEmployment: e.target.value }, 'fatherEmployment'));
    el('motherTopUpIn')?.addEventListener('change', e => commitStatePatch({ motherEmployerTopUp: e.target.value }, 'motherEmployerTopUp'));
    el('fatherTopUpIn')?.addEventListener('change', e => commitStatePatch({ fatherEmployerTopUp: e.target.value }, 'fatherEmployerTopUp'));
    el('employerFerieIn')?.addEventListener('change', e => commitStatePatch({ employerFeriepengerRate: e.target.value }, 'employerFeriepengerRate'));

    wireIntInput('motherAnnualIn', 'motherAnnualNok', 'motherAnnualNok', 0, MAX_ANNUAL_NOK);
    wireIntInput('fatherAnnualIn', 'fatherAnnualNok', 'fatherAnnualNok', 0, MAX_ANNUAL_NOK);
    wireIntInput('motherSharedPctIn', 'motherSharedPct', 'motherSharedPct', 0, 100);
    wireIntInput('fatherInitWeeksIn', 'fatherInitialWeeksInFirst12', 'fatherInitialWeeksInFirst12', 0, 6);

    for (const [presetKey, btnId] of PRESET_BTN_MAP) {
      el(btnId)?.addEventListener('click', () => {
        editingDomId = null;
        clearHashErrorOnUserAction();
        drafts = {};
        state = { ...SCENARIO_PRESETS[presetKey] };
        historyStack.push({ state: { ...state }, drafts: {} }, presetKey);
        const out = render();
        if (out.ok) tryPersistAndWarn();
      });
    }

    el('undoStepBtn')?.addEventListener('click', () => {
      const prev = historyStack.undo();
      if (!prev) return;
      editingDomId = null;
      state = { ...prev.state };
      drafts = { ...(prev.drafts || {}) };
      clearHashErrorOnUserAction();
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) tryPersistAndWarn();
    });

    el('redoStepBtn')?.addEventListener('click', () => {
      const next = historyStack.redo();
      if (!next) return;
      editingDomId = null;
      state = { ...next.state };
      drafts = { ...(next.drafts || {}) };
      clearHashErrorOnUserAction();
      const out = render();
      if (out.ok && Object.keys(drafts).length === 0) tryPersistAndWarn();
    });

    el('saveLocalBtn')?.addEventListener('click', () => {
      if (!storageOptIn) {
        const nextGen = newGenToken();
        try {
          localStorage.setItem(OPTIN_KEY, '1');
          localStorage.setItem(OPTIN_GEN_KEY, nextGen);
        } catch {
          // Rollback immediately on QuotaExceededError
          try { localStorage.removeItem(OPTIN_KEY); localStorage.removeItem(OPTIN_GEN_KEY); } catch {}
          storageOptIn = false;
          optInGen = null;
          el('saveLocalBtn').setAttribute('aria-pressed', 'false');
          showToast(t('toastQuotaError'));
          return;
        }
        storageOptIn = true;
        optInGen = nextGen;
        storageBannerMode = 'none';
        syncStorageBanner();
        el('saveLocalBtn').setAttribute('aria-pressed', 'true');
        const p = persistIfOptIn();
        if (!p.ok && p.reason !== 'fence-mismatch') {
          // Rollback initial opt-in on QuotaExceededError
          storageOptIn = false;
          optInGen = null;
          el('saveLocalBtn').setAttribute('aria-pressed', 'false');
          try {
            if (localStorage.getItem(OPTIN_GEN_KEY) === nextGen) clearAllAppStorage();
          } catch {}
          showToast(t('toastQuotaError'));
        }
      } else {
        // Generation-fenced opt-out: NEVER delete a newer tab's keys!
        let liveGen = null;
        try { liveGen = localStorage.getItem(OPTIN_GEN_KEY); } catch {}
        const sameGen = !liveGen || liveGen === optInGen;
        storageOptIn = false;
        optInGen = null;
        el('saveLocalBtn').setAttribute('aria-pressed', 'false');
        if (sameGen) {
          clearAllAppStorage();
          storageBannerMode = 'none';
        } else {
          storageBannerMode = 'conflict';
        }
        syncStorageBanner();
        clearAllHistory(state);
      }
    });

    el('shareIncludeScenarioBtn')?.addEventListener('click', () => {
      shareIncludeScenario = !shareIncludeScenario;
      el('shareIncludeScenarioBtn').setAttribute('aria-pressed', shareIncludeScenario ? 'true' : 'false');
    });

    if (el('shareBtn')) {
      el('shareBtn').onclick = async () => {
        if (!lastValidResult) return;
        const base = buildCleanUrl();
        const url = shareIncludeScenario && base ? `${base}${encodeScenarioHash(state)}` : base;
        const title = document.title;
        const payload = shareIncludeScenario
          ? (url ? { title, text: buildSummaryText(), url } : { title, text: buildSummaryText() })
          : (url ? { title, url } : { title });
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share(payload);
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        const fallback = shareIncludeScenario
          ? (url ? `${buildSummaryText()}\n${url}` : buildSummaryText())
          : (url || title);
        await copyTextSafe(fallback, t('shareCopied'));
      };
    }

    if (el('share')) {
      el('share').onclick = async () => {
        const cleanUrl = buildCleanUrl();
        const title = document.title;
        if (typeof navigator.share === 'function') {
          try {
            await navigator.share(cleanUrl ? { title, url: cleanUrl } : { title });
            return;
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        await copyTextSafe(cleanUrl || title, t('shareCopied'));
      };
    }

    if (el('copySummaryBtn')) el('copySummaryBtn').onclick = () => copyTextSafe(buildSummaryText(), t('copied'));
    if (el('exportCsvBtn')) el('exportCsvBtn').onclick = () => exportCsv();
    if (el('printBtn')) el('printBtn').onclick = () => window.print();

    // Normal #resetBtn NEVER clears storageCorruptError!
    const doReset = () => {
      editingDomId = null;
      toastUndoSnapshot = { ...state };
      drafts = {};
      clearHashErrorOnUserAction();
      state = { ...DEFAULT_STATE };
      historyStack.push({ state: { ...state }, drafts: {} }, 'reset');
      const out = render();
      if (out.ok) tryPersistAndWarn();
      showToast(t('toastReset'), { withUndo: true });
    };
    el('resetBtn')?.addEventListener('click', doReset);
    el('errorReset')?.addEventListener('click', () => {
      if (el('errorBanner')) el('errorBanner').hidden = true;
      doReset();
    });

    el('undoBtn')?.addEventListener('click', () => {
      if (!toastUndoSnapshot) return;
      editingDomId = null;
      state = { ...toastUndoSnapshot };
      toastUndoSnapshot = null;
      drafts = {};
      historyStack.push({ state: { ...state }, drafts: {} }, 'undo-reset');
      const out = render();
      if (out.ok) tryPersistAndWarn();
    });

    // Generation-fenced corrupt recovery: ONLY delete localStorage if liveGen matches corruptSeenGen!
    el('recoverStorageBtn')?.addEventListener('click', () => {
      let liveGen = null;
      try { liveGen = localStorage.getItem(OPTIN_GEN_KEY); } catch {}
      const sameGen = !liveGen || liveGen === corruptSeenGen;
      editingDomId = null;
      storageOptIn = false;
      optInGen = null;
      storageCorruptError = false;
      corruptSeenGen = null;
      if (sameGen) {
        clearAllAppStorage();
        storageBannerMode = 'none';
      } else {
        storageBannerMode = 'conflict';
      }
      drafts = {};
      clearHashErrorOnUserAction();
      state = { ...DEFAULT_STATE };
      clearAllHistory(state);
      render();
      showToast(t('toastSavedClear'));
    });

    // Conflict Dismiss NEVER deletes localStorage keys!
    el('dismissStorageBannerBtn')?.addEventListener('click', () => {
      if (storageBannerMode === 'conflict') {
        storageBannerMode = 'none';
        syncStorageBanner();
      }
    });

    // Explicit Clear Saved Data (generation-fenced: non-opted-in tab NEVER wipes another tab's liveGen!)
    el('clearSavedBtn')?.addEventListener('click', () => {
      let liveGen = null;
      try { liveGen = localStorage.getItem(OPTIN_GEN_KEY); } catch {}
      const expectedGen = storageCorruptError ? corruptSeenGen : optInGen;
      const canDelete = !liveGen || (expectedGen !== null && liveGen === expectedGen);
      editingDomId = null;
      storageOptIn = false;
      optInGen = null;
      storageCorruptError = false;
      corruptSeenGen = null;
      if (canDelete) {
        clearAllAppStorage();
        storageBannerMode = 'none';
      } else {
        storageBannerMode = 'conflict';
      }
      drafts = {};
      clearHashErrorOnUserAction();
      state = { ...DEFAULT_STATE };
      clearAllHistory(state);
      render();
      showToast(t('toastSavedClear'));
    });

    el('help')?.addEventListener('click', () => {
      const dlg = el('helpDialog');
      if (dlg && typeof dlg.showModal === 'function') dlg.showModal();
    });
    el('closeHelpBtn')?.addEventListener('click', () => {
      const dlg = el('helpDialog');
      if (dlg && dlg.open && typeof dlg.close === 'function') dlg.close();
    });

    const grid = document.querySelector('.workbench-grid');
    for (const btn of document.querySelectorAll('.tab-btn')) {
      btn.addEventListener('click', () => {
        if (grid) grid.dataset.activeTab = btn.dataset.tab;
        for (const b of document.querySelectorAll('.tab-btn')) {
          b.classList.toggle('is-active', b === btn);
        }
      });
    }

    window.addEventListener('hashchange', () => {
      const status = parseScenarioHashStatus(location.hash);
      if (status.status === 'empty') {
        activeHashError = null;
        clearAllHistory(state);
        render();
      } else if (status.status === 'invalid') {
        activeHashError = status.reason || 'invalid-hash';
        clearAllHistory(state);
        render();
      } else if (status.status === 'valid' && status.state) {
        activeHashError = null;
        editingDomId = null;
        drafts = {};
        state = { ...status.state };
        clearAllHistory(state);
        render();
      }
    });

    let printSavedDetails = null;
    window.addEventListener('beforeprint', () => {
      if (printSavedDetails) return;
      const list = [...document.querySelectorAll('main details')];
      printSavedDetails = list.map(d => ({ el: d, open: d.open }));
      for (const d of list) d.open = true;
    });
    window.addEventListener('afterprint', () => {
      if (!printSavedDetails) return;
      for (const item of printSavedDetails) item.el.open = item.open;
      printSavedDetails = null;
    });

    window.addEventListener('error', () => { if (el('errorBanner')) el('errorBanner').hidden = false; });
    window.addEventListener('unhandledrejection', () => { if (el('errorBanner')) el('errorBanner').hidden = false; });
  }

  if (el('version') && typeof RELEASE === 'string') el('version').textContent = RELEASE;
  if (el('activeVersion') && typeof RELEASE === 'string') el('activeVersion').textContent = RELEASE;
  if (el('lawReview')) el('lawReview').hidden = !isLawReviewDue();

  applyStaticLocale();
  wireEvents();
  render();
  globalThis.webAppCanReload = () => Object.keys(drafts).length === 0;
}

if (isNodeCjs) {
  module.exports = {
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
}
})();

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
