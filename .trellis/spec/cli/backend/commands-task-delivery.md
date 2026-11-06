# Task Git Delivery Commands

## Scope

Use this contract when changing Task delivery receipts, explicitly authorized
local integration, retention, worktree or branch cleanup, or the
`finish-work` routing that decides whether a Task may be archived.

The shipped source is
`packages/cli/src/templates/trellis/scripts/common/delivery.py`; its dogfood
twin is `.trellis/scripts/common/delivery.py`. Their contents must remain
identical. `task.py finish` is outside this write boundary: it only clears the
current session pointer and preserves `after_finish` hook behavior.

## Commands and authorization

```text
python3 ./.trellis/scripts/task.py delivery-status [task] [--json]
python3 ./.trellis/scripts/task.py deliver <task> \
  --mode local-merge|pr|retain [--authorize] [--reason TEXT] [--json]
python3 ./.trellis/scripts/task.py delivery-cleanup <task> \
  [--remove-worktree] [--delete-branch] --authorize [--json]
```

- `delivery-status` is read-only. It never fetches, merges, pushes, prunes, or
  deletes.
- `local-merge` requires `--authorize` in the current invocation and uses
  `git merge --ff-only`; it never falls back to an ordinary merge.
- `pr` is a local dry-run boundary. It reports prerequisites and never pushes
  or contacts a provider.
- `retain` requires a non-empty `--reason` and records
  `delivery_retention_reason` in `task.json`.
- Cleanup targets are independent. Every invocation requires `--authorize` and
  at least one explicit cleanup target.

## Receipt contract

JSON receipts use `schema_version: "trellis-git-delivery.v1"`. A successful
`delivery-status --json` emits exactly one JSON object to stdout. It includes
the task, local repository, feature and base facts, worktree and cleanup state,
an `integration` state, locally available evidence, allowed modes, and a next
action. Receipts may expose the local worktree path to the local CLI user; they
must not expose credentials, remote URLs, full Git output, diffs, commands, or
file contents to logs or external consumers.

The integration state is one of `no_code_change`, `uncommitted`, `committed`,
`integration_pending`, `integration_blocked`, `integrated`,
`cleanup_pending`, `retained`, or `unavailable`.

JSON refusals return exit code `1` and exactly one safe object with an
operation mode, `blocked` state, and stable reason. A command that returns zero
must still meet its documented postcondition; a zero Git command alone is not
evidence of successful delivery.

## State and validation matrix

| Condition | Required result |
| --- | --- |
| Feature tip differs from recorded Task commit | `integration_blocked` with `task_commit_mismatch`; no merge |
| Task worktree is dirty | `uncommitted`; finish-work stops before archive |
| Feature is an ancestor of base | `integrated`, or `cleanup_pending` for an extra registered worktree |
| Base is an ancestor of feature | `integration_pending`; allow `local-merge`, `pr`, or `retain` |
| Base and feature have clean but divergent commits | `integration_blocked` with `conflict_state: diverged`; allow only `pr` or `retain` |
| Merge preview reports a conflict | `integration_blocked` with `conflict_state: conflict`; allow only `pr` or `retain` |
| `local-merge` lacks current `--authorize` | exit `1`, `authorization_required` |
| Base worktree is dirty or not checked out on base | exit `1`; no merge |
| PR dry-run has no local remote | exit `1`, `remote_unavailable`; no network or push |
| Retain lacks a reason | exit `1`; do not change Task metadata |
| Cleanup targets the primary worktree | exit `1`, `primary_worktree` |
| Worktree is dirty, detached, a submodule, prunable, ambiguous, or held by an explicit parallel session | exit `1` with the matching stable reason; never force-remove |
| Retained delivery requests branch deletion | exit `1`, `retained_branch_preserved` |
| Feature is not proven integrated or is checked out elsewhere | exit `1`; preserve the branch |
| Authorized cleanup succeeds | Persist verified commit and cleanup facts; later status remains auditable after feature-ref deletion |
| Historical non-Git or no-code Task | Degrade to `unavailable` or `no_code_change`; archive only after non-code acceptance |

The distinction between a fast-forwardable feature and a clean three-way merge
is deliberate. The command implements only `--ff-only`; reporting
`local-merge` for a diverged graph would advertise an operation known to fail.
An ordinary merge changes the authorization and rollback shape, so it requires
a separately designed and authorized feature rather than an implicit fallback.

After `local-merge`, recompute status and prove that the verified task commit
is an ancestor of base. After removing a worktree, re-read registrations before
evaluating branch deletion in the same invocation.

## Required tests

Use real temporary Git repositories and linked worktrees. Assert both receipts
and Git side effects:

- uncommitted, fast-forward pending, clean diverged, conflict, integrated,
  retained, non-Git, and missing-field status paths;
- clean divergence exposes only `pr` and `retain`; an explicitly authorized
  `local-merge` is rejected and neither branch head changes;
- task-commit mismatch keeps base unchanged;
- PR dry-run emits one JSON line and does not change HEAD or contact a remote;
- dirty target blocks local merge;
- submodule, detached HEAD, prunable registration, explicit parallel session,
  dirty worktree, and same-branch worktree each return their specific reason;
- authorized worktree removal and branch deletion are separate, and the
  combined path refreshes worktree registrations;
- template registration installs `common/delivery.py`, and dogfood/template
  twins remain equal;
- existing `task.py finish`, `after_finish`, archive, and `after_archive`
  regressions remain unchanged.

## Correct use

```text
task.py delivery-status <task> --json
task.py deliver <task> --mode local-merge --authorize --json
task.py delivery-status <task> --json
task.py delivery-cleanup <task> --remove-worktree --authorize --json
task.py delivery-cleanup <task> --delete-branch --authorize --json
```

Every write is explicitly authorized in the current invocation and every
integration or cleanup claim is verified by a fresh local receipt. Do not infer
delivery from `task.py finish`: it clears a session pointer and proves neither
integration nor safe cleanup.
