---
name: subagent-delegation
description: "Sets delegation scope, completion waiting, and evidence-based intervention. Use when spawning, waiting for, or steering any subagent, including a single ad hoc agent or a custom workflow agent."
---

# Subagent Delegation

Apply this skill before delegating work or managing a running subagent. It covers both custom agents and agents created for the current task.

## Assignment

- **Outcome.** Give the child its responsibility, scope, and the result the next consumer needs. Follow the role's input and output contracts. Accept equivalent wording in prose and preserve exact machine-readable formats.
- **Sources.** Supply only the inputs the assignment needs. Pass the user's words, artifacts, and prior results by accessible path or verbatim. Label the parent's decisions separately. Leave independent judgments to the child, including what evidence to inspect and how to interpret it.
- **Authority.** Leave methods and reversible choices within scope to the child. Name any decision the parent retains and route other missing decisions to their owner.
- **Completion.** Ask the child to finish the assignment, verify the result against its sources, and return the result with supporting evidence and remaining blockers. Ask it to contact the parent earlier only for a decision or help, with the evidence needed to act, or for an explicitly requested update.

## Waiting and Intervention

While the child works, do only independent work with a separate decision, separate evidence, and inputs already available. Otherwise wait for notifications using the tool's maximum interruptible timeout unless a parent action is due sooner. Resume waiting after a timeout or routine update. Check progress on request or when evidence suggests a problem.

Respond to decision requests, user changes, and cancellations. If the assignment is wrong or progress stalls, give the running child an actionable correction and let it continue while its assignment remains relevant.

## Acceptance

Collect all required results before delivering the outcome. Compare the actual work and verification evidence with the original request and subsequent changes. Perform required reviews, reuse valid proof, and resolve unmet requirements or missing evidence within the authorized scope. Treat optional suggestions as candidates for judgment.
