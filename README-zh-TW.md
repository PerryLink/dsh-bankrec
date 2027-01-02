# dsh-bankrec

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**面向 DeepSeek Harness 的純本地銀行流水對帳外掛：支援 CSV、CAMT.053/054/056 與 MT940 入庫，按金額完全相同與日期差 ≤3 天逐筆 1:1 勾對，核對 CAMT 餘額並匯出 `Bank / GL / Matches` 三表 Excel 底稿。**

![dsh-bankrec 工具結果卡片](docs/assets/dsh-bankrec-tool-card-2026-12-13.png)

## 簡介

`dsh-bankrec` 將銀行對帳單（CSV、ISO 20022 CAMT.053/054/056、SWIFT MT940）與總帳 CSV 匯入本地儲存域，以整數分記帳並附 SHA-256 證據雜湊，按「金額完全相同 + 日期相差 ≤3 天」逐筆 1:1 勾對，輸出雙方未達列，核對 CAMT 期初 + 明細 = 期末餘額恆等式，並匯出含 `Bank`、`GL`、`Matches` 三張工作表的 `.xlsx` 工作底稿。全程不聯網、不呼叫模型、不改寫原始檔案。

> **狀態聲明**：目前版本處於 `alpha` / 公開合成樣本驗證階段，不含真實客戶資料，也不作生產可用或稽核結論聲明。

## 快速上手

1. 安裝外掛：

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

2. 驗證掛載並執行內建樣例核對金標：

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-bankrec
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-bankrec

node samples/quickstart/run.mjs
```

> **Windows CSV 編碼提示**：從 Excel 或 WPS 匯出銀行/總帳 CSV 時，請選擇 **CSV UTF-8（逗號分隔）** 以防中文摘要亂碼。

3. 在對話中發送樣例指令：

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

![dsh-bankrec 快速上手輸出](docs/assets/quickstart.png)

卸載請執行 `dsh plugin --profile <profile> remove dsh-bankrec`。

## 核心能力

- **多格式對帳單入庫**：支援銀行/總帳 CSV、CAMT.053、CAMT.054 與 MT940 入庫，金額統一轉為整數分並記錄證據雜湊。
- **1:1 精確勾對與未達識別**：`bankrec_match` 按「金額完全相同 + 日期相差 ≤3 天」逐筆消費匹配，回傳銀行側與總帳側未達列。
- **CAMT 餘額恆等核對與 IBAN 校驗**：`bankrec_reconcile_camt` 驗證期初 + 明細 = 期末；`bankrec_iban_check` 按 ISO 13616（含 mod-97）校驗 IBAN；`bankrec_camt056_list` 唯讀列出取消請求。
- **三表 Excel 工作底稿**：`bankrec_export` 輸出 `$DSH_HOME/storages/dsh-bankrec/exports/<帳戶>-<期間>.xlsx`（含 `Bank`、`GL`、`Matches` 三表）。

## 工作原理

![dsh-bankrec 處理流程圖](docs/assets/dsh-bankrec-flow-v5-light.svg)

銀行側（CSV / CAMT.053/054 / MT940）與總帳側（CSV）記錄分別入庫到本地 `transactions` 表；匹配階段按 `amount_cents` 完全相等且 `|日期差| <= 3 天` 逐筆 1:1 勾對並寫入 `matches` 表，超期或差額列保留為未達項；隨後可唯讀執行 CAMT 餘額核對，或匯出三表 `.xlsx` 底稿。

## 命令、工具與介面

| 工具名 | 風險等級 | 用途 |
| --- | --- | --- |
| `bankrec_ingest` | R1 本地寫 | 匯入銀行/總帳 CSV（`date,amount[,reference]`） |
| `bankrec_ingest_camt` | R1 本地寫 | 匯入 CAMT.053 XML 對帳單條目 |
| `bankrec_ingest_camt054` | R1 本地寫 | 匯入 CAMT.054 借貸通知條目 |
| `bankrec_ingest_mt940` | R1 本地寫 | 匯入 MT940 文字對帳單條目 |
| `bankrec_match` | R1 本地寫 | 按金額一致 + 日期差 ≤3 天執行 1:1 匹配並回傳未達列 |
| `bankrec_reconcile_camt` | R0 唯讀 | 核對 CAMT 期初 + 明細 = 期末餘額 |
| `bankrec_export` | R1 本地寫 | 匯出 `Bank` / `GL` / `Matches` 三表 `.xlsx` 底稿 |
| `bankrec_iban_check` | R0 唯讀 | 按 ISO 13616 校驗 IBAN |
| `bankrec_camt056_list` | R0 唯讀 | 唯讀列出 CAMT.056 取消請求（絕不執行取消） |

## 設定

外掛無 Schemastery 設定鍵，掛載即可使用。環境變數 `DSH_BANKREC_HOME` 與輸入格式詳解見 [docs/configuration.md](docs/configuration.md)。

```yaml
- insert:
    - id: dsh-bankrec
      name: dsh-bankrec
```

## 安全邊界、權限與已知限制

- **純本地零外聯**：原始碼無 HTTP / DNS / WebSocket 呼叫，不連接銀行、ERP 或雲端服務，不改寫原始檔案。
- **讀寫邊界**：所有索引與匯出底稿僅寫入 `$DSH_HOME/storages/dsh-bankrec`（可透過 `DSH_BANKREC_HOME` 覆蓋）。
- **業務邊界**：僅用於本地輔助對帳與底稿輸出，不自動調帳、不回寫 ERP，也不替代稽核結論。

## 相容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已適配 `0.4.1-alpha.1` PTC 預設模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **執行期依賴**：`fast-xml-parser`、`fflate`、`zod`

## 擴充與進階

可在測試環境設定 `DSH_BANKREC_HOME` 隔離儲存目錄，並執行 `node scripts/acceptance.mjs` 對公開 MIT CAMT.053/054/056、MT940 與 quickstart 樣例執行全部 11 項驗收檢查。

## FAQ

- **金額相同為什麼沒有匹配上？**
  `bankrec_match` 嚴格要求金額完全相等且日期相差 ≤3 天；相差 1 分或超過 3 天的記錄均歸入未達列供人工覆核。
- **`bankrec_camt056_list` 會發起或執行銀行交易取消嗎？**
  不會。該工具為 R0 唯讀工具，僅解析並列出報文中的取消請求明細。
- **多帳戶 CAMT 檔案核對餘額時需要注意什麼？**
  當檔案中包含多個帳戶時，呼叫 `bankrec_reconcile_camt` 須顯式傳入 `account_id` 以消除歧義。

## 生態與互操作

屬於 PerryLink 本地財務核對系列，可與 `dsh-ap-three-way`、`dsh-ar-aging`、`dsh-ar-collection` 及 `dsh-finclose-workbench` 協同使用。完整外掛清單見 [docs/family.md](docs/family.md)。

## 開發與授權條款

- 本地驗證：`pnpm run check`（依序執行 `lint`、`typecheck`、`test`、`check:readmes` 與 `gate:sku06`）
- 授權條款：Apache-2.0（見 [LICENSE](LICENSE)）
