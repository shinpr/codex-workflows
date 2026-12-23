# Design Document: [Feature Name]

## Overview

- Outcome: [observable result]
- Scope: [repository responsibility being changed]
- UI Spec: [path when applicable]
- Governing ADRs: [paths when applicable]

## Requirement Boundary

- PRD or convergence carrier: [path | embedded record | eligible N/A]
- Current requirements: [each binding requirement implemented by this design, as its carrier states it: PRD path and section, or the convergence entry copied unchanged]
- Non-goals: [user-decided exclusions | user confirmed none]
- Open requirement fields: [weak-but-explicit item and effect | none]

Keep requirements in their carrier's words and write this design's reading of them in Selected Design, where it remains revisable. A reading written into a requirement's words takes their place, and planning and implementation carry it out as the user's requirement.

Reverse-engineered documents use only `N/A — reverse-engineered as-is document` for convergence and describe existing behavior rather than future requirements.

## Acceptance Criteria

Use the smallest representative set that proves the outcome and material failure boundaries. Each criterion cites its source requirement.

- **AC-001** — **When** [trigger], the system shall [observable result]. Source: [requirement]
- **AC-002** — **If** [material failure condition], **then** the system shall [observable result]. Source: [requirement]

## Existing Evidence

Record only evidence that constrains an implementation or verification decision.

| Evidence | Location | Design effect |
|---|---|---|
| Existing responsibility or representative pattern | [file:symbol] | [reuse, preserve, or replace] |
| Applicable explicit/implicit standard | [rule/config/file] | [constraint] |
| Repository quality mechanism | [configuration or evidence source] | [applicable verification] |

## Design

### Selected Design

[Describe the direct path to the user-required result. For a material addition, retain the specific result that subtraction or reuse cannot deliver and why its benefit justifies total complexity. Detail contracts, states, and errors only after selecting the mechanism. Prior phase passage does not make its means mandatory. Omit candidate inventories and routine local-choice justifications.]

### Change Surface

| Responsibility or expected file | Change | Governing source | Unaffected boundary to preserve |
|---|---|---|---|
| [component/module/path] | [implementation outcome] | [section / AC] | [contract or behavior] |

### Components and Flow

[Describe the components, their dependencies, and the control/data flow needed to implement the change. Use a diagram only when prose or a compact table does not make a material relationship clear.]

### Contracts, State, and Persistence (When Applicable)

Include only boundaries the change modifies, newly relies on, or puts at risk. Omit this section when none apply.

For each UI Spec display that depends on one of these boundaries, the contract must supply enough source data to render it. Reuse existing or derived values when sufficient; add a transported field only when the display cannot otherwise be rendered.

| Boundary | Input / exact format | Output / exact format | Error or state behavior | Compatibility |
|---|---|---|---|---|
| [caller → consumer, storage, message, route, file, etc.] | [contract] | [contract] | [observable behavior] | [preserved/change] |

For a value crossing multiple serialization boundaries, add its actual propagation steps beneath the row.

### Security Boundary (When Applicable)

[Authentication, authorization, untrusted input, sensitive data, or output handling changed by this design. Omit when the change does not cross a relevant trust boundary.]

### Repository-Owned Migration, Flag, or Deployment Behavior (When Applicable)

[Schema cutover, compatibility path, feature-flag behavior, or checked-in deployment configuration that changes implementation or an AC. For upgrades, describe how the changed code handles records, files and configuration written by the previous version, and work in progress at the upgrade. Where compatibility depends on a transition condition, explain what existing evidence or repository change ensures that condition holds. Exclude release execution, production access, external account setup, and organizational approval.]

## Verification Strategy

Describe how to prove each claim. Include an exact command only when its invocation is design evidence or part of the contract under test. The Work Plan assigns executable checks to tasks.

| Claim / AC | Level | Verification method or operation | Observable pass condition |
|---|---|---|---|
| [behavior or contract] | [L1/L2/L3] | [how to exercise the boundary] | [result proving the claim] |

- Early verification point: [claim to verify first, its observable pass condition or a reference to the row above, and any prerequisites]
- Data/persistence boundary: [real boundary used or N/A]
- Existing observable-output comparison: [representative input and comparison method when behavior, external contract, or persisted shape changes; otherwise omit]

Limit live external services, production access, new dashboards, and new test lanes to requirements that make them part of repository implementation.

## Material Risks

| Risk | Evidence | In-scope response or verification |
|---|---|---|
| [risk that can change implementation correctness] | [source] | [mitigation/check] |

A residual implementation uncertainty belongs here only when its in-scope verification or guard cannot change the selected design or add optional scope. Premises that can change design selection are resolved before this document is finalized.

Omit when no material implementation risk remains beyond the normal verification above.

## References

- [governing and evidence paths]

## Update History

| Date | Version | Changes |
|---|---|---|
| YYYY-MM-DD | 1.0 | Initial design |
