<div align="center">

<img src="https://raw.githubusercontent.com/PerryLink/dsh-bankrec/main/docs/assets/dsh-bankrec-tool-card-2026-12-13.png" width="100%" alt="dsh-bankrec 真实工具结果卡片：DeepSeek Harness Web UI 中 bankrec_match 工具调用展开后的输入参数与工具真实返回的 1:1 勾对结果（matched 5；同一轮还有 ingest bank 6 / GL 6、三表底稿导出与 CAMT.053 余额核对通过、差额 0 分）">

<sub>真实截图（2026-12-13，DSH <code>dsh-v0.3.0-rc.1</code>）：Web UI 对 <code>bankrec_match</code> 工具结果的真实渲染——同一轮里四个真实调用依次是 ingest（bank 6 行 / GL 6 行）、match（matched 5，未达 bank 1 / GL 1）、export（Bank / GL / Matches 三张表）与 CAMT.053 余额核对（通过，差额 0 分）；展开的卡片显示 match 的输入 <code>ACC-SYN-001</code> / <code>2026-03</code> 与输出 <code>matched 5</code>。会话由真实工具输出构造成 fixture，再交给宿主读取与渲染，非示意图。</sub>

# dsh-bankrec

当前版本 `0.2.12`。

**把银行流水和总账按金额与日期逐笔勾对，输出未达行与三表底稿——全程本地，不联网。**

面向 DeepSeek Harness 的银行对账插件：CSV、CAMT.053/054/056、MT940 入库，1:1 匹配与 CAMT 余额核对，导出 Bank / GL / Matches 三张表的 xlsx 底稿。

最近一次核验：DeepSeek Harness `dsh-v0.3.0-rc.4`（2026-12-18）。

[安装](#三步上手) · [配置](#配置) · [FAQ](#faq) · [简体中文](README.md) · [English](README-en.md) · [Español](README-es.md) · [Português](README-pt.md) · [हिन्दी](README-hi.md)

[![License](https://img.shields.io/badge/license-Apache--2.0-3366CC?style=flat-square&labelColor=2B3245)](LICENSE)
[![DSH](https://img.shields.io/badge/DSH-%3E%3D0.2.1--rc.3%20%3C0.4.0%20%7C%7C%20%3E%3D0.2.3--0%20%3C0.3.0--0-4B67B4?style=flat-square&labelColor=2B3245)](#兼容性)
[![npm](https://img.shields.io/npm/v/dsh-bankrec?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-bankrec)
[![CI](https://img.shields.io/github/actions/workflow/status/PerryLink/dsh-bankrec/ci.yml?branch=main&label=CI&style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-bankrec/actions/workflows/ci.yml)
[![Node](https://img.shields.io/badge/node-%3E%3D24.9.0%20%3C25-339933?style=flat-square&labelColor=2B3245)](#兼容性)

[![Stars](https://img.shields.io/github/stars/PerryLink/dsh-bankrec?style=flat-square&labelColor=2B3245)](https://github.com/PerryLink/dsh-bankrec/stargazers)
[![npm downloads](https://img.shields.io/npm/dm/dsh-bankrec?style=flat-square&labelColor=2B3245&color=CB3837)](https://www.npmjs.com/package/dsh-bankrec)
[![dshfind](https://dshfind.com/api/badge/PerryLink/dsh-bankrec?metric=downloads)](https://dshfind.com/plugins/PerryLink/dsh-bankrec?ref=badge)
[![DSH Market](https://img.shields.io/badge/DSH_Market-listed-4B67B4?style=flat-square&labelColor=2B3245)](https://dsh.market/)
[![Gitee](https://img.shields.io/badge/Gitee-mirror-C71D23?style=flat-square&labelColor=2B3245&logo=gitee)](https://gitee.com/perrylink/dsh-bankrec)

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

</div>

<sub>社区插件，与 DeepSeek 官方无关。唯一仓库：<https://github.com/PerryLink/dsh-bankrec>（Gitee 为镜像）。</sub>

> **状态：alpha / 公开合成 / partial / not counted / 非 GA。** 不含客户证据、客户数据，也不作生产可用声明。

## 它是什么

把银行流水（CSV、CAMT.053/054/056、MT940）和总账 CSV 入库到本地存储域，按「金额完全相同 + 日期相差 ≤3 天」逐笔 1:1 勾对，核对 CAMT 期初 + 明细 = 期末，最后导出 Bank / GL / Matches 三张表的 xlsx 底稿。全部计算在本机完成：不联网、不调用模型、不上传，原始文件不会被修改。九个工具全部带 `bankrec_*` 命名空间；写文件的操作标 R1（本地写），只读操作标 R0。

- **适合**：几十到几百笔的银行流水与总账 CSV，或 CAMT.053 / CAMT.054 / CAMT.056、MT940 对账单；需要一份能交给同事复核的三表底稿。
- **不适合**：需要自动调账、回写银行或 ERP 的场景；本包只做本地核对，不替你做审批结论。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/PerryLink/dsh-bankrec/main/docs/assets/dsh-bankrec-flow-v5-dark.svg">
  <img src="https://raw.githubusercontent.com/PerryLink/dsh-bankrec/main/docs/assets/dsh-bankrec-flow-v5-light.svg" width="100%" alt="dsh-bankrec 结构：BANK 侧（CSV / CAMT.053/054 / MT940）与 GL 侧（CSV）分别入库到本地 transactions 表；MATCH GATE 按 amount_cents 完全相同、|日期差| ≤3 天逐笔 1:1 消费，5 对命中并写入 matches；右侧导出 Bank / GL / Matches 三表 xlsx；底部两条边界：未达行（TRANSFER-01 / TRANSFER-02，5 天 > 3 天）与 CAMT 余额恒等（1000.00 + 820.00 = 1820.00，diff 0.00，只读）">
</picture>

## 三步上手

1. **安装**（三选一）：

   ```sh
   # npm 通道（推荐，已发布版本）
   dsh plugin --profile <profile> add dsh-bankrec
   # git 通道（最新 main；等价于 git+https://github.com/PerryLink/dsh-bankrec.git）
   dsh plugin --profile <profile> add github:PerryLink/dsh-bankrec
   # tarball 通道：本仓库 pnpm pack 后
   dsh plugin --profile <profile> add ./dsh-bankrec-<version>.tgz
   ```

2. **最小配置**：没有配置键——`cordis.patch.yml` 只 `insert` 一行，默认即可用；唯一可调的是环境变量 `DSH_BANKREC_HOME`（见「配置」）。

3. **验证已生效**：

   ```sh
   dsh --profile <profile> --dump-config | grep dsh-bankrec
   node samples/quickstart/run.mjs
   ```

   quickstart 用随包合成样例跑通「入库 → 匹配 → 导出」，并与金标 `samples/quickstart/expected/result.json` 对照。

**卸载**：`dsh plugin --profile <profile> remove dsh-bankrec`（或从 profile patch 删掉该行）。

<details>
<summary>从 DSH Desktop 市场安装</summary>

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

</details>

## 核心能力

- **多格式入库** —— 银行/总账 CSV、CAMT.053、CAMT.054、MT940；IBAN 按 ISO 13616 校验。入库返回 sha256 证据哈希，金额按整数分记账。
- **1:1 匹配** —— `bankrec_match` 按「金额完全相同 + 日期相差 ≤3 天」逐笔消费，写入匹配并返回两侧未达行。
- **CAMT 余额核对** —— `bankrec_reconcile_camt` 验证期初 + 明细 = 期末；多账户时必须给 `account_id`。
- **三表底稿** —— `bankrec_export` 把 `Bank` / `GL` / `Matches` 三张表导出为 xlsx，落在 `exports/`。
- **只读取消请求** —— `bankrec_camt056_list` 列出 CAMT.056 取消请求，绝不执行取消。
- **纯本地** —— 源码无 HTTP / DNS / WebSocket 调用；不连银行、ERP 或云服务。

### 工具面

工具名是稳定 API（与运行时输出一致，保持英文）；说明已本地化。

| 工具 | 用途 | 风险 |
|---|---|---|
| `bankrec_ingest` | 导入银行/总账 CSV 行（`date,amount[,reference]`，按账户+期间）；整数分，附证据哈希 | R1 local write |
| `bankrec_ingest_camt` | 导入 CAMT.053 XML 对账单条目（支持 DBIT/CRDT） | R1 local write |
| `bankrec_ingest_camt054` | 导入 CAMT.054 借贷通知（BkToCstmrDbtCdtNtfctn）为银行行 | R1 local write |
| `bankrec_ingest_mt940` | 导入 MT940 对账单条目 | R1 local write |
| `bankrec_match` | 银行行与 GL 行按金额完全相同 + 日期相差 ≤3 天做 1:1 匹配；写入匹配并返回未达行 | R1 local write |
| `bankrec_reconcile_camt` | 核对 CAMT 期初 + 明细 = 期末；有歧义时要求 `account_id` | R0 |
| `bankrec_export` | 导出三表 xlsx：Bank / GL / Matches | R1 local write |
| `bankrec_iban_check` | 校验 IBAN（ISO 13616：字符集、长度、国家 BBAN 长度、mod-97） | R0 |
| `bankrec_camt056_list` | 列出 CAMT.056 取消请求（原交易号、端到端号、原因码、账户）；只读，不执行取消 | R0 |

### 输入与输出

输入：

- 银行流水 CSV、总账 CSV：UTF-8，第一行表头至少 `date,amount`，可选 `reference`；日期 `YYYY-MM-DD`，金额最多两位小数，支出用负数。
- CAMT.053 / CAMT.054 / CAMT.056 XML（ISO 20022），或 MT940 文本（含 `:25:` 与 `:61:`）。
- IBAN 字符串（ISO 13616），用于校验。
- 工具不设硬性大小上限；建议单个文件 ≤5 MB。自带样例在 `samples/quickstart/input/`（合成数据，远小于 500 KB）。

输出：

- 终端摘要：对上几笔、银行未达几笔、总账未达几笔。
- 三表底稿：`$DSH_HOME/storages/dsh-bankrec/exports/<账户>-<期间>.xlsx`，工作表 `Bank` / `GL` / `Matches`。
- 原文件不会被修改。

### 示例

直接复制这句话（`package.json` 里的演示提示词）：

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

也可以自己跑（真实运行，截图即来自这条命令）：

```sh
node samples/quickstart/run.mjs
```

![dsh-bankrec quickstart 真实运行输出](https://raw.githubusercontent.com/PerryLink/dsh-bankrec/main/docs/assets/quickstart.png)

*合成样例 → 金标 `samples/quickstart/expected/result.json`；命令与哈希见 `screenshots.json`。*

![dsh-bankrec quickstart 真实运行输出](https://raw.githubusercontent.com/PerryLink/dsh-bankrec/main/docs/assets/dsh-bankrec-demo.gif)

*示意动图（Illustrative mockup）：由本仓库真实命令输出渲染的示意帧，不是真实截图。*

fixture 示例：输入 [`fixtures/public/mit-camt/example-camt053-a.xml`](https://github.com/PerryLink/dsh-bankrec/blob/main/fixtures/public/mit-camt/example-camt053-a.xml)（公开 MIT 样本）；命令 `pnpm test`。

验收：`node scripts/acceptance.mjs`，明细见 `ACCEPTANCE.csv`（11 行全部通过；SKU 行 `counted=false`，PS1-QS01 为随包样例本地复现 `counted=true`）：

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

*以上为 fixture/样例支撑的验收行，非客户运行；完整列（含 `script` 与 `evidence_sha256`）见 [`ACCEPTANCE.csv`](ACCEPTANCE.csv)。*

## 配置

本插件没有 Schemastery 配置键：`cordis.patch.yml` 只 `insert` 一行（`id: dsh-bankrec`），默认即可用。

| 键 | 默认值 | 含义 |
|---|---|---|
| `DSH_BANKREC_HOME`（环境变量） | `$DSH_HOME/storages/dsh-bankrec` | 对账索引（transactions / matches 表）与 `exports/*.xlsx` 的存放根目录；未设 `DSH_HOME` 时退回宿主进程 cwd 下的 `storages/dsh-bankrec` |

## FAQ

<details>
<summary>装不上怎么办？</summary>

确认 DSH `>=0.2.1-rc.3 <0.4.0 || >=0.2.3-0 <0.3.0-0`、Node `>=24.9.0 <25`，并用全新的 `DSH_HOME` 重试；完整步骤见 [`TROUBLESHOOTING.md`](TROUBLESHOOTING.md)。

</details>

<details>
<summary>金额明明一样，为什么没匹配上？</summary>

匹配按「金额完全相同 + 日期相差 ≤3 天」逐笔 1:1 消费；差 1 分或日期超过 3 天都会进入未达行，请按摘要里的未达 reference 人工复核。

</details>

<details>
<summary>能处理我的真实银行流水吗？</summary>

可以本地运行，但本包是 alpha、只用公开/合成数据验证，不构成审计结论；使用真实数据前请脱敏，并保留复核人。

</details>

<details>
<summary>数据存在哪？会不会上传？</summary>

只写 `$DSH_HOME/storages/dsh-bankrec`（或 `DSH_BANKREC_HOME` 指向的目录）：对账索引与导出的 xlsx。不联网、不上传，原文件不被修改。

</details>

## 安全边界

- **读取范围**：仅会话传入的银行流水/总账 CSV、CAMT XML、MT940 文本与 IBAN；不读其他目录。
- **写入范围**：仅 `dsh-bankrec` 存储域（对账索引）与 `exports/*.xlsx`；导出路径经 `safe-path` 校验防目录逃逸；原文件不被修改。
- **无网络**：源码中没有 HTTP / DNS / WebSocket 调用；不连接银行、ERP 或云服务，不上传数据。
- **证据哈希**：入库与导出都返回 sha256，便于复核留痕。
- **风险分级**：写文件的工具标 R1（本地写），只读工具标 R0；逐工具见「核心能力」工具表。

## 已知限制

- **仅公开/合成验证**：alpha / partial / not counted / 非 GA；无客户数据或客户证据，不作生产可用声明。
- **匹配规则刚性**：金额必须完全相同（整数分）且日期相差 ≤3 天；差 1 分或超期都会进入未达行，需要人工复核。
- **输入格式约束**：CSV 为 UTF-8、首行表头至少 `date,amount`（可选 `reference`）；日期 `YYYY-MM-DD`；金额最多两位小数、支出用负数。工具不设硬性大小上限，建议单文件 ≤5 MB。
- **不做自动调账**：只做本地核对，不回写银行或 ERP，不替你做审批结论；CAMT.056 只列出取消请求，不执行取消。
- **精确边界**：每个工具的逐项边界以「核心能力」工具表与 `ACCEPTANCE.csv` 为准。

## 兼容性

| 维度 | 状态 |
|---|---|
| Harness | `dsh >=0.2.1-rc.3 <0.4.0 \|\| >=0.2.3-0 <0.3.0-0` |
| Node | `>=24.9.0 <25` |
| 平台 | 任何 DSH 可运行处；仅本地文件 |
| 数据 | 不联网、不调用模型、不上传 |

## 生态与质量

- [Gitee 镜像](https://gitee.com/perrylink/dsh-bankrec)（同步镜像，以 GitHub 为准）
- [dshfind 插件页](https://dshfind.com/plugins/PerryLink/dsh-bankrec)（安装量与排名）
- [DSH Market](https://dsh.market/)（已上架）
- **1024 商店渠道**：先 `npm i -g dsh1024`，再 `dsh1024 plugin --profile <profile> add dsh-bankrec`（计入 [deepseek1024.com](https://deepseek1024.com) 安装排行）
- 文档：[`TROUBLESHOOTING.md`](TROUBLESHOOTING.md)（故障排查）· [`PRIVACY.md`](PRIVACY.md) · [`SECURITY.md`](SECURITY.md) · [领域索引](https://perrylink.github.io/dsh-plugins/) · [Checker 家族](https://perrylink.github.io/zh/checkers/) · [场景文章](https://perrylink.github.io/dsh-plugins/articles/finops-suite.html)
- 兄弟包：[dsh-einvoice](https://github.com/PerryLink/dsh-einvoice) · [dsh-ap-three-way](https://github.com/PerryLink/dsh-ap-three-way) · [dsh-travel-recon](https://github.com/PerryLink/dsh-travel-recon) · [dsh-finops-suite](https://github.com/PerryLink/dsh-finops-suite)

相关核查器（各自是独立包，带独立规则包与版本；只装你需要的）：

| 包 | 为什么相关 |
|---|---|
| [`dsh-excel-reconcile`](https://github.com/PerryLink/dsh-excel-reconcile) | 通用两表对账：按键与容差。 |
| [`dsh-invoice-ledger`](https://github.com/PerryLink/dsh-invoice-ledger) | 银行行带发票号时，做发票侧的重复、算术与当事方检查。 |

## 开发

```sh
pnpm install --frozen-lockfile
pnpm build && pnpm lint && pnpm typecheck && pnpm test   # tsc 构建 + node --test test/*.test.mjs
node scripts/acceptance.mjs                              # 验收（11 行），明细见 ACCEPTANCE.csv
pnpm run pack:check                                      # 发布内容 dry-run 校验
node samples/quickstart/run.mjs                          # 合成样例本地复现
```

README 的 hero 已换成**真实工具结果截图** `docs/assets/dsh-bankrec-tool-card-2026-12-13.png`：工具在 `samples/quickstart` 自带样例上的真实输出经 `make-session.mjs` 构造成宿主校验通过的 v4 会话 fixture，再由隔离 `DSH_HOME` 中的 DSH v0.3.0-rc.1 Web UI 渲染并用 Playwright 截图（2026-12-13；采集管线见 [`00-live/fleet-2026-12-13/assets/toolview-capture/README.md`](https://github.com/PerryLink/deepseek-community-hub/blob/main/00-live/fleet-2026-12-13/assets/toolview-capture/README.md)）。程序生成的旧 hero、流程图与演示图保留在 `docs/assets/` 供外链使用。

TypeScript 源码在 `src/`（`src/core/` 解析与匹配、`src/plugin/` 宿主面），构建产物在 `lib/`；fixture 在 `fixtures/`，随包样例在 `samples/quickstart/`。开头 hero 与结构图由 [`scripts/gen-readme-assets.py`](scripts/gen-readme-assets.py) 程序化生成（Python/Pillow + 手写 SVG，输出 `docs/assets/dsh-bankrec-hero-{zh,en}-{light,dark}.webp` 与 `docs/assets/dsh-bankrec-flow-v5-{light,dark}.svg`），可重复执行。

Topics：`deepseek-harness`, `dsh`, `dsh-plugin`, `bank-rec`, `reconciliation`, `finance`, `perrylink`, `camt`, `mt940`

## 家族与致谢

本项目是 [PerryLink](https://github.com/PerryLink) 维护的 DeepSeek Harness 插件家族成员（全部 Apache-2.0）。如果这个插件帮到了你，**给个 star**——它不解锁任何功能，但会让下一个人更容易找到它。

- [@PerryLink](https://github.com/PerryLink) —— 创建者与维护者：CSV / CAMT.053/054/056 / MT940 解析、1:1 匹配引擎、CAMT 余额核对、IBAN 校验、三表底稿导出与五语文档。

<details>
<summary>展开全部插件</summary>

| 插件 | 状态 |
|---|---|
| **[dsh-aqua-input-check](https://github.com/PerryLink/dsh-aqua-input-check)** |  |
| **[dsh-archive-check](https://github.com/PerryLink/dsh-archive-check)** |  |
| **[dsh-auto-review](https://github.com/PerryLink/dsh-auto-review)** |  |
| **[dsh-autotier](https://github.com/PerryLink/dsh-autotier)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-background-agents](https://github.com/PerryLink/dsh-background-agents)** | 🚫 已退役 — 见仓库 README |
| **[dsh-bid-ca-precheck](https://github.com/PerryLink/dsh-bid-ca-precheck)** |  |
| **[dsh-bid-qual-check](https://github.com/PerryLink/dsh-bid-qual-check)** |  |
| **[dsh-budget](https://github.com/PerryLink/dsh-budget)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-cert-mcp](https://github.com/PerryLink/dsh-cert-mcp)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-check-pack](https://github.com/PerryLink/dsh-check-pack)** |  |
| **[dsh-checkpoint-rewind](https://github.com/PerryLink/dsh-checkpoint-rewind)** |  |
| **[dsh-claude-move](https://github.com/PerryLink/dsh-claude-move)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-click](https://github.com/PerryLink/dsh-click)** |  |
| **[dsh-clinic](https://github.com/PerryLink/dsh-clinic)** |  |
| **[dsh-codemod](https://github.com/PerryLink/dsh-codemod)** |  |
| **[dsh-community-bench](https://github.com/PerryLink/dsh-community-bench)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-composer-history](https://github.com/PerryLink/dsh-composer-history)** |  |
| **[dsh-contract-stance](https://github.com/PerryLink/dsh-contract-stance)** |  |
| **[dsh-customs-doc-check](https://github.com/PerryLink/dsh-customs-doc-check)** |  |
| **[dsh-data-quality](https://github.com/PerryLink/dsh-data-quality)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-defend](https://github.com/PerryLink/dsh-defend)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-demurrage-ledger](https://github.com/PerryLink/dsh-demurrage-ledger)** |  |
| **[dsh-dida](https://github.com/PerryLink/dsh-dida)** |  |
| **[dsh-doublecheck](https://github.com/PerryLink/dsh-doublecheck)** |  |
| **[dsh-draw](https://github.com/PerryLink/dsh-draw)** | 🧊 已冻结 — 见仓库 README |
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
| **[dsh-memento](https://github.com/PerryLink/dsh-memento)** | 🧊 已冻结 — 见仓库 README |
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
| **[dsh-reach](https://github.com/PerryLink/dsh-reach)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-repair-order-qc](https://github.com/PerryLink/dsh-repair-order-qc)** |  |
| **[dsh-research-report](https://github.com/PerryLink/dsh-research-report)** |  |
| **[dsh-review-reply-check](https://github.com/PerryLink/dsh-review-reply-check)** |  |
| **[dsh-rulefile-check](https://github.com/PerryLink/dsh-rulefile-check)** |  |
| **[dsh-safety-brief-check](https://github.com/PerryLink/dsh-safety-brief-check)** |  |
| **[dsh-scaffold](https://github.com/PerryLink/dsh-scaffold)** |  |
| **[dsh-score](https://github.com/PerryLink/dsh-score)** | 🧊 已冻结 — 见仓库 README |
| **[dsh-security-pack](https://github.com/PerryLink/dsh-security-pack)** |  |
| **[dsh-session-pin](https://github.com/PerryLink/dsh-session-pin)** | 🚫 已退役 — 见仓库 README |
| **[dsh-session-sync](https://github.com/PerryLink/dsh-session-sync)** |  |
| **[dsh-site-log-check](https://github.com/PerryLink/dsh-site-log-check)** |  |
| **[dsh-soe-decision-check](https://github.com/PerryLink/dsh-soe-decision-check)** |  |
| **[dsh-soilwater-check](https://github.com/PerryLink/dsh-soilwater-check)** |  |
| **[dsh-sop-sync-check](https://github.com/PerryLink/dsh-sop-sync-check)** |  |
| **[dsh-spc-gbt-adapter](https://github.com/PerryLink/dsh-spc-gbt-adapter)** |  |
| **[dsh-talk](https://github.com/PerryLink/dsh-talk)** |  |
| **[dsh-team-rooms](https://github.com/PerryLink/dsh-team-rooms)** | 🚫 已退役 — 见仓库 README |
| **[dsh-tender-extract](https://github.com/PerryLink/dsh-tender-extract)** |  |
| **[dsh-tender-matrix](https://github.com/PerryLink/dsh-tender-matrix)** |  |
| **[dsh-test-drive](https://github.com/PerryLink/dsh-test-drive)** |  |
| **[dsh-warranty-calc](https://github.com/PerryLink/dsh-warranty-calc)** |  |

</details>

## License

[LICENSE](LICENSE)（Apache License 2.0）© 2026 dsh-bankrec contributors；另见 `NOTICE` 与 `THIRD-PARTY-NOTICES`。

<p align="center"><sub>Apache-2.0 · 社区插件，与 DeepSeek 无关。</sub></p>
