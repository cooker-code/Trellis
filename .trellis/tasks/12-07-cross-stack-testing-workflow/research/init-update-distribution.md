---
id: trellis-cross-stack-testing-init-update-research
type: trellis-doc
title: Init Update 与测试流程分发调研
status: draft
references:
  - trellis-cross-stack-testing-workflow-prd
  - trellis-cross-stack-testing-workflow-design
---

# 调研：Init Update 与测试流程分发

- 查询：跨技术栈测试流程应如何由 `trellis init`、`trellis update`、bootstrap/joiner 和现有模板分发，并且不覆盖项目自己的单一测试规范。
- 范围：内部
- 日期：2026-12-07

## 结论

测试流程应分为两个不同所有权的对象：

1. **托管的通用指导**：放入已被 init/update 管理的 workflow、平铺 workflow skill 或 bundled skill；它解释分类、风险选择、验证证据、CI 分支和 Task 行为。它必须不假定 Node.js、npm、目录结构或测试框架。
2. **项目自己的单一测试规范**：已有权威说明时原位复用，从 Spec 索引明确引用；没有说明时，由已授权的 bootstrap 或具体维护工作按既有 Spec 布局建立，记录该仓库实际的目录、命令、环境、既有回归/CI 约定和缺口。不能把它放入常规 update 的托管模板集合，否则 update 会与用户编辑冲突；也不能为了升级而自动写入一个虚构的项目规范。

这个分层直接满足 PRD 的“实际生成入口引用通用流程、引导产出技术栈适配的项目规范”和“保留旧项目自定义”要求。

## 发现

### 1. Init 与 update 的模板边界

- `packages/cli/src/configurators/workflow.ts:114-192` 的 `createWorkflowStructure` 负责初始 `.trellis/`：复制 scripts、写入 workflow/config、创建 tasks/workspace/spec，并总是写 channel runtime agents。
- `packages/cli/src/templates/trellis/index.ts:180-245` 的 `getAllScripts()` / `getAllAgents()` 是 `.trellis/scripts` 与 `.trellis/agents` 的单一模板清单；若加入运行时文件，必须在这里登记。
- `packages/cli/src/templates/common/index.ts:265-278` 递归发现 bundled skills；`packages/cli/src/configurators/shared.ts:522-565` 将它们渲染为完整 skill 目录，并由各平台 collector 同时用于 configure 和 update。证明可分发跨平台 bundled skill；最终设计复用现有技能引用托管指导，本轮不新增内容重复的 testing skill。
- `packages/cli/src/commands/update.ts:868-980` 的 `collectTemplateFiles` 是 update 的托管文件集合：包含 scripts、agents、config、workflow、`AGENTS.md` 和已配置平台模板；普通 `.trellis/spec/` 不在此集合。
- `packages/cli/src/commands/update.ts:137-141, 316-319` 明确把 `.trellis/spec/` 列入 `PROTECTED_PATHS`；`packages/cli/src/utils/template-hash.ts:272` 也将其视为用户自定义内容。该保护是必须保留的边界。
- `collectRegistrySpecTemplates` 是显式配置的 registry spec 特例（`packages/cli/src/commands/update.ts:775-866`）；它不应被用作默认改写每个项目测试规范的捷径。

### 2. 对新项目与旧项目的入口

- 首次 init 创建 `00-bootstrap-guidelines`，路径由 `createBootstrapTask`（`packages/cli/src/commands/init.ts:660-678`）生成；其 `implement.md` 已经要求从现有约定和真实代码提炼 spec（`406-545`），并按项目/包列出要填充的 spec 目录（`368-403, 446-470, 568-573`）。适合引导发现/原位复用或据实建立项目说明；不默认全仓治理、补齐覆盖或运行完整回归。
- 已有 Trellis 项目的新开发者会得到 `00-join-<slug>`，由 `createJoinerOnboardingTask`（`868-882`）生成。现有内容只引导理解 workflow/spec/Task（`712-820`），没有替项目建立测试基线；joiner 适合只说明规范位置与如何引用，不适合自动迁移或创建流程。
- 已接入项目从旧模板升级时，`trellis update` 会更新托管 workflow、skills、agents；如果现有 workflow/skill 被用户改过，hash 冲突策略会要求选择而不是静默覆盖。`packages/cli/test/commands/update.integration.test.ts:1541-1587` 覆盖 hash 跟踪的 workflow 整体更新；`1665-1685` 覆盖真实用户自定义不能被重新哈希或静默认可。
- 因此旧项目升级的可发现入口应来自更新后的 workflow/brainstorm/check/finish-work 指令：缺少项目说明时给出发现与补齐路径；复杂补齐另按现有 Task 授权规划，不自动创建或激活维护 Task，不由 update 直接生成项目命令或 CI。

### 3. Marketplace workflow 与生成副本

- `workflowMdOverride`（`packages/cli/src/configurators/workflow.ts:49-62, 123-138`）允许 `init --workflow` 使用 marketplace 内容；原生 workflow 文字不能作为唯一承载点，否则选择 marketplace workflow 的项目不会得到 Task 测试要求。
- 共同的 workflow skills/bundled skills 由 configurator collectors 分发。把关键读取、选测、执行和交付要求放入现有 `trellis-brainstorm`、`trellis-check`、`trellis-finish-work` 等入口，并引用托管通用指导，覆盖原生和 marketplace workflow；不新增重复 testing skill。
- 平台 collector 使用同一 template map 给 configure 与 update（`packages/cli/src/configurators/shared.ts:548-565` 的注释和实现）；增加任何 common skill 后，应测试 init 和 update 都写出同一语言版本/路径。

### 4. 可复用的现有测试

- `packages/cli/test/commands/init.integration.test.ts:138-167`：验证 bundled skills 被写入默认平台；可复用其平台分发场景，另外验证托管 testing 指导实际落盘及既有技能引用。
- `packages/cli/test/commands/init.integration.test.ts:1453-1515`：验证 monorepo bootstrap 指向每包 spec、PRD/implement 合同与中文输出；适合新增 bootstrap 中“发现/复用/据实建立说明、按需代表性验证”内容及样例断言。
- `packages/cli/test/commands/init-joiner.integration.test.ts:64-161`：覆盖新项目 bootstrap 与既有项目 joiner 分支；适合验证 joiner 仅发现和引用现有项目测试规范，而不创建或替换它。
- `packages/cli/test/commands/update.integration.test.ts:1541-1705`：覆盖托管 workflow 更新、hash 收据修复及用户修改保护；应补充托管 testing 指导 / workflow 指令的 update 情况和本地自定义保留情况。
- `packages/cli/test/templates/bundled-skill-contract.test.ts`、`packages/cli/test/templates/common-i18n.test.ts` 与各平台 template 测试：适合检查发现、语言 sidecar 与平台分发的一致性。

### 5. GitNexus 证据

- 使用命令：`node .gitnexus/run.cjs status`、`query --repo Trellis 'init update templates bootstrap joiner testing project spec' --limit 6`、`context --repo Trellis collectTemplateFiles --content`。
- 绑定仓库：`Trellis`；索引状态为 `current`，branch `main`，索引与当前 commit `b7bf35d006f02612866d609c138613278ec3384e` 一致，覆盖 1559 个文件。
- `collectTemplateFiles` 的调用链证实：`update` → `collectTemplateFiles` → configured platform templates / workflow / scripts / agents，并在写入前保留用户修改和应用 `update.skip`。
- 图索引提示某些跨引用边的 provenance 未验证；本报告的关键路径同时以源码行号核对。

## 本轮收敛后的最小落点（2026-12-08）

1. 拟新增中英文托管 `.trellis/testing.md` 通用指导，登记于 init/update 模板清单；复用公共技能/Agent 引用它，不同时增加独立 testing skill。
2. bootstrap 引导发现已有说明；原位复用并在既有 Spec 索引引用，无说明时据实生成；无设施只记录缺口。joiner 使用既有入口，update 分发指导并保护用户内容，不自动建维护 Task。
3. 开始、规划、开发前、实施/检查和收尾通过原有文件与 JSONL 使用该说明。创建时的空 manifest 和 Task Schema 保持不变，不新增测试入口配置字段。
4. 识别提供项目知识，本次选测和结果由 Task 负责；缺口不会自动转化成补覆盖、重构测试目录或建设设施。
5. 只识别并沿用既有 CI/分支约定，不在本 Task 改造下游 CI；无 Git、无平台或缺 Runner/权限时据实报告。既有调研行号和图谱状态属于此前证据，实施前按实际基线重新做必要影响分析。

## 后续编辑前必须完成的影响分析

按仓库 AGENTS 规则，修改任何函数前应对以下符号运行 upstream `impact`：

- `createWorkflowStructure`：新项目的 `.trellis/` 创建范围。
- `getBootstrapImplementContent` / `createBootstrapTask`：新项目初始化任务内容。
- `getJoinerImplementContent` / `createJoinerOnboardingTask`：既有项目新成员分支。
- `collectTemplateFiles`：已接入项目的 update 分发与模板保护。
- `getBundledSkillTemplates`（若新增 bundled skill）或对应 platform template collector（若新增 flat skill）：多平台 init/update 文件清单。

## 注意事项 / 未找到

- 未找到一个现成、跨技术栈的“项目测试流程”模板或统一 `testing` skill；现有 `.trellis/spec/cli/unit-test/` 是 Trellis 仓库自己的 TypeScript/Vitest 项目规范，不能复制到所有用户项目。
- 未发现当前 init/update 根据 Git remote 或 CI 平台自动创建 CI 配置的通用机制。实现不得假设 GitHub Actions、npm 或 Node.js。
- 本调研没有修改产品代码、模板、Spec 或 Git 状态；仅写入当前 Task 的 research 文件。

## 用户澄清后的规划修正（2026-12-08）

固定交付入口为 `.trellis/spec/test/index.md`，包含如何做单元测试、集成测试与 CI 各阶段检查的实际方法正文；不再把 test 目录作为可选位置，也不另建 `.trellis/testing.md`。已有外部规范原位保留，由 test 入口链接；初次生成复用 Spec 模板分发，填充后按项目 Spec 保护，旧项目通过更新后的接入指导按授权补齐。以上修正替代本文此前关于托管 testing 文件与可选存放位置的建议，具体内容以关联设计为准。
