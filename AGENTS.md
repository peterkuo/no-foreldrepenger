# `no-foreldrepenger` — Local Project Instructions

- **Domain**: Norway Statutory Parental Benefit (*Foreldrepenger*) 100% vs 80% Calculator (`NO`, `Europe/Oslo`, `nb-NO` + `en`, M05 L2, `calculator-kit v1.1.0`).
- **Truth-First**: Always consult [docs/LAW-SPEC.md](docs/LAW-SPEC.md) before modifying any statutory constant, quota, or rounding rule.
- **Single Source of Truth**: `tools/calculator-kit/descriptor.json` == `calc-descriptor.js`, delegated by `calc.js` and `app.js`.
- **Privacy Opt-In**: Zero `localStorage` writes before opt-in (including language toggle). Preserve `OPTIN_GEN_KEY` UUID cross-tab fencing, generation-fenced opt-out & corrupt recovery, and never delete `.state.v2.lock`.
- **Verification**:
  - `node C:\projects\webApp\webapp-kit\tools\check-law-spec.mjs no-foreldrepenger --require-r0-verified`
  - `node C:\projects\webApp\webapp-kit\tools\verify-calc-app.mjs no-foreldrepenger --smoke --require-law-spec`
  - `node C:\projects\webApp\webapp-kit\tools\stability-lint.mjs C:\projects\webApp\no-foreldrepenger --strict`
  - `node C:\projects\webApp\webapp-kit\tools\test-profile.mjs . --require-confirmed`
