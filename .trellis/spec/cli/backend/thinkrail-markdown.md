---
id: trellis-thinkrail-markdown-contract
type: trellis-spec
title: Native ThinkRail Markdown Generation
status: draft
---
# Native ThinkRail Markdown Generation

## Scope and entry points

Trellis-generated PRDs and coding specs carry ThinkRail-compatible YAML identity. CLI bootstrap and joiner tasks use utils/thinkrail-markdown.ts; configurators/workflow.ts wraps each native spec template. Python task creation uses common/thinkrail.py, shipped and dogfooded byte-identically.

## Contract

- Ordinary Trellis Markdown uses exactly three types: `trellis-prd` for task requirements (`prd.md`), `trellis-spec` for long-lived specs and guides, and `trellis-doc` for designs, implementation plans, research, reports and work records. Filenames and titles distinguish supporting document roles. Skills, platform agents and other tool-protocol files preserve their own metadata contract.
- New documents include a stable unique `id`, role-appropriate `type`, explicit `title` and initial `status: draft`. Edits preserve the real lifecycle, authored fields and body; package-relative paths distinguish same-named specs. Do not migrate untouched historical documents in bulk.
- task.json remains the execution authority. planning and in_progress both map to PRD draft; completed maps to implemented, meaning already implemented, not execution started.
- The native archive operation updates PRD metadata before moving the task directory. finish only clears the current-session pointer.
- `trellis-spec` and `trellis-doc` do not automatically become active or change lifecycle when a task completes.
- ThinkRail reads the original files. No project-specific parent, duplicate document, lifecycle hook or ThinkRail server is required for generation.

## Workflow checks and repair

The local workflow and English/Chinese distribution templates carry the contract in the phase index, planning/in-progress breadcrumbs (including inline mode), and the corresponding planning, implementation, checking and closeout steps. Shared skills and direct check-agent entry points must agree. Step extraction must retain the applicable instructions; text elsewhere in the full workflow is not sufficient evidence of reachability.

| Condition | Required workflow result |
| --- | --- |
| New or edited ordinary Markdown lacks identity fields | Fill known fields, then check again before reporting completion |
| Type conflicts with document role | Use the three-type mapping while preserving stable identity and authored content |
| Duplicate ID, missing relation target or parent cycle | Resolve from actual document evidence; unknown identity or relationships block completion |
| New or inferred content | Keep draft; do not create review history or claim approval |
| Existing document is edited | Preserve its real status; an edit alone does not reset it to draft |
| Task completes | Existing archive logic updates only trellis-prd; other document types retain their lifecycle |
| Skill or platform-agent protocol metadata | Preserve protocol fields and type; do not apply the ordinary-document type mapping |

This is an agent workflow contract. Existing generation helpers cover their specific PRD/spec entry points; they are not a universal Markdown write interceptor or a full YAML/graph validator. Structure checks do not prove semantic agreement with code or user approval.

## Preservation and errors

The helpers preserve existing identities, unknown YAML, comments, BOM, CRLF and body. Archive preflights malformed frontmatter before task state changes. PRDs with another existing type keep their own lifecycle. Markdown writes use write_text_atomic; a failed write restores the original task record and returns failure, reporting rollback failure separately.

## Verification

utils/thinkrail-markdown.test.ts covers identity, authored metadata and malformed headers. commands/thinkrail-generation.integration.test.ts covers localized package specs, native task generation and archive preservation. Existing init, joiner, task-meta and task-archive integration suites remain applicable. Run the dogfood/template parity check after any Python change. Workflow/template checks also verify that phase and step output reaches the metadata contract, language variants agree, repair instructions remain reachable and closeout preserves non-PRD lifecycles. The template registry must distribute `common/thinkrail.py` wherever `task_store.py` imports it.

These statuses do not certify user approval or prove code matches the PRD. Do not rename task.json's established execution states to match the two document states.
