# LAW-SPEC — `no-foreldrepenger` (`Norway` `2025/26 & 2026/27`)

> **Truth-First Constitution (R274 r3 #3431 生效)**：
> 1. **沒有經過查核的真實知識規格，不開發。**（寫任何 `descriptor.json`、`calc.js`、`app.js` 或 Oracle 之前，必須先完成本文件並通過 R0 獨立雙核。）
> 2. **沒有確認真實依據的變動，不修改既有計算規則。**（凡例行巡檢或外界回報異動，必先走「變更核實閘門」確認是否為已生效修法；只要確認本文件不合現況，即使舊自動化測試全綠，App 也必須連動修改。）
> 3. **Oracle 必須獨立推導自一次官方法源**，禁止從 `descriptor.json` 或程式執行結果反推標準答案。

---

## 1. Metadata & Effective Window

- **App Slug**: `no-foreldrepenger`
- **Primary Model / Region**: `M05` (L2) · `NO` (`timeZone`: `Europe/Oslo`)
- **Active Law Window**: `2026-05-01` to `2027-04-30` (`reviewDue`: `2027-04-01`)
  - *Dual-Period Coverage (Fixed-G-Period Comparison Estimator)*: Pre-May 1, 2026 window (`2025-05-01`–`2026-04-30`, `1G = NOK 130,160`, `6G = NOK 780,960`) and active post-May 1, 2026 window (`2026-05-01`–`2027-04-30`, `1G = NOK 136,549`, `6G = NOK 819,294`), reflecting Norway's annual `1 May` Grunnbeløp (`G`) adjustment. Note: v1.0 models both parents under the selected fixed G-period; if two parents' stønadsperiode start on opposite sides of May 1, each parent's 6G cap is governed by their own start date's G.
- **R0 Status**: `R0-VERIFIED` · Checked At: `2026-12-30`
- **Rule pin**:
  - `no-fp-2026-05` (`v2026.05.01`, in-force `2026-05-01`–`2027-04-30`, Folketrygdloven Kap. 14 + Trygdeoppgjøret 2026): `1G = NOK 136,549`, `6G = NOK 819,294`, `0.5G = NOK 68,274.50` (minimum annual earnings `>= 0.5G`, integer ceiling `NOK 68,275`), `Engangsstønad = NOK 92,648` per child (tax-free; requires independent Folketrygden membership `>= 12 months` before due date), `100%` coverage = `49 weeks` (`245 weekdays`), `80%` coverage = `61 weeks + 1 day` (`306 weekdays`, effective `2024-07-01`).
  - `no-fp-2025-05` (`v2025.05.01`, historical/pre-May 2026 `2025-05-01`–`2026-04-30`, Folketrygdloven Kap. 14 + Trygdeoppgjøret 2025): `1G = NOK 130,160`, `6G = NOK 780,960`, `0.5G = NOK 65,080`, `Engangsstønad = NOK 92,648` per child.
  - Scope exclusions: Gross statutory NAV foreldrepenger, NAV feriepenger (`10.2%` on first 12w/15w for employees, with optional `fatherInitialWeeksInFirst12` for father's concurrent birth-overlap weeks), and Engangsstønad fallback (gated by `motherEligibleEngangsstonad` membership prerequisite) only; v1.0 models maximum statutory entitlement assuming the mother satisfies the `§ 14-13` activity requirement from Week 7 post-birth for any non-activity-free father days (uncovered days reduce father's entitlement day-for-day). Cross-May-1 split-parent G-periods, Norwegian income tax (`skattetrekk` / `trinnskatt` / `trygdeavgift`), graded leave (`gradert uttak`) combined with part-time work, postponement (`utsettelse`), adoption-specific pre-birth omission (`-3w`), self-employed 3-year average `beregningsgrunnlag` computation (`§ 8-35` — user enters their determined annual `beregningsgrunnlag`), and employer contractual top-ups (`forskuttering over 6G` / full `10.2%` or `12.0%` feriepenger) are either out of scope or clearly isolated as user-editable employer policy assumptions.
  - Refuse calculation and retract outputs on negative/non-numeric inputs, unsupported G-periods, invalid shared-period (`fellesperiode`) allocations exceeding available days, or cross-field contradictions.
- **Review**: Independently audited by Codex R0 (`01a2c766-f44a-7b82-b7c3-18f000e4f38c`) against Lovdata (`lov-1997-02-28-19` Kap. 8, Kap. 14, Kap. 22), NAV official rates (`nav.no/grunnbelopet`, `nav.no/foreldrepenger`, `nav.no/engangsstonad`), and Regjeringen (`2024-07-01` 80% extension reform). All 5 P1 and 4 P2 findings resolved.

---

## 2. Official Primary Sources（一次官方法源）

| # | Authority / Statute / Gazette | Effective Window | Status | Official URL |
|---|---|---|---|---|
| S1 | Lovdata — *Lov om folketrygd (folketrygdloven)*, LOV-1997-02-28-19, Kapittel 14 (`§ 14-6` 6-of-10-month & `0.5G` eligibility, `§ 14-7` calculation & `6G` cap, `§ 14-8` feriepenger 12w/15w @ 10.2%, `§ 14-9` 245d/306d & multiples, `§ 14-12` quotas, `§ 14-14` father-only right) | `1997-05-01` – `2027-04-30` | `in-force` | https://lovdata.no/dokument/NL/lov/1997-02-28-19/KAPITTEL_14 |
| S2 | Lovdata — *Folketrygdloven § 14-9* (Stønadsperioden for foreldrepenger: `245` stønadsdager at 100%, `306` stønadsdager at 80% eff. `2024-07-01`, plus flerbarnsdager for twins & triplets) | `2024-07-01` – `2027-04-30` | `in-force` | https://lovdata.no/dokument/NL/lov/1997-02-28-19/KAPITTEL_14#%C2%A714-9 |
| S3 | Lovdata — *Folketrygdloven § 8-10* (Fastsetting av sykepengegrunnlaget — `6G` annual cap and `1/260` daily rate basis applied to foreldrepenger via `§ 14-7`) | `1997-05-01` – `2027-04-30` | `in-force` | https://lovdata.no/dokument/NL/lov/1997-02-28-19/KAPITTEL_8#%C2%A78-10 |
| S4 | Lovdata — *Folketrygdloven § 22-11* (Avrunding av ytelser — terminbeløp og dagsatser avrundes til nærmeste hele krone) | `1997-05-01` – `2027-04-30` | `in-force` | https://lovdata.no/dokument/NL/lov/1997-02-28-19/KAPITTEL_22#%C2%A722-11 |
| S5 | NAV — *Grunnbeløpet i folketrygden (G)* (`NOK 130,160` from `2025-05-01` to `2026-04-30`; `NOK 136,549` from `2026-05-01` to `2027-04-30`) | `2025-05-01` – `2027-04-30` | `in-force` | https://www.nav.no/grunnbelopet |
| S6 | NAV — *Foreldrepenger* (Coverage choices 100% / 80%, quotas, 260-day daily rate, `6G` cap, multiples, single-parent-eligible rules, and `10.2%` feriepenger for first 12w/15w) | `2024-07-01` – `2027-04-30` | `in-force` | https://www.nav.no/foreldrepenger |
| S7 | NAV — *Engangsstønad* (`NOK 92,648` tax-free lump sum per child for ineligible parents or opted-in recipients) | `2025-01-01` – `2027-04-30` | `in-force` | https://www.nav.no/engangsstonad |
| S8 | Regjeringen (Barne- og familiedepartementet) — *Nye regler om foreldrepenger fra 1. juli 2024* (Extension of 80% coverage from 59 weeks to `61 weeks + 1 day` / `306 weekdays` and matching multiples extension) | `2024-07-01` – `2027-04-30` | `in-force` | https://www.regjeringen.no/no/aktuelt/nye-regler-om-foreldrepenger-fra-1.-juli-2024/id3046648/ |

---

## 3. Statutory Parameters, Tables & Calculation Semantics

### 3.1 Parameters & Thresholds

| Parameter | `2025-05-01` – `2026-04-30` | `2026-05-01` – `2027-04-30` (Default Active) | Statutory Basis |
|---|---|---|---|
| **Grunnbeløpet (`1G`)** | `NOK 130,160` | `NOK 136,549` | S5 (`nav.no/grunnbelopet`) |
| **Income Cap (`6G`, per parent)** | `NOK 780,960` | `NOK 819,294` | S1 (`§ 14-7`), S3 (`§ 8-10`), S5 |
| **Minimum Annual Earnings (`0.5G`)** | `NOK 65,080` | `NOK 68,274.50` (integer ceiling `NOK 68,275`) | S1 (`§ 14-6`), S5 |
| **Work History Requirement** | Pensionable income in `>= 6 of last 10 months` | Pensionable income in `>= 6 of last 10 months` | S1 (`§ 14-6`) |
| **Annual Weekday Divisor** | `260` weekdays/year (`5` days/week) | `260` weekdays/year (`5` days/week) | S1 (`§ 14-7`), S3 (`§ 8-10`), S6 |
| **Engangsstønad (Tax-Free, per child)** | `NOK 92,648` | `NOK 92,648` | S7 (`nav.no/engangsstonad`) |
| **NAV Feriepenger Rate (Employees Only)** | `10.2%` of NAV-paid foreldrepenger | `10.2%` of NAV-paid foreldrepenger | S1 (`§ 14-8`), S6 |
| **NAV Feriepenger Week Cap (Household Total)** | First `12 weeks` (`60d`) @ 100% · First `15 weeks` (`75d`) @ 80% | First `12 weeks` (`60d`) @ 100% · First `15 weeks` (`75d`) @ 80% | S1 (`§ 14-8`), S6 |

### 3.2 Benefit Period & Quota Table (Effective `2024-07-01`, `Folketrygdloven § 14-9` & `§ 14-12`)

| Scenario / Birth Count | `100%` Coverage (Full Rate) | `80%` Coverage (Reduced Rate) | Breakdown / Notes |
|---|---|---|---|
| **1 Child — Both Parents Eligible** | **`49 weeks`** (`245` weekdays) | **`61 weeks + 1 day`** (`306` weekdays) | **100%**: `3w` (`15d`) pre-birth mother + `15w` (`75d`) mødrekvote (incl. 6w compulsory post-birth) + `15w` (`75d`) fedrekvote + `16w` (`80d`) fellesperiode.<br>**80%**: `3w` (`15d`) pre-birth mother + `19w` (`95d`) mødrekvote (incl. 6w compulsory post-birth) + `19w` (`95d`) fedrekvote + `20w + 1d` (`101d`) fellesperiode. |
| **Twins (2 Children) — Extra `flerbarnsdager`** | **`+17 weeks`** (`+85d`) → **`66 weeks`** (`330d`) | **`+21 weeks + 1 day`** (`+106d`) → **`82 weeks + 2 days`** (`412d`) | Extra `flerbarnsdager` may be split freely between parents, taken concurrently, with no maternal activity requirement (S2, S6). |
| **Triplets (3 Children) — Extra `flerbarnsdager`** | **`+46 weeks`** (`+230d`) → **`95 weeks`** (`475d`) | **`+57 weeks + 3 days`** (`+288d`) → **`118 weeks + 4 days`** (`594d`) | Post-July 1, 2024 statutory extension (was `+56w` prior to `2024-07-01`; `475 / 0.8 = 593.75 → 594d`, S2, S6). Scope: v1.0 models 1, 2, or 3 children; 4+ multiples (`4 × NOK 92,648` Engangsstønad) are out of scope. |
| **Only Mother Eligible (`1 Child`)** | **`49 weeks`** (`245d`) | **`61 weeks + 1 day`** (`306d`) | Mother receives full period (plus any `flerbarnsdager`); no activity requirement on father (S1, S6). |
| **Only Father/Co-Mother Eligible (`1 Child`)** | **`40 weeks`** (`200d`) | **`52 weeks + 1 day`** (`261d`) | Excludes 3w pre-birth + 6w post-birth reserved for mother (`49 - 9 = 40w`; `61w 1d - 9w = 52w 1d`, plus any `flerbarnsdager`). Singleton: `10w` without activity requirement (births `>= 2024-08-02`). Multiples: activity-free weeks are **`17w` (100%) / `21w 1d` (80%)** for twins and **`46w` (100%) / `57w 3d` (80%)** for triplets (3 children) — these **replace** (do NOT stack with) the `10w` singleton activity-free period. Remaining weeks require mother's approved `§ 14-13` activity (v1.0 models maximum entitlement assuming activity is met from Week 7; uncovered days reduce father's entitlement day-for-day). Mother simultaneously receives tax-free `Engangsstønad` (`NOK 92,648 × children`) **only if** `motherEligibleEngangsstonad === true` (`>= 12 months` Folketrygden membership before due date) (S1 `§ 14-14`, S6, S7). |
| **Neither Parent Eligible** | `0` foreldrepenger days | `0` foreldrepenger days | Mother receives tax-free `Engangsstønad = NOK 92,648 × children` if `motherEligibleEngangsstonad === true` (`>= 12 months` Folketrygden membership), else `NOK 0` (S7). |

### 3.3 Formula, Calculation Order & Exact BigInt Rounding

All statutory calculations use **exact `BigInt` integer NOK / rational arithmetic** (zero IEEE-754 floats):

1. **Per-Parent Eligibility Gate (`§ 14-6`)**:
   - Let `G` be the selected period's `1G` in whole NOK (`130160n` or `136549n`).
   - Exact `0.5G` check without float truncation: `eligible(p) = worked6Of10Months(p) && (annualIncome(p) * 2n >= G)`.
     - For `2026-05-01` (`G = 136549n`): `annualIncome = 68274n` → `136548n < 136549n` (ineligible); `annualIncome = 68275n` → `136550n >= 136549n` (eligible).
2. **Per-Parent 6G Cap (`§ 14-7` / `§ 8-10`)**:
   - `cap6G = 6n * G` (`780960n` or `819294n`).
   - `cappedAnnual(p) = min(annualIncome(p), cap6G)`.
3. **Daily Rate (`dagsats`) & Nearest-Whole-Krone Rounding (`§ 8-10` / `§ 22-11`)**:
   - `roundHalfUp(num, den) = (num + den / 2n) / den` (for `num >= 0n, den > 0n`; exact half-up for positive rationals where `den` is even, since `260` and `1300` are even).
   - **100% coverage**: `dailyRate100(p) = roundHalfUp(cappedAnnual(p), 260n)`.
   - **80% coverage**: `dailyRate80(p) = roundHalfUp(cappedAnnual(p) * 4n, 1300n)` (explicit estimator rounding policy aligned with NAV's public examples, computing `roundHalfUp((cappedAnnual / 260) × 0.8)` in one step rather than asserting a separate Lovdata sub-clause for two-step rounding; may differ by at most `NOK 1/day` from two-step rounding).
4. **Leave Day Allocation & Household Gross Foreldrepenger**:
   - Let `motherDays(cov)` and `fatherDays(cov)` be the allocated weekdays summing to `totalPeriodDays(cov)` (respecting mandatory mother pre-birth `15d` + `mødrekvote` and father `fedrekvote` when both eligible, plus user's split of `fellesperiode` and any `flerbarnsdager`).
   - `motherGross(cov) = BigInt(motherDays(cov)) * dailyRate(mother, cov)`.
   - `fatherGross(cov) = BigInt(fatherDays(cov)) * dailyRate(father, cov)`.
   - `householdGross(cov) = motherGross(cov) + fatherGross(cov)`.
   - **Why 80% vs 100% Diverges Under Unequal Incomes**: For equal incomes (`daily80 ≈ 0.8 × daily100`), `306 × 0.8 = 244.8 ≈ 245` days yields near-identical gross totals. When parents earn differently, moving from 100% to 80% expands each fixed quota from `75d` (`75` full-pay-equivalent days) to `95d` (`95 × 0.8 = 76` FPE days, `+1` FPE day per parent) while shrinking `3w` pre-birth + `fellesperiode` from `95` FPE days (`15 + 80`) to `92.8` FPE days (`(15 + 101) × 0.8`). When Mother takes all `fellesperiode`, `Δ(80% - 100%) ≈ 1.0 × fatherDaily100 - 1.2 × motherDaily100` as an approximate tendency: **80% tends to pay more** when `fatherDaily100 > 1.2 × motherDaily100` and **100% tends to pay more** when `fatherDaily100 < 1.2 × motherDaily100` (or when the higher earner takes `fellesperiode`), **subject in both directions to daily whole-NOK rounding** on `260` and `1300` (borderline pairs such as `1,502` vs `1,802 NOK/day` can flip by ~`122 NOK`; the exact outcome always comes from the rounded daily totals).
5. **NAV Statutory Feriepenger (`§ 14-8`)**:
   - Paid only for `employmentStatus === 'employee'` (`NOK 0` for self-employed/freelancers).
   - Shared household cap: first `60` weekdays (`12 weeks`) at 100% coverage, or first `75` weekdays (`15 weeks`) at 80% coverage, across the household's stønadsperiode.
   - Supports optional `fatherInitialWeeksInFirst12` (`0..6`, default `0`) for father's early leave inside the opening household `feriepenger` window. In standard both-eligible births, mother takes `9` mandatory weeks (`3w` pre-birth + `6w` post-birth under `§ 14-9`), so father's share of the combined NAV feriepenger cap is at most **`min(fatherInitialWeeksInFirst12, 3)` weeks (`15d`, `12 - 9 = 3w`) under 100% coverage** and **`min(fatherInitialWeeksInFirst12, 6)` weeks (`30d`, `15 - 9 = 6w`) under 80% coverage** (special maternal-incapacity/hospitalization exemptions up to `12w`/`15w` are out of scope). Thus `fatherFerieDays100 = min(fatherInitialWeeksInFirst12 * 5, 15)`, `fatherFerieDays80 = min(fatherInitialWeeksInFirst12 * 5, 30)`, and `motherFerieDays = min(motherDays, capDays - fatherFerieDays)`; only employee parents accrue `10.2%`.
   - `feriepengerBase(cov) = (motherIsEmployee ? motherFerieDays * dailyRate(mother, cov) : 0n) + (fatherIsEmployee ? fatherFerieDays * dailyRate(father, cov) : 0n)`.
   - `navFeriepenger(cov) = roundHalfUp(feriepengerBase(cov) * 102n, 1000n)`.
6. **Optional Employer Policy Top-Up (User-Editable — Clearly Non-Statutory)**:
   - Separated from NAV statutory totals: if a parent's employer (`tariffavtale` / `arbeidsavtale`) advances salary above `6G` (`forskuttering over 6G`) and/or pays full contractual `feriepenger` (`10.2%` or `12.0%` on all leave days), the delta above NAV's `6G` cap and `12w/15w` feriepenger cap is displayed in a distinct **Employer Top-Up (Policy Assumption)** section.

### 3.4 Eligibility, Exceptions & Exclusions

- **Mandatory Maternal Weeks**: `3 weeks` (`15d`) immediately before due date (forfeited if child is born early; not transferable) and `6 weeks` (`30d`, part of `mødrekvote`) immediately after birth.
- **Activity Requirement (`Aktivitetskrav`, `§ 14-13`)**: Applies when father/co-mother takes `fellesperiode` (or beyond activity-free weeks in father-only cases: `10w` singleton, `17w`/`21w 1d` twins, `46w`/`57w 3d` triplets (3 children) — multiples replace, not stack with, `10w`); does NOT apply to `fedrekvote` or `flerbarnsdager`. v1.0 models the maximum statutory entitlement assuming the mother satisfies `§ 14-13` activity from Week 7 post-birth for any non-activity-free father days (uncovered days reduce father's entitlement day-for-day).
- **Exclusions**: Quadruplets/4+ multiples (`4 × NOK 92,648` Engangsstønad), special maternal-incapacity/hospitalization exemptions allowing father > 6w inside the first 12w feriepenger window, cross-May-1 split-parent G-periods (v1.0 is a Fixed-G-Period Comparison Estimator), income tax / net take-home pay, graded leave (`gradert uttak`) with concurrent salary, postponement (`utsettelse`), adoption-specific period (`-3w` pre-birth), self-employed 3-year average calculation (`§ 8-35`), and mid-leave May 1 G-uprating of an already-commenced benefit (per NAV practice, `beregningsgrunnlag` is fixed at benefit start `skjæringstidspunkt`).

---

## 4. Independent Ground-Truth Spot Checks（6 筆獨立手算官方算例）

> Derived directly from Section 2–3 primary statutory text BEFORE coding:

1. **Case 1 (Post-May 1, 2026 — Equal Incomes Below 6G, 100% vs 80% Near-Parity Proof)**: `period = 2026-05-01` (`1G = 136,549`, `6G = 819,294`), `children = 1`, both employed & eligible, `motherAnnual = NOK 650,000`, `fatherAnnual = NOK 650,000`, Mother takes 100% of `fellesperiode` (`80d` @ 100%, `101d` @ 80%) → **100% (`245d`)**: `daily100 = 650,000 / 260 = NOK 2,500`, Mother `170 × 2,500 = NOK 425,000`, Father `75 × 2,500 = NOK 187,500`, Household Gross = **`NOK 612,500`**, NAV Feriepenger (`60d × 2,500 × 10.2%`) = **`NOK 15,300`**; **80% (`306d`)**: `daily80 = (650,000 × 4) / 1,300 = NOK 2,000`, Mother `211 × 2,000 = NOK 422,000`, Father `95 × 2,000 = NOK 190,000`, Household Gross = **`NOK 612,000`** (delta `-NOK 500`, `0.08%`), NAV Feriepenger (`75d × 2,000 × 10.2%`) = **`NOK 15,300`**.
2. **Case 2 (Post-May 1, 2026 — High-Earner 6G Cap, Both Above 6G, 50/50 Shared Split)**: `period = 2026-05-01` (`6G = NOK 819,294`), `children = 1`, both employed & eligible, `motherAnnual = NOK 950,000` (capped `819,294`), `fatherAnnual = NOK 1,100,000` (capped `819,294`), `fellesperiode` split `40d/40d` @ 100% and `51d/50d` @ 80% → **100% (`245d`)**: `daily100 = roundHalfUp(819,294 / 260) = NOK 3,151`, Mother `130 × 3,151 = NOK 409,630`, Father `115 × 3,151 = NOK 362,365`, Household Gross = **`NOK 771,995`**, NAV Feriepenger (`roundHalfUp(60 × 3,151 × 0.102)`) = **`NOK 19,284`**; **80% (`306d`)**: `daily80 = roundHalfUp(819,294 × 4 / 1,300) = NOK 2,521`, Mother `161 × 2,521 = NOK 405,881`, Father `145 × 2,521 = NOK 365,545`, Household Gross = **`NOK 771,426`**, NAV Feriepenger (`roundHalfUp(75 × 2,521 × 0.102)`) = **`NOK 19,286`**.
3. **Case 3 (Pre-May 1, 2026 vs Post-May 1, 2026 G-Adjustment Comparison at 6G Cap)**: `period = 2025-05-01` (`1G = 130,160`, `6G = NOK 780,960`), `children = 1`, both above `6G`, Mother takes all `fellesperiode` → **100% (`245d`)**: `daily100 = roundHalfUp(780,960 / 260) = NOK 3,004`, Household Gross = `245 × 3,004` = **`NOK 735,980`** (vs `NOK 771,995` post-May 1, 2026 → **`+NOK 36,015`** increase); **80% (`306d`)**: `daily80 = roundHalfUp(780,960 × 4 / 1,300) = NOK 2,403`, Household Gross = `306 × 2,403` = **`NOK 735,318`**.
4. **Case 4 (Unequal Household Incomes — 80% Outperforms 100% in Gross NOK)**: `period = 2026-05-01` (`6G = 819,294`), `children = 1`, both employed & eligible, `motherAnnual = NOK 390,000` (`daily100 = 1,500`, `daily80 = 1,200`), `fatherAnnual = NOK 780,000` (`daily100 = 3,000`, `daily80 = 2,400`), Mother takes 100% of `fellesperiode` → **100% (`245d`)**: Mother `170 × 1,500 = NOK 255,000`, Father `75 × 3,000 = NOK 225,000`, Household Gross = **`NOK 480,000`**; **80% (`306d`)**: Mother `211 × 1,200 = NOK 253,200`, Father `95 × 2,400 = NOK 228,000`, Household Gross = **`NOK 481,200`** (**80% pays `+NOK 1,200` more** because father's higher-paid quota gains `+1` full-pay-equivalent day while mother's share shifts `-1.2` FPE days).
5. **Case 5 (`0.5G` Eligibility Cliff & Engangsstønad + Father-Only `§ 14-14` Fallback)**: `period = 2026-05-01` (`1G = 136,549`, `0.5G = 68,274.50`), `children = 1`, `motherAnnual = NOK 68,000` (`< 0.5G` → ineligible for foreldrepenger), `motherEligibleEngangsstonad = true` (`>= 12 months` Folketrygden membership → receives tax-free **Engangsstønad = `NOK 92,648`**; if `false`, receives `NOK 0`), `fatherAnnual = NOK 520,000` (employed, eligible: `daily100 = 2,000`, `daily80 = 1,600`, mother meets `§ 14-13` activity requirement beyond 10w) → **100% (`40w = 200d`)**: Father `200 × 2,000` = **`NOK 400,000`**, NAV Feriepenger (`60d × 2,000 × 10.2%`) = **`NOK 12,240`**, Combined Household = **`NOK 492,648`**; **80% (`52w 1d = 261d`)**: Father `261 × 1,600` = **`NOK 417,600`** (`+NOK 17,600` higher than 100% because the 9w maternal exclusion is fixed), NAV Feriepenger (`75d × 1,600 × 10.2%`) = **`NOK 12,240`**, Combined Household = **`NOK 510,248`**.
6. **Case 6 (Multiple Births — Twins at 100% vs 80%, Post-July 1, 2024 Reform)**: `period = 2026-05-01`, `children = 2` (twins), both employed & eligible, `motherAnnual = NOK 520,000` (`daily100 = 2,000`, `daily80 = 1,600`), `fatherAnnual = NOK 520,000` (`daily100 = 2,000`, `daily80 = 1,600`) → **100% (`49w + 17w = 66w = 330d`)**: Household Gross = `330 × 2,000` = **`NOK 660,000`**; **80% (`61w 1d + 21w 1d = 82w 2d = 412d`)**: Household Gross = `412 × 1,600` = **`NOK 659,200`** (delta `-NOK 800`).

---

## 5. Uncertainties & Open Questions

- None.

---

## 6. Change Verification Gate Log（既有 App 變更核實紀錄）

| Date | Reported Change | Classification | Primary Evidence | Action Taken |
|---|---|---|---|---|
| `2026-12-30` | Initial R0 baseline + Codex R0 dual-audit fixes (`motherEligibleEngangsstonad` `>=12m` gate, father-only multiples activity-free replace-not-stack, `§ 14-13` activity assumption disclosure, `fatherInitialWeeksInFirst12` feriepenger allocation, fixed-G-period scope, `integer ceiling 68,275`, unequal-income `1.2×` condition, Regjeringen S8 URL) | `verified-enacted-in-force` | S1, S2, S3, S4, S5, S6, S7, S8 | Updated `docs/LAW-SPEC.md` and marked `R0-VERIFIED`; cleared for build |
