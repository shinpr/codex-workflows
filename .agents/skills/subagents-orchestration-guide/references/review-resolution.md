# Review Resolution

Deliver the user-required result with the least justified complexity. Review findings and previously passed technical choices are revisable evidence, not implementation obligations. Preserve user outcomes, explicit constraints, actual consumer contracts, and authority; remove unnecessary means even when upstream documents selected them.

## 1. Assess Findings

Keep the scope-reviewer verdict with its findings: `needs-redesign` questions requirements or design decisions; `needs-improvement` identifies a local implementation correction. Before assigning a correction, judge each finding with `reviewee-judgment`. Record its disposition and reason in the existing resolution response:

- `apply`: the problem is confirmed, and correcting it is required or the incremental user benefit clearly outweighs the ongoing cost.
- `decline`: the evidence does not support the problem, the finding reverses an exclusion or adds an optional capability, or the incremental user benefit of a discretionary correction does not clearly outweigh its ongoing cost.
- `user decision required`: the required outcome cannot be achieved within the user's constraints or authority.

When an observed obstacle prevents judging a required outcome or commitment, apply Orchestrator Escalation Resolution.

## 2. Correct and Recheck

Pass each finding selected for correction to the responsible author as the reviewer or verifier returned it, with the selected response and its reason labeled as the orchestrator's disposition. The author derives the edit from the finding and the governing sources, so the correction stays grounded in reviewed evidence. When the selected response supersedes an upstream choice, update the affected source, consumers, and proof through their existing owners; do not restore the mechanism to match a stale document. Retain passing evidence unless the correction invalidates it, and rerun only the affected findings or proof.

For an accepted design-sync finding, route each affected passage to its document owner. Where an older Design Doc still gives a replaced instruction as current, correct it there or point to the governing decision. Preserve guarantees and rationale that still apply.

For scope-reviewer findings, verify accepted corrections against the resulting artifact or diff and applicable checks. Report unresolved corrections as incomplete. Scope-reviewer receives no reconciliation or repeat assessment.

For reviews that require reconciliation, give the rechecking agent its original governing inputs, previous complete result, dispositions, and correction diff or paths. Recheck only resolution of those findings and inconsistencies directly introduced by the correction; carry forward unaffected evidence. This replaces the initial full review. A new finding needs a causal link to the correction, not merely a newly noticed pre-existing problem.

## 3. Finish

Advance when no blocking in-scope finding remains. A supported decline or non-blocking recommendation permits progression. A repeated unresolved claim goes to orchestrator disposition rather than restarting the review chain. Missing authority or access is handled as that specific blocker, not as permission to expand the design.
