# Research: beta.4 更新冲突与本地中文功能审计

- Query: 在不覆盖项目本地中文化与工作流功能的前提下，评估 `trellis update --dry-run --language zh` 报告的 83 个 “Modified by you” 冲突，并判断安全更新策略。
- Scope: internal
- Date: 2026-11-06

## Findings

### 结论

不能用 `--skip-all` 作为最终更新方案。隔离工作树中的真实模拟显示，它会将 `.trellis/.version` 从 `0.7.0-beta.1` 写成 `0.7.0-beta.4`，但保留（跳过）全部 83 个本地修改文件；其中含工作流、平台命令、技能、agent 定义与上下文注入 hook。这样版本戳会领先于一部分运行时提示与平台配置，不能证明“功能已更新”。模拟日志明确记载了 125 个自动更新、83 个跳过和版本升级成功（隔离预演日志；临时目录已清理）。

beta.4 本身不要求迁移：发布清单的 `breaking`、`recommendMigrate` 都是 `false`，`migrations` 为空（`packages/cli/src/migrations/manifests/0.7.0-beta.4.json:1-8`）。因此不应使用 `--migrate`，也不应使用会覆盖本地内容的 `--force`。

### 必须语义合并的冲突类别

| 类别 | 代表路径 | 原因与保留要求 | 若只跳过的实际影响 |
| --- | --- | --- | --- |
| 语言配置 | `.trellis/config.yaml` | 当前仅有注释的 `# language: en`，实际默认是英文（`.trellis/config.yaml:18-38`）；beta.4 中文模板则使用真实键 `language: zh`（`packages/cli/src/templates/trellis/config.zh.yaml:20-33`）。保留现有本地配置项，改为真实 `language: zh`，并纳入中文模板新增说明。 | `--language zh` 只是本次命令覆盖，源码明确说明它不写回 config（`packages/cli/src/commands/update.ts:2123-2141`）；下次不带参数的更新和 Python CLI 文案仍可能回到英文。 |
| 运行时工作流 | `.trellis/workflow.md` | 这是整体哈希管理的运行时合同，需以 beta.4 的 `workflow.zh.md` 为基础，保留本地已验证的 inline/PRD/交付状态与平台路由。现有文件已含 Codex inline 状态（`.trellis/workflow.md:199-210`）、跨平台子 agent 协议与 DSH 原生子 agent（`:223-230`）。 | 工作流和 SessionStart 读取的 breadcrumb/阶段说明会继续保留旧模板；虽不必然失效，但今后 beta 修订无法落地，且 `.version` 已无法反映内容版本。 |
| 直接影响行为的技能、命令与 agent 定义 | `.agents/skills/trellis-{continue,finish-work,before-dev,brainstorm,check}/SKILL.md`；等价的 `.claude/`、`.cursor/`、`.opencode/`、`.pi/` 文件；`.codex/agents/trellis-check.toml` | 这些路径中有任务启动门禁、PRD v2/复杂度规划、交付状态和检查规则。当前 `finish-work` 已在归档前调用 `task.py delivery-status` 并按结果分流（`.agents/skills/trellis-finish-work/SKILL.md:50-67`）；不得被英文或旧版模板直接替换。需要以 beta.4 中文模板逐项合并，而非保留任一单侧。 | 使用对应平台时仍运行旧提示/门禁；尤其 `.agents` 是 Codex 的实际技能入口，跳过会遗漏以后模板的功能修订。 |
| 上下文注入 hook 与平台扩展 | `.claude/hooks/inject-subagent-context.py`、`.cursor/hooks/inject-subagent-context.py`、`.codex/hooks/inject-subagent-context.py`、`.pi/extensions/trellis/index.ts` | hook/扩展负责将 PRD、JSONL、spec/research 注入子 agent；与 workflow 的多 agent 协议强耦合。当前三份 Python hook 在模拟后仍字节相同，说明 `--skip-all` 没有更新它们，而非“已经通过新版验证”。应同目标共享模板逐项核对保留本地语言与字节/参数约定。 | 子 agent 仍以旧注入机制运行；版本戳升级后很难从 update 结果看出这一漂移。 |
| 本地架构与自定义说明 | `trellis-meta`、`trellis-session-insight` 的 SKILL/引用文件，跨 `.agents/.claude/.cursor/.opencode` | 内容是用户及 agent 判断本地架构、语言、hook 和技能如何维护的依据；它们均位于冲突列表（隔离预演的冲突清单）。应选中文本作为模板基底并合入 beta.4 文档新增事实。 | 不会立刻改变程序执行，但会造成维护路径与实际 beta.4 模板不一致，下一次本地定制更易误改。 |

### 可保留/已可安全自动更新的类别

1. `.trellis/tasks/`、`.trellis/workspace/`、`.trellis/spec/` 是用户数据，更新器也将它们明确标为 preserved（隔离预演的 User data 段）。不得以模板替换。
2. `.opencode/package.json` 被识别为“Deleted by you (preserved)”；继续保留删除决定，不重建该文件。
3. 模拟计划的 125 个 `Template updated (will auto-update)` 文件可以由更新器依照哈希安全覆盖；例如 `.agents/skills/trellis-start/SKILL.md`、`trellis-channel`、`trellis-meta` 的未本地修改引用及 `.codex` 的 implement/research agent（隔离预演的自动更新清单）。仍应在正式更新后以中文关键字与功能断言回读。
4. 现有 workflow 中已经可见 beta.4 关键能力：inline workflow 避免 JSONL 整理（`.trellis/workflow.md:205-210`），DSH 原生 `trellis-agent-*` 分发与 `trellis_wait` 分流（`:223-230`）。这些是本地合并的价值，不能因机械覆盖而丢失。

### 推荐实施顺序

1. 先将语言设置显式固化为 `language: zh`，但保留其余本地配置；不要依赖一次性 `--language`。
2. 在隔离目录运行 `trellis update --language zh --create-new`，使用每个冲突的 `.new` 获取 beta.4 中文目标内容；绝不对主工作区使用 `--force`。
3. 按上表对运行时类别做三方语义合并：保留本地 PRD/交付/中文增强与 beta.4 新行为；说明性文档可直接采用目标中文模板后补回确有用途的本地说明。
4. 完成后运行新的 dry-run：目标是没有“Modified by you”且模板哈希与 `.version` 同时达到 beta.4；再验证中文 CLI 文案、workflow 状态、`task.py workflow`、`spec_injection.tools: []` 解析及 DSH 模板收集/初始化的相关测试。

## Files Found

- `.trellis/config.yaml` — 当前项目配置，语言键仍被注释。
- `.trellis/workflow.md` — 当前受管运行时工作流，含本地已经合入的 inline、DSH 与子 agent 协议。
- `.agents/skills/trellis-finish-work/SKILL.md` — 本地交付状态检查的实际 Codex 技能。
- `packages/cli/src/commands/update.ts` — 更新器的语言覆盖和冲突处理实现。
- `packages/cli/src/templates/trellis/config.zh.yaml` — beta.4 的中文配置目标。
- `packages/cli/src/migrations/manifests/0.7.0-beta.4.json` — beta.4 的迁移/破坏性元数据。
- `/tmp/trellis-update-check.X9b1hd.log` — 隔离工作树的实际 `--skip-all --language zh` 模拟结果。

## Code Patterns

- `--language` 通过进程环境覆盖语言后再解析模板，但不持久化：`packages/cli/src/commands/update.ts:2123-2141`。
- 工作流中的 inline 与派发状态是运行时 breadcrumb 的一部分，不是说明性文本：`.trellis/workflow.md:199-242`。
- 交付检查是归档前的行为门禁：`.agents/skills/trellis-finish-work/SKILL.md:50-67`。

## Related Specs

- `.trellis/spec/cli/backend/commands-update.md` — whole-file `workflow.md`、冲突分类、`--skip-all`、`--create-new` 和 hash 刷新合同。

## Caveats / Not Found

- 该审计只读检查了主工作区和 `/tmp/trellis-update-check.X9b1hd` 的模拟；未在主工作区执行更新、未创建 `.new`，也未改动任何项目配置。
- 83 个冲突横跨多个平台；不能根据当前机器只使用 Codex 就删除 Claude/Cursor/OpenCode/Pi 的合并步骤，因为它们是仓库中受管的跨平台发布内容。
- `.version` 仅表示更新器写入版本；它不证明被跳过的本地文件已吸收 beta.4 内容，需以最终 dry-run 和功能测试共同验收。

## 后续实施与最终复核

实际更新已使用 `--create-new --language zh` 生成 83 份候选并创建项目备份；逐项审查后已合并，未遗留 `.new`。项目配置在保留多包与默认包设置的同时显式启用 `language: zh`，工作流和 Pi 扩展吸收必要更新。相关安装说明及 canonical 模板已对照实际 CLI 修正。最终重建 CLI 后无参 dry-run 显示项目与 CLI 均为 `0.7.0-beta.4`，仅 `.trellis/config.yaml` 因保留本地配置被标为用户修改；`.opencode/package.json` 的用户删除仍受保护。不要伪造模板哈希消除该配置提示。
