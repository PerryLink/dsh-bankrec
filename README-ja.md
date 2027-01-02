# dsh-bankrec

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**DeepSeek Harness 向けの完全ローカル銀行明細照合プラグイン：CSV、CAMT.053/054/056、MT940 を取り込み、金額完全一致・日付差 ≤3 日で 1:1 消込を行い、CAMT 残高整合を検証して `Bank / GL / Matches` の 3 シート Excel 調書を出力します。**

![dsh-bankrec ツール結果カード](docs/assets/dsh-bankrec-tool-card-2026-12-13.png)

## 概要

`dsh-bankrec` は銀行明細（CSV、ISO 20022 CAMT.053/054/056、SWIFT MT940）と総勘定元帳 CSV をローカル領域へ取り込み、整数セント管理と SHA-256 証跡ハッシュで「金額完全一致＋日付差 ≤3 日」の 1:1 照合を実行します。双方の未達項目を抽出し、CAMT の期首＋明細＝期末残高を検証し、`Bank`・`GL`・`Matches` の 3 シート `.xlsx` 調書を出力します。外部通信や元ファイルの改変は一切行いません。

> **ステータス注記**：現在は公開合成サンプルで検証された `alpha` 段階であり、実顧客データは含みません。

## クイックスタート

1. プラグインをインストールします：

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

2. 登録確認と同梱クイックスタートの実行：

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-bankrec
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-bankrec

node samples/quickstart/run.mjs
```

3. チャットで同梱サンプルを実行します：

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

![dsh-bankrec クイックスタート出力](docs/assets/quickstart.png)

アンインストールは `dsh plugin --profile <profile> remove dsh-bankrec` を実行してください。

## 主な機能

- **複数フォーマット取り込み**：CSV、CAMT.053、CAMT.054、MT940 を整数セントと SHA-256 ハッシュ付きで取り込みます。
- **1:1 厳密照合と未達抽出**：`bankrec_match` が同一金額かつ ±3 日以内のペアを 1:1 で消し込み、双方の未達行を返します。
- **CAMT 残高検証・IBAN 検証・CAMT.056 参照**：`opening + entries = closing` の検証、ISO 13616（mod-97）による IBAN 検証、CAMT.056 取消要求の読取専用一覧を提供します。
- **3 シート Excel 調書**：`bankrec_export` が `$DSH_HOME/storages/dsh-bankrec/exports/<account>-<period>.xlsx` を出力します。

## 動作の仕組み

![dsh-bankrec ワークフロー図](docs/assets/dsh-bankrec-flow-v5-light.svg)

銀行明細（CSV / CAMT.053/054 / MT940）と総勘定元帳 CSV をローカル `transactions` テーブルへ取り込み、金額一致かつ日付差 ≤3 日のペアを `matches` テーブルへ 1:1 登録します。不一致や期限超過の行は未達項目として残し、CAMT 残高検証や 3 シート `.xlsx` 出力を行います。

## コマンド・ツール・UI

| ツール名 | リスク | 用途 |
| --- | --- | --- |
| `bankrec_ingest` | R1 ローカル書込 | 銀行／元帳 CSV（`date,amount[,reference]`）を取り込む |
| `bankrec_ingest_camt` | R1 ローカル書込 | CAMT.053 XML 明細を取り込む |
| `bankrec_ingest_camt054` | R1 ローカル書込 | CAMT.054 入出金通知を取り込む |
| `bankrec_ingest_mt940` | R1 ローカル書込 | SWIFT MT940 テキスト明細を取り込む |
| `bankrec_match` | R1 ローカル書込 | 金額一致＋日付差 ≤3 日で 1:1 照合し未達行を返す |
| `bankrec_reconcile_camt` | R0 読取専用 | CAMT 期首＋明細＝期末残高を検証する |
| `bankrec_export` | R1 ローカル書込 | `Bank` / `GL` / `Matches` の 3 シート `.xlsx` 調書を出力する |
| `bankrec_iban_check` | R0 読取専用 | ISO 13616（mod-97）で IBAN を検証する |
| `bankrec_camt056_list` | R0 読取専用 | CAMT.056 取消要求を読取専用で一覧表示する |

## 設定

Schemastery 設定キーは不要です。`DSH_BANKREC_HOME` と入力仕様の詳細は [docs/configuration.md](docs/configuration.md) を参照してください。

```yaml
- insert:
    - id: dsh-bankrec
      name: dsh-bankrec
```

## セキュリティ境界・権限・既知の制限

- **完全オフライン**：HTTP / DNS / WebSocket 通信はゼロ。銀行・ERP・クラウドに接続せず、元ファイルも変更しません。
- **保存領域境界**：書き込み先は `$DSH_HOME/storages/dsh-bankrec`（`DSH_BANKREC_HOME` で上書き可能）に限定されます。
- **適用範囲**：ローカル照合調書の作成支援のみを行い、自動仕訳計上や監査結論の代替は行いません。

## 互換性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（`0.4.1-alpha.1` PTC デフォルトモード対応）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **ランタイム依存**：`fast-xml-parser`、`fflate`、`zod`

## 拡張と応用

テスト環境では `DSH_BANKREC_HOME` で保存先を分離し、`node scripts/acceptance.mjs` で公開 MIT CAMT.053/054/056・MT940・quickstart の全 11 件の受入検証を実行できます。

## FAQ

- **金額が同じなのに一致しないのはなぜですか？**
  `bankrec_match` は金額完全一致かつ日付差 ≤3 日を厳格に要求します。1 セント差または 4 日以上の差は未達行に分類されます。
- **`bankrec_camt056_list` は実際に銀行取引の取消を実行しますか？**
  いいえ。R0 読取専用ツールであり、電文内の取消要求を一覧表示するだけです。
- **複数口座を含む CAMT ファイルの残高検証で必要なことは？**
  `bankrec_reconcile_camt` 呼び出し時に `account_id` を明示指定してください。

## エコシステムと相互運用

PerryLink のローカル財務照合シリーズの一部であり、`dsh-ap-three-way`、`dsh-ar-aging`、`dsh-ar-collection`、`dsh-finclose-workbench` と連携できます。全一覧は [docs/family.md](docs/family.md) を参照してください。

## 開発とライセンス

- ローカル検証：`pnpm run check`（`lint`、`typecheck`、`test`、`check:readmes`、`gate:sku06`）
- ライセンス：Apache-2.0（[LICENSE](LICENSE)）
