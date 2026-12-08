---
id: trellis-cross-stack-testing-discovery
type: trellis-doc
title: 跨技术栈测试流程识别与确认说明
status: draft
references:
  - trellis-cross-stack-testing-workflow-prd
  - trellis-cross-stack-testing-workflow-design
---

# 跨技术栈测试流程识别与确认说明

这是待审核的识别契约，尚未实现自动探测器或运行下列样例。实施时将可复用部分随 `.trellis/spec/test/discovery.md` 分发，bootstrap 与入口缺失/变化时读取；日常 Task 只读已适配的 index.md 及必要引用，不重复全栈识别。本文的路径、命令是条件线索，不是拿到任何项目都执行的清单。

## 识别算法与停止条件

1. **确定范围**：读取项目说明、Spec 索引、工作区/模块配置，按包定位工作目录。一个仓库可同时包含多种技术栈，不把根目录语言当作全部项目的语言。
2. **发现候选**：查已有测试规范，再查包清单、构建配置、测试配置和少量实际测试；跳过第三方/构建输出目录。文件名或依赖声明仅作为线索。
3. **沿入口查到底**：从文档、Make/Task/Just 脚本、CI 的实际命令追到被调用脚本和测试工具，核对工作目录、参数、环境、范围和清理。不把 `make test` 一类包装器名称当成其实际覆盖范围。
4. **核对测试语义**：读代表性用例的实际断言、依赖和数据边界，识别单元/集成/系统、标签/目录分组和缺口；不能凭 `.test`、`*Test` 或 `integration` 文件名直接定性。
5. **按需验证**：只有能消除当前入口判断缺口且环境安全时才执行检查。先读配置确认副作用；collect/list/help/构建也可能加载项目代码、插件或下载依赖，不视为无副作用。缺依赖、凭证或外部资源授权时不安装/连接后猜测成功。
6. **写入项目约定**：在 test/index.md 或明确引用中记录真实入口和证据范围。已找到说明、可追踪入口、使用范围、条件及未验证项后结束，不默认全量回归或补覆盖。

## 技术栈识别矩阵

优先使用仓库已经配置的包装命令、锁定环境与 CI 参数。下表中的原生命令只在证据支持且无项目包装入口时成为候选；均不是接入时自动执行的默认命令。

| 技术栈 | 看哪些证据 | 怎样确认入口与范围 | 常见误判 |
| --- | --- | --- | --- |
| Node/TypeScript | package.json scripts、packageManager/锁文件、workspace、测试配置、实际测试和 CI | 追 scripts 的真实命令，区分测试与 watch；确认包目录和单文件/模块参数；按配置确认 Vitest/Jest/Node test 等 | 有 package.json 不等于有测试，不能一律 npm test；静态 typecheck 不是单元测试 |
| Python | pyproject.toml、pytest.ini/pytest.toml（按版本）、tox.ini/setup.cfg、tox/nox/Make、依赖文件、测试和 CI | 核对实际 pytest/unittest/其他框架及配置、解释器和环境入口；项目使用 uv/Poetry/tox 时沿用包装器。pytest 可按证据使用 collect-only，unittest 可按项目使用 discover；收集会导入代码，先查副作用 | pyproject.toml 不证明 pytest；pytest 不天然区分单元/集成；有 marker 不证明在任何阶段必跑 |
| Java/Kotlin + Maven | pom.xml、父 POM/模块、mvnw、Surefire/Failsafe 配置、profiles、实际测试、CI | 查有效插件绑定、跳过项和 profile；Surefire 常在 test 阶段，已配置的 Failsafe 集成验证应走项目 verify 链，包含准备/清理；按仓库约定用 wrapper | mvn test 不能证明集成测试已跑；不能默认存在 Failsafe，不能只跑 integration-test 而省略清理/结果核对 |
| Java/Kotlin + Gradle | build.gradle/build.gradle.kts、settings、gradlew、Test task/source sets/test suites、CI | 读取实际 task、标签/过滤、dependsOn 与环境；核对 test/check/custom task 范围，integrationTest 仅在已定义时引用 | 不默认所有 Gradle 项目都存在 integrationTest；check 覆盖取决于任务图 |
| Go | go.mod/go.work、*_test.go、build constraints、测试中的环境/short/skip、Make/CI | 查包和构建标签，区分项目包装入口与 go test 的包范围；必要时按配置列出测试/执行代表性包；外部 test package 仅是可见性边界 | *_test.go 或 package xxx_test 不能证明它是单元/集成；不默认 go test ./... 覆盖所有模块和集成环境 |
| Rust | Cargo.toml workspace/members、features、test 配置、src 与 tests、cargo aliases、CI | 查真实 cargo 命令及 package/target/features；src 常放单元、tests 常放集成，但还要核对目标定义与实际边界；按项目需要区分 doc tests | 不默认 cargo test 已覆盖所有 feature/平台；tests 目录不代表连接真实数据库；编译/no-run 不等于执行通过 |
| .NET | *.sln/项目文件、Directory.Build.*、global.json、runsettings、测试 SDK/框架依赖、CI | 查目标项目、SDK/runner、过滤和命令；按实际 dotnet test 或项目脚本确认选择与结果，版本/runner 的参数以本项目为准 | 不靠 *Tests 项目名断言它是单元测试；不假设所有 SDK/runner 参数相同 |
| C/C++ + CMake/CTest | CMakeLists.txt、presets、enable_testing/add_test、测试框架、构建脚本和 CI | 查注册用例、构建目录/preset、labels/fixtures 与环境；已有构建可按条件用 ctest -N 列举，运行仍走项目构建/测试流程 | CMake 存在不证明已注册测试；ctest -N 仅列举，不证明可运行或通过 |
| 其他或自定义工具 | 项目文档、Makefile/Taskfile/justfile、CI 和脚本 | 继续追实际命令与用例，不在已知矩阵中就明确尚未确认，再按必要范围查证或提问 | 不因语言未列出就假定不支持，也不猜一个通用 test 命令 |

## CI 的识别单独核对

识别已有仓库 CI 配置与被 include/调用的脚本，读取 triggers/rules、分支、工作目录、实际命令、依赖和清理。仓库只有 Git remote 时不能推断服务端流水线存在；仓库没有 CI 文件也不能断言服务端未配置。缺少服务端可访问证据时明确“仓库内未发现，服务端未核实”。

区分配置声明与实际生效：固定快速组/发布组来自项目约定；没有分流时记录当前全量配置及建议，不直接声称已提速。不从源分支的检查结果推断合并候选已测，也不从 CI 文件存在推断必需合并门禁生效。

## 无设施、冲突与记录格式

没有测试工具/用例时保留通用方法正文，写明未建立及对当前工作的影响，不创建假的执行入口。配置、文档和 CI 不一致时核对调用路径；过时说明可按证据修正，真实产品取舍留给用户。无关历史缺口单独记录，不自动转成设施建设或 CI 改造。

项目事实按需用一张小表保存：所属包与工作目录、用途、实际命令、配置/脚本证据、依赖与范围、结果状态。状态使用普通文本：未建立、已发现未执行、执行失败（区分准备/断言）、跳过、已执行通过。它不是新增 Task 状态，也不要求每条测试另建证据文件；有用例被过滤掉就说明结果实际覆盖的范围。

## 两个条件示例

Python 项目中 CI 运行 `uv run pytest tests/api -m integration`：应继续核对 uv 环境和 pytest 配置、marker 定义、api 用例是否实际连测试数据库及清理。若成立，记录为该包的候选集成入口；缺数据库时写已发现未执行。不能把它替换成 npm test，也不能把收集到用例写成集成通过。

Maven 项目在 POM 的特定 profile 配置 Failsafe，而 CI 通过 wrapper 执行 verify：应保存 profile 与 wrapper 参数，核对 prepare/cleanup 和结果检查；不能仅运行 test 后宣称同一集成集合已通过。示例是识别方法，不证明任意 Maven 项目都有该 profile。

## 工具行为的官方依据

下列文档用于核对工具能力，实际项目版本和配置优先；不要求每次接入重新联网查看全部资料。

- [pytest 配置发现与配置文件](https://docs.pytest.org/en/stable/reference/customize.html)：候选配置、testpaths、按配置确定入口；发现配置不等于执行。
- [Maven Surefire](https://maven.apache.org/surefire/maven-surefire-plugin/) 与 [Failsafe](https://maven.apache.org/surefire/maven-failsafe-plugin/)：test 与 integration/verify 生命周期，以及清理阶段区别。
- [Gradle JVM 测试](https://docs.gradle.org/current/userguide/java_testing.html)：Test task、自定义集成任务与 check 依赖需要实际声明。
- [Go test](https://pkg.go.dev/cmd/go#hdr-Test_packages)：按包和 *_test.go 发现执行，具体标签/环境仍取决于项目。
- [Cargo 测试](https://doc.rust-lang.org/cargo/guide/tests.html)：src 与 tests 的常见分布；实际目标/features 仍须查项目。
- [.NET test 官方文档源](https://github.com/dotnet/docs/blob/main/docs/core/tools/dotnet-test.md)：SDK 与 runner 决定实际命令参数，按项目核对。
- [CTest](https://cmake.org/cmake/help/latest/manual/ctest.1.html)：show-only 只列举，不执行测试。
