# dsh-bankrec 配置、工具与对账规则参考

本文档汇总 `dsh-bankrec` 的挂载方式、环境变量、九个 `bankrec_*` 工具与输入输出格式。

## 1. Cordis 挂载配置

`dsh-bankrec` 无 Schemastery 配置键，`cordis.patch.yml` 仅挂载插件本体：

```yaml
- insert:
    - id: dsh-bankrec
      name: dsh-bankrec
```

## 2. 环境变量

| 变量 | 默认值 | 说明 |
|---|---|---|
| `DSH_BANKREC_HOME` | `$DSH_HOME/storages/dsh-bankrec` | 对账索引（`transactions` / `matches` 表）与 `exports/*.xlsx` 根目录；未设 `DSH_HOME` 时回退至宿主 cwd 下的 `storages/dsh-bankrec` |

## 3. 九个 `bankrec_*` 工具

| 工具名 | 风险等级 | 用途 |
|---|---|---|
| `bankrec_ingest` | R1 本地写 | 导入银行/总账 CSV（`date,amount[,reference]`，按账户+期间，整数分与证据哈希） |
| `bankrec_ingest_camt` | R1 本地写 | 导入 CAMT.053 XML 对账单条目（支持 DBIT/CRDT） |
| `bankrec_ingest_camt054` | R1 本地写 | 导入 CAMT.054 借贷通知（`BkToCstmrDbtCdtNtfctn`） |
| `bankrec_ingest_mt940` | R1 本地写 | 导入 MT940 文本对账单（含 `:25:` 与 `:61:`） |
| `bankrec_match` | R1 本地写 | 按“金额完全相同 + 日期相差 ≤3 天”逐笔 1:1 匹配并返回未达行 |
| `bankrec_reconcile_camt` | R0 只读 | 核对 CAMT 期初 + 明细 = 期末；多账户时要求显式传 `account_id` |
| `bankrec_export` | R1 本地写 | 导出三表 Excel 底稿（`Bank` / `GL` / `Matches`）至 `exports/<账户>-<期间>.xlsx` |
| `bankrec_iban_check` | R0 只读 | 按 ISO 13616（字符集、长度、国家 BBAN 长度、mod-97）校验 IBAN |
| `bankrec_camt056_list` | R0 只读 | 列出 CAMT.056 取消请求（仅只读展示，绝不执行取消） |

## 4. 输入规范

- **CSV**：UTF-8，表头至少含 `date,amount`（可选 `reference`），日期 `YYYY-MM-DD`，金额最多两位小数，支出为负。
- **XML / 报文**：ISO 20022 CAMT.053 / 054 / 056 XML 或 SWIFT MT940 文本；建议单文件 ≤ 5 MB。
