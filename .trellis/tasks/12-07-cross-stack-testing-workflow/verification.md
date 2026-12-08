---
id: trellis-cross-stack-testing-verification
type: trellis-doc
title: 跨技术栈测试流程实现与验证记录
status: draft
implements:
  - trellis-cross-stack-testing-workflow-prd
references:
  - trellis-cross-stack-testing-workflow-design
  - trellis-cross-stack-testing-workflow-implementation
---

# 实现与验证记录

## 提交前的实现状态与范围

用户明确回复“开始执行吧”后，本 Task 已从 planning 进入 in_progress。工作区位于 `/Users/blank/wangliang/gitcode/Trellis`，实施基线 HEAD 为 `b7bf35d0`，当前分支 main。工作区原先已有大量未提交修改，包含本功能所复用的 ThinkRail 元数据生成；本轮按文件/片段保留，不把其他平台目录删除或其他 Task 的修改恢复、提交或归档。

本记录保存提交前的验证与限制，后续本地提交以 Git 日志为准，不等同于用户验收。代码已实现，源模板与本仓现存运行入口已同步。项目测试规范及其身份保持 draft；用户尚未验收。未提交、未推送、未发布 CLI、未操作下游项目或真实 CI。Task 未完成归档。

## 实际行为

- init 为前端、后端、全栈、多包及远端 Spec 分支生成共享 `.trellis/spec/test/index.md` 和 `discovery.md`，支持中英文，复用 ThinkRail 规范元数据生成。
- 规范正文包含单元、真实边界集成、TDD、按影响选测、用户最终五阶段规则、CI 分工、环境与清理、Task 使用方法，含时间格式与重复订单两个行为示例。
- discovery 包含 Node、Python、Maven、Gradle、Go、Rust、.NET、CMake/CTest 与自定义入口的证据、确认方式和误判；没有实现新的跨语言测试运行器。
- 已有两份规范即使 force re-init 也保留。远端显式覆盖时，先捕获这两个精确路径，再在成功覆盖后原子恢复、移除其远端托管 hash；其他 Spec 仍遵循原有显式覆盖语义。捕获时机涵盖显式参数与交互选择 Overwrite。
- bootstrap 先读 discovery 后适配 index，joiner 使用固定入口。update 不覆盖项目自有 Spec；旧项目由升级后的流程入口提示按授权补齐。
- start/brainstorm/before-dev/implement/check/finish-work、共享 pull-based、channel runtime、Codex 和 Claude 直连及 Class-1 注入 prompt 已接入固定入口。旧 Task 清单漏项或 hook 未运行时也有读取提示。当前 Codex hook 使用独立 builder，原文件未被不必要覆盖。
- 规划只整理真实路径，Task 默认空 manifest 不变；普通需求只写预期/必要边界/验证，复杂安排仍用现有 design/implement。结果复用、缺环境、零用例/全跳过与清理不被当作全部通过，不新增测试生命周期或证据系统。

## 验证结果

| 检查 | 实际结果 | 证明范围 |
| --- | --- | --- |
| init、joiner、init主回归、init/update语言切换四文件 | 79/79 通过 | 真实临时项目生成、两文件保护、多包、remote、交互覆盖与update保留 |
| Codex模板与context-injection-limits两文件 | 61/61 通过 | 临时项目真实JSONL引用测试规范，Python实际读取正文与PRD；Codex分发入口 |
| 最终组合：test/templates 全目录、regression、init四文件、context limits、ThinkRail generation | 33文件，1091通过、1失败，共1092 | 跨平台分发、语言、元数据、真实hook与当前测试功能；整体并非全绿 |
| 上述失败用例单独运行 | 1通过、528未选 | 该用例在独立运行可通过，不能据此宣称其已修复 |
| 完整regression文件独立重跑 | 528通过、1失败，共529 | 再次出现同一既有session升级提示问题，不再无依据重复运行 |
| pnpm lint / 最终CLI lint | 通过 | TypeScript源与测试lint，core初轮未变化复用结果 |
| pnpm typecheck / 最终CLI typecheck | 通过 | core构建及最终CLI静态类型 |
| pnpm build（最终版本） | 通过 | core/CLI编译，模板复制到dist |
| i18n:check | 105份翻译，0缺失、0漂移、0结构问题、0Python问题 | 语言模板一致性；不等于实际远端执行 |
| pnpm check:prd-contract | 通过 | PRD/工作流协议未被破坏 |
| task.py validate | 两份清单各7个真实条目，通过 | 当前Task规范/研究路径实际存在 |
| 本轮diff与项目规范检查 | 通过 | 无空白错误，新增项目规范身份、类型、draft、相对链接及唯一ID正确 |

较早的子集结果已经包含在组合测试中，不相加为新的用例总数。

## 唯一未解决的回归结果

`test/regression.test.ts` 的 `[session-update-hint] a stale .trellis/.version reaches the user through the first-reply notice` 在组合及整个regression文件中未通过，在单独选该用例时通过。期望 first-reply notice 包含升级提示，实际未包含。

失败测试及它调用的 session-start 源文件未被本轮修改；相关源码与实施基线hash相同，本轮regression差异只在测试规范hook回退断言。独立审查认为不经过本次init、测试规范分发或上下文读取路径，不影响本功能O1—O5；按既有/顺序或环境相关问题记录，不为凑绿修改无关逻辑。整套回归仍不得称全绿。

## 真实非 Node 样例与打包CLI冒烟

Python 3.15 标准库 unittest + sqlite3 隔离样例：4个单元/真实内存SQLite集成测试通过；故意把时间标签改错后，选定2项中1项按预期失败；空集合被识别为0用例，本版本退出5。说明发现命令、运行结果、失败和零用例必须区分，不能硬编码某一工具版本的退出语义。没有安装其他框架或连接用户数据库。

最终构建后的 `packages/cli/bin/trellis.js` 在只有 Python manifest、没有 Node package.json 的临时项目中实际执行中文 init：两份规范和bootstrap引用落盘；再次force init 后，含 BOM/CRLF 的团队自定义规范逐字节保留；生成的Codex角色包含固定测试入口。两次CLI进程均退出0。

没有实际执行 Go、Rust、Maven、Gradle、.NET 或 CMake 生态样例；它们的识别规则已进行内容与官方文档依据核对，不将矩阵存在冒称全栈测试通过。没有远端 CI、生产部署或用户人工验收结果。

## 独立审查与资源清理

独立 trellis-check 审查并修复了 remote交互覆盖时机、Claude直接入口及Class-1实际hook读取回退、源brainstorm文案遗漏，并增加相应回归。本功能没有尚未修复的已确认缺陷；保留上述回归未全绿限制。

真实CLI、init集成、Python样例均使用测试拥有的临时目录，正常/失败路径执行清理；样例与CLI临时目录已核实删除，同步子进程均已等待退出，系统进程检查未发现本轮Vitest或样例CLI残留。未启动浏览器，也未操作用户浏览器。

GitNexus刷新产生的AGENTS/CLAUDE受管块变更与额外gitnexus技能，已在核对实施基线后清理，只撤回本轮分析器副作用。现有用户变更保留。

本地技能来源check已运行：其9处needs-update属于用户全局或其他项目，与本Task无关，未擅改；没有在本项目发现需修的标签记录。没有复制来源脚本/配置。
