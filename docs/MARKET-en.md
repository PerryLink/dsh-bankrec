# Bank Statement Reconciliation — `dsh-bankrec`

> Local-only bank statement reconciliation plugin for DeepSeek Harness (DSH): ingests CSV, ISO 20022 CAMT.053/054/056, and SWIFT MT940 statements, runs 1:1 matching (exact amount, ≤3-day date window), checks CAMT balances, and exports a 3-sheet `Bank / GL / Matches` Excel workpaper.

## Key Highlights

- **Multi-Format Statement Ingestion**: Supports bank/GL CSV, CAMT.053, CAMT.054, and MT940 using integer cents and SHA-256 evidence hashes.
- **1:1 Exact Matching & Open Items**: `bankrec_match` pairs bank and GL rows with identical `amount_cents` within ±3 days and surfaces unmatched items on both sides.
- **CAMT Balance Check, IBAN & CAMT.056 Inspection**: `bankrec_reconcile_camt` verifies `opening + entries = closing`, `bankrec_iban_check` validates IBANs per ISO 13616 (mod-97), and `bankrec_camt056_list` lists cancellation requests read-only.
- **3-Sheet Excel Workpaper**: `bankrec_export` writes `$DSH_HOME/storages/dsh-bankrec/exports/<account>-<period>.xlsx` with `Bank`, `GL`, and `Matches` sheets.

## Try This First After Install

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

Bundled synthetic sample: `samples/quickstart/input` (also runnable via `node samples/quickstart/run.mjs`).

## Registered Tools (9 Tools)

| Tool | Risk Level | Purpose |
| --- | --- | --- |
| `bankrec_ingest` | R1 local write | Ingest bank/GL CSV rows (`date,amount[,reference]`) |
| `bankrec_ingest_camt` | R1 local write | Ingest CAMT.053 XML statement entries |
| `bankrec_ingest_camt054` | R1 local write | Ingest CAMT.054 debit/credit notifications |
| `bankrec_ingest_mt940` | R1 local write | Ingest SWIFT MT940 statement entries |
| `bankrec_match` | R1 local write | Run 1:1 matching (exact amount, ≤3 days) and list unmatched items |
| `bankrec_reconcile_camt` | R0 read-only | Verify CAMT opening + entries = closing balance |
| `bankrec_export` | R1 local write | Export 3-sheet `.xlsx` workpaper (`Bank` / `GL` / `Matches`) |
| `bankrec_iban_check` | R0 read-only | Validate IBANs per ISO 13616 (mod-97) |
| `bankrec_camt056_list` | R0 read-only | List CAMT.056 cancellation requests without executing cancellations |

## Security Boundaries & Permissions

- **Strictly Offline (Plugin Local-Only)**: Zero HTTP, DNS, or WebSocket calls; never connects to banks, ERPs, or cloud services, and never modifies source files.
- **Host Data Boundary**: Tool outputs enter the host LLM context (`Egress: Unknown (Host-Managed)`).
- **Storage Boundary**: Writes only to `$DSH_HOME/storages/dsh-bankrec` (overridable via `DSH_BANKREC_HOME`).

## Compatibility

- DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0` (compatible with `0.4.1-alpha.1` PTC default mode)
- Node.js `^24.22.3 || >=26.13.1` · Apache-2.0
