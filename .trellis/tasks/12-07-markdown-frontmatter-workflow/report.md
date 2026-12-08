---
id: trellis-doc-markdown-frontmatter-workflow-report
type: trellis-doc
title: 三类文档 frontmatter 工作流实施与检查结果
status: draft
implements:
  - trellis-prd-markdown-frontmatter-workflow
references:
  - trellis-doc-markdown-frontmatter-workflow-design
  - trellis-doc-markdown-frontmatter-workflow-plan
---
## 交付结果

已同步本地 workflow、中英文 workflow 模板、brainstorm/before-dev/check/update-spec/finish-work 技能与命令入口、Codex 和 Channel 直接检查入口及长期 ThinkRail Markdown 契约。

普通文档使用 trellis-prd、trellis-spec、trellis-doc。生成时保留/补齐稳定 id、职责 type、title 和真实 status；新建或推断内容为 draft，编辑已有文档保留生命周期。检查身份字段、类型、重复 ID、关系目标与父级循环，确定性问题修复后重查，未知事实报告阻塞。PRD 归档使用已有 implemented 转换，其他类型不随 Task 自动变更状态。工具协议保留，未涉及历史文档不批量迁移。

规则已接入阶段索引、planning/in_progress（含 inline）提醒以及 1.1、2.1、2.2、3.3 的实际步骤提取。英文/中文 workflow 源模板与本地副本使用不同稳定 ID，避免源仓库重复身份。

## 独立审查修复

- 修正已有文档被指示重设 draft 的表述。
- 为已有 common.thinkrail 生成器补齐模板注册，消除临时项目中 task_store 导入失败；保留已有生成器实现。
- 补齐 Codex 中文检查模板及技术 token 对齐。
- 语言检查仅忽略文件开头的机器 YAML；新增回归确保正文横线间的未译英文仍被检测。
- 中文 PRD 测试更新为核对真实 trellis-prd 元数据。

## 自动验证

- 完整 CLI 回归：102 个文件、2374 项通过。此轮在最终正则收紧与两条新增回归之前执行。
- 最终受影响回归：check-i18n-drift、agent-i18n、python-i18n 共 3 个文件、74 项通过，覆盖最终正则修复；没有无依据重复全量。
- 根 pnpm lint、pnpm typecheck 通过；后续修复后 CLI lint/typecheck 再次通过。
- pnpm check:prd-contract、Context manifest validate、planning-status、实际 phase/step 提取和 git diff --check 通过。
- 技能来源检查：81 正常、9 待更新、26 同名来源组、0 加载错误；9 项均与本次修改技能无交集，未改无关项目。

## 影响分析与范围

getAllScripts 的 upstream impact 为 HIGH（273 affected、35 direct），追加注册属于修复已复现模板分发缺口的最小改动；完整 CLI 回归已验证。检查 Agent 遗漏了该次修改前的影响核查，随后补做并向用户报告，属于执行流程偏差。checkChineseWorkflowCompleteness 的 impact 为 MEDIUM（7 affected、5 direct）；最终修复复用未变化的分析。

本次没有新增全局 Markdown 写入拦截或 CI 强制门禁；流程检查不证明用户审批或正文与实现一致。已有未提交改动保留，没有 commit、push、合并或归档。Task 保持 in_progress，用户验收与后续 Git 交付尚未执行。
