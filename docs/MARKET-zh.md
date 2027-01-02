# 银行流水对账 — `dsh-bankrec`

> 面向 DeepSeek Harness（DSH）的纯本地银行流水对账插件：支持 CSV、ISO 20022 CAMT.053/054/056 与 SWIFT MT940 入库，按“金额完全相同 + 日期差 ≤3 天”逐笔 1:1 勾对，核对 CAMT 余额并导出 `Bank / GL / Matches` 三表 Excel 底稿。

## 核心亮点

- **多格式银行对账单入库**：兼容银行/总账 CSV、CAMT.053、CAMT.054 与 MT940，金额统一转整数分并附 SHA-256 证据哈希。
- **1:1 精确勾对与未达识别**：`bankrec_match` 按 `amount_cents` 完全相等且 `|日期差| <= 3 天` 逐笔消费匹配，返回双方未达行。
- **CAMT 余额恒等核对与 IBAN 校验**：`bankrec_reconcile_camt` 验证期初 + 明细 = 期末；`bankrec_iban_check` 按 ISO 13616（mod-97）校验 IBAN；`bankrec_camt056_list` 只读列出取消请求。
- **三表 Excel 工作底稿**：`bankrec_export` 输出 `$DSH_HOME/storages/dsh-bankrec/exports/<账户>-<期间>.xlsx`（`Bank`、`GL`、`Matches`）。

## 装完后第一句试试

```text
帮我用自带样例跑一次银行流水对账，告诉我匹配了几笔、还有哪几笔没对上，并导出三张表的底稿。
```

自带合成样例位于 `samples/quickstart/input`，也可运行 `node samples/quickstart/run.mjs` 验证。

## 工具清单（9 个工具）

| 工具名 | 风险级别 | 用途 |
| --- | --- | --- |
| `bankrec_ingest` | R1 本地写 | 导入银行/总账 CSV（`date,amount[,reference]`） |
| `bankrec_ingest_camt` | R1 本地写 | 导入 CAMT.053 XML 对账单条目 |
| `bankrec_ingest_camt054` | R1 本地写 | 导入 CAMT.054 借贷通知条目 |
| `bankrec_ingest_mt940` | R1 本地写 | 导入 MT940 文本对账单条目 |
| `bankrec_match` | R1 本地写 | 按金额一致 + 日期差 ≤3 天执行 1:1 匹配并返回未达行 |
| `bankrec_reconcile_camt` | R0 只读 | 核对 CAMT 期初 + 明细 = 期末余额 |
| `bankrec_export` | R1 本地写 | 导出 `Bank` / `GL` / `Matches` 三表 `.xlsx` 底稿 |
| `bankrec_iban_check` | R0 只读 | 按 ISO 13616 校验 IBAN |
| `bankrec_camt056_list` | R0 只读 | 只读列出 CAMT.056 取消请求（绝不执行取消） |

## 安全边界与权限

- **纯本地零外联（Plugin Local-Only）**：无 HTTP / DNS / WebSocket 调用，不连接银行、ERP 或云端服务，不改写原始文件。
- **端到端边界**：工具返回值会进入宿主 LLM 上下文（`Egress: Unknown (Host-Managed)`），使用真实流水前请先脱敏并确认宿主机模型策略。
- **读写边界**：所有索引与导出仅写入 `$DSH_HOME/storages/dsh-bankrec`（可通过 `DSH_BANKREC_HOME` 覆盖）。

## 兼容环境

- DeepSeek Harness `>=0.4.0-rc.1 <0.5.0-0`（适配 `0.4.1-alpha.1` PTC 默认模式）
- Node.js `^24.22.3 || >=26.13.1` · Apache-2.0
