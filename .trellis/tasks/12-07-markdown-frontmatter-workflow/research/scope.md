---
id: trellis-doc-markdown-frontmatter-workflow-research
type: trellis-doc
title: frontmatter 工作流现状与同步范围
status: draft
references:
  - trellis-prd-markdown-frontmatter-workflow
---
## 已核对事实

- 本地 .trellis/workflow.md 已有 planning/in_progress 与 inline 状态块；步骤由 get_context.py 按需提取，因此合同需在索引/提醒及详细步骤可达。
- 原生中英文模板位于 packages/cli/src/templates/trellis/workflow.md 和 workflow.zh.md；公共技能位于 templates/common/skills，收尾公共命令位于 templates/common/commands/finish-work{,.zh}.md。
- 当前工作区已有未提交的 Python/TypeScript ThinkRail 元数据生成器、Spec 包装及测试。已有 PRD 默认 trellis-prd/draft；归档只对 trellis-prd 转换 implemented，其他既有类型保留。
- 本地技能位于 .agents/skills；.trellis/agents 是 Channel 角色，.codex/agents 是当前平台原生角色，两者不能混为同一入口。
- 示例 Task 的 design、implementation-plan、research 为旧自定义类型。用户现已批准后续普通材料统一 trellis-doc，不授权全量历史迁移。
- 当前不存在项目 .thinkrail/types.json；无需为了闭环新增该配置或修改插件缓存。

## 可用验证入口

现有 packages/cli/test/templates/prd-contract.test.ts、trellis.test.ts、bundled-skill-contract.test.ts、common-i18n.test.ts、packages/cli/test/regression.test.ts 以及 ThinkRail 生成测试可按变更选取。最终验证集合由实际差异决定。
