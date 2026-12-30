# KNOWLEDGE — `no-foreldrepenger`

## 🎯 願景、憲法與真人原話
- M05 L2 挪威法定育嬰津貼（Foreldrepenger）100% vs 80% 並排試算器：對齊 `calculator-kit v1.1.0` 零 P0／零 P1 防線，確保所有法定數字完全出自一次官方法源（Lovdata / NAV / Regjeringen），並提供 `nb-NO`（主語）與 `en`（副語）無寫入本地儲存之即時切換。

## 💡 給人看的技術真相與決策依據
- **2026 年 5 月 1 日 G 值調升**：`1G` 由 `NOK 130,160`（`6G = 780,960`）上調至 `NOK 136,549`（`6G = 819,294`），`0.5G` 門檻為 `68,274.50`（整數天花板 `NOK 68,275`）。v1.0 為「固定 G 期別對照試算器」，若雙親請假起始日跨 5 月 1 日，實務上各自依其 `skjæringstidspunkt` 適用對應 G 值。
- **2024 年 7 月 1 日 80% 延長修法**：單胞胎 80% 由 59 週延長為 `61 週 + 1 日`（`306` 工作日），雙胞胎多 `21 週 + 1 日`（`106` 日），三胞胎以上多 `57 週 + 3 日`（`288` 日，取代修法前 `56` 週）。同薪家庭 80% 與 100% 總毛額幾乎相等，但不同薪家庭在母親全拿 `fellesperiode` 且 `fatherDaily100 > 1.2 × motherDaily100` 時，80% 反而領得比 100% 更多。
- **Engangsstønad 獨立會員門檻**：母親未達 `0.5G` 時並非自動領取 `NOK 92,648`，須同時具備預產期前至少 12 個月 Folketrygden 會員資格（`motherEligibleEngangsstonad`）。

## ⭐ 核心決策與踩坑解法
- **雙重跨欄位防線**：`fatherInitialWeeksInFirst12 > 0` 僅限雙親皆具資格時有效，於 `descriptor.json`（透過 `guardFatherInitialWeeks` 除零節點 + `requires`）與 `calc.js` 同步攔截，絕不靜默夾值。
- **跨分頁與毀損復原防線**：採用 `crypto.randomUUID()` 的 `OPTIN_GEN_KEY` + `createGatedAdapter(ctrlGen)` + `corruptSeenGen` 世代閘門，確保舊分頁無法覆寫或刪除新分頁資料，且一般 `#resetBtn` 絕不清除 `storageCorruptError`。

## 📥 近期收件區
- `2026-12-30`：完成 R0（Codex R0 5 P1 + 4 P2 全數修正通過）與 `v001` 首版建置。
