---
id: learning-python-design-plan
type: learning-plan
title: 结合 Trellis 源码学习 Python 设计
status: draft
---

# 学习目标与当前进度

用户目标：学习 `python-design`，阅读中文译文，并通过 Trellis 实际代码理解设计原则。用户已明确不创建 Trellis Task，作为学习记录保存。

## 可观察的学习目标

- 能用任务读取路径解释深模块、信息隐藏、类型优先各自在解决什么问题。
- 能区分 `TypedDict`、冻结数据类与运行时校验的职责。
- 能判断哪些错误应保留，哪些情况可以通过操作语义变成正常结果。
- 能对一个新的小例子提出模块边界建议，并解释改动的收益和代价。

## 已知起点与证据

- 用户明确希望直接讲解并提供中文翻译；本轮先提供解释，不把阅读视为掌握证据。
- 尚未收到概念练习作答，Python 基础和独立判断能力均未验证。
- `evidence.jsonl` 暂时为空；只在真实作答与评价发生后追加记录。

## 学习路径

| 知识项 | 前置 | 当前状态 | 学习材料 |
| --- | --- | --- | --- |
| python-design.data-access | 基本函数调用、字典和循环 | 已准备讲解，理解待验证 | 源码讲解中的任务读取路径 |
| python-design.deep-modules | python-design.data-access | 理解待验证 | 深模块与信息隐藏 |
| python-design.type-contracts | 字段、类型标注 | 理解待验证 | TaskData、TaskInfo、read_json_checked |
| python-design.error-semantics | 函数返回值、异常 | 理解待验证 | run_git、mkdir、workflow 清除 |
| python-design.boundaries | python-design.deep-modules | 理解待验证 | tasks、io、types、task_queue 的职责 |
| python-design.output-parsing | 字符串切片 | 理解待验证 | Git 输出中的空白语义 |

## 当前安排

本轮已准备完整译文、九条原则的源码对应说明；对话先围绕任务读取例子讲清前三条。首个学习小步预计 15～20 分钟，用户可以调整节奏。

下一步：用户回答源码讲解末尾的开放题后，再根据表现决定继续类型细节，还是先补函数调用、生成器或字典的前置知识。未收到回答前，不作通过判定。

建议复查日期：2026-12-08。复查题：不看资料，说明为什么任务扫描和标题默认值应集中在数据访问模块，再说出类型标注无法替代哪一种校验。这是人工复查建议，没有设置提醒或自动任务。

## 资料入口

- [完整中文译文](translation.zh.md)
- [结合 Trellis 的源码讲解](source-examples.zh.md)
- [英文技能原文](../../.agents/skills/python-design/SKILL.md)
