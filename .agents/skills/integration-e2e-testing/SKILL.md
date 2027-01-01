---
name: integration-e2e-testing
description: "Selects and specifies the integration/E2E tests that own accepted behavior at the boundary where it is observable."
---

# Integration and E2E Testing

## Reference

Read [references/e2e-design.md](references/e2e-design.md) only when a selected browser-level claim needs UI Spec mapping or browser harness guidance. Use the repository's browser harness when it differs from the examples.

## Selection Gate

For each observable claim in the request, acceptance criteria, preserved contracts or task Verification Focus, select an integration/E2E lane only if the claim requires a real component, persistence, process, browser or service boundary.

Judge the existing setup and assertions together at that boundary. Select corrections to assertions that reject permitted results, even if they catch every material failure. Fill gaps in failure detection when regression coverage is required or the specific risk justifies the fixture, environment, runtime and maintenance cost. Otherwise leave the check to task verification.

Use actual product and repository evidence. Adapt the owning test rather than adding a parallel case. If no case needs work, generate nothing.

## Lanes

| Lane | Use when |
|---|---|
| `integration` | In-process component, persistence, or contract interaction must stay real |
| `fixture-e2e` | Browser-visible interaction needs the real UI but controlled backend/fixture state is sufficient |
| `service-integration-e2e` | The claim specifically depends on a running local cross-service boundary that other lanes cannot prove |

Prefer the lowest-cost lane that proves the named claim. Real external production services are outside these lanes; verify their repository-owned contract instead.

Combine claims with shared setup, boundary and outcome only when failures remain independently diagnosable.

## Skeleton Contract

Add only planning comments in the file where the case will run. Identify the existing case for adaptations. Preserve executable tests and follow repository conventions.

Each selected case records:

```text
AC: [binding observable claim]
Behavior: [trigger] -> [boundary exercised] -> [observable result]
@lane: integration | fixture-e2e | service-integration-e2e
@dependency: [boundary components]
@real-dependency: [dependencies that must remain real]
Primary failure mode: [regression this test must detect]
Proof obligation: [assertions and permitted controlled boundaries]
Selection evidence: [why existing proof needs to change and a narrower boundary is insufficient]
```

Limit additional verification items to cases where the obligation alone cannot state the proof clearly. Include complexity scores, category taxonomies, or metadata only for a named downstream consumer.

## Review Criteria

A changed test passes review when it:

- exercises the real boundary the claim requires;
- asserts the observable result and detects the named failure without ruling out permitted results;
- controls only dependencies permitted by the proof obligation;
- is deterministic and isolated enough for the repository's normal execution model.

AAA comments, naming style, extra assertions, and generic readability improvements are non-blocking unless they obscure or invalidate the proof.

## Completion Check

- The resulting suite covers each required regression at its required boundary without duplicating proof.
- Each skeleton carries enough proof information for implementation and review without copying the Design Doc.
