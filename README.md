# Foreldrepenger 100 % vs. 80 % (Norway 2026/27 & 2025/26)

100% offline, exact BigInt Norwegian parental benefit (*foreldrepenger*) calculator comparing **100% coverage (49 weeks / 245 weekdays)** side-by-side against **80% coverage (61 weeks + 1 day / 306 weekdays, effective 1 July 2024)** under Norway's **2026/27 (`1G = NOK 136,549`, `6G = NOK 819,294` from 1 May 2026)** and **2025/26 (`1G = NOK 130,160`, `6G = NOK 780,960`)** base amounts.

## Features

- **Side-by-Side 100% vs 80% Household Comparison**: Instantly shows why equal-income households receive near-identical gross totals (`306 × 0.8 = 244.8 ≈ 245`), while unequal-income households can gain more gross NOK at 80% when the higher earner's fixed quota expands (`15w → 19w`).
- **Dual May 1 G-Period Support**: Compare `2026-05-01..2027-04-30` (`1G = 136,549`, `6G = 819,294`) vs `2025-05-01..2026-04-30` (`1G = 130,160`, `6G = 780,960`).
- **Exact `0.5G` Eligibility & `Engangsstønad` Fallback**: Enforces `Folketrygdloven § 14-6` (`>= 0.5G` & `>= 6/10 months`), single-parent-eligible rules (`§ 14-14` father-only `40w / 52w 1d`), and independent `>= 12-month` Folketrygden membership for tax-free `Engangsstønad` (`NOK 92,648` per child).
- **Multiple Births (`flerbarnsdager`)**: Post-July 1, 2024 twins (`+17w` / `+21w 1d`) and triplets+ (`+46w` / `+57w 3d`).
- **NAV Statutory `Feriepenger` (`§ 14-8`) & Optional Employer Policy**: Models `10.2%` on the first `12w` (100%) or `15w` (80%) household total (employees only, with optional `fatherInitialWeeksInFirst12`), plus clearly separated optional employer `>6G` top-up and full-period holiday pay (`10.2%` / `12.0%`).
- **Bilingual (`nb-NO` + `en`), Offline PWA, Privacy Opt-In**: Zero `localStorage` writes until opted in, CSV export with UTF-8 BOM, clean A4 print, and downloadable single-file `offline.html`.

## Verification

```powershell
node --test tools/verify.mjs
node tools/offline-check.mjs
```

See [docs/LAW-SPEC.md](docs/LAW-SPEC.md) for all primary Lovdata / NAV / Regjeringen citations and independent hand-calculated spot checks.
