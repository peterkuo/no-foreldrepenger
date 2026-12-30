'use strict';
// Auto-generated calculator-kit descriptor payload for classic script & CommonJS adapters.
(function (root) {
  const descriptor = Object.freeze({
  "schemaVersion": "1.0.0",
  "id": "no-foreldrepenger",
  "revision": "1.1.0",
  "mode": "production",
  "templates": [
    "A",
    "D",
    "E"
  ],
  "crossPeriodPolicy": "eventDate",
  "LAW_META": {
    "region": "NO",
    "jurisdiction": "NO-Norway",
    "taxYear": 2026,
    "effectiveFrom": "2026-05-01",
    "effectiveTo": "2027-04-30",
    "reviewDue": "2027-04-01",
    "authority": "Lovdata / NAV — Folketrygdloven (LOV-1997-02-28-19) Kap. 14 (§§ 14-6, 14-7, 14-8, 14-9, 14-12, 14-14), § 8-10, § 22-11 & Trygdeoppgjøret 2025/2026",
    "officialUrl": "https://www.nav.no/foreldrepenger",
    "checkedAt": "2026-12-30",
    "timeZone": "Europe/Oslo",
    "sources": [
      "Lovdata — Folketrygdloven (LOV-1997-02-28-19) Kapittel 14 (§ 14-6 0.5G & 6-of-10m, § 14-7 6G cap, § 14-8 feriepenger 12w/15w @ 10.2%, § 14-9 245d/306d & multiples, § 14-12 quotas, § 14-14 father-only).",
      "Lovdata — Folketrygdloven § 8-10 (6G cap & 1/260 weekday daily rate) & § 22-11 (rounding dagsats to nearest whole krone).",
      "NAV — Grunnbeløpet i folketrygden (nav.no/grunnbelopet): 1G = NOK 130,160 (6G = 780,960) for 2025-05-01..2026-04-30; 1G = NOK 136,549 (6G = 819,294) for 2026-05-01..2027-04-30.",
      "NAV — Foreldrepenger (nav.no/foreldrepenger) & Engangsstønad (nav.no/engangsstonad: NOK 92,648 tax-free per child) & Regjeringen 1 July 2024 80% extension reform (61w + 1d = 306d)."
    ],
    "exclusions": [
      "Gross statutory NAV foreldrepenger, NAV feriepenger (10.2% on first 12w/15w for employees), and Engangsstønad fallback only — excludes Norwegian income tax (skattetrekk / trinnskatt / trygdeavgift).",
      "Fixed-G-Period Comparison Estimator: models both parents under the selected May 1 G-period; cross-May-1 split-parent start dates follow each parent's own start-date G.",
      "Assumes mother meets § 14-13 activity requirement from Week 7 post-birth for non-activity-free father days; excludes graded leave (gradert uttak), postponement (utsettelse), and adoption pre-birth omission."
    ],
    "assumptions": [
      "All arithmetic uses exact BigInt whole-NOK / rational fractions with HALF_UP rounding to nearest whole krone (§ 22-11); 80% daily rate uses single-step roundHalfUp((cappedAnnual * 4) / 1300).",
      "Engangsstønad (NOK 92,648 per child) requires independent >= 12-month Folketrygden membership (motherEligibleEngangsstonad = '1') when mother is ineligible for foreldrepenger.",
      "Employer >6G salary top-up (forskuttering) and full-period contractual feriepenger (10.2% / 12.0%) are user-editable employer policy assumptions, separated from statutory NAV totals."
    ]
  },
  "privacy": {
    "storage": "optIn",
    "share": "none",
    "shareFields": [],
    "allowSensitiveShare": false
  },
  "ruleSets": [
    {
      "id": "no-fp-2025-05",
      "from": "2025-05-01",
      "toExclusive": "2026-05-01",
      "paramsRef": "no2025_05"
    },
    {
      "id": "no-fp-2026-05",
      "from": "2026-05-01",
      "toExclusive": "2027-05-01",
      "paramsRef": "no2026_05"
    }
  ],
  "format": {
    "currency": "NOK",
    "moneyDigits": 0,
    "decimal": ",",
    "group": " ",
    "date": "YYYY-MM-DD",
    "rounding": "HALF_UP"
  },
  "inputs": [
    {
      "id": "childrenCount",
      "type": "enum",
      "options": [
        "1",
        "2",
        "3"
      ],
      "default": "1",
      "privacy": "public",
      "required": true
    },
    {
      "id": "motherAnnualNok",
      "type": "money",
      "min": "0",
      "max": "10000000",
      "default": "650000",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "motherWorked6Of10",
      "type": "enum",
      "options": [
        "1",
        "0"
      ],
      "default": "1",
      "privacy": "private",
      "required": true
    },
    {
      "id": "motherEmployment",
      "type": "enum",
      "options": [
        "employee",
        "self_employed"
      ],
      "default": "employee",
      "privacy": "private",
      "required": true
    },
    {
      "id": "motherEligibleEngangsstonad",
      "type": "enum",
      "options": [
        "1",
        "0"
      ],
      "default": "1",
      "privacy": "private",
      "required": true
    },
    {
      "id": "fatherAnnualNok",
      "type": "money",
      "min": "0",
      "max": "10000000",
      "default": "650000",
      "allowGrouping": false,
      "privacy": "private",
      "required": true
    },
    {
      "id": "fatherWorked6Of10",
      "type": "enum",
      "options": [
        "1",
        "0"
      ],
      "default": "1",
      "privacy": "private",
      "required": true
    },
    {
      "id": "fatherEmployment",
      "type": "enum",
      "options": [
        "employee",
        "self_employed"
      ],
      "default": "employee",
      "privacy": "private",
      "required": true
    },
    {
      "id": "motherSharedPct",
      "type": "integer",
      "min": "0",
      "max": "100",
      "default": "100",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "fatherInitialWeeksInFirst12",
      "type": "integer",
      "min": "0",
      "max": "6",
      "default": "0",
      "allowGrouping": false,
      "privacy": "public",
      "required": true
    },
    {
      "id": "motherEmployerTopUp",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "public",
      "required": true
    },
    {
      "id": "fatherEmployerTopUp",
      "type": "enum",
      "options": [
        "0",
        "1"
      ],
      "default": "0",
      "privacy": "public",
      "required": true
    },
    {
      "id": "employerFeriepengerRate",
      "type": "enum",
      "options": [
        "nav_only",
        "10.2",
        "12.0"
      ],
      "default": "nav_only",
      "privacy": "public",
      "required": true
    }
  ],
  "presets": [
    {
      "id": "equal650k",
      "kind": "official",
      "values": {
        "childrenCount": "1",
        "motherAnnualNok": "650000",
        "motherWorked6Of10": "1",
        "motherEmployment": "employee",
        "motherEligibleEngangsstonad": "1",
        "fatherAnnualNok": "650000",
        "fatherWorked6Of10": "1",
        "fatherEmployment": "employee",
        "motherSharedPct": "100",
        "fatherInitialWeeksInFirst12": "0",
        "motherEmployerTopUp": "0",
        "fatherEmployerTopUp": "0",
        "employerFeriepengerRate": "nav_only"
      }
    },
    {
      "id": "above6GCap",
      "kind": "official",
      "values": {
        "childrenCount": "1",
        "motherAnnualNok": "950000",
        "motherWorked6Of10": "1",
        "motherEmployment": "employee",
        "motherEligibleEngangsstonad": "1",
        "fatherAnnualNok": "1100000",
        "fatherWorked6Of10": "1",
        "fatherEmployment": "employee",
        "motherSharedPct": "50",
        "fatherInitialWeeksInFirst12": "0",
        "motherEmployerTopUp": "0",
        "fatherEmployerTopUp": "0",
        "employerFeriepengerRate": "nav_only"
      }
    },
    {
      "id": "unequal80Wins",
      "kind": "official",
      "values": {
        "childrenCount": "1",
        "motherAnnualNok": "390000",
        "motherWorked6Of10": "1",
        "motherEmployment": "employee",
        "motherEligibleEngangsstonad": "1",
        "fatherAnnualNok": "780000",
        "fatherWorked6Of10": "1",
        "fatherEmployment": "employee",
        "motherSharedPct": "100",
        "fatherInitialWeeksInFirst12": "0",
        "motherEmployerTopUp": "0",
        "fatherEmployerTopUp": "0",
        "employerFeriepengerRate": "nav_only"
      }
    },
    {
      "id": "twins2026",
      "kind": "official",
      "values": {
        "childrenCount": "2",
        "motherAnnualNok": "520000",
        "motherWorked6Of10": "1",
        "motherEmployment": "employee",
        "motherEligibleEngangsstonad": "1",
        "fatherAnnualNok": "520000",
        "fatherWorked6Of10": "1",
        "fatherEmployment": "employee",
        "motherSharedPct": "100",
        "fatherInitialWeeksInFirst12": "0",
        "motherEmployerTopUp": "0",
        "fatherEmployerTopUp": "0",
        "employerFeriepengerRate": "nav_only"
      }
    }
  ],
  "params": {
    "no2025_05": {
      "oneGNok": "130160",
      "sixGNok": "780960",
      "engangsstonadPerChildNok": "92648",
      "maxAnnualNok": "10000000"
    },
    "no2026_05": {
      "oneGNok": "136549",
      "sixGNok": "819294",
      "engangsstonadPerChildNok": "92648",
      "maxAnnualNok": "10000000"
    }
  },
  "nodes": [
    {
      "id": "zero",
      "op": "math.add",
      "args": [
        "0",
        "0"
      ]
    },
    {
      "id": "one",
      "op": "math.add",
      "args": [
        "1",
        "0"
      ]
    },
    {
      "id": "oneGNok",
      "op": "math.add",
      "args": [
        "$p.oneGNok",
        "0"
      ]
    },
    {
      "id": "sixGNok",
      "op": "math.add",
      "args": [
        "$p.sixGNok",
        "0"
      ]
    },
    {
      "id": "engangsPerChild",
      "op": "math.add",
      "args": [
        "$p.engangsstonadPerChildNok",
        "0"
      ]
    },
    {
      "id": "isTwins",
      "op": "logic.eq",
      "args": [
        "$in.childrenCount",
        "2"
      ]
    },
    {
      "id": "isTriplets",
      "op": "logic.eq",
      "args": [
        "$in.childrenCount",
        "3"
      ]
    },
    {
      "id": "childrenNum2or1",
      "op": "logic.if",
      "args": [
        "$n.isTwins",
        {
          "int": "2"
        },
        {
          "int": "1"
        }
      ]
    },
    {
      "id": "childrenNum",
      "op": "logic.if",
      "args": [
        "$n.isTriplets",
        {
          "int": "3"
        },
        "$n.childrenNum2or1"
      ]
    },
    {
      "id": "motherWorkedOk",
      "op": "logic.eq",
      "args": [
        "$in.motherWorked6Of10",
        "1"
      ]
    },
    {
      "id": "motherIncome2x",
      "op": "math.mul",
      "args": [
        "$in.motherAnnualNok",
        "2"
      ]
    },
    {
      "id": "motherMeetsHalfG",
      "op": "logic.gte",
      "args": [
        "$n.motherIncome2x",
        "$n.oneGNok"
      ]
    },
    {
      "id": "motherEligible",
      "op": "logic.and",
      "args": [
        "$n.motherWorkedOk",
        "$n.motherMeetsHalfG"
      ]
    },
    {
      "id": "fatherWorkedOk",
      "op": "logic.eq",
      "args": [
        "$in.fatherWorked6Of10",
        "1"
      ]
    },
    {
      "id": "fatherIncome2x",
      "op": "math.mul",
      "args": [
        "$in.fatherAnnualNok",
        "2"
      ]
    },
    {
      "id": "fatherMeetsHalfG",
      "op": "logic.gte",
      "args": [
        "$n.fatherIncome2x",
        "$n.oneGNok"
      ]
    },
    {
      "id": "fatherEligible",
      "op": "logic.and",
      "args": [
        "$n.fatherWorkedOk",
        "$n.fatherMeetsHalfG"
      ]
    },
    {
      "id": "bothEligible",
      "op": "logic.and",
      "args": [
        "$n.motherEligible",
        "$n.fatherEligible"
      ]
    },
    {
      "id": "notMotherEligible",
      "op": "logic.not",
      "args": [
        "$n.motherEligible"
      ]
    },
    {
      "id": "notFatherEligible",
      "op": "logic.not",
      "args": [
        "$n.fatherEligible"
      ]
    },
    {
      "id": "onlyMotherEligible",
      "op": "logic.and",
      "args": [
        "$n.motherEligible",
        "$n.notFatherEligible"
      ]
    },
    {
      "id": "onlyFatherEligible",
      "op": "logic.and",
      "args": [
        "$n.notMotherEligible",
        "$n.fatherEligible"
      ]
    },
    {
      "id": "fatherInitIsZero",
      "op": "logic.eq",
      "args": [
        "$in.fatherInitialWeeksInFirst12",
        "$n.zero"
      ]
    },
    {
      "id": "fatherInitValid",
      "op": "logic.or",
      "args": [
        "$n.bothEligible",
        "$n.fatherInitIsZero"
      ]
    },
    {
      "id": "fatherInitDivisor",
      "op": "logic.if",
      "args": [
        "$n.fatherInitValid",
        "$n.one",
        "$n.zero"
      ]
    },
    {
      "id": "guardFatherInitialWeeks",
      "op": "math.divRound",
      "args": [
        "$n.one",
        "$n.fatherInitDivisor"
      ],
      "errorField": "fatherInitialWeeksInFirst12"
    },
    {
      "id": "motherCappedAnnual",
      "op": "math.min",
      "args": [
        "$in.motherAnnualNok",
        "$n.sixGNok"
      ]
    },
    {
      "id": "fatherCappedAnnual",
      "op": "math.min",
      "args": [
        "$in.fatherAnnualNok",
        "$n.sixGNok"
      ]
    },
    {
      "id": "motherDaily100Raw",
      "op": "math.divRound",
      "args": [
        "$n.motherCappedAnnual",
        "260"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "motherDaily100",
      "op": "logic.if",
      "args": [
        "$n.motherEligible",
        "$n.motherDaily100Raw",
        "$n.zero"
      ]
    },
    {
      "id": "motherDaily80Raw",
      "op": "math.mulDivRound",
      "args": [
        "$n.motherCappedAnnual",
        "4",
        "1300"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "motherDaily80",
      "op": "logic.if",
      "args": [
        "$n.motherEligible",
        "$n.motherDaily80Raw",
        "$n.zero"
      ]
    },
    {
      "id": "fatherDaily100Raw",
      "op": "math.divRound",
      "args": [
        "$n.fatherCappedAnnual",
        "260"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fatherDaily100",
      "op": "logic.if",
      "args": [
        "$n.fatherEligible",
        "$n.fatherDaily100Raw",
        "$n.zero"
      ]
    },
    {
      "id": "fatherDaily80Raw",
      "op": "math.mulDivRound",
      "args": [
        "$n.fatherCappedAnnual",
        "4",
        "1300"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fatherDaily80",
      "op": "logic.if",
      "args": [
        "$n.fatherEligible",
        "$n.fatherDaily80Raw",
        "$n.zero"
      ]
    },
    {
      "id": "extraDays100Twins",
      "op": "logic.if",
      "args": [
        "$n.isTwins",
        {
          "int": "85"
        },
        "$n.zero"
      ]
    },
    {
      "id": "extraDays100",
      "op": "logic.if",
      "args": [
        "$n.isTriplets",
        {
          "int": "230"
        },
        "$n.extraDays100Twins"
      ]
    },
    {
      "id": "extraDays80Twins",
      "op": "logic.if",
      "args": [
        "$n.isTwins",
        {
          "int": "106"
        },
        "$n.zero"
      ]
    },
    {
      "id": "extraDays80",
      "op": "logic.if",
      "args": [
        "$n.isTriplets",
        {
          "int": "288"
        },
        "$n.extraDays80Twins"
      ]
    },
    {
      "id": "sharedPool100",
      "op": "math.add",
      "args": [
        "80",
        "$n.extraDays100"
      ]
    },
    {
      "id": "sharedPool80",
      "op": "math.add",
      "args": [
        "101",
        "$n.extraDays80"
      ]
    },
    {
      "id": "motherShared100",
      "op": "math.mulDivRound",
      "args": [
        "$n.sharedPool100",
        "$in.motherSharedPct",
        "100"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fatherShared100",
      "op": "math.sub",
      "args": [
        "$n.sharedPool100",
        "$n.motherShared100"
      ]
    },
    {
      "id": "motherShared80",
      "op": "math.mulDivRound",
      "args": [
        "$n.sharedPool80",
        "$in.motherSharedPct",
        "100"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fatherShared80",
      "op": "math.sub",
      "args": [
        "$n.sharedPool80",
        "$n.motherShared80"
      ]
    },
    {
      "id": "bothMotherDays100",
      "op": "math.add",
      "args": [
        "90",
        "$n.motherShared100"
      ]
    },
    {
      "id": "bothFatherDays100",
      "op": "math.add",
      "args": [
        "75",
        "$n.fatherShared100"
      ]
    },
    {
      "id": "onlyMotherDays100",
      "op": "math.add",
      "args": [
        "245",
        "$n.extraDays100"
      ]
    },
    {
      "id": "onlyFatherDays100",
      "op": "math.add",
      "args": [
        "200",
        "$n.extraDays100"
      ]
    },
    {
      "id": "motherDays100Step1",
      "op": "logic.if",
      "args": [
        "$n.onlyMotherEligible",
        "$n.onlyMotherDays100",
        "$n.zero"
      ]
    },
    {
      "id": "motherDays100",
      "op": "logic.if",
      "args": [
        "$n.bothEligible",
        "$n.bothMotherDays100",
        "$n.motherDays100Step1"
      ]
    },
    {
      "id": "fatherDays100Step1",
      "op": "logic.if",
      "args": [
        "$n.onlyFatherEligible",
        "$n.onlyFatherDays100",
        "$n.zero"
      ]
    },
    {
      "id": "fatherDays100",
      "op": "logic.if",
      "args": [
        "$n.bothEligible",
        "$n.bothFatherDays100",
        "$n.fatherDays100Step1"
      ]
    },
    {
      "id": "totalDays100",
      "op": "math.add",
      "args": [
        "$n.motherDays100",
        "$n.fatherDays100"
      ]
    },
    {
      "id": "bothMotherDays80",
      "op": "math.add",
      "args": [
        "110",
        "$n.motherShared80"
      ]
    },
    {
      "id": "bothFatherDays80",
      "op": "math.add",
      "args": [
        "95",
        "$n.fatherShared80"
      ]
    },
    {
      "id": "onlyMotherDays80",
      "op": "math.add",
      "args": [
        "306",
        "$n.extraDays80"
      ]
    },
    {
      "id": "onlyFatherDays80",
      "op": "math.add",
      "args": [
        "261",
        "$n.extraDays80"
      ]
    },
    {
      "id": "motherDays80Step1",
      "op": "logic.if",
      "args": [
        "$n.onlyMotherEligible",
        "$n.onlyMotherDays80",
        "$n.zero"
      ]
    },
    {
      "id": "motherDays80",
      "op": "logic.if",
      "args": [
        "$n.bothEligible",
        "$n.bothMotherDays80",
        "$n.motherDays80Step1"
      ]
    },
    {
      "id": "fatherDays80Step1",
      "op": "logic.if",
      "args": [
        "$n.onlyFatherEligible",
        "$n.onlyFatherDays80",
        "$n.zero"
      ]
    },
    {
      "id": "fatherDays80",
      "op": "logic.if",
      "args": [
        "$n.bothEligible",
        "$n.bothFatherDays80",
        "$n.fatherDays80Step1"
      ]
    },
    {
      "id": "totalDays80",
      "op": "math.add",
      "args": [
        "$n.motherDays80",
        "$n.fatherDays80"
      ]
    },
    {
      "id": "motherGross100",
      "op": "math.mul",
      "args": [
        "$n.motherDays100",
        "$n.motherDaily100"
      ]
    },
    {
      "id": "fatherGross100",
      "op": "math.mul",
      "args": [
        "$n.fatherDays100",
        "$n.fatherDaily100"
      ]
    },
    {
      "id": "householdGross100",
      "op": "math.add",
      "args": [
        "$n.motherGross100",
        "$n.fatherGross100"
      ],
      "requires": [
        "$n.guardFatherInitialWeeks"
      ]
    },
    {
      "id": "motherGross80",
      "op": "math.mul",
      "args": [
        "$n.motherDays80",
        "$n.motherDaily80"
      ]
    },
    {
      "id": "fatherGross80",
      "op": "math.mul",
      "args": [
        "$n.fatherDays80",
        "$n.fatherDaily80"
      ]
    },
    {
      "id": "householdGross80",
      "op": "math.add",
      "args": [
        "$n.motherGross80",
        "$n.fatherGross80"
      ],
      "requires": [
        "$n.guardFatherInitialWeeks"
      ]
    },
    {
      "id": "delta80Minus100",
      "op": "math.sub",
      "args": [
        "$n.householdGross80",
        "$n.householdGross100"
      ]
    },
    {
      "id": "motherEngangsMember",
      "op": "logic.eq",
      "args": [
        "$in.motherEligibleEngangsstonad",
        "1"
      ]
    },
    {
      "id": "engangsQualifies",
      "op": "logic.and",
      "args": [
        "$n.notMotherEligible",
        "$n.motherEngangsMember"
      ]
    },
    {
      "id": "engangsRawTotal",
      "op": "math.mul",
      "args": [
        "$n.engangsPerChild",
        "$n.childrenNum"
      ]
    },
    {
      "id": "engangsstonadTotal",
      "op": "logic.if",
      "args": [
        "$n.engangsQualifies",
        "$n.engangsRawTotal",
        "$n.zero"
      ]
    },
    {
      "id": "combinedStatutory100",
      "op": "math.add",
      "args": [
        "$n.householdGross100",
        "$n.engangsstonadTotal"
      ]
    },
    {
      "id": "combinedStatutory80",
      "op": "math.add",
      "args": [
        "$n.householdGross80",
        "$n.engangsstonadTotal"
      ]
    },
    {
      "id": "motherIsEmp",
      "op": "logic.eq",
      "args": [
        "$in.motherEmployment",
        "employee"
      ]
    },
    {
      "id": "fatherIsEmp",
      "op": "logic.eq",
      "args": [
        "$in.fatherEmployment",
        "employee"
      ]
    },
    {
      "id": "fatherInitDays",
      "op": "math.mul",
      "args": [
        "$in.fatherInitialWeeksInFirst12",
        "5"
      ]
    },
    {
      "id": "fFerie100Both",
      "op": "math.min",
      "args": [
        "$n.fatherInitDays",
        "15"
      ]
    },
    {
      "id": "fFerie100OnlyF",
      "op": "math.min",
      "args": [
        "$n.fatherDays100",
        "60"
      ]
    },
    {
      "id": "fFerie100Step1",
      "op": "logic.if",
      "args": [
        "$n.onlyFatherEligible",
        "$n.fFerie100OnlyF",
        "$n.zero"
      ]
    },
    {
      "id": "fFerieDays100",
      "op": "logic.if",
      "args": [
        "$n.bothEligible",
        "$n.fFerie100Both",
        "$n.fFerie100Step1"
      ]
    },
    {
      "id": "remFerie100",
      "op": "math.sub",
      "args": [
        "60",
        "$n.fFerieDays100"
      ]
    },
    {
      "id": "mFerieDays100",
      "op": "math.min",
      "args": [
        "$n.motherDays100",
        "$n.remFerie100"
      ]
    },
    {
      "id": "mFerieBase100Raw",
      "op": "math.mul",
      "args": [
        "$n.mFerieDays100",
        "$n.motherDaily100"
      ]
    },
    {
      "id": "mFerieBase100",
      "op": "logic.if",
      "args": [
        "$n.motherIsEmp",
        "$n.mFerieBase100Raw",
        "$n.zero"
      ]
    },
    {
      "id": "fFerieBase100Raw",
      "op": "math.mul",
      "args": [
        "$n.fFerieDays100",
        "$n.fatherDaily100"
      ]
    },
    {
      "id": "fFerieBase100",
      "op": "logic.if",
      "args": [
        "$n.fatherIsEmp",
        "$n.fFerieBase100Raw",
        "$n.zero"
      ]
    },
    {
      "id": "ferieBase100",
      "op": "math.add",
      "args": [
        "$n.mFerieBase100",
        "$n.fFerieBase100"
      ]
    },
    {
      "id": "navFeriepenger100",
      "op": "math.mulDivRound",
      "args": [
        "$n.ferieBase100",
        "102",
        "1000"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fFerie80Both",
      "op": "math.min",
      "args": [
        "$n.fatherInitDays",
        "30"
      ]
    },
    {
      "id": "fFerie80OnlyF",
      "op": "math.min",
      "args": [
        "$n.fatherDays80",
        "75"
      ]
    },
    {
      "id": "fFerie80Step1",
      "op": "logic.if",
      "args": [
        "$n.onlyFatherEligible",
        "$n.fFerie80OnlyF",
        "$n.zero"
      ]
    },
    {
      "id": "fFerieDays80",
      "op": "logic.if",
      "args": [
        "$n.bothEligible",
        "$n.fFerie80Both",
        "$n.fFerie80Step1"
      ]
    },
    {
      "id": "remFerie80",
      "op": "math.sub",
      "args": [
        "75",
        "$n.fFerieDays80"
      ]
    },
    {
      "id": "mFerieDays80",
      "op": "math.min",
      "args": [
        "$n.motherDays80",
        "$n.remFerie80"
      ]
    },
    {
      "id": "mFerieBase80Raw",
      "op": "math.mul",
      "args": [
        "$n.mFerieDays80",
        "$n.motherDaily80"
      ]
    },
    {
      "id": "mFerieBase80",
      "op": "logic.if",
      "args": [
        "$n.motherIsEmp",
        "$n.mFerieBase80Raw",
        "$n.zero"
      ]
    },
    {
      "id": "fFerieBase80Raw",
      "op": "math.mul",
      "args": [
        "$n.fFerieDays80",
        "$n.fatherDaily80"
      ]
    },
    {
      "id": "fFerieBase80",
      "op": "logic.if",
      "args": [
        "$n.fatherIsEmp",
        "$n.fFerieBase80Raw",
        "$n.zero"
      ]
    },
    {
      "id": "ferieBase80",
      "op": "math.add",
      "args": [
        "$n.mFerieBase80",
        "$n.fFerieBase80"
      ]
    },
    {
      "id": "navFeriepenger80",
      "op": "math.mulDivRound",
      "args": [
        "$n.ferieBase80",
        "102",
        "1000"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "mHasTopUp",
      "op": "logic.eq",
      "args": [
        "$in.motherEmployerTopUp",
        "1"
      ]
    },
    {
      "id": "mTopUpActive",
      "op": "logic.and",
      "args": [
        "$n.motherEligible",
        "$n.mHasTopUp"
      ]
    },
    {
      "id": "mUncappedDaily100",
      "op": "math.divRound",
      "args": [
        "$in.motherAnnualNok",
        "260"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "mDailyDiff100Raw",
      "op": "math.sub",
      "args": [
        "$n.mUncappedDaily100",
        "$n.motherDaily100"
      ]
    },
    {
      "id": "mDailyDiff100",
      "op": "math.max",
      "args": [
        "$n.zero",
        "$n.mDailyDiff100Raw"
      ]
    },
    {
      "id": "mTopUp100Raw",
      "op": "math.mul",
      "args": [
        "$n.mDailyDiff100",
        "$n.motherDays100"
      ]
    },
    {
      "id": "mTopUp100",
      "op": "logic.if",
      "args": [
        "$n.mTopUpActive",
        "$n.mTopUp100Raw",
        "$n.zero"
      ]
    },
    {
      "id": "mUncappedDaily80",
      "op": "math.mulDivRound",
      "args": [
        "$in.motherAnnualNok",
        "4",
        "1300"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "mDailyDiff80Raw",
      "op": "math.sub",
      "args": [
        "$n.mUncappedDaily80",
        "$n.motherDaily80"
      ]
    },
    {
      "id": "mDailyDiff80",
      "op": "math.max",
      "args": [
        "$n.zero",
        "$n.mDailyDiff80Raw"
      ]
    },
    {
      "id": "mTopUp80Raw",
      "op": "math.mul",
      "args": [
        "$n.mDailyDiff80",
        "$n.motherDays80"
      ]
    },
    {
      "id": "mTopUp80",
      "op": "logic.if",
      "args": [
        "$n.mTopUpActive",
        "$n.mTopUp80Raw",
        "$n.zero"
      ]
    },
    {
      "id": "fHasTopUp",
      "op": "logic.eq",
      "args": [
        "$in.fatherEmployerTopUp",
        "1"
      ]
    },
    {
      "id": "fTopUpActive",
      "op": "logic.and",
      "args": [
        "$n.fatherEligible",
        "$n.fHasTopUp"
      ]
    },
    {
      "id": "fUncappedDaily100",
      "op": "math.divRound",
      "args": [
        "$in.fatherAnnualNok",
        "260"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fDailyDiff100Raw",
      "op": "math.sub",
      "args": [
        "$n.fUncappedDaily100",
        "$n.fatherDaily100"
      ]
    },
    {
      "id": "fDailyDiff100",
      "op": "math.max",
      "args": [
        "$n.zero",
        "$n.fDailyDiff100Raw"
      ]
    },
    {
      "id": "fTopUp100Raw",
      "op": "math.mul",
      "args": [
        "$n.fDailyDiff100",
        "$n.fatherDays100"
      ]
    },
    {
      "id": "fTopUp100",
      "op": "logic.if",
      "args": [
        "$n.fTopUpActive",
        "$n.fTopUp100Raw",
        "$n.zero"
      ]
    },
    {
      "id": "fUncappedDaily80",
      "op": "math.mulDivRound",
      "args": [
        "$in.fatherAnnualNok",
        "4",
        "1300"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "fDailyDiff80Raw",
      "op": "math.sub",
      "args": [
        "$n.fUncappedDaily80",
        "$n.fatherDaily80"
      ]
    },
    {
      "id": "fDailyDiff80",
      "op": "math.max",
      "args": [
        "$n.zero",
        "$n.fDailyDiff80Raw"
      ]
    },
    {
      "id": "fTopUp80Raw",
      "op": "math.mul",
      "args": [
        "$n.fDailyDiff80",
        "$n.fatherDays80"
      ]
    },
    {
      "id": "fTopUp80",
      "op": "logic.if",
      "args": [
        "$n.fTopUpActive",
        "$n.fTopUp80Raw",
        "$n.zero"
      ]
    },
    {
      "id": "employerSalaryTopUp100",
      "op": "math.add",
      "args": [
        "$n.mTopUp100",
        "$n.fTopUp100"
      ]
    },
    {
      "id": "employerSalaryTopUp80",
      "op": "math.add",
      "args": [
        "$n.mTopUp80",
        "$n.fTopUp80"
      ]
    },
    {
      "id": "isFerie102",
      "op": "logic.eq",
      "args": [
        "$in.employerFeriepengerRate",
        "10.2"
      ]
    },
    {
      "id": "isFerie120",
      "op": "logic.eq",
      "args": [
        "$in.employerFeriepengerRate",
        "12.0"
      ]
    },
    {
      "id": "empFerieRateStep1",
      "op": "logic.if",
      "args": [
        "$n.isFerie102",
        {
          "int": "102"
        },
        "$n.zero"
      ]
    },
    {
      "id": "empFerieRateNum",
      "op": "logic.if",
      "args": [
        "$n.isFerie120",
        {
          "int": "120"
        },
        "$n.empFerieRateStep1"
      ]
    },
    {
      "id": "mTotalPay100",
      "op": "math.add",
      "args": [
        "$n.motherGross100",
        "$n.mTopUp100"
      ]
    },
    {
      "id": "fTotalPay100",
      "op": "math.add",
      "args": [
        "$n.fatherGross100",
        "$n.fTopUp100"
      ]
    },
    {
      "id": "mEmpFerieBase100",
      "op": "logic.if",
      "args": [
        "$n.motherIsEmp",
        "$n.mTotalPay100",
        "$n.zero"
      ]
    },
    {
      "id": "fEmpFerieBase100",
      "op": "logic.if",
      "args": [
        "$n.fatherIsEmp",
        "$n.fTotalPay100",
        "$n.zero"
      ]
    },
    {
      "id": "empFerieBase100",
      "op": "math.add",
      "args": [
        "$n.mEmpFerieBase100",
        "$n.fEmpFerieBase100"
      ]
    },
    {
      "id": "empFerieFull100",
      "op": "math.mulDivRound",
      "args": [
        "$n.empFerieBase100",
        "$n.empFerieRateNum",
        "1000"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "empFerieDiff100",
      "op": "math.sub",
      "args": [
        "$n.empFerieFull100",
        "$n.navFeriepenger100"
      ]
    },
    {
      "id": "employerFerieTopUp100",
      "op": "math.max",
      "args": [
        "$n.zero",
        "$n.empFerieDiff100"
      ]
    },
    {
      "id": "mTotalPay80",
      "op": "math.add",
      "args": [
        "$n.motherGross80",
        "$n.mTopUp80"
      ]
    },
    {
      "id": "fTotalPay80",
      "op": "math.add",
      "args": [
        "$n.fatherGross80",
        "$n.fTopUp80"
      ]
    },
    {
      "id": "mEmpFerieBase80",
      "op": "logic.if",
      "args": [
        "$n.motherIsEmp",
        "$n.mTotalPay80",
        "$n.zero"
      ]
    },
    {
      "id": "fEmpFerieBase80",
      "op": "logic.if",
      "args": [
        "$n.fatherIsEmp",
        "$n.fTotalPay80",
        "$n.zero"
      ]
    },
    {
      "id": "empFerieBase80",
      "op": "math.add",
      "args": [
        "$n.mEmpFerieBase80",
        "$n.fEmpFerieBase80"
      ]
    },
    {
      "id": "empFerieFull80",
      "op": "math.mulDivRound",
      "args": [
        "$n.empFerieBase80",
        "$n.empFerieRateNum",
        "1000"
      ],
      "rounding": "HALF_UP"
    },
    {
      "id": "empFerieDiff80",
      "op": "math.sub",
      "args": [
        "$n.empFerieFull80",
        "$n.navFeriepenger80"
      ]
    },
    {
      "id": "employerFerieTopUp80",
      "op": "math.max",
      "args": [
        "$n.zero",
        "$n.empFerieDiff80"
      ]
    },
    {
      "id": "employerPolicyTotal100",
      "op": "math.add",
      "args": [
        "$n.employerSalaryTopUp100",
        "$n.employerFerieTopUp100"
      ]
    },
    {
      "id": "employerPolicyTotal80",
      "op": "math.add",
      "args": [
        "$n.employerSalaryTopUp80",
        "$n.employerFerieTopUp80"
      ]
    }
  ],
  "outputs": [
    {
      "id": "oneGNok",
      "ref": "$n.oneGNok",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "sixGNok",
      "ref": "$n.sixGNok",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "motherEligible",
      "ref": "$n.motherEligible",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "fatherEligible",
      "ref": "$n.fatherEligible",
      "type": "boolean",
      "role": "secondary"
    },
    {
      "id": "motherDaily100",
      "ref": "$n.motherDaily100",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "motherDaily80",
      "ref": "$n.motherDaily80",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "fatherDaily100",
      "ref": "$n.fatherDaily100",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "fatherDaily80",
      "ref": "$n.fatherDaily80",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "motherDays100",
      "ref": "$n.motherDays100",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "fatherDays100",
      "ref": "$n.fatherDays100",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "totalDays100",
      "ref": "$n.totalDays100",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "motherDays80",
      "ref": "$n.motherDays80",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "fatherDays80",
      "ref": "$n.fatherDays80",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "totalDays80",
      "ref": "$n.totalDays80",
      "type": "integer",
      "role": "secondary"
    },
    {
      "id": "motherGross100",
      "ref": "$n.motherGross100",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "fatherGross100",
      "ref": "$n.fatherGross100",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "householdGross100",
      "ref": "$n.householdGross100",
      "type": "money",
      "role": "primary"
    },
    {
      "id": "motherGross80",
      "ref": "$n.motherGross80",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "fatherGross80",
      "ref": "$n.fatherGross80",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "householdGross80",
      "ref": "$n.householdGross80",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "delta80Minus100",
      "ref": "$n.delta80Minus100",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "engangsstonadTotal",
      "ref": "$n.engangsstonadTotal",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "combinedStatutory100",
      "ref": "$n.combinedStatutory100",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "combinedStatutory80",
      "ref": "$n.combinedStatutory80",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "navFeriepenger100",
      "ref": "$n.navFeriepenger100",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "navFeriepenger80",
      "ref": "$n.navFeriepenger80",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "employerSalaryTopUp100",
      "ref": "$n.employerSalaryTopUp100",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "employerSalaryTopUp80",
      "ref": "$n.employerSalaryTopUp80",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "employerFerieTopUp100",
      "ref": "$n.employerFerieTopUp100",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "employerFerieTopUp80",
      "ref": "$n.employerFerieTopUp80",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "employerPolicyTotal100",
      "ref": "$n.employerPolicyTotal100",
      "type": "money",
      "role": "secondary"
    },
    {
      "id": "employerPolicyTotal80",
      "ref": "$n.employerPolicyTotal80",
      "type": "money",
      "role": "secondary"
    }
  ],
  "layout": {
    "blocks": [
      {
        "type": "header"
      },
      {
        "type": "quickInputs"
      },
      {
        "type": "kpi",
        "refs": [
          "householdGross100",
          "householdGross80",
          "navFeriepenger100",
          "engangsstonadTotal"
        ]
      },
      {
        "type": "compare"
      },
      {
        "type": "breakdown"
      },
      {
        "type": "actions"
      },
      {
        "type": "sources"
      }
    ],
    "mobileTabs": [
      "result",
      "input",
      "detail"
    ]
  },
  "oracles": {
    "manifest": "tools/oracles/index.json",
    "required": [
      "no-01-equal-650k-2026",
      "no-02-above-6g-50-50-2026",
      "no-03-pre-may-2026-6g-cap",
      "no-04-unequal-80-wins-2026",
      "no-05-unequal-100-wins-father-shared",
      "no-06-half-g-cliff-engangs-father-only",
      "no-07-half-g-exact-68275-eligible",
      "no-08-half-g-below-68274-ineligible",
      "no-09-half-g-2025-exact-65080",
      "no-10-half-g-2025-below-65079",
      "no-11-no-engangs-membership-false",
      "no-12-neither-eligible-engangs-only",
      "no-13-neither-eligible-no-membership",
      "no-14-only-mother-eligible-full-period",
      "no-15-twins-both-eligible-2026",
      "no-16-triplets-both-eligible-2026",
      "no-17-twins-only-father-eligible",
      "no-18-triplets-only-mother-eligible",
      "no-19-twins-engangs-double",
      "no-20-self-employed-zero-feriepenger",
      "no-21-mixed-emp-mother-self-father-emp",
      "no-22-father-initial-2w-feriepenger-split",
      "no-23-father-initial-6w-feriepenger-cap",
      "no-24-employer-topup-above-6g-both",
      "no-25-employer-feriepenger-10-2-full",
      "no-26-employer-feriepenger-12-0-full",
      "no-27-rounding-half-up-boundary-260",
      "no-28-may1-2026-exact-date-uprate",
      "no-29-apr30-2026-pre-uprate",
      "no-30-worked-less-than-6-of-10-ineligible"
    ]
  },
  "acceptance": {
    "capabilities": [
      "amount",
      "boundary",
      "field"
    ],
    "print": true,
    "offline": true
  }
});
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = descriptor;
  } else {
    root.CalculatorDescriptor = descriptor;
  }
})(typeof globalThis !== 'undefined' ? globalThis : (typeof self !== 'undefined' ? self : this));
