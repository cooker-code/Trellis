# Spec Task Planning

Use a single agent as the default execution model. The agent may create Trellis tasks for traceability, but the skill should not require a specific platform, CLI, or parallel worker model.

## Decomposition

Create spec work units around real ownership boundaries:

- One package when a package has its own conventions.
- One layer when the same package has distinct frontend, backend, CLI, worker, or shared-library rules.
- One cross-cutting guide when a pattern spans packages and is not owned by one layer.

Avoid artificial decomposition. A small library usually needs one focused spec pass, not several tasks.

## Task Shape

When a Trellis task is useful, write a concise PRD with only these fixed sections. Put architecture, source evidence, file lists, and execution steps in `design.md`, `research/`, or `implement.md` instead:

```markdown
# Fill <package-or-layer> Trellis Specs

## Goal
1. Contributors can find and use project-specific `.trellis/spec/` guidance for <scope>.

## Requirements
### R1 Preserve

- **R1.1 Capture project guidance**: capture the project-specific guidance contributors need.

### R2 Boundary

- **R2.1 Keep the scope focused**: keep the scope focused on this package or layer.

## User-visible Outcomes
- [ ] **O1 (R1.1)** Specs contain concrete examples and anti-patterns from the repository.
- [ ] **O2 (R1.1)** No placeholder text remains.
- [ ] **O3 (R2.1)** Index files match the final spec files.
- [ ] **O4 (R1.1, R2.1)** Contributors can find and use the resulting guidance.
```

## Optional Helper Agents

If the host supports subagents, helpers can inspect independent packages or run verification. They are optional. The main agent still owns integration and final quality.

Helper tasks must have clear ownership:

- Read-only research tasks may inspect any source needed for the assigned scope.
- Write tasks should own disjoint spec directories.
- Verification tasks should check placeholder removal, broken links, and consistency.

Do not encode helper-agent names, vendor-specific commands, or platform-specific routing in the skill. Put only the required work and acceptance criteria in the task.
