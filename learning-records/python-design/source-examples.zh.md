---
id: learning-python-design-source-examples-zh
type: learning-guide
title: 用 Trellis 任务读取代码理解 Python 设计原则
status: draft
parent: learning-python-design-plan
references:
  - learning-python-design-translation-zh
---

# 从“列出任务”开始理解 Python 设计

阅读对象：希望通过 Trellis 实际代码理解 Python 模块设计的学习者。本文核对于 2026-12-07 的本地工作区，源码片段均为注明出处的节选；反例和练习情境另行标注。索引用于定位，具体行为以读取的当前源码为准。

配套资料：[中文译文](translation.zh.md)、[学习计划](plan.md)。英文技能的示例只是设计演示，字段和默认值不一定与当前源码相同。

## 先明确正在解决什么问题

执行 `python3 .trellis/scripts/task.py list` 时，程序要找出未归档任务并展示标题、状态和负责人。

它至少要知道：任务目录在哪、怎样排除归档、JSON 如何读取、标题缺失时怎样回退、读取失败时怎么处理。这些规则如果被每个命令复制一遍，改一条规则就得找很多地方。

当前代码把工作分成几层：

| 实际文件 | 负责的事情 | 调用者能获得什么 |
| --- | --- | --- |
| [task.py](../../.trellis/scripts/task.py) 的 `cmd_list` | 解释命令选项、筛选、展示 | 命令行结果 |
| [common/tasks.py](../../.trellis/scripts/common/tasks.py) | 遍历未归档目录、将任务数据转成对象 | `TaskInfo` |
| [common/io.py](../../.trellis/scripts/common/io.py) | 读取、解析、写入 JSON，区分读取失败原因 | 数据和失败原因，或写入成功与否 |
| [common/types.py](../../.trellis/scripts/common/types.py) | 定义任务数据和对象的结构 | 可被代码和类型检查器使用的字段约定 |

`TaskInfo` 是数据类名，表示“加载后的任务信息”；`TypedDict` 用于向静态类型检查器描述字典结构；`Iterator[TaskInfo]` 表示可以逐个产出任务对象的迭代器。

## 1. 深模块：调用者不需要重复掌握加载细节

在 `task.py` 的 `cmd_list` 中，实际第 658 行是：

```python
all_tasks = {t.dir_name: t for t in iter_active_tasks(tasks_dir)}
```

这是一行字典推导式：调用 `iter_active_tasks` 逐个取得任务 `t`，用目录名作为键，用任务对象作为值。

调用者不必在这里写目录过滤、JSON 解码、标题默认值。承担这些工作的函数在 `common/tasks.py`，其中 `iter_active_tasks` 的实际实现为：

```python
def iter_active_tasks(tasks_dir: Path) -> Iterator[TaskInfo]:
    """Iterate all active (non-archived) tasks, sorted by directory name.

    Skips the "archive" directory and directories without valid task.json.

    Args:
        tasks_dir: Path to the tasks directory.

    Yields:
        TaskInfo for each valid task.
    """
    if not tasks_dir.is_dir():
        return

    for d in sorted(tasks_dir.iterdir()):
        if not d.is_dir() or d.name == "archive":
            continue
        info = load_task(d)
        if info is not None:
            yield info
```

`yield info` 表示先把一个任务对象交给调用者，需要下一个时再继续执行。这里的“活跃任务”按实现指未归档目录中的任务，不等于只保留 `status == "in_progress"`。

深模块的“深”，指简单接口背后承担了有价值的处理。它不要求把整个系统写成一个很长的函数。

## 2. 信息隐藏：让一处代码负责一种内部约定

`common/tasks.py` 的 `load_task` 第 50 行开始，把读到的字典转换为对象。下面是其中连续的字段节选：

```python
title=data.get("title") or data.get("name") or "unknown",
status=data.get("status", "unknown"),
assignee=data.get("assignee", ""),
priority=data.get("priority", "P2"),
children=tuple(data.get("children", [])),
```

假设某个任务只有 `name`，没有 `title`：调用者仍然可以读取 `task.title`，不用在自己的文件里再写一次回退规则。

如果以后明确决定修改标题回退规则，统一入口让改动集中在这里。这个收益有边界：当前也保留 `task.raw` 供不常用字段和写回使用，因此并没有完全隔离底层字典。直接读取 `raw` 的调用者仍可能了解文件字段。

**两条原则的区别：**深模块关心调用是否简单、内部是否承担了足够的工作；信息隐藏关心哪一种设计决策由哪一个模块掌握。它们相互支持，但不是同一个检查问题。

## 3. 类型优先：先明确交给调用者的是什么

实际的 `TaskInfo` 定义在 `common/types.py` 第 58 行。下面保留装饰器和全部数据字段，省略其文档字符串及后续属性方法：

```python
@dataclass(frozen=True)
class TaskInfo:
    dir_name: str
    directory: Path
    title: str
    status: str
    assignee: str
    priority: str
    children: tuple[str, ...]
    parent: str | None
    package: str | None
    raw: dict
```

读这段代码，就能知道 `directory` 是路径，`children` 是字符串元组，`parent` 和 `package` 可以不存在。`str | None` 表示值可以是字符串，也可以是 `None`。

另一个类型 `TaskData(TypedDict, total=False)` 描述磁盘任务字典中的已知字段，`total=False` 表示所列字段可以缺省。它的注释明确要求写回时保留原始字典，避免丢弃未列出的字段。

三个容易混淆的事实：

- `TypedDict` 是类型约定，不会自动检查读进来的 JSON。当前 `load_task` 还在运行时调用 `read_json_checked`。
- `read_json_checked` 检查读取、编码、JSON 语法、顶层是否为非空对象，并不完整检查所有任务字段的业务类型。
- `frozen=True` 阻止普通方式给字段重新赋值，例如 `task.title = "新标题"`；`task.raw["title"] = "新标题"` 仍能修改内部字典。修改 `raw` 也不会自动同步已经存入 `task.title` 的值。

因此，“已经有类型”与“外部数据已经校验过”是两个不同判断。`TaskInfo.status` 在当前源码中也是 `str`，不能声称它已经按原文的带判别字段联合类型严格建模。

## 4. 将复杂度收进底层：调用者提出业务要求，底层处理执行细节

原文示例把 Git 失败变成异常。但实际的 `common/git.py` 第 29 行定义为：

```python
def run_git(
    args: list[str],
    cwd: Path | None = None,
    timeout: float | None = None,
) -> tuple[int, str, str]:
```

返回元组依次是返回码、标准输出、标准错误。它统一处理子进程调用、UTF-8 解码和超时传递，但把成功或失败的业务判断留给调用者。

为什么不完全照搬原文？例如当前的 `branch_exists_locally` 要判断“分支存在吗”，非零返回码可以对应否定结果；而其他调用者需要展示错误原因。底层保留信息是有用途的。

同一文件中的 `run_git_retry_index_lock` 进一步统一了锁冲突重试：只在错误提示包含 `index.lock` 时有限重试，其他非零结果直接返回。这样调用者不必复制重试次数和等待间隔。

再看 `common/io.py` 第 120 行的 `write_text_atomic`。它在同目录创建临时文件，写完后通过 `os.replace` 替换目标，并在失败时清理临时文件。调用者只需要传路径和文本。这里把一项写入保护封装起来，避免每个调用者各写一套。但原子替换不等于并发更新不会互相覆盖，也不能据此推导断电后一定持久保存。

## 5. 消除不必要的错误：根据期望结果定义操作

`common/developer.py` 第 73 行创建工作区目录：

```python
workspace_dir.mkdir(parents=True, exist_ok=True)
```

目标是“目录存在”。如果它本来就是目录，目标已满足，无须因为重复调用而失败。权限不足、同名对象是普通文件等情况仍可能报错。

`task.py` 第 542 行清除 workflow 字段时使用：

```python
if data.pop("workflow", None) is None:
    print(colored(t("task.workflow_not_set"), Colors.YELLOW))
```

字段本来不存在时，不抛 `KeyError`，而是提示未设置。这一分支也会覆盖字段值本来就是 `None` 的情况。

相反，任务文件已经损坏不应被当成“没有任务”而毫无提示。`load_task` 会在标准错误输出中警告，再跳过。设计原则要求消除不必要的错误，不能成为吞掉真实故障的理由。

## 6. 保持简单与三次法则：先看有没有同一项规则

实际的 `common/tasks.py` 第 86 行，`get_all_statuses` 直接利用已有遍历器：

```python
return {t.dir_name: t.status for t in iter_active_tasks(tasks_dir)}
```

需要状态映射，就用字典推导式，不必为这个需求引入任务仓库接口、工厂和插件注册机制。

目前至少可以在 `task.py` 的 `cmd_list`、`common/task_queue.py` 的 `list_tasks_by_status`、`common/tasks.py` 的 `get_all_statuses` 看到对统一任务遍历能力的使用。这说明共享入口确实被多处使用；它不证明“三次”是必要门槛。

如果只有两处代码重复了同一项关键安全规则，也可能值得立即集中；如果三段代码只是长得相似、业务变化原因却不同，也不应强行合并。

## 7. 单一职责与模块边界：按变化原因拆分

任务读取路径已经体现了不同的修改原因：

- 改 JSON 编码、解析失败分类或写入策略，主要看 `io.py`。
- 改任务标题默认值、任务目录遍历，主要看 `tasks.py`。
- 改任务对象对外暴露的字段，主要看 `types.py`，并同步构造及使用方。
- 改命令行展示，主要看 `task.py`。

这些边界降低修改时需要理解的范围，但一次功能变更仍可能跨多个模块。例如新增一个需要显示的任务字段，就可能同时涉及类型、加载和展示。

原文中的 300 行、500 行只是提示，不是强制拆分线。当前 `task.py` 本身很大，不能据此宣称项目所有文件都已符合指南，也不能仅凭行数就判断应如何拆分。

## 8. 共享基础能力：让修改有统一入口

任务加载使用 `common.io` 的读取能力，任务命令和队列功能使用 `common.tasks` 的遍历能力。这样编码或错误分类需要修复时，使用者可以共同受益。

原文的“单纯转发函数”也需要判断。例如 `task_queue.py` 第 74 行的 `list_pending_tasks` 最后调用：

```python
return list_tasks_by_status("planning", repo_root)
```

它提供了语义名称，并隐藏“这里把 planning 当成 pending”的映射，所以不能只因它很短、只调用一次函数，就断定毫无价值。

共享也有代价：修改共同入口的契约会影响多个调用者。因此，复用减少重复，却增加了对契约稳定性的要求。

## 9. 结构化命令输出：有些空白是数据

指南用 `git submodule status` 的前缀作演示；这里不是声称 Trellis 已有同一个子模块状态解析函数。

实际的 `session_context.py` 第 158 行保留 Git 状态原始行：

```python
status_lines = [line for line in status_out.splitlines() if line.strip()]
```

`if line.strip()` 只是判断该行是否非空，列表中保留的仍是原始 `line`，没有把开头空白删除。

这与下面这个教学反例有区别：

```python
status_lines = [line.strip() for line in status_out.splitlines() if line.strip()]
```

后者会把 Git 状态行开头的空格删掉。假设某行是 `" M task.py"`，开头两列表示暂存区和工作区状态；删掉前导空格后，再按固定列读取就可能误判。

`common/git.py` 的 `run_git` 也返回原始标准输出，没有统一 `.strip()`。这正好说明原文中“底层统一去掉空白”的示例不能无条件照搬。具体输出协议由真正了解它的解析层处理。

## 阅读指南时需要保留的判断

| 原文表达 | 阅读时如何理解 |
| --- | --- |
| 冻结数据类不可变 | 普通字段赋值受限；内部可变对象仍可能改变。 |
| 类型检查保证覆盖所有状态 | 要有合适的联合类型、检查器设置或明确的穷尽检查写法。 |
| 三次重复立即抽象 | 先确认三处是否拥有同一规则和变化原因。 |
| 宽泛捕获异常就是隐藏问题 | 检查接口是否有意把异常转成可观察的失败结果，以及是否丢失重要信息。 |
| 转发函数就是设计问题 | 检查是否提供独立语义、策略、兼容边界或稳定入口。 |
| 把复杂度放到底层 | 底层处理共同机制；调用者需要的业务信息不能被一并抹掉。 |
| 每次投入 10%～20% 改设计 | 视为持续改善的提醒，不擅自扩大当前任务范围。 |

## 本轮开放题

这是理解检查，不要求先写代码，也没有预设你已掌握。

假设要增加一个命令：“只列出负责人是 `wangliang` 的未归档任务”。你会把“负责人筛选”和“JSON 解析及标题默认值”分别放在哪一层？请用自己的话说明理由。

回答后再评价，不把看过本文记作独立通过。下一次会换一个小场景，检查能否迁移这些判断。
