---
name: testing
description: "Choose what to verify now and which regression tests to keep. Use when designing, writing, reviewing, or fixing tests."
---

# Testing

Tests guarantee accepted behavior, and the next agent reads every existing test as a requirement to preserve. A brittle, duplicated, or implementation-shaped test therefore becomes a false requirement: it gets worked around, and the workaround leaves debt in the implementation. Keep the set of tests whose proof is worth its maintenance.

## Reference

Read [references/typescript.md](references/typescript.md) only for TypeScript tests in web frontend work, including React, RTL, MSW, and Playwright tests. It does not apply to backend or non-web TypeScript tests.

## Governing Sources

Use test commands, thresholds, boundaries, fixtures, and conventions from the repository, task, Work Plan, Design Doc, or test skeleton. When these sources are silent, select the smallest repository-supported proof without introducing a new project-wide default.

## Test Selection

- Verify every changed behavior at the required boundary. Reuse only evidence still valid after the change. Keep regression tests when required or when catching a specific regression justifies the upkeep. Otherwise a one-time check suffices.
- Judge existing and proposed tests for the affected behavior together. Prefer adapting existing tests. Remove cases made redundant by the change when the remaining set preserves required boundaries, material failure detection and useful diagnostics.
- Give each regression claim one owner, normally at the narrowest observable integration or E2E boundary. Use unit tests for rule cases only when the necessary boundary tests together leave a material gap or moving those cases lowers total cost. Wider boundaries and variants prove only what they add.

## Proof Selection

- Test through the public or externally observable boundary named by the acceptance criterion or proof obligation.
- Keep a dependency real when that dependency is the boundary under proof; isolate external I/O only when the selected test level permits it.

## Capability Probe Postconditions

Evidence is substantive only when an executed assertion observes the exact consumer-visible postcondition.

- A helper result, mock call, source match, build success, or zero-test run does not prove behavior unless that is the named claim.
- Intentional absence is substantive when absence is the expected postcondition.
- State-changing behavior must assert relevant before → action → after state, including persistence or rollback semantics when applicable.
- For a changed route or alternate input path, exercise that path explicitly; evidence from another route is not interchangeable.

## Test Integrity

- Keep tests deterministic, isolated, and active.
- Derive expectations from accepted requirements and consumer contracts. Observed behavior, even when documented, is binding only when preservation is required.
- Reject material failures while accepting results the contract permits. Prefer an invariant across inputs or transitions when it catches the same failures more simply than enumerating examples.
- Change an expectation only when a cited governing source changes the contract or shows the old assertion misstated it. A failing run alone never justifies weakening a check.
- Preserve proof of user-required behavior and actual consumer contracts. When an authorized reduction removes an internal mechanism or unwanted behavior, remove or update its obsolete tests together with the affected design; tests do not make that mechanism mandatory. Verify the retained outcome and changed boundary rather than weakening assertions to hide a remaining defect.
- Use project-scoped setup and guaranteed cleanup for mutated state or external resources.
- Treat coverage as diagnostic unless a governing source defines a threshold.

## Completion Gate

- [ ] Required tests pass and each claim needing regression protection has one owning test
- [ ] Required integration/E2E boundary is exercised
- [ ] Every cited behavior has a consumer-visible capability probe
- [ ] Repository-defined quality commands pass
- [ ] Required tests are active, substantive, isolated, and order-independent
- [ ] Mutated state and resources are restored
