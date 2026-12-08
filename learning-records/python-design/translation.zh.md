---
id: learning-python-design-translation-zh
type: translation
title: Python 命令行脚本设计指南——中文译文
status: draft
parent: learning-python-design-plan
---

# Python 命令行脚本设计指南

原文：[项目 python-design 技能](../../.agents/skills/python-design/SKILL.md)。译文日期：2026-12-07。

本文按原文顺序翻译正文，保留全部示例、代码标识和演示性省略；代码中的省略来自原文，不能当作完整可运行程序。原文的经验性建议和绝对化表述在译文中保留，其适用条件另见[源码讲解](source-examples.zh.md)。本文件是学习资料，不替换英文技能，也不使其中建议自动成为项目规范。

这份指南讨论如何设计易于维护的 Python 命令行工具和实用脚本。其思想基于 John Ousterhout 的《软件设计的哲学》（A Philosophy of Software Design），并针对脚本场景作了调整。

## 适用时机

- 编写或修改 Python 文件。
- 规划模块拆分。
- 审查 Python 代码变更。
- 重构已经显得杂乱的脚本。
- 添加新的子命令或工具函数。

## 核心观点

**核心挑战是管理复杂度。** 复杂度是任何让代码难以理解或修改的因素，主要表现为：

1. **修改扩散（Change Amplification）**：一个小改动需要修改许多地方。
2. **认知负担（Cognitive Load）**：为了安全修改代码，必须同时记住太多背景。
3. **未意识到的未知（Unknown Unknowns）**：你甚至不知道自己漏掉了哪些知识，这是最危险的情况。

复杂度会逐步累积，往往来自数百个小决定，而不是一次灾难性的决策。因此，小的设计选择也值得认真对待。

## 原则一：深模块（Deep Modules）

模块的价值，可以从它隐藏了多少功能复杂度、又向外暴露了多少接口来判断。

```text
深模块：对外接口简单，内部封装较丰富的能力。
浅模块：对外接口复杂，但内部只做少量工作。
```

**实用判断方法：如果调用者必须理解模块内部如何工作，才能正确使用它，模块就过浅了。**

### 示例：访问任务数据

```python
# 浅封装：调用者仍须了解 JSON 结构、文件路径和错误处理
def _read_json_file(path: Path) -> dict:
    with open(path, encoding="utf-8") as f:
        return json.load(f)

# 每个调用者都独立编写这段处理：
task_path = tasks_dir / name / "task.json"
data = _read_json_file(task_path)
title = data.get("title") or data.get("name", "")
status = data.get("status", "planning")
assignee = data.get("assignee", "")
```

```python
# 深封装：调用者直接获得所需数据，模块隐藏 JSON、路径和解析细节
@dataclass(frozen=True)
class TaskInfo:
    name: str
    title: str
    status: str
    assignee: str
    priority: str
    directory: Path

def load_task(tasks_dir: Path, name: str) -> TaskInfo | None:
    """按目录名加载任务，找不到时返回 None。"""
    ...

def list_active_tasks(tasks_dir: Path) -> list[TaskInfo]:
    """列出全部未归档任务，按优先级排序。"""
    ...
```

深模块将 JSON 解析、字段默认值、目录扫描和归档过滤等复杂度吸收在内部。调用者直接使用带类型的数据。

## 原则二：类型优先开发（Type-First Development）

先用类型定义契约，再编写实现，可以提前发现设计问题：

1. **定义数据结构**：先写 `dataclass` 或 `TypedDict`。
2. **定义函数签名**：明确参数和返回值的类型。
3. **实现符合类型的逻辑**：让类型检查器帮助检查完整性。
4. **在边界处校验**：数据进入系统时执行运行时检查。

### 内部数据：使用冻结的数据类

```python
from dataclasses import dataclass
from typing import Literal

@dataclass(frozen=True)
class AgentRecord:
    agent_id: str
    task_name: str
    worktree_path: Path
    platform: Literal["Codex", "codex", "cursor"]
    status: Literal["running", "done", "failed"]
    branch: str
```

原文将冻结的数据类称为不可变对象：它们可以防止意外赋值，便于在代码之间传递。注意，它不会递归冻结字段引用的列表、字典等对象，详见源码讲解。

### 外部 JSON 数据结构：使用 TypedDict

数据来自 `task.json`、`config.yaml`、`registry.json` 等文件时，可以用 `TypedDict` 描述预期结构：

```python
from typing import TypedDict, Required, NotRequired

class TaskData(TypedDict):
    title: Required[str]
    status: Required[str]
    assignee: NotRequired[str]
    priority: NotRequired[str]
    parent: NotRequired[str]
    children: NotRequired[list[str]]
```

数据结构只需描述一次，有助于减少散落各处的 `.get("field", default)` 调用。类型声明本身不执行 JSON 运行时校验。

### 领域中的基本值：使用 NewType

两个字符串代表不同含义时，让类型系统帮助区分：

```python
from typing import NewType

TaskName = NewType("TaskName", str)    # 目录名，例如 "03-10-v040"
BranchName = NewType("BranchName", str)  # Git 分支，例如 "feat/v0.4.0"

def create_branch(task: TaskName) -> BranchName:
    return BranchName(f"task/{task}")
```

### 状态建模：使用带判别字段的联合类型

实体有不同状态、各状态携带的数据也不同时，可以分别建模：

```python
@dataclass(frozen=True)
class Pending:
    status: Literal["pending"] = "pending"

@dataclass(frozen=True)
class Running:
    status: Literal["running"] = "running"
    pid: int
    worktree: Path

@dataclass(frozen=True)
class Completed:
    status: Literal["completed"] = "completed"
    branch: str
    commit: str

AgentState = Pending | Running | Completed

def handle(state: AgentState) -> None:
    match state:
        case Running(pid=pid, worktree=wt):
            check_process(pid)
        case Completed(branch=br):
            create_pr(br)
        case Pending():
            pass
```

原文希望通过类型检查保证所有状态都得到处理，避免只检查 `data.get("status") == "running"` 而漏掉其他状态。实际是否报告遗漏，取决于检查器配置和代码是否明确要求穷尽检查。

## 原则三：信息隐藏（Information Hiding）

每个模块应当封装一部分设计决策。同一份内部知识在多个模块重复出现，意味着信息发生了泄漏。

### 脚本中常见的信息泄漏

**JSON 结构的知识散落各处：**

```python
# 不佳：9 个文件都知道如何遍历任务和解析 task.json
for d in sorted(tasks_dir.iterdir()):
    if d.name == "archive" or not d.is_dir():
        continue
    task_json = d / "task.json"
    if task_json.exists():
        data = json.loads(task_json.read_text())
        title = data.get("title") or data.get("name", "")
        ...
```

```python
# 较好：由一个模块统一管理任务遍历
# common/tasks.py
def iter_active_tasks(tasks_dir: Path) -> Iterator[TaskInfo]:
    """逐个产出全部活跃任务（即未归档任务）。"""
    for d in sorted(tasks_dir.iterdir()):
        if d.name == "archive" or not d.is_dir():
            continue
        info = _load_task_json(d)
        if info:
            yield info
```

**文件格式细节穿过了模块边界：**

```python
# 不佳：调用者知道存储格式是 JSON，也知道路径约定
registry_path = trellis_dir / "registry.json"
data = json.loads(registry_path.read_text())
data["agents"][agent_id] = {...}
registry_path.write_text(json.dumps(data, indent=2))

# 较好：模块隐藏存储格式
registry = AgentRegistry(trellis_dir)
registry.add(agent_id, task=task_name, platform="Codex")
```

## 原则四：将复杂度收进底层模块（Pull Complexity Downward）

复杂度无法避免时，应当由提供能力的模块在内部吸收，避免推给每个调用者。模块的开发者通常较少，使用者较多；让模块作者处理一次，通常比让每个调用者各自处理更合适。

```python
# 不佳：把复杂度推给每个调用者
def run_git(args: list[str]) -> subprocess.CompletedProcess:
    return subprocess.run(["git"] + args, capture_output=True, text=True)

# 每个调用者都必须检查返回码、解码标准错误输出、处理编码，
# 处理空白、处理仓库不存在等情况。

# 较好：在模块内部吸收复杂度
def run_git(args: list[str], *, cwd: Path | None = None) -> str:
    """执行 Git 命令并返回标准输出，失败时抛出 GitError。"""
    result = subprocess.run(
        ["git"] + args,
        capture_output=True, text=True, encoding="utf-8",
        errors="replace", cwd=cwd,
    )
    if result.returncode != 0:
        raise GitError(args[0], result.stderr.strip())
    return result.stdout.strip()
```

### 将复杂度推给调用者的常见表现

- 返回原始 `subprocess.CompletedProcess`，让调用者反复检查 `.returncode`。
- 抛出含义笼统的异常，让调用者自己解析。
- 用大量配置参数回避模块本身应作出的决定。
- 本可返回带类型的对象，却返回 `dict`，让每个调用者重复校验。

这些是需要结合调用需求判断的迹象，不能脱离接口用途机械判错。

## 原则五：通过定义操作语义，消除不必要的错误（Define Errors Out of Existence）

异常处理是复杂度的重要来源。一种有价值的方法是调整操作的定义，让原本需要报错的情况不再属于错误。

```python
# 不佳：键不存在时抛出异常
def remove_agent(registry: dict, agent_id: str) -> None:
    if agent_id not in registry["agents"]:
        raise KeyError(f"Agent {agent_id} not found")
    del registry["agents"][agent_id]

# 较好：保证后置条件，即注册表中不再有该 agent
def remove_agent(registry: dict, agent_id: str) -> None:
    """保证调用完成后，注册表中不存在 agent_id。"""
    registry["agents"].pop(agent_id, None)
```

```python
# 不佳：目录已经存在时抛出异常
def init_workspace(path: Path) -> None:
    if path.exists():
        raise FileExistsError(f"{path} already exists")
    path.mkdir()

# 较好：保证后置条件，即目录存在
def ensure_workspace(path: Path) -> Path:
    """确保工作区目录存在，并返回路径。"""
    path.mkdir(parents=True, exist_ok=True)
    return path
```

关键在于用**后置条件**定义操作，即“调用完成后，什么事情成立”；而不是总要求某个**前置条件**，即“调用前，必须已经满足什么”。

## 原则六：保持简单与三次法则

### KISS：保持简单（Keep It Simple）

选择能满足要求的最简单方案。增加复杂度，应当有具体需求支持，不能只依据想象中的未来需求。

```python
# 过度设计：为 3 个格式化函数引入注册器模式
class FormatterRegistry:
    _registry: dict[str, type] = {}
    @classmethod
    def register(cls, name: str): ...
    @classmethod
    def create(cls, name: str): ...

# 简单做法：使用一个字典
FORMATTERS = {"json": format_json, "text": format_text, "table": format_table}

def format_output(fmt: str, data: Any) -> str:
    formatter = FORMATTERS.get(fmt)
    if not formatter:
        raise ValueError(f"未知格式： {fmt}")
    return formatter(data)
```

### 三次法则（Rule of Three）

原文建议：同一模式出现三次，再考虑提取抽象；两次可能只是巧合，三次更可能是稳定模式。过早抽象可能比重复代码更糟，因为：

- 它通过共享抽象，把本来无关的代码耦合到一起。
- 它让每个具体场景更难单独理解。
- 它让后来的场景被迫适应既有抽象，即便两者并不匹配。

原文进一步强调：出现三次就及时提取，不要拖到九次。这是一条经验建议，实际取舍仍需判断重复内容是不是同一项规则。

## 原则七：单一职责与模块边界

每个模块应该有一个主要的修改原因。模块超过约 300 行时，应检查它是否承担了多个职责。

### 值得考虑拆分的信号

- 文件用注释标题分成多个独立部分。
- 经常只需要从一个大模块导入单个函数。
- 不同部分的测试没有共同的准备工作。
- 修改某个职责时，不需要理解另一个职责。

### 怎样拆分

按**信息隐藏**拆分，即各模块分别掌握什么知识；不要只按执行时间顺序拆分，即什么步骤先执行、什么步骤后执行。

```python
# 不佳：按执行顺序拆分
# step1_parse_args.py, step2_validate.py, step3_execute.py
# 三个模块都必须知道命令结构

# 较好：按职责拆分
# task_store.py    — 负责 task.json 读写、结构和遍历
# task_cli.py      — 负责 argparse 参数解析和子命令路由
# task_display.py  — 负责格式化、颜色和表格输出
```

## 原则八：一致的共享基础能力

多个脚本需要相同能力时，在 `common/` 中提供一次。

| 能力 | 原文建议的位置 | 应避免的情况 |
| --- | --- | --- |
| JSON 文件读写 | `common/io.py` | 每个脚本各有一个 `_read_json_file` |
| 终端颜色与日志 | `common/log.py` | 每个脚本各有一个 `Colors` 类 |
| Git 命令执行 | `common/git.py` | 用私有命名的 `_run_git_command` 被外部反复使用 |
| 任务数据访问 | `common/tasks.py` | 到处临时解析 `task.json` |
| 路径常量 | 已有的 `common/paths.py` | 到处硬编码路径字符串 |

**命名：**如果函数供其他模块使用，它就是公共接口，不应再用前导下划线 `_` 表示内部实现。

## 原则九：解析结构化命令行输出

解析 Git 等命令输出时，要尊重有含义的空白字符：

```python
# 不佳：.strip() 会破坏有含义的空白字符
# git submodule status 前缀：' ' 表示已初始化，'-' 表示未初始化，'+' 表示检出提交与记录不符
line = output_line.strip()  # 丢失了前缀字符！

# 较好：只去除末尾的换行符
line = output_line.rstrip("\n\r")
prefix = line[0] if line else " "
```

解析结构化命令输出时，应记录各个字段位置代表什么。

## 常见设计问题速查

用于代码审查和自查。以下都是检查信号，不是无需判断即可成立的结论。

| 信号 | 可能意味着什么 |
| --- | --- |
| 浅模块 | 接口几乎和实现一样复杂。 |
| 信息泄漏 | 多个模块都掌握同一份 JSON 结构或文件格式细节。 |
| 重复工具函数 | 相同辅助函数被复制到多个文件。 |
| 职责过多的大模块 | 超过 500 行，并承担多个无关职责。 |
| 单纯转发的函数 | 只用相近签名把参数传给另一个函数。 |
| 难以解释的 `.get()` 链 | 例如 `data.get("x") or data.get("y", "")`，可能缺少统一的数据定义。 |
| 临时修改导入路径 | 例如 `sys.path.insert(0, ...)`，需要检查包结构。 |
| 公共接口使用私有命名 | `_function` 被三个或更多外部模块导入。 |
| 原始字典层层传递 | `dict` 穿过四层或更多函数调用，考虑使用数据类。 |
| 重复遍历 | 相同的目录扫描、文件解析逻辑在三处或更多地方出现。 |
| 宽泛捕获异常 | `except Exception:` 不再抛出异常，可能隐藏问题。 |
| 按时间顺序拆分 | 模块按“何时执行”划分，而非按“掌握什么知识”划分。 |

## 编写代码前的设计检查

1. **类型优先**：先定义数据结构，再写逻辑。
2. **检查模块深度**：接口是否会比实现简单？
3. **检查重复**：创建新工具函数前，先搜索已有相同模式。原文示例为 `grep -r "pattern" .`；本项目优先使用 `rg`。
4. **检查职责归属**：这项能力是否应该放进已有模块？
5. **设计错误语义**：能否通过定义操作语义，消除不必要的错误？
6. **精确命名**：不阅读实现时，名称能否表达真实含义？

## 代码审查时的设计检查

1. **查找问题信号**：结合上表检查变更。
2. **类型安全**：新增的数据结构是否有类型描述？
3. **信息隐藏**：变更是否泄漏了实现细节？
4. **一致性**：是否符合模块已有模式？
5. **模块深度**：调用者的常见使用路径是否简单？

## 持续投入设计改进

原文建议，将每次修改约 **10%～20%** 的精力用于改善周围的设计。

代码能够运行是必要条件，但还应关注设计质量。软件开发每一步的成果，应包括更合适的抽象，而不只是更多功能；每次修改都应让代码更容易维护一点。

原文把它比作复利：小的设计改进积累起来，会让整个系统逐渐更容易使用和修改。这不代表每次任务都应扩大重构范围，也不是必须达到的时间比例。
