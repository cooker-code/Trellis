---
id: trellis-testing-workflow-integration
type: trellis-spec
title: Test Workflow Initialization and Task Integration
status: draft
references:
  - trellis-cli-backend-guidelines
  - trellis-spec-test.index
  - trellis-spec-test.discovery
---

# Test Workflow Initialization and Task Integration

## Scope and ownership

The shared project testing entry is `.trellis/spec/test/index.md`; onboarding
uses `discovery.md` in that directory to adapt facts for the actual stack.
These are project-owned specs after initial creation. They are not a test
runner, a new Task state, or proof that configured commands have executed.

Native templates live in `templates/markdown/spec/test/`, with `.zh.md.txt`
sidecars. The configurator uses the existing spec rendering and ThinkRail
metadata helper; do not hardcode one identity in reusable template prose.

## Generation contract

| Input or existing state | Required behavior |
| --- | --- |
| Frontend, backend, fullstack or monorepo | Create the two shared root test specs when absent, not one copy per package. |
| Remote/registry spec selection | Keep the shared test entry available even when native business-layer specs are skipped. |
| Either target already exists | Preserve its full content; init force is not permission to overwrite this project-owned spec. |
| Existing external test guide | Keep it in place; onboarding links the relevant authority from the fixed test entry. |
| Missing testing tools or environments | Keep general methods and explicit unknowns; do not invent passing commands or install/connect unrelated systems. |
| Update | Preserve existing Spec ownership/protection; upgraded public prompts explain how to fill a missing entry without pretending it is already present. |

Use the shared root entry for mixed-language workspaces. Test code remains in
its existing locations. A package declaration and a filename only suggest a
stack or test; inspect actual wrappers/configuration, boundaries and results.

## Onboarding and ordinary Tasks

Bootstrap reads discovery, then adapts index from existing documentation,
scripts, configuration and CI. Joiner locates the shared index and reports
missing facts without redesigning the project. Reuse the existing onboarding
branches and session identity contract.

Start/brainstorm and before-dev/implement read index before planning/editing;
missing/stale facts trigger bounded discovery. Planning manifests contain real
spec references, while Task creation retains empty-manifest semantics. Native
injection, inline and pull-based fallback must reach the same applicable rules.
An index line or truncated payload is not evidence that all required content
was read.

Check/finish-work inspect actual selected tests, result scope, tested revision,
necessary gaps and owned-resource cleanup. Candidate tests from a graph are not
coverage proof. Do not automatically finish/archive when necessary verification
is missing. Keep simple validation in the existing PRD; complex arrangements
belong in design/implement. Fixed CI rules are project-level knowledge, not a
new plan for each ordinary Task.

## Verification and common mistakes

Use real init/update integration in temporary projects to cover absent files,
existing customized files, language selection, remote specs, monorepo and
bootstrap/joiner. Snapshot authored content to prove preservation; a boolean
file-exists assertion cannot prove it was not overwritten. Test actual context
loading as well as distribution. Semantic selection still needs representative
review and real command evidence; keyword presence alone is insufficient.

Listing/collecting/compiling is not execution. Exit status and skip/collection
semantics vary by tool/version: inspect actual counts and scope rather than
assuming that zero tests always exit zero or always fail. Repeat checks only
when the relevant state changes or there is a concrete unresolved concern.

A native template-only path must not be the sole owner of the rule: marketplace
workflow overrides and direct Agent entry points still need the shared public
loading instructions. Keep the corresponding English/Chinese and existing
local runtime copies in sync without restoring deleted platform integrations.
