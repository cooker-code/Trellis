---
name: trellis-before-dev
description: "在实现开始前发现并注入 .trellis/spec/ 中的项目专属编码规范。读取目标包的 Spec 索引、开发前检查清单和共享思考指南。适用于开始新的编码任务、编写代码前、切换包或需要刷新项目约定与标准时。"
id: trellis-skill-before-dev
type: skill
title: Trellis 开发前规范加载
status: active
---

在开始 task 前读取相关开发规范。

执行以下步骤：

1. **读取当前 Task 产物**：
   - `prd.md`：面向人的“目标、需求、用户可见结果”合同
   - `design.md`（如存在）：技术设计
   - `implement.md`（如存在）：执行顺序和验证计划

   本次要新建或修改的普通 Trellis Markdown 也要按职责准备元数据：PRD 使用 `trellis-prd`，长期规范/指南使用 `trellis-spec`，设计、计划、调研、报告和工作记录使用 `trellis-doc`。保留已有字段和正文；技能或工具协议文件继续遵循原协议。

2. **发现包及其 Spec 层**：
   ```bash
   python3 ./.trellis/scripts/get_context.py --mode packages
   ```

3. 根据以下信息**判断哪些 specs 适用于当前 Task**：
   - 正在修改哪个包（例如 `cli/`、`docs-site/`）
   - 工作类型（后端、前端、单元测试、文档等）
   - Task 产物中引用的任何 Spec/调研路径

4. **读取每个相关模块的 Spec 索引**：
   ```bash
   cat .trellis/spec/<package>/<layer>/index.md
   ```
   遵循索引中的 **“开发前检查清单”** 部分。

5. **读取开发前检查清单中列出的、与 Task 相关的具体规范文件**。索引不是终点——它会指向真正的规范文档（例如 `error-handling.md`、`conventions.md`、`mock-strategies.md`）。阅读这些文件，理解编码标准和项目模式。

6. **始终读取共享指南**：
   ```bash
   cat .trellis/spec/guides/index.md
   ```

7. **编辑代码前加载项目测试规则。** 存在时读取 `.trellis/spec/test/index.md`；它是固定入口，不依赖 packages 输出把 test 当作业务包。普通 Task 依据该规则选测，不重复做跨技术栈识别。只有项目接入、入口缺失／损坏／截断或相关测试／配置／CI 证据冲突时，才读取存在的 `discovery.md` 并核对该具体缺口。旧项目两者皆无时使用既有测试文档并报告缺口；不得虚构命令或把无关测试体系建设扩大为本 Task。

8. **对于非简单 Task，在编写代码前先说明变更边界。** 非简单 Task 是指它会修改多个文件、跨越层级、变更公开接口，或编辑你并非刚刚编写的代码。写明：
   - 当前行为与应有行为之间最小的缺口
   - 该行为实际所在的位置（而非最容易拦截它的位置）
   - 预计修改的文件，以及每个文件为何必要
   - 本 Task 明确不做的内容
   - 如果需要本地重构，如何证明它没有改变行为

   小而范围明确的变更不需要这一步，可以直接实施。

   如果实际范围显然更大，在继续前说明原因；不要自行扩大变更范围。

9. 理解需要遵循的编码标准和模式，然后再开始开发计划。

此步骤在编写任何代码前都是**强制要求**。
