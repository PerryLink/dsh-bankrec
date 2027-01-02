# `dsh-bankrec` 截图分镜与资产清单

## 既有资产（已核验保留）

- `docs/assets/dsh-bankrec-tool-card-2026-12-13.png` — DSH Web UI 真实工具结果卡片
- `docs/assets/quickstart.png` — 内置合成样例 `node samples/quickstart/run.mjs` 实拍输出
- `docs/assets/dsh-bankrec-flow-v5-light.svg` — 银行流水对账处理流程图
- `docs/social-preview.png` — 仓库社交预览图

## 推荐 3 图补拍分镜（1440×900，脱敏合成数据）

1. **图 1：多格式流水入库与 1:1 精确勾对**
   - 触发指令：「用自带样例跑一次银行流水对账，列出已匹配笔数与双方未达行。」
   - 画面重点：展示 `bankrec_ingest` + `bankrec_match` 结果汇总及未达行明细。
2. **图 2：CAMT 余额恒等核对与 IBAN 校验**
   - 触发指令：「对自带 CAMT.053 样本执行余额恒等校验，并校验账户 IBAN。」
   - 画面重点：展示 `bankrec_reconcile_camt` 期初 + 明细 = 期末通过状态与 `bankrec_iban_check` 结果。
3. **图 3：三表 Excel 工作底稿导出**
   - 触发指令：「导出包含 Bank、GL、Matches 三张工作表的 Excel 底稿并确认本地落盘路径。」
   - 画面重点：展示 `bankrec_export` 返回路径与工作表结构，附纯本地无外联提示。
