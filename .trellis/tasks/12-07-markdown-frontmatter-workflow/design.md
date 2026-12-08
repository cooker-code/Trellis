---
id: trellis-doc-markdown-frontmatter-workflow-design
type: trellis-doc
title: Trellis 文档元数据流程设计
status: draft
implements:
  - trellis-prd-markdown-frontmatter-workflow
---
## 合同与边界

以 workflow 为规则事实来源：trellis-prd 对应任务需求；trellis-spec 对应长期规范与思考指南；trellis-doc 对应其余普通工作流文档。文件名和标题保留设计、执行与调研区别。id 稳定唯一，不因类型调整重建身份。工具协议文件保留既有元数据。

在规划生成、实施写入、质量检查、失败修复与收尾生命周期中接入规则。阶段索引和 planning/in_progress（含 inline）提供简短提醒，步骤正文承载详细要求；不把整套合同重复注入每轮。

## 同步路径

- 本地 .trellis/workflow.md 与 packages/cli/src/templates/trellis/workflow{,.zh}.md。
- packages/cli/src/templates/common/skills 中 brainstorm、before-dev、check、update-spec 的中英文版本，以及公共 finish-work 命令和实际使用的 Codex 收尾入口。
- 对应 .agents/skills/ 本地版本，检查角色与 Channel 角色中必要的直接检查提示；其他平台沿公共生成链路同步，独立角色若会绕过公共规则则补齐入口。
- 现有 Spec bootstrap 写作引用与 ThinkRail Markdown 契约仅在与三类合同有关时同步。任何实际修改的普通 Markdown 补齐身份并保留原内容；技能协议字段不重写。

## 生命周期

现有 PRD 生成器已经提供 trellis-prd/draft，并在归档转换为 implemented；保留该行为。trellis-spec 与 trellis-doc 不随 Task 完成自动转换状态。task.json 是任务执行状态来源。旧 prd/design 等类型不全量迁移，本次修改文件按真实职责核对。

## 技术取舍

本次建立 AI 工作流合同，复用现有生成器，不新增全局写入拦截、通用 YAML 框架或 CI 门禁。结构检查不证明用户审批或正文与源码一致。关系检查需定位真实目标，不能为了通过而编造 parent。

## 风险与回退

中英文模板和平台派生内容可能漂移，使用现有模板合同、语言和 workflow 测试定位。工作区已有生成器、测试及其他 Task 修改属于基线，按本次差异维护，不能整体覆盖或回滚。回退只撤销本 Task 的规则与测试变更，不动已有工作。
