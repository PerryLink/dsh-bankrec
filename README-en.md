<div align="center">

<img src="https://raw.githubusercontent.com/PerryLink/dsh-bankrec/main/docs/assets/dsh-bankrec-tool-card-2026-12-13.png" width="100%" alt="dsh-bankrec real tool-result card: the bankrec_match call expanded in the DeepSeek Harness Web UI, showing its input arguments and the tool's real 1:1 match result (matched 5; the same turn also runs ingest with bank 6 / GL 6, exports the 3-sheet workpaper and passes the CAMT.053 balance check with a 0-cent difference)">

<sub>Real screenshot (2026-12-13, DSH <code>dsh-v0.3.0-rc.1</code>): the Web UI rendering of the <code>bankrec_match</code> tool result — the same turn runs four real calls in order: ingest (bank 6 rows / GL 6 rows), match (matched 5, unmatched bank 1 / GL 1), export (Bank / GL / Matches workpaper) and the CAMT.053 balance check (passed, 0-cent difference); the expanded card shows the match input <code>ACC-SYN-001</code> / <code>2026-03</code> and output <code>matched 5</code>. The session is a fixture built from the real tool outputs and loaded by the host, not a mockup.</sub>

# dsh-bankrec

Current version `0.2.11`.

**Reconcile bank statements against the GL row by row — unmatched rows plus a 3-sheet workpaper, entirely on your own machine.**

A bank-reconciliation plugin for DeepSeek Harness: ingest CSV, CAMT.053/054/056 and MT940, match 1:1, verify CAMT balances, and export a `Bank` / `GL` / `Matches` xlsx.

Last verified on DeepSeek Harness `dsh-v0.3.0-rc.4` (2026-12-18).

[Install](#three-step-setup) · [Configuration](#configuration) · [FAQ](#faq) · [简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.1--rc.3%20%3C0.4.0%20%7C%7C%20%3E%3D0.2.3--0%20%3C0.3.0--0-4B67B4?style=flat-square&labelColor=2B3245)](#compatibility)
[![npm](https://img.shields.io/npm/v/dsh-bankrec?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-bankrec)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-bankrec/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-bankrec/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D24.9.0%20%3C25-339933?style=flat-square&labelColor=2B3245)](#compatibility)

[![Stars](https://img.shields.io/github/stars/PerryLink/dsh-bankrec?style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-bankrec/stargazers)
[![npm downloads](https://img.shields.io/npm/dm/dsh-bankrec?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-bankrec)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-bankrec?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-bankrec?ref=badge)
[![DSH Market](https://img.shields.io/badge/DSH_Market-listed-4B67B4?style=flat-square&labelColor=2B3245)](https://dsh.market/)
[![Gitee](https://img.shields.io/badge/Gitee-mirror-C71D23?style=flat-square&labelColor=2B3245&logo=gitee)](https://gitee.com/perrylink/dsh-bankrec)

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

</div>

<sub>Community plugin, not affiliated with DeepSeek. Canonical repository: <https://github.com/PerryLink/dsh-bankrec> (Gitee is a mirror).</sub>

> **Status: alpha / public-synthetic / partial / not counted / not GA.** No customer evidence, customer data, or production-readiness claim.

## What it is

`dsh-bankrec` ingests bank statements (CSV, CAMT.053/054/056, MT940) and GL CSV into a local storage domain, matches rows 1:1 by exact amount and date within ±3 days, verifies CAMT opening + entries = closing, and exports a 3-sheet xlsx workpaper (`Bank` / `GL` / `Matches`). Everything runs on your machine: no network, no model calls, no uploads — and original files are never modified. All nine tools are namespaced `bankrec_*`; file-writing operations are labeled R1 (local write), read-only ones R0.

- **Good fit**: tens to hundreds of bank-statement and GL CSV rows, or CAMT.053 / CAMT.054 / CAMT.056 and MT940 statements — when you need a 3-sheet workpaper a colleague can review.
- **Not a fit**: automatic posting adjustments or write-backs to a bank or ERP; this package only checks locally and never makes the approval decision for you.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-bankrec/main/docs/assets/dsh-bankrec-flow-v5-dark.svg">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-bankrec/main/docs/assets/dsh-bankrec-flow-v5-light.svg" width="100%" alt="dsh-bankrec structure: the BANK side (CSV / CAMT.053/054 / MT940) and the GL side (CSV) ingest into the local transactions table; the MATCH GATE consumes pairs 1:1 by exact amount_cents and a date delta within three days, writing five matches; accepted pairs become the Bank / GL / Matches xlsx workpaper; two boundary rails follow: unmatched rows (TRANSFER-01 / TRANSFER-02, five days apart) and the read-only CAMT balance identity (1000.00 + 820.00 = 1820.00, diff 0.00)">
</picture>

## Three-step setup

1. **Install** (pick one channel):

   ```sh
   # npm channel (recommended; published releases)
   dsh plugin --profile <profile> add dsh-bankrec
   # git channel (latest main; equivalent to git+https://github.com/PerryLink/dsh-bankrec.git)
   dsh plugin --profile <profile> add github:PerryLink/dsh-bankrec
   # tarball channel: pnpm pack in this repo, then
   dsh plugin --profile <profile> add ./dsh-bankrec-<version>.tgz
   ```

2. **Minimal config**: there are no config keys — `cordis.patch.yml` only `insert`s one row, and the defaults are all you need; the only tunable is the `DSH_BANKREC_HOME` environment variable (see "Configuration").

3. **Verify it works**:

   ```sh
   dsh --profile <profile> --dump-config | grep dsh-bankrec
   node samples/quickstart/run.mjs
   ```

   The quickstart runs ingest → match → export on the bundled synthetic sample and compares against the golden `samples/quickstart/expected/result.json`.

**Uninstall**: `dsh plugin --profile <profile> remove dsh-bankrec` (or remove the row from the profile patch).

<details>
<summary>Install from the DSH Desktop market</summary>

Every PerryLink plugin is listed in the built-in DSH Desktop market: **Market → Sources → Add source → paste** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ select**. Installation still requires the market's npm identity check and your confirmation.

</details>

## Core capabilities

- **Multi-format ingest** — bank/GL CSV, CAMT.053, CAMT.054, MT940; IBAN validated per ISO 13616. Ingest returns sha256 evidence hashes; amounts are kept as integer cents.
- **1:1 matching** — `bankrec_match` consumes pairs by exact amount and date within ±3 days, stores the matches, and returns both unmatched sides.
- **CAMT balance check** — `bankrec_reconcile_camt` verifies opening + entries = closing; `account_id` is required when the statement is ambiguous.
- **3-sheet workpaper** — `bankrec_export` writes an xlsx with `Bank` / `GL` / `Matches` sheets under `exports/`.
- **Read-only cancellations** — `bankrec_camt056_list` lists CAMT.056 cancellation requests; nothing is ever cancelled.
- **Fully local** — no HTTP / DNS / WebSocket calls in the source; it connects to no bank, ERP, or cloud service.

### Tool surface

Tool names are the stable API (kept in English to match the runtime output).

| Tool | Purpose | Risk |
|---|---|---|
| `bankrec_ingest` | Ingest bank/GL CSV rows (`date,amount[,reference]`, per account+period); integer cents, evidence hashes | R1 local write |
| `bankrec_ingest_camt` | Ingest CAMT.053 XML statement entries (DBIT/CRDT supported) | R1 local write |
| `bankrec_ingest_camt054` | Ingest CAMT.054 debit/credit notifications (BkToCstmrDbtCdtNtfctn) as bank rows | R1 local write |
| `bankrec_ingest_mt940` | Ingest MT940 statement entries | R1 local write |
| `bankrec_match` | 1:1 match bank rows to GL rows by exact amount and date within ±3 days; stores matches, returns unmatched | R1 local write |
| `bankrec_reconcile_camt` | Check CAMT opening + entries = closing; requires `account_id` when ambiguous | R0 |
| `bankrec_export` | Export a 3-sheet xlsx: Bank / GL / Matches | R1 local write |
| `bankrec_iban_check` | Validate an IBAN per ISO 13616 (charset, length, country BBAN length, mod-97) | R0 |
| `bankrec_camt056_list` | List CAMT.056 cancellation requests (original tx id, end-to-end id, reason code, account); read-only, nothing is cancelled | R0 |

### Input & output

Input:

- Bank-statement CSV and GL CSV: UTF-8, header row with at least `date,amount`, optional `reference`; dates `YYYY-MM-DD`; amounts with at most two decimals, outflows negative.
- CAMT.053 / CAMT.054 / CAMT.056 XML (ISO 20022), or MT940 text (with `:25:` and `:61:`).
- IBAN strings (ISO 13616) for validation.
- No hard size limit on the tools; keep each file ≤5 MB. The bundled sample lives in `samples/quickstart/input/` (synthetic, well under 500 KB).

Output:

- Terminal summary: how many matched, and how many bank/GL rows stayed unmatched.
- 3-sheet workpaper: `$DSH_HOME/storages/dsh-bankrec/exports/<account>-<period>.xlsx` with sheets `Bank` / `GL` / `Matches`.
- Original files are never modified.

### Examples

Copy this prompt verbatim (the demo prompt from `package.json`):

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

Or run it yourself (the screenshot is an illustrative mockup rendered from this command's output, not a real screenshot):

```sh
node samples/quickstart/run.mjs
```

![Real dsh-bankrec quickstart output](https://raw.githubusercontent.com/PerryLink/dsh-bankrec/main/docs/assets/quickstart.png)

*Synthetic sample → golden `samples/quickstart/expected/result.json`; command and hashes in `screenshots.json`.*

![Real dsh-bankrec quickstart output](https://raw.githubusercontent.com/PerryLink/dsh-bankrec/main/docs/assets/dsh-bankrec-demo.gif)

*Illustrative mockup: animated frames rendered from the real command output in this repository (not a screenshot).*

Fixture-backed example: input [`fixtures/public/mit-camt/example-camt053-a.xml`](https://github.com/PerryLink/dsh-bankrec/blob/main/fixtures/public/mit-camt/example-camt053-a.xml) (public MIT sample); command `pnpm test`.

Acceptance: `node scripts/acceptance.mjs`, details in `ACCEPTANCE.csv` (all 11 rows pass; SKU rows are `counted=false`, PS1-QS01 is the bundled-sample replay `counted=true`):

```csv
req_id,metric,threshold,actual,pass,source,counted
SKU-06-A01,流水解析（30）,30/30,30,true,public/synthetic,false
SKU-06-A02,1:1 匹配,30/30,30,true,public/synthetic,false
SKU-06-A03,未达行,0,0,true,public/synthetic,false
SKU-06-A04,底稿 sheet,3,3,true,public/synthetic,false
SKU-06-A05,CAMT.053 公开样本行,11,11,true,public/synthetic,false
SKU-06-A06,CAMT 余额恒等式,1/1,1,true,public/synthetic,false
SKU-06-A07,MT940 公开样本行,5,5,true,public/synthetic,false
SKU-06-A08,IBAN ISO 13616 mod-97,1/1,1,true,public/synthetic,false
SKU-06-A09,CAMT.054 通知行,2,2,true,public/synthetic,false
SKU-06-A10,CAMT.056 取消请求,1,1,true,public/synthetic,false
PS1-QS01,quickstart 样例与金标一致,1/1,1,true,synthetic/quickstart,true
```

*These are fixture/sample-backed acceptance rows, not customer runs; the full columns (incl. `script` and `evidence_sha256`) are in [`ACCEPTANCE.csv`](ACCEPTANCE.csv).*

## Configuration

This plugin has no Schemastery config keys: `cordis.patch.yml` only `insert`s one row (`id: dsh-bankrec`), and the defaults are all you need.

| Key | Default | Meaning |
|---|---|---|
| `DSH_BANKREC_HOME` (environment variable) | `$DSH_HOME/storages/dsh-bankrec` | Root directory for the reconciliation index (transactions / matches tables) and `exports/*.xlsx`; falls back to `storages/dsh-bankrec` under the host process cwd when `DSH_HOME` is unset |

## FAQ

<details>
<summary>Install fails — what now?</summary>

Check that DSH is `>=0.2.1-rc.3 <0.4.0 || >=0.2.3-0 <0.3.0-0` and Node `>=24.9.0 <25`, then retry with a fresh `DSH_HOME`; the full steps are in [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md).

</details>

<details>
<summary>The amounts are identical — why didn't they match?</summary>

Matching consumes pairs 1:1 by "exactly equal amount + dates within ±3 days"; one cent off or more than 3 days apart lands in the unmatched rows — review them by the unmatched references in the summary.

</details>

<details>
<summary>Can it process my real bank statements?</summary>

It runs locally, but the package is alpha and validated on public/synthetic data only — it is not an audit conclusion; redact real data first and keep a human reviewer in the loop.

</details>

<details>
<summary>Where does the data live? Is anything uploaded?</summary>

Only `$DSH_HOME/storages/dsh-bankrec` (or the directory `DSH_BANKREC_HOME` points to) is written: the reconciliation index and the exported xlsx. No network, no uploads; original files are never modified.

</details>

## Security boundaries

- **Read scope**: only the bank/GL CSV, CAMT XML, MT940 text, and IBAN values passed in through the session; no other directories are read.
- **Write scope**: only the `dsh-bankrec` storage domain (reconciliation index) and `exports/*.xlsx`; export paths go through a `safe-path` check against directory escape; original files are never modified.
- **No network**: the source contains no HTTP / DNS / WebSocket calls; it connects to no bank, ERP, or cloud service, and uploads nothing.
- **Evidence hashes**: both ingest and export return sha256 values for the review trail.
- **Risk labels**: file-writing tools are labeled R1 (local write), read-only tools R0; see the per-tool table under "Core capabilities".

## Known limitations

- **Public/synthetic validation only**: alpha / partial / not counted / not GA; no customer data or customer evidence, and no production-readiness claim.
- **Rigid matching rule**: amounts must match exactly (integer cents) and dates be within ±3 days; one cent or one day too many lands in the unmatched rows and needs human review.
- **Input format constraints**: CSV is UTF-8 with a header row of at least `date,amount` (optional `reference`); dates are `YYYY-MM-DD`; amounts carry at most two decimals, outflows negative. The tools set no hard size limit; keep each file ≤5 MB.
- **No auto-adjustment**: local checking only — nothing is written back to a bank or ERP, and no approval decision is made for you; CAMT.056 cancellation requests are listed, never executed.
- **Exact boundaries**: the per-tool boundaries are the tool table above and `ACCEPTANCE.csv`.

## Compatibility

| Surface | Status |
|---|---|
| Harness | `dsh >=0.2.1-rc.3 <0.4.0 \|\| >=0.2.3-0 <0.3.0-0` |
| Node | `>=24.9.0 <25` |
| Platforms | Anywhere DSH runs; local files only |
| Data | No network, no model call, no upload |

## Ecosystem & quality

- [Gitee mirror](https://gitee.com/perrylink/dsh-bankrec) (sync mirror; GitHub is canonical)
- [dshfind plugin page](https://dshfind.com/plugins/PerryLink/dsh-bankrec) (installs and ranking)
- [DSH Market](https://dsh.market/) (listed)
- **1024 store channel**: `npm i -g dsh1024` once, then `dsh1024 plugin --profile <profile> add dsh-bankrec` (counts toward the [deepseek1024.com](https://deepseek1024.com) install ranking)
- Docs: [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md) · [`PRIVACY.md`](PRIVACY.md) · [`SECURITY.md`](SECURITY.md) · [Domain index](https://perrylink.github.io/dsh-plugins/) · [Checker family](https://perrylink.github.io/zh/checkers/) · [Scenario article](https://perrylink.github.io/dsh-plugins/articles/finops-suite.html)
- Sibling packages: [dsh-einvoice](https://github.com/PerryLink/dsh-einvoice) · [dsh-ap-three-way](https://github.com/PerryLink/dsh-ap-three-way) · [dsh-travel-recon](https://github.com/PerryLink/dsh-travel-recon) · [dsh-finops-suite](https://github.com/PerryLink/dsh-finops-suite)

Related checkers (each is a separate package with its own rule pack and version; install only the ones you need):

| Package | Why it is relevant |
|---|---|
| [`dsh-excel-reconcile`](https://github.com/PerryLink/dsh-excel-reconcile) | Generic two-table reconciliation by key and tolerance. |
| [`dsh-invoice-ledger`](https://github.com/PerryLink/dsh-invoice-ledger) | Invoice-side duplicate, arithmetic and party checks when bank lines carry invoice references. |

## Development

```sh
pnpm install --frozen-lockfile
pnpm build && pnpm lint && pnpm typecheck && pnpm test   # tsc build + node --test test/*.test.mjs
node scripts/acceptance.mjs                              # acceptance (11 rows), details in ACCEPTANCE.csv
pnpm run pack:check                                      # published-content dry-run check
node samples/quickstart/run.mjs                          # replay the bundled synthetic sample
```

The README hero is now a **real tool-result-card screenshot**, `docs/assets/dsh-bankrec-tool-card-2026-12-13.png`: the tool's genuine output on the shipped `samples/quickstart` sample was turned by `make-session.mjs` into a host-validated v4 session fixture, rendered by the DSH v0.3.0-rc.1 Web UI in an isolated `DSH_HOME`, and captured with Playwright (2026-12-13; capture pipeline: [`00-live/fleet-2026-12-13/assets/toolview-capture/README.md`](https://github.com/PerryLink/deepseek-community-hub/blob/main/00-live/fleet-2026-12-13/assets/toolview-capture/README.md)). The generated older hero, flow and demo images stay in `docs/assets/` for external links.

TypeScript sources live in `src/` (`src/core/` for parsing and matching, `src/plugin/` for the host face); build output lands in `lib/`; fixtures in `fixtures/`; the bundled sample in `samples/quickstart/`. The hero and the structure diagram are generated programmatically by [`scripts/gen-readme-assets.py`](scripts/gen-readme-assets.py) (Python/Pillow plus hand-written SVG; writes `docs/assets/dsh-bankrec-hero-{zh,en}-{light,dark}.webp` and `docs/assets/dsh-bankrec-flow-v5-{light,dark}.svg`) and are safe to re-run.

Topics: `deepseek-harness`, `dsh`, `dsh-plugin`, `bank-rec`, `reconciliation`, `finance`, `perrylink`, `camt`, `mt940`

## Family & thanks

This project is part of the DeepSeek Harness plugin family from [PerryLink](https://github.com/PerryLink) (all Apache-2.0). If it is useful, **a star helps the next person find it** — nothing is gated behind it.

- [@PerryLink](https://github.com/PerryLink) — creator and maintainer: the CSV / CAMT.053/054/056 / MT940 parsers, the 1:1 matching engine, the CAMT balance check, IBAN validation, the 3-sheet workpaper export, and the five-language docs.

<details>
<summary>Expand all plugins</summary>

| Plugin | Status |
|---|---|
| **[dsh-aqua-input-check](https://github.com/PerryLink/dsh-aqua-input-check)** |  |
| **[dsh-archive-check](https://github.com/PerryLink/dsh-archive-check)** |  |
| **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** |  |
| **[dsh-autotier](https://github.com/PerryLink/dsh-autotier)** | 🧊 FROZEN — see the repo README |
| **[dsh-background-agents](https://github.com/PerryLink/dsh-background-agents)** | 🚫 RETIRED — see the repo README |
| **[dsh-bid-ca-precheck](https://github.com/PerryLink/dsh-bid-ca-precheck)** |  |
| **[dsh-bid-qual-check](https://github.com/PerryLink/dsh-bid-qual-check)** |  |
| **[dsh-budget](https://github.com/PerryLink/dsh-budget)** | 🧊 FROZEN — see the repo README |
| **[dsh-cert-mcp](https://github.com/PerryLink/dsh-cert-mcp)** | 🧊 FROZEN — see the repo README |
| **[dsh-check-pack](https://github.com/PerryLink/dsh-check-pack)** |  |
| **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** |  |
| **[dsh-claude-move](https://github.com/PerryLink/dsh-claude-move)** | 🧊 FROZEN — see the repo README |
| **[dsh-click](https://github.com/PerryLink/dsh-click)** |  |
| **[dsh-clinic](https://github.com/PerryLink/dsh-clinic)** |  |
| **[dsh-codemod](https://github.com/PerryLink/dsh-codemod)** |  |
| **[dsh-community-bench](https://github.com/PerryLink/dsh-community-bench)** | 🧊 FROZEN — see the repo README |
| **[dsh-composer-history](https://github.com/PerryLink/dsh-composer-history)** |  |
| **[dsh-contract-stance](https://github.com/PerryLink/dsh-contract-stance)** |  |
| **[dsh-customs-doc-check](https://github.com/PerryLink/dsh-customs-doc-check)** |  |
| **[dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)** | 🧊 FROZEN — see the repo README |
| **[dsh-defend](https://github.com/PerryLink/dsh-defend)** | 🧊 FROZEN — see the repo README |
| **[dsh-demurrage-ledger](https://github.com/PerryLink/dsh-demurrage-ledger)** |  |
| **[dsh-dida](https://github.com/PerryLink/dsh-dida)** |  |
| **[dsh-doublecheck](https://github.com/PerryLink/dsh-doublecheck)** |  |
| **[dsh-draw](https://github.com/PerryLink/dsh-draw)** | 🧊 FROZEN — see the repo README |
| **[dsh-drill-script-check](https://github.com/PerryLink/dsh-drill-script-check)** |  |
| **[dsh-eia-guide-check](https://github.com/PerryLink/dsh-eia-guide-check)** |  |
| **[dsh-emergency-plan](https://github.com/PerryLink/dsh-emergency-plan)** |  |
| **[dsh-essay-rubric-check](https://github.com/PerryLink/dsh-essay-rubric-check)** |  |
| **[dsh-evidence-check](https://github.com/PerryLink/dsh-evidence-check)** |  |
| **[dsh-export-ctl-check](https://github.com/PerryLink/dsh-export-ctl-check)** |  |
| **[dsh-fast](https://github.com/PerryLink/dsh-fast)** |  |
| **[dsh-fmea-table-check](https://github.com/PerryLink/dsh-fmea-table-check)** |  |
| **[dsh-forecast-penalty](https://github.com/PerryLink/dsh-forecast-penalty)** |  |
| **[dsh-fund-research](https://github.com/PerryLink/dsh-fund-research)** |  |
| **[dsh-github-bot](https://github.com/PerryLink/dsh-github-bot)** |  |
| **[dsh-gongwen-flow-check](https://github.com/PerryLink/dsh-gongwen-flow-check)** |  |
| **[dsh-gongwen-word-check](https://github.com/PerryLink/dsh-gongwen-word-check)** |  |
| **[dsh-guard-plan-qc](https://github.com/PerryLink/dsh-guard-plan-qc)** |  |
| **[dsh-hazchem-check](https://github.com/PerryLink/dsh-hazchem-check)** |  |
| **[dsh-hazplan-check](https://github.com/PerryLink/dsh-hazplan-check)** |  |
| **[dsh-hidden-risk-map](https://github.com/PerryLink/dsh-hidden-risk-map)** |  |
| **[dsh-hs-classify](https://github.com/PerryLink/dsh-hs-classify)** |  |
| **[dsh-icd-rule-check](https://github.com/PerryLink/dsh-icd-rule-check)** |  |
| **[dsh-industry-research](https://github.com/PerryLink/dsh-industry-research)** |  |
| **[dsh-lawcite-adapter](https://github.com/PerryLink/dsh-lawcite-adapter)** |  |
| **[dsh-laya](https://github.com/PerryLink/dsh-laya)** |  |
| **[dsh-lc-doc-check](https://github.com/PerryLink/dsh-lc-doc-check)** |  |
| **[dsh-learning-gap-check](https://github.com/PerryLink/dsh-learning-gap-check)** |  |
| **[dsh-library](https://github.com/PerryLink/dsh-library)** |  |
| **[dsh-local-ai](https://github.com/PerryLink/dsh-local-ai)** |  |
| **[dsh-lsp-actions](https://github.com/PerryLink/dsh-lsp-actions)** |  |
| **[dsh-mask](https://github.com/PerryLink/dsh-mask)** |  |
| **[dsh-mcp-panel](https://github.com/PerryLink/dsh-mcp-panel)** |  |
| **[dsh-medrec-qc](https://github.com/PerryLink/dsh-medrec-qc)** |  |
| **[dsh-memento](https://github.com/PerryLink/dsh-memento)** | 🧊 FROZEN — see the repo README |
| **[dsh-nsfc-form-check](https://github.com/PerryLink/dsh-nsfc-form-check)** |  |
| **[dsh-nurse-record-check](https://github.com/PerryLink/dsh-nurse-record-check)** |  |
| **[dsh-observe](https://github.com/PerryLink/dsh-observe)** |  |
| **[dsh-origin-rvc-check](https://github.com/PerryLink/dsh-origin-rvc-check)** |  |
| **[dsh-ota-review-check](https://github.com/PerryLink/dsh-ota-review-check)** |  |
| **[dsh-output-styles](https://github.com/PerryLink/dsh-output-styles)** |  |
| **[dsh-paper-doc-adapter](https://github.com/PerryLink/dsh-paper-doc-adapter)** |  |
| **[dsh-param-repair](https://github.com/PerryLink/dsh-param-repair)** |  |
| **[dsh-permission-rules](https://github.com/PerryLink/dsh-permission-rules)** |  |
| **[dsh-permit-report-check](https://github.com/PerryLink/dsh-permit-report-check)** |  |
| **[dsh-phocinae](https://github.com/PerryLink/dsh-phocinae)** |  |
| **[dsh-phone-inbox](https://github.com/PerryLink/dsh-phone-inbox)** |  |
| **[dsh-pipeline-check](https://github.com/PerryLink/dsh-pipeline-check)** |  |
| **[dsh-pleading-draft](https://github.com/PerryLink/dsh-pleading-draft)** |  |
| **[dsh-policy-brief-draft](https://github.com/PerryLink/dsh-policy-brief-draft)** |  |
| **[dsh-power-loss-split](https://github.com/PerryLink/dsh-power-loss-split)** |  |
| **[dsh-power-ticket-check](https://github.com/PerryLink/dsh-power-ticket-check)** |  |
| **[dsh-ppap-check](https://github.com/PerryLink/dsh-ppap-check)** |  |
| **[dsh-primer](https://github.com/PerryLink/dsh-primer)** |  |
| **[dsh-protest-deadline](https://github.com/PerryLink/dsh-protest-deadline)** |  |
| **[dsh-railway-window](https://github.com/PerryLink/dsh-railway-window)** |  |
| **[dsh-reach](https://github.com/PerryLink/dsh-reach)** | 🧊 FROZEN — see the repo README |
| **[dsh-repair-order-qc](https://github.com/PerryLink/dsh-repair-order-qc)** |  |
| **[dsh-research-report](https://github.com/PerryLink/dsh-research-report)** |  |
| **[dsh-review-reply-check](https://github.com/PerryLink/dsh-review-reply-check)** |  |
| **[dsh-rulefile-check](https://github.com/PerryLink/dsh-rulefile-check)** |  |
| **[dsh-safety-brief-check](https://github.com/PerryLink/dsh-safety-brief-check)** |  |
| **[dsh-scaffold](https://github.com/PerryLink/dsh-scaffold)** |  |
| **[dsh-score](https://github.com/PerryLink/dsh-score)** | 🧊 FROZEN — see the repo README |
| **[dsh-security-pack](https://github.com/PerryLink/dsh-security-pack)** |  |
| **[dsh-session-pin](https://github.com/PerryLink/dsh-session-pin)** | 🚫 RETIRED — see the repo README |
| **[dsh-session-sync](https://github.com/PerryLink/dsh-session-sync)** |  |
| **[dsh-site-log-check](https://github.com/PerryLink/dsh-site-log-check)** |  |
| **[dsh-soe-decision-check](https://github.com/PerryLink/dsh-soe-decision-check)** |  |
| **[dsh-soilwater-check](https://github.com/PerryLink/dsh-soilwater-check)** |  |
| **[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check)** |  |
| **[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)** |  |
| **[dsh-talk](https://github.com/PerryLink/dsh-talk)** |  |
| **[dsh-team-rooms](https://github.com/PerryLink/dsh-team-rooms)** | 🚫 RETIRED — see the repo README |
| **[dsh-tender-extract](https://github.com/PerryLink/dsh-tender-extract)** |  |
| **[dsh-tender-matrix](https://github.com/PerryLink/dsh-tender-matrix)** |  |
| **[dsh-test-drive](https://github.com/PerryLink/dsh-test-drive)** |  |
| **[dsh-warranty-calc](https://github.com/PerryLink/dsh-warranty-calc)** |  |

</details>

## License

[LICENSE](LICENSE) (Apache License 2.0) © 2026 dsh-bankrec contributors; see also `NOTICE` and `THIRD-PARTY-NOTICES`.

<p align="center"><sub>Apache-2.0 · Community plugin, not affiliated with DeepSeek.</sub></p>
