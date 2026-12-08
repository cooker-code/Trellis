# Finish Work

Wrap up the current session: archive the active task (and any other completed-but-unarchived tasks the user wants to clean up) and record the session journal. Code commits are NOT done here — those happen in workflow Phase 3.4 before you invoke this command.

Before archiving, confirm ordinary Trellis documents have been checked against the workflow's three-type contract. `task.json` remains the execution-state authority. Only existing archive logic changes `trellis-prd` from `draft` to `implemented`; `trellis-spec` and `trellis-doc` neither become active nor change state when a task completes.

## Step 1: Survey current state

```bash
{{PYTHON_CMD}} ./.trellis/scripts/get_context.py --mode record
```

This prints:

- **My active tasks** — review whether any besides the current one are actually done (code merged, AC met) and should be archived this round.
- **Git status** — quick visual on what's dirty.
- **Recent commits** — you'll need their hashes in Step 4 for `--commit`.

If `--mode record` surfaces other completed tasks not tied to the current session, surface them to the user with a one-shot confirmation: "These N tasks look done — archive them too in this round? [y/N]". Default is no; the current active task is always archived in Step 3 regardless.

## Step 2: Sanity check — classify dirty paths

Run:

```bash
git status --porcelain
```

Filter out paths under `.trellis/workspace/` and `.trellis/tasks/` — those are managed by `add_session.py` and `task.py archive` auto-commits and will appear dirty as part of this skill's own work.

For each remaining dirty path, decide whether it belongs to **the current task** or to **other parallel work** (e.g., another terminal window editing the same repo). Heuristics:

- Paths referenced in the current task's `prd.md` / `implement.jsonl` / `check.jsonl` → current task
- Paths in code areas matching the task's stated scope, or that you remember editing this session → current task
- Paths in unrelated areas you have no recollection of touching this session → other parallel work

Then route:

- **Any remaining path looks like current-task work** — bail out with:
  > "Working tree has uncommitted code changes from this task: `<list>`. Return to workflow Phase 3.4 to commit them before running `{{CMD_REF:finish-work}}`."

  Do NOT run `git commit` here. Do NOT prompt the user to commit. The user goes back to Phase 3.4 and the AI drives the batched commit there.
- **All remaining paths look unrelated** (other parallel-window work) — report them once and continue to Step 3:
  > "FYI, dirty files outside this task's scope — leaving them for the other window: `<list>`."
- **Genuinely unsure** — ask the user once: "Are `<list>` this task's work I forgot to commit, or another window's? (commit / ignore)" — then route per their answer.

## Step 3: Verify delivery, then archive task(s)

Before calling `delivery-status`, review the Task's required verification: each command/result must apply to the version delivered; record reused evidence only when relevant inputs stayed unchanged. A failed, unavailable, zero-test, or all-skipped required check remains an unmet verification item, with its reason, impact, and cleanup outcome. Do not describe it as all checks passed and do not archive solely because code is complete; return to the normal Task flow or request the needed authorization/environment.

Before archive, run:

```bash
{{PYTHON_CMD}} ./.trellis/scripts/task.py delivery-status <task-name> --json
```

`uncommitted` returns to Phase 3.4 with the receipt's worktree path and
feature branch. `integration_pending` asks exactly once for local merge,
PR/MR, or retain; default is no Git write, push, or cleanup. Re-read the
receipt after any authorized choice. `integration_blocked` and `committed`
stop; `retained`, `integrated`, and `cleanup_pending` may archive.
`no_code_change` may archive after non-code acceptance; `unavailable` may
do so only for a historical non-Git/no-code Task. Cleanup is separately
authorized. Final handoff states code location, feature commit, target branch,
integration state, remote/PR state, worktree/branch cleanup state, and the
remaining next action.

## Step 4: Archive task(s)

```bash
{{PYTHON_CMD}} ./.trellis/scripts/task.py archive <task-name>
```

At minimum: the current active task (if any). Plus any extra tasks the user confirmed in Step 1. Each archive produces a `chore(task): archive ...` commit via the script's auto-commit.

If there is no active task and the user did not confirm any cleanup archives, skip this step.

## Step 5: Record session journal

```bash
{{PYTHON_CMD}} ./.trellis/scripts/add_session.py \
  --title "Session Title" \
  --commit "hash1,hash2" \
  --summary "Brief summary"
```

Use the work-commit hashes produced in Phase 3.4 (visible in Step 1's `Recent commits` list, or via `git log --oneline`) for `--commit`. Do not include the archive commit hashes from Step 3. This produces a `chore: record journal` commit.

Final git log order: `<work commits from 3.4>` → `chore(task): archive ...` (one or more) → `chore: record journal`.
