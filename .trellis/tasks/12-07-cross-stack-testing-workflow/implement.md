---
id: trellis-cross-stack-testing-workflow-implementation
type: trellis-doc
title: 跨技术栈测试流程实施与验证计划
status: draft
implements:
  - trellis-cross-stack-testing-workflow-prd
depends-on:
  - trellis-cross-stack-testing-workflow-design
---

## 当前阶段与激活前条件

用户已明确批准实施，Task 已进入 in_progress。本文保留已审核的执行计划；具体实现、测试证据和未解决项见 [验证记录](verification.md)。代码未提交、未发布，用户验收与自动检查分开，规划/规范仍为 draft。

- [x] 完成 PRD 收敛、规划画像、planning-status 与上下文清单 validate。
- [x] 已展示最新规划摘要；用户随后明确回复“开始执行吧”批准实施。
- [x] 已确认基线并 start，读取适用 Spec，函数修改前完成影响分析并保留其他修改。

## 有序实施清单（待批准后执行）

1. **测试规范正文（R1、R3.2、R4）**：提供中英文 Spec 模板，固定生成 `.trellis/spec/test/index.md`，按 design 内容契约写完整单元测试、集成测试、开发阶段与 CI 规则、选测、隔离清理正文，再适配项目事实。正文以 research/test-spec-preview.md 的来源映射和预览为审核依据，不复制 DS-Bot 路径、身份和具体平台示例。另将 research/test-discovery.md 中可复用的算法/技术栈矩阵形成初始 test/discovery.md 并由 bootstrap 引用，至少覆盖 Node/Python/Maven/Gradle/Go/Rust/.NET/CMake 以及自定义回退。不能只有识别指引或命令清单；不另建 `.trellis/testing.md`、重复 Skill 或注册配置。
2. **接入与升级（R1、R3.1、R4.1）**：init 的 Spec 分发在各目标不存在时写入 test/index.md 和 discovery.md，已有文件保护；bootstrap 据实补命令和方法、链接原有外部规范。update 更新读取/补齐入口，不覆盖项目 Spec；旧项目按授权补齐固定入口并报告是否实际落盘。joiner 使用固定入口；保护自定义 workflow。
3. **Task 规划与读取（R2.1、R2.3、R2.5）**：接通 start/brainstorm、before-dev/implement 与上下文整理，明确轻量/复杂任务的记录位置。保持 PRD 核心章节与创建时空 manifest，复用现有 JSONL 和注入预算，覆盖内联与回退读取，不新增 Task 字段。
4. **Task 选测、检查与收尾（R2.2、R2.4、R3.2、R3.3）**：接通 check/finish-work、平台及 channel Agent；使用实际差异与候选测试核对断言，图谱不可用时回退。替换机械的“新函数就加测试”等要求为按行为与风险判断，保留原有必要检查；处理复用、相关变化后重跑、未完成验证和清理，不自动改造下游 CI。
5. **副本与兼容（R2.5、R3.1、O5）**：同步本仓库相关运行副本、中英文及适用平台入口，保留原元数据和用户内容；本地 Skill 有修改才运行来源标签 check，不改系统/插件缓存。
6. **集成复核**：使用 trellis-check 独立核对 O1—O5、职责边界、加载与实际执行证据，修复本 Task 问题；该步骤只在实施获批后派发。

## 验证场景与通过条件

| 场景 | 通过条件 | 对应结果 |
| --- | --- | --- |
| 已有 docs/testing.md 或开发说明章节 | 存在 test/index.md 固定入口，链接原有章节并补缺少规则，正文不复制，后续上下文可到达 | O1、O3 |
| 已有测试但没有说明，包含非 Node 技术栈 | test/index.md 包含单元/集成方法和 CI 阶段，按真实配置适配；不强制 npm，未执行项明确 | O1、O2 |
| 跨技术栈识别与命令范围 | 用不同栈的配置/脚本/CI 样例核对入口追踪，验证 pyproject 不等于 pytest、Maven test 不等于集成、Gradle 自定义任务须已声明等误判分支；文档随模板落盘且 bootstrap 可到达 | O2、O5 |
| 没有测试设施、缺环境或既有失败 | test 入口仍有通用方法正文，项目缺口据实列出；不产生空测试体系、虚构命令或全面治理动作 | O1、O2 |
| 多包、职责分散、真实冲突或陈旧入口 | 总入口链接各包说明，按需修正；实质冲突明确待决定，不覆盖原文 | O1、O2、O3 |
| 单元/集成/CI 规范正文 | 对照 design 内容契约逐项复核方法、边界、阶段输入/输出，防止只验证文件存在或关键词 | O1、O5 |
| 代表性普通变更 | 读取说明，结合调用方核对测试断言，运行已有入口；不默认全量回归或独立报告 | O3、O4 |
| 有/无可用图谱，配置/数据库边界 | 图谱仅提供候选，源码/框架回退可用；缺必要环境不报全通过 | O3、O4 |
| 主会话、子 Agent、channel、内联与读取回退 | 指向同一说明，实际加载存在内容；缺文件/截断可补读，不静默当已读 | O3、O5 |
| 结果复用、相关代码再变更、必需零用例/全跳过 | 适用结果复用；受影响检查重跑；无有效执行不能判成功 | O4 |
| 无关历史覆盖缺口与本次相关缺口 | 前者不扩大完成条件；后者被 Task 解决或明确阻塞 | O2、O4 |
| init/update/joiner、语言与自定义 workflow | 分发及引用一致，原有规范/CI/自定义得到保护，未自动采用部分明确 | O2、O5 |
| 无 Git/无远端/已有 CI/缺 Runner 或凭证 | 正确识别已有约定，不生成臆测 CI，不冒充远端生效 | O2、O4、O5 |
| 失败/超时/取消与清理 | 释放本次资源，保留用户资源；实际结果与清理分别有依据 | O4、O5 |

## 实施后的验证入口与证据边界

沿用本仓库 pnpm/Vitest，不把这些命令推广为下游项目要求。

- 在现有 init、joiner、update integration tests 中覆盖真实临时项目的分发、引用与内容保护；检查非 Node 和已有外部规范样例，不只搜模板关键词。
- 技术栈配置样例至少覆盖上述识别矩阵；样例审查证明证据推导正确，不冒称已运行对应生态。实际可用环境中执行有代表性的非 Node 隔离样例；缺少 SDK/运行环境时报告未执行分支，不擅自安装全部工具，也不以模板关键词声称全栈通过。
- 在 scripts/context 集成测试中验证 JSONL 实际加载、内联/子 Agent 回退和空 manifest 兼容，不以“文案包含要求”证明执行已经发生。
- 通过隔离样例项目的真实测试命令验证说明入口可用、成功/失败/跳过的结果区别及清理。Agent 是否正确选择相关断言另用代表性样例复核，不将注入文档或候选列表等同于充分验证。
- 模板与 bundled-skill/common-i18n/平台回归覆盖中英文、Spec 模板初次生成、用户所有权保护与引用一致性；CI 只验证指导边界，不调用远端。
- 执行受影响测试后运行 `pnpm lint`、`pnpm typecheck`、`pnpm build`；相关 Python 改动按需做类型/语法检查。更广回归仅在共享分发影响或具体失败证据需要时运行，区分本 Task 与既有失败。
- 运行 `pnpm check:prd-contract` 检查模板协议；本地 Skill 有修改时运行 `python3 /Users/blank/.codex/skill-management/label_skill_sources.py --check`，只修已授权范围。

上述入口为已审核的验收计划；实际执行结果以 verification.md 为准，其中明确记录了1092项组合测试的一项既有/环境相关失败，不把计划当作已通过。

## 证据、清理与回滚

使用已有测试代码、工具结果和交付说明记录实际命令、被测版本、覆盖与未验证项；有意义时报告数量，不新增证据平台。临时项目、子进程和数据由本测试清理；涉及 Playwright 时遵守 try/finally、进程退出与克隆目录核查，不触碰用户正式资源。

必要验证通过后，按实际授权处理提交/归档，提交前 detect_changes；仅包含本 Task 改动。回滚仅撤回新增初始规范模板与相关入口，保留项目权威说明、既有测试和其他工作。未发布时不声称公开 CLI 已包含该能力。
