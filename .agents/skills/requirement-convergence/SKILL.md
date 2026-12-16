---
name: requirement-convergence
description: "Converges future-state requirements around outcome, exclusions, and rough cost. Use when users ask 'do we need this?', 'how far should we go?', or request a feature or scope change."
---

# Requirement Convergence

## Purpose

Capable models can make an oversized or misdirected request technically coherent and implement it faithfully. Converge **what is worth building** before design decides how to build it.

Apply this skill to future-state Design Doc and implementation flows. Reverse-engineered/as-is documentation is outside its scope. Requirement Convergence decides what to build; design then decides the smallest sufficient way to build the converged scope.

## Convergence Record

| Field | Pass condition |
|-------|----------------|
| `outcome` | One observable result. Every buildable requirement serves it. |
| `requirements[]` | Every item is labeled `current-state`, `desired-future`, or `speculative`; buildable outcomes and explicit constraints trace to the user's request. Agent-selected means remain design choices. |
| `nonGoals[]` | The user decided each exclusion or explicitly stated there are none. |
| `cost` | A rough band with structural evidence and remaining unknowns. |

`cost` is an early requirements estimate, not a design or work-plan estimate. It is intentionally approximate: enough to challenge low-value scope without pretending shallow inspection can produce exact effort.

All four fields apply whenever Requirement Convergence runs. Each field has readiness `ready`, `weak`, or `weak-but-explicit`. Only the user can accept `weak-but-explicit`. The record is converged when every field is `ready` or `weak-but-explicit`.

Use [references/criteria.md](references/criteria.md) to judge each field.

## Hearing Protocol

The orchestrator owns user interaction. It runs the hearing after an analysis step has produced scope facts.

The user decides product requirements and exclusions. Keep user-selected scope, observed facts, and agent inference separate because combining them makes agent interpretation indistinguishable from evidence and prevents an informed requirement decision.

At every requirements confirmation stop, render [references/scope-confirmation.md](references/scope-confirmation.md). Only an explicit user answer moves a user-owned decision into user-selected scope.

1. When the current conditions prevent the requested outcome, name the failing premise, smallest change and trade-off for the user. For feasible requirements, apply the orchestration guide's Requirement reopening rule to newly discovered ongoing costs.
2. Resolve repository questions locally. Ask only for outstanding user decisions, including exclusions or confirmation of none.
3. Record answers in the user's wording.
4. If an answer still fails its pass condition, ask once more. Mark it `weak-but-explicit` only when the user agrees to proceed unresolved.
5. Re-judge the updated record before design begins. Re-run structural analysis only when an answer changes scope or cost evidence; otherwise the orchestrator applies the field's pass condition directly.

## Storage Protocol

| Flow state | Carrier |
|------------|---------|
| Before persistence | Compact `convergence` object in the current handoff |
| PRD flow | `Success Criteria` holds `outcome`; the requirement boundary holds current requirements and user-decided `nonGoals` |
| Design Doc is the first durable document | `Overview` holds `outcome`; `Requirement Boundary` holds current requirements and user-decided `nonGoals` |
| Small direct implementation | Compact record embedded in the single task file's `Governing Sources` |

Persist `weak-but-explicit` outcome, current requirements, and non-goals as open questions. Keep speculative ideas, evaluation requests, prescribed mechanisms, and unselected candidates in the active convergence context only until the user selects scope; durable downstream documents contain the resulting current requirements and selected conclusions. `cost` is also ephemeral: use it for the requirements challenge, then let Structural Scale select the workflow and let design or planning produce later estimates. A Small-flow task file carries only `outcome`, current requirements, `nonGoals`, and their readiness in `Governing Sources`; its executor receives only that task path. Keep relevant user wording and explicit constraints in that existing requirement boundary, distinct from technical means. Downstream agents can then use the document path; before persistence or when provenance is missing, pass the relevant source excerpt.

## Downstream Contract

1. Read the convergence record from the current handoff or its durable document.
2. Build the current change from user-selected `desired-future` outcomes and keep recorded `nonGoals` outside implementation. Technical means remain revisable after phase passage when user-required outcomes and explicit constraints remain satisfied; reconcile affected sources and proof. A speculative capability becomes buildable only when the user explicitly requests that scope change.
3. Keep `weak-but-explicit` fields visible as open questions. Escalate only when the current work depends on resolving one.

## Quality Checklist

- [ ] Scope facts and inferences are distinguished
- [ ] Every buildable requirement traces to the outcome
- [ ] Every non-goal is user-decided, and an empty `nonGoals` list reflects the user's explicit choice of none
- [ ] Cost is approximate and evidence-backed
- [ ] Every field is `ready` or user-approved `weak-but-explicit`

## References

- [references/criteria.md](references/criteria.md) — field judgments, cost bands, challenge intensity, and solution-in-disguise test
- [references/scope-confirmation.md](references/scope-confirmation.md) — requirements-stop output shape
