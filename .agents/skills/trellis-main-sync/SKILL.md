---
name: trellis-main-sync
description: "在 cooker-code/Trellis 仓库中，当用户要求更新 upstream/main、使本地 main 与上游一致、推送 main 到 origin，或评估 main 合入 data-developer 的复杂度时使用。执行远端与工作树预检、安全同步、非强制推送、提交级合并模拟和可追溯报告；只请求差异评估时仅执行只读步骤。"
---

# Trellis 主分支同步与合并评估

## 适用边界

- `upstream` 是 `mindfold-ai/Trellis`，只拉取；`origin` 是 `cooker-code/Trellis`，推送目标是 `origin/main`。每次从实际 `git remote get-url` 核验，不按记忆猜测。远端缺失、指向其他仓库或权限不足时停止相应步骤。
- “提交 main 到远端”在这里指把**已存在的 main 提交**推送到 `origin/main`，不在 main 上新建提交。新建提交会破坏“本地 main 与 upstream/main 完全一致”的目标，应作为另一项需求处理。
- 用户仅要求查看差异或复杂度时，不更新本地分支、不推送。用户要求完整流程时，按下面的顺序执行，除非明确限定阶段。
- 不合并到 `data-developer`，不自动解决冲突，不修改它的工作目录、暂存区或提交。父仓库操作不等待、不创建或处理 `mindfold-ai/marketplace` 与 `mindfold-ai/docs` 的 PR。

## 1. 冻结现场

在仓库根目录运行并记录结果：

```bash
git rev-parse --show-toplevel
git remote -v
git status --short --branch
git ls-files -u
git worktree list --porcelain
git show-ref --verify refs/heads/main
git show-ref --verify refs/heads/data-developer
```

确认根目录是本项目、两个分支存在、远端地址正确。记录每个工作目录的检出分支、未提交改动和未解决冲突。当前 `data-developer` 即使有改动也可以继续同步**未被检出**的 main；评估只能覆盖两个分支的已提交内容，未提交部分单列为未知影响。不要 stash、reset、clean、checkout 或尝试完成已有合并。

## 2. 取得并核对远端快照

完整流程执行 `git fetch --no-tags upstream main` 和 `git fetch --no-tags origin main`，然后记录下列提交 SHA 和分支关系：

```bash
git rev-parse refs/heads/main refs/remotes/upstream/main refs/remotes/origin/main
git rev-list --left-right --count main...upstream/main
git rev-list --left-right --count origin/main...upstream/main
```

只读评估可使用现有引用，但必须标明它们的取数时间；需要“当前远端”结论时先 fetch。若 fetch 后相应远端跟踪引用不存在，停止并说明无法验证远端状态。

先用 `git merge-base --is-ancestor main upstream/main` 核验本地 main 可快进。如果本地 main 含有 upstream/main 没有的提交，**停止同步和推送**，列出 `git log --oneline upstream/main..main`，交由用户决定如何处置；不要覆盖或重置这些提交。再核验 `git merge-base --is-ancestor origin/main upstream/main`；若失败，说明 `origin/main` 不能普通快进到目标提交，停止推送，不使用 `--force` 或 `--force-with-lease`。

## 3. 同步本地 main

若两个 SHA 已相同，仅记录“已一致”。若 main 落后于 upstream/main：

- main 没有被任何工作目录检出时，保存 `old_main` 与 `upstream_sha`，在祖先检查通过后执行 `git update-ref refs/heads/main "$upstream_sha" "$old_main"`。旧 SHA 参数提供并发修改保护。这只更新 main 引用，不切换或改写当前 `data-developer` 工作目录。
- main 被某个工作目录检出时，先核验该工作目录完全干净且无未解决冲突，再在那个目录执行 `git merge --ff-only upstream/main`。工作目录不干净就停止，不绕过 Git 的保护。

同步后用 `git rev-parse main upstream/main` 回读两个完整 SHA；不相同视为失败。若本步骤失败，不继续推送。

## 4. 推送到 origin

推送前再次核验 `git merge-base --is-ancestor origin/main main`。用 `git ls-remote upstream refs/heads/main` 确认上游在执行期间仍指向本地 main 的 SHA；上游变化则重新 fetch 和核验。然后运行：

```bash
git push --porcelain origin refs/heads/main:refs/heads/main
```

只允许普通快进推送。推送失败时保留原样并报告远端拒绝原因。成功后用 `git ls-remote origin refs/heads/main` 回读远端 SHA，必须与本地 main 和 upstream/main 的已核验 SHA 相同。远端在回读前又变化时明确报告竞态，不能声称持续一致。

## 5. 评估 main 合入 data-developer 的复杂度

以当前的两个**已提交分支**为输入，先记录基点和双向提交数：

```bash
git merge-base main data-developer
git rev-list --left-right --count main...data-developer
git diff --stat data-developer...main
git diff --stat main...data-developer
git diff --name-status -M data-developer...main
git diff --name-status -M main...data-developer
```

两方向的三点差异分别代表合并基点以来 main 和 data-developer 的改动。核对共同修改路径、删除或重命名、依赖与锁文件、数据库迁移、公开接口、生成模板及子模块 gitlink（Git 记录的子模块提交指针）。对高影响路径读实际 diff，不只看文件数。

使用 `git merge-tree --write-tree --name-only main data-developer` 做提交级合并模拟，保留退出码、标准输出和错误输出的完整内容；不要只截取首屏。`--name-only` 的标准输出先给树 SHA，随后到空行之前是冲突路径列表，再后面是逐项合并消息；只用路径列表计数，按消息识别冲突类型。返回 0 表示 Git 在这组提交上未报告冲突，**不等于**功能、测试或运行时兼容。返回 1 时列出冲突文件和类型；命令不受支持或失败时写“冲突数未验证”，不得猜测为 0。存在未解决的当前工作目录冲突时，说明它们与此模拟结果是两组证据，不混为一谈。

结合以下证据给出等级和理由，不单凭提交数打分：

| 等级 | 判定参考 |
| --- | --- |
| 低 | 模拟无冲突，共同修改路径少，变更范围局部，验证路径明确。 |
| 中 | 模拟无冲突，但双方修改相同模块，或依赖、配置、接口需要集成验证。 |
| 高 | 有实际冲突；或涉及子模块指针、迁移、公开接口、发布/生成链路等需人工决策的变更。 |
| 极高 | 多处跨模块冲突且含关键路径，或分支历史/依赖关系异常，无法可靠制定单次合并方案。 |
| 暂不可判定 | 无法取得新鲜引用、缺少合并基点或模拟不可用；列出已知风险和缺失证据。 |

未提交改动可能改变实际合并工作量，须单列“工作目录风险”；若当前 `data-developer` 有冲突，说明在解决或退出当前合并前无法执行新的合并，但仍可报告已提交分支的模拟等级。

## 6. 回报格式

简要报告：

1. **同步**：upstream/main、同步前后本地 main 的 SHA、是否完全相同；若未完成，指出失败门槛。
2. **推送**：origin/main 推送前后 SHA、普通推送结果与远端回读；只读模式写“未执行”。
3. **复杂度**：基点、双向提交数、双方改动路径数、共同路径数、模拟冲突数/文件、关键风险、等级和理由。
4. **工作目录**：额外 worktree 是否存在、当前目录和分支、未提交改动及未解决冲突；明确其是否已计入复杂度。
5. **下一步**：仅列可操作的阻塞处理或合并验证建议；不要暗示已完成 `data-developer` 合并。

所有 SHA、文件数与状态以本次命令回读为准，不从旧报告复用。
