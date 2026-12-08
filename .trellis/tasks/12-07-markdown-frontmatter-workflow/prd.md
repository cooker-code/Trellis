---
id: trellis-prd-markdown-frontmatter-workflow
type: trellis-prd
title: 统一 Trellis 文档类型与 frontmatter 工作流
status: draft
---
## Goal

1. 让 Trellis 管理的文档统一使用三种类型，并在规划、实施、检查、修复和收尾中持续遵守 ThinkRail 元数据约定。
2. 让当前项目与后续通过模板生成的项目获得一致规则，保留工具协议和用户已有内容。

## Requirements

### R1 新增

- **R1.1** 普通 Trellis Markdown 使用 trellis-prd（任务需求）、trellis-spec（长期规范与指南）、trellis-doc（设计、计划、调研、报告和工作记录）。文件名和标题区分具体职责，不新增细分 type。
- **R1.2** 本次新建或修改的普通 Markdown 提供稳定唯一 id、职责对应 type、明确 title 和真实 status；新建或推断内容为 draft。关系使用真实 ID，保留未知字段、注释、正文和用户记录。
- **R1.3** 技能、平台 Agent 和其他工具协议文件保留既有协议，不为三类约定强制改写其 type；不批量迁移未涉及的历史文档。

### R2 修改

- **R2.1** workflow 在规划和实施时要求生成元数据，在质量检查时检查缺失字段、类型职责、重复 ID、关系目标与父级循环；失败需修复重查，无法确定真实内容时报告阻塞。
- **R2.2** 阶段索引、planning/in_progress 的普通与 inline 提醒以及按需步骤能到达这些要求，避免规则只存在于不会加载的文件尾部。
- **R2.3** 同步本地 workflow、中英文分发模板、相关共享技能及必要的检查 Agent 入口；沿既有生成链路同步，不改全局插件缓存。
- **R2.4** 收尾保持 task.json 为任务执行状态来源；trellis-prd 初始 draft，完成归档由现有生成器处理为 implemented；trellis-spec 与 trellis-doc 不因任务完成自动生效。
- **R2.5** 衔接已有 frontmatter 生成器，不新增全局编辑器拦截或 CI 强制门禁，不将工作流要求表述为所有写入都会被程序阻止。

## User-visible Outcomes

- [ ] **O1（R1.1,R1.2）** 新任务文档能明确使用三种类型，设计、计划和调研共用 trellis-doc。
- [ ] **O2（R2.1,R2.2）** 加载规划、实施或检查步骤时能获得对应元数据要求；遗漏后有明确修复路径。
- [ ] **O3（R2.3）** 本地和中英文模板、相关技能语义一致；保留已有工具元数据。
- [ ] **O4（R2.4）** 归档不把长期规范或辅助文档误标为 active/implemented，PRD 专用状态规则仍成立。
- [ ] **O5（R1.3,R2.5）** 原有未提交工作与未涉及历史文件保留，交付明确自动检查范围和流程约束边界。
