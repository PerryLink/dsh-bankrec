# dsh-bankrec

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**Local-only bank reconciliation plugin for DeepSeek Harness: ingests CSV, CAMT.053/054/056, and MT940 statements, runs 1:1 matching (exact amount, ≤3-day date window), checks CAMT balances, and exports a 3-sheet `Bank / GL / Matches` Excel workpaper.**

![dsh-bankrec tool result card in DeepSeek Harness Web UI](docs/assets/dsh-bankrec-tool-card-2026-12-13.png)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0` (compatible with `0.4.1-alpha.1` PTC default mode) · Node `^24.22.3 || >=26.13.1` · Apache-2.0
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm total downloads: **7,239** (2026-10-31 to 2026-12-21, [official API](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-bankrec); raw npm count incl. CI/mirrors/bots)
<!-- /automd:npm-downloads -->

## Overview

`dsh-bankrec` ingests bank statements (CSV, ISO 20022 CAMT.053/054/056, SWIFT MT940) and general ledger (GL) CSVs into a local storage domain using integer cents and SHA-256 evidence hashes. It performs 1:1 matching on exact amount and ≤3-day date proximity, validates CAMT opening + entries = closing balances, and exports a 3-sheet `.xlsx` workpaper (`Bank`, `GL`, `Matches`) with zero network calls or edits to source files.

> **Status notice**: Currently `alpha` and verified on public/synthetic fixtures only; contains no customer data and makes no production or audit-opinion claims.

## Quick Start

1. Install the plugin:

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

### Try this first after install

> 帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。

*(Bundled sample: `samples/quickstart/input`)*


2. Verify registration and run the bundled quickstart fixture:

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-bankrec
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-bankrec
node samples/quickstart/run.mjs
```

3. Prompt the agent with the bundled sample:

```text
Run bank reconciliation on the bundled sample, report how many transactions matched and which items remain unmatched, and export the 3-sheet Excel workpaper.
```

![dsh-bankrec quickstart output](docs/assets/quickstart.png)

To uninstall, run `dsh plugin --profile <profile> remove dsh-bankrec`.

## Core Capabilities

- **Multi-format statement ingestion**: Ingests CSV, CAMT.053, CAMT.054, and MT940 statements into integer cents with SHA-256 hashes.
- **1:1 exact matching & open items**: `bankrec_match` pairs bank and GL rows by identical `amount_cents` within ±3 days and surfaces unmatched items on both sides.
- **CAMT balance check, IBAN & CAMT.056 inspection**: Verifies `opening + entries = closing`, validates IBANs per ISO 13616 (mod-97), and lists CAMT.056 cancellation requests read-only.
- **3-sheet Excel workpaper**: `bankrec_export` writes `$DSH_HOME/storages/dsh-bankrec/exports/<account>-<period>.xlsx` with `Bank`, `GL`, and `Matches` tabs.

## How It Works

![dsh-bankrec architecture diagram](docs/assets/dsh-bankrec-flow-v5-light.svg)

Bank rows (CSV / CAMT.053/054 / MT940) and GL CSV rows are ingested into local `transactions` tables. The match step consumes 1:1 pairs with identical amounts and ≤3-day date difference into `matches`, leaving exceptions as unmatched items before optional read-only CAMT balance verification and 3-sheet `.xlsx` export.

## Commands, Tools & UI

| Tool | Risk | Purpose |
|---|---|---|
| `bankrec_ingest` | R1 local write | Ingests bank or GL CSV rows (`date,amount[,reference]`) |
| `bankrec_ingest_camt` | R1 local write | Ingests CAMT.053 XML statement entries |
| `bankrec_ingest_camt054` | R1 local write | Ingests CAMT.054 debit/credit notifications |
| `bankrec_ingest_mt940` | R1 local write | Ingests SWIFT MT940 statement entries |
| `bankrec_match` | R1 local write | Performs 1:1 matching (exact amount, ≤3 days) and returns unmatched rows |
| `bankrec_reconcile_camt` | R0 read-only | Checks CAMT opening + entries = closing balance |
| `bankrec_export` | R1 local write | Exports 3-sheet `.xlsx` workpaper (`Bank` / `GL` / `Matches`) |
| `bankrec_iban_check` | R0 read-only | Validates IBANs per ISO 13616 (mod-97) |
| `bankrec_camt056_list` | R0 read-only | Lists CAMT.056 cancellation requests without executing cancellations |

## Configuration

No Schemastery config keys are required. See [docs/configuration.md](docs/configuration.md) for `DSH_BANKREC_HOME` and input format details.

```yaml
- insert:
    - id: dsh-bankrec
      name: dsh-bankrec
```

## Security Boundaries, Permissions & Known Limitations

- **Strictly offline**: Zero HTTP, DNS, or WebSocket calls; never connects to banks, ERPs, or cloud services, and never modifies source files.
- **Storage boundary**: Writes only to `$DSH_HOME/storages/dsh-bankrec` (overridable via `DSH_BANKREC_HOME`).
- **Scope**: Local workpaper preparation only; does not post adjusting entries or replace human audit sign-off.

## Compatibility

- **DeepSeek Harness**: `>=0.4.0-rc.1 <0.5.0-0` (compatible with `0.4.1-alpha.1` PTC default mode)
- **Node.js**: `^24.22.3 || >=26.13.1`
- **Runtime dependencies**: `fast-xml-parser`, `fflate`, `zod`

## Extensions & Advanced Usage

Set `DSH_BANKREC_HOME` to isolate test storage directories, and run `node scripts/acceptance.mjs` to execute all 11 public/synthetic acceptance checks against CAMT.053/054/056, MT940, and quickstart fixtures.

## FAQ

- **Why did two entries with the same amount not match?**
  Matching requires identical `amount_cents` and a date difference of ≤3 days; a 1-cent difference or >3-day gap routes entries to unmatched items for review.
- **Does `bankrec_camt056_list` execute payment cancellations?**
  No. It is an R0 read-only tool that only parses and lists cancellation requests.
- **What is required when reconciling a multi-account CAMT file?**
  Pass `account_id` explicitly to `bankrec_reconcile_camt` to disambiguate accounts.

## Ecosystem & Interoperability

Part of the PerryLink local finance plugin family alongside `dsh-ap-three-way`, `dsh-ar-aging`, `dsh-ar-collection`, and `dsh-finclose-workbench`. See the full 99-plugin catalog in [docs/family.md](docs/family.md).

## Development & License

- Local verification: `pnpm run check` (runs `lint`, `typecheck`, `test`, and `gate:sku06`)
- License: Apache-2.0 (see [LICENSE](LICENSE))

<!-- automd:footer -->
© PerryLink · Apache-2.0 · [GitHub](https://github.com/PerryLink/dsh-bankrec)
<!-- /automd:footer -->
