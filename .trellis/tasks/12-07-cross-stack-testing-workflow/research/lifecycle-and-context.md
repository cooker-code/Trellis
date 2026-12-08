---
id: trellis-cross-stack-testing-lifecycle-research
type: trellis-doc
title: 测试流程生命周期与上下文入口核查
status: draft
references:
  - trellis-cross-stack-testing-workflow-design
---

## 当前入口

- `packages/cli/src/templates/common/skills/brainstorm.md` 及 `.zh.md`：需求收敛和 PRD 合同；引用项目测试说明，普通需求仅在原材料说明预期与验证方式，复杂风险再补安排，不改变固定核心章节。
- `common/skills/before-dev.*`：内联 Agent 的 Spec 加载入口；应发现项目测试流程并读取相关内容。
- `common/skills/check.*`：目前 Step 3 为运行项目 lint/type-check/test，Step 6 说明安全修复边界；应按影响选择验证，并明确缺环境、零用例、全跳过、版本和清理的报告要求。
- `common/commands/start.*`、`finish-work.*`：开始和交付/归档入口；finish-work Step 3/4 包含归档路径，必要验证未完成应停留在已有未完成语义，不能自动进入完成归档。
- `trellis/workflow.*`：Phase 1 规划、2.2 检查、3.4 提交、收尾等主入口，须引用单一流程；保留平台过滤和 workflow-state marker 协议。
- `trellis/agents/{implement,check}.*` 与各平台 Agent 提示：当前多处要求 lint/typecheck，通过项目流程引用接通实际测试，避免限定工具。
- `common/agent-preludes/pull-based.*`：无原生注入时读取 JSONL/产物，适合明确回退读取测试流程。
- `trellis/scripts/common/task_store.py:313` 默认 PRD；`cmd_create:661` 为 subagent 平台创建空 manifests。最终设计保留空 manifests，不在创建时种入测试流程；由规划上下文整理加入真实引用，不因本 Task 修改 task_store 默认结构。
- `shared-hooks/inject-subagent-context.py:535` 起分别加载 implement/check manifest 与 PRD/design/implement；正常 JSONL 引用能够复用已有预算机制，优先避免新增独立注入机制。

## 图谱核查

使用本地 GitNexus CLI，绑定注册仓库 `Trellis`，工作区为 `/Users/blank/wangliang/gitcode/Trellis`，branch main，HEAD b7bf35d。status 显示已覆盖文件与索引一致；query/context staleness 为 current。

`query "task context injection planning check manifests"` 定位 cmd_start、上下文 hook 和 task_context。`context` 使用模板 `cmd_create` UID，确认它是任务创建入口并调用会话激活、配置等工具。图谱报告部分引用来源未完整核实，实际入口以上述源码阅读为准。

## 必要验证方向

1. 实际 init/update 分发而非仅对文案快照断言。
2. 空 manifest 兼容、规划时真实引用、标准 PRD 合同与上下文实际加载/预算回归。
3. 模板的语言版本、路径引用、平台 Agent 与内联/回退入口一致性。
4. CI 环境判断属于指导行为，结合生成内容断言和明确场景审查；不得把静态模板覆盖称为已在远端执行 CI。
5. 本轮只规划，未修改产品代码或执行生命周期状态转换。现有工作区修改须逐项保留。

## 本轮规划收敛（2026-12-08）

项目流程识别负责权威说明、真实入口、适用范围与缺口；Task 负责本次验证安排、执行与完成判断。已有索引和 JSONL 作为衔接，不增加测试状态、注册字段或证据平台。文案/模板覆盖只能证明指令存在，实际命令与加载由隔离样例验证，语义选测另行复核。上述图谱记录是此前调研证据，本轮未重跑图谱或修改产品代码；当前决策以关联设计为准。

## 用户澄清后的规划修正（2026-12-08）

固定交付入口为 `.trellis/spec/test/index.md`，包含如何做单元测试、集成测试与 CI 各阶段检查的实际方法正文；不再把 test 目录作为可选位置，也不另建 `.trellis/testing.md`。已有外部规范原位保留，由 test 入口链接；初次生成复用 Spec 模板分发，填充后按项目 Spec 保护，旧项目通过更新后的接入指导按授权补齐。以上修正替代本文此前关于托管 testing 文件与可选存放位置的建议，具体内容以关联设计为准。
