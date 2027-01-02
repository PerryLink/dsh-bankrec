# dsh-bankrec

[![License](https://img.shields.io/badge/license-Apache%202.0-blue.svg)](LICENSE) [![DSH plugin](https://img.shields.io/badge/dsh--plugin-✅-green)](https://github.com/topics/dsh-plugin)

[简体中文](README.md) · [繁體中文](README-zh-TW.md) · [English](README-en.md) · [日本語](README-ja.md) · [한국어](README-ko.md) · [हिन्दी](README-hi.md) · [Español](README-es.md) · [Português](README-pt.md) · [Français](README-fr.md) · [Deutsch](README-de.md) · [Русский](README-ru.md)

**面向 DeepSeek Harness 的纯本地银行流水对账插件：支持 CSV、CAMT.053/054/056 与 MT940 入库，按金额完全相同与日期差 ≤3 天逐笔 1:1 勾对，核对 CAMT 余额并导出 `Bank / GL / Matches` 三表 Excel 底稿。**

![dsh-bankrec 在 DeepSeek Harness Web UI 中的真实工具结果卡片](docs/assets/dsh-bankrec-tool-card-2026-12-13.png)

<!-- automd:compat -->
DSH `>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式） · Node `^24.22.3 || >=26.13.1` · Apache-2.0 · 轴1 执行隔离：Plugin Local-Only（插件零外联） · 轴2 端到端数据边界：`Egress: Unknown (Host-Managed)`（非 `E2E-Airgapped` 自证，取决于宿主机模型端点）
<!-- /automd:compat -->

<!-- automd:npm-downloads -->
> npm 累计下载量：**7,239**（2026-10-31 至 2026-12-21，[官方 API 核验](https://api.npmjs.org/downloads/point/2026-10-31:2026-12-21/dsh-bankrec)；npm 官方口径，含 CI/镜像/爬虫）
<!-- /automd:npm-downloads -->


### 装完后第一句试试

> 帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。

## 简介

`dsh-bankrec` 将银行对账单（CSV、ISO 20022 CAMT.053/054/056、SWIFT MT940）与总账 CSV 导入本地存储域，以整数分记账并附 SHA-256 证据哈希，按“金额完全相同 + 日期相差 ≤3 天”逐笔 1:1 勾对，输出双方未达行，核对 CAMT 期初 + 明细 = 期末余额恒等式，并导出含 `Bank`、`GL`、`Matches` 三张工作表的 `.xlsx` 工作底稿。全程不联网、不调用模型、不改写原始文件。

> **状态声明**：当前版本处于 `alpha` / 公开合成样本验证阶段，不含真实客户数据，也不作生产可用或审计结论声明。

## 快速上手

1. 安装插件：

```sh
dsh plugin --profile <profile> add dsh-bankrec
```

2. 验证挂载并运行内置样例核对金标：

```sh
# macOS / Linux
dsh --profile <profile> --dump-config | grep dsh-bankrec
# Windows PowerShell
dsh --profile <profile> --dump-config | Select-String dsh-bankrec

node samples/quickstart/run.mjs
```

> **Windows CSV 编码提示**：从 Excel 或 WPS 导出银行/总账 CSV 时，请选择 **CSV UTF-8（逗号分隔）** 以防中文摘要乱码。

3. 在对话中发送样例指令：

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

![dsh-bankrec 快速上手真实运行输出](docs/assets/quickstart.png)

卸载请执行 `dsh plugin --profile <profile> remove dsh-bankrec`。


### 从 DSH Desktop 市场安装

所有 PerryLink 插件均可在 DSH Desktop 内置市场中浏览：**市场 → 来源 → 添加来源 → 粘贴** `https://perrylink-dsh-catalog.perrylink.workers.dev/catalog-source.json` **→ 选中**。安装仍需通过市场的 npm 身份校验与你的确认。

## 核心能力

- **多格式对账单入库**：支持银行/总账 CSV、CAMT.053、CAMT.054 与 MT940 入库，金额统一转为整数分并记录证据哈希。
- **1:1 精确勾对与未达识别**：`bankrec_match` 按“金额完全相同 + 日期相差 ≤3 天”逐笔消费匹配，返回银行侧与总账侧未达行。
- **CAMT 余额恒等核对与 IBAN 校验**：`bankrec_reconcile_camt` 验证期初 + 明细 = 期末；`bankrec_iban_check` 按 ISO 13616（含 mod-97）校验 IBAN；`bankrec_camt056_list` 只读列出取消请求。
- **三表 Excel 工作底稿**：`bankrec_export` 输出 `$DSH_HOME/storages/dsh-bankrec/exports/<账户>-<期间>.xlsx`（含 `Bank`、`GL`、`Matches` 三表）。

## 工作原理

![dsh-bankrec 处理流程图](docs/assets/dsh-bankrec-flow-v5-light.svg)

银行侧（CSV / CAMT.053/054 / MT940）与总账侧（CSV）记录分别入库到本地 `transactions` 表；匹配阶段按 `amount_cents` 完全相等且 `|日期差| <= 3 天` 逐笔 1:1 勾对并写入 `matches` 表，超期或差额行保留为未达项；随后可只读运行 CAMT 余额核对，或导出三表 `.xlsx` 底稿。

## 命令、工具与界面

| 工具名 | 风险等级 | 用途 |
|---|---|---|
| `bankrec_ingest` | R1 本地写 | 导入银行/总账 CSV（`date,amount[,reference]`） |
| `bankrec_ingest_camt` | R1 本地写 | 导入 CAMT.053 XML 对账单条目 |
| `bankrec_ingest_camt054` | R1 本地写 | 导入 CAMT.054 借贷通知条目 |
| `bankrec_ingest_mt940` | R1 本地写 | 导入 MT940 文本对账单条目 |
| `bankrec_match` | R1 本地写 | 按金额一致 + 日期差 ≤3 天执行 1:1 匹配并返回未达行 |
| `bankrec_reconcile_camt` | R0 只读 | 核对 CAMT 期初 + 明细 = 期末余额 |
| `bankrec_export` | R1 本地写 | 导出 `Bank` / `GL` / `Matches` 三表 `.xlsx` 底稿 |
| `bankrec_iban_check` | R0 只读 | 按 ISO 13616 校验 IBAN |
| `bankrec_camt056_list` | R0 只读 | 只读列出 CAMT.056 取消请求（绝不执行取消） |

## 配置

插件无 Schemastery 配置键，挂载即可使用。环境变量 `DSH_BANKREC_HOME` 与输入格式详解见 [docs/configuration.md](docs/configuration.md)。

```yaml
- insert:
    - id: dsh-bankrec
      name: dsh-bankrec
```

## 安全边界、权限与已知限制

- **纯本地零外联**：源码无 HTTP / DNS / WebSocket 调用，不连接银行、ERP 或云端服务，不改写原始文件。
- **读写边界**：所有索引与导出底稿仅写入 `$DSH_HOME/storages/dsh-bankrec`（可通过 `DSH_BANKREC_HOME` 覆盖）。
- **业务边界**：仅用于本地辅助对账与底稿输出，不自动调账、不回写 ERP，也不替代审计结论；使用真实数据前请先脱敏并保留复核人。

## 兼容性

- **DeepSeek Harness**：`>=0.4.0-rc.1 <0.5.0-0`（已适配 `0.4.1-alpha.1` PTC 默认模式）
- **Node.js**：`^24.22.3 || >=26.13.1`
- **运行时依赖**：`fast-xml-parser`、`fflate`、`zod`

## 扩展与进阶

可在测试环境设置 `DSH_BANKREC_HOME` 隔离存储目录，并执行 `node scripts/acceptance.mjs` 对公开 MIT CAMT.053/054/056、MT940 与 quickstart 样例运行全部 11 项验收检查。

## FAQ

- **金额相同为什么没有匹配上？**
  `bankrec_match` 严格要求金额完全相等且日期相差 ≤3 天；相差 1 分或超过 3 天的记录均归入未达行供人工复核。
- **`bankrec_camt056_list` 会发起或执行银行交易取消吗？**
  不会。该工具为 R0 只读工具，仅解析并列出报文中的取消请求明细。
- **多账户 CAMT 文件核对余额时需要注意什么？**
  当文件中包含多个账户时，调用 `bankrec_reconcile_camt` 须显式传入 `account_id` 以消除歧义。

## 生态与互操作

属于 PerryLink 本地财务核对系列，可与 `dsh-ap-three-way`、`dsh-ar-aging`、`dsh-ar-collection` 及 `dsh-finclose-workbench` 协同使用。完整 99 个插件清单见 [docs/family.md](docs/family.md)。

## 开发与许可证

- 本地验证：`pnpm run check`（依次执行 `lint`、`typecheck`、`test` 与 `gate:sku06`）
- 许可证：Apache-2.0（见 [LICENSE](LICENSE)）

<!-- automd:footer -->
© PerryLink · Apache-2.0 · [GitHub](https://github.com/PerryLink/dsh-bankrec)
<!-- /automd:footer -->
