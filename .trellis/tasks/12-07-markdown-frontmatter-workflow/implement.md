---
id: trellis-doc-markdown-frontmatter-workflow-plan
type: trellis-doc
title: Trellis 文档元数据实施与验证计划
status: draft
implements:
  - trellis-prd-markdown-frontmatter-workflow
depends-on:
  - trellis-doc-markdown-frontmatter-workflow-design
---
## 激活前

- [x] 用户在最终规划摘要后批准实施。
- [x] 读取相关 Spec、模板生成路径与现有测试；若需修改函数，先执行 GitNexus upstream impact 并报告影响范围。
- [x] 配置并验证 implement/check Context，然后运行 task.py start。

## 实施

- [x] 在本地与中英文 workflow 中接入三种类型、生成、检查修复和收尾规则，并更新阶段提醒的可达性。
- [x] 同步相关公共技能、收尾入口、必要 Agent 指令和 Spec 写作引用，保留工具协议字段。
- [x] 运行既有模板/生成/生命周期合同测试，并在语言检查测试中补充两条 frontmatter 与正文分隔线的行为回归。
- [x] 审查全部本次修改 Markdown 的身份、正文、关系和生命周期；不扩大到历史批量迁移。

## 验证

- [x] 按受影响范围运行 CLI 的模板、PRD 合同、workflow regression 与 ThinkRail 相关测试。
- [x] 运行 pnpm check:prd-contract、pnpm lint、pnpm typecheck；受影响检查失败则修复，不弱化验收。
- [x] 修改本地技能后运行 python3 /Users/blank/.codex/skill-management/label_skill_sources.py --check，在授权范围修复显示前缀。
- [x] 调用 get_context.py 的 phase 和具体步骤，确认规则实际可达，核对中英文及本地/分发版本一致性。
- [x] 独立 check Agent 审查全范围，完成必要修复与复验。

## 收尾

- [x] 判断本次是否需要同步长期 Spec，明确自动验证和用户验收边界。
- [ ] 如用户授权提交，先检查 GitNexus detect_changes，按本 Task 差异提交；不得夹带工作区已有修改。
- [ ] 只有满足交付和非代码验收条件后才归档；实施与自动检查完成后仍保留 Task，待提交和交付条件满足后再归档。
