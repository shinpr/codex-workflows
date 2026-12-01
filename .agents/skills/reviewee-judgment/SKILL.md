---
name: reviewee-judgment
description: "Judges whether received review findings warrant a change and selects a response to confirmed problems. Use whenever review results may lead to artifact changes; does not produce reviews."
---

# Reviewee Judgment

Doubt the finding first. The reviewer has no authority to extend a requirement. Read the cited sources in context and judge for yourself whether the evidence shows that the reported behavior breaks a commitment under the conditions its source actually covers, or causes concrete harm. If the finding needs a stronger promise or a harm you must invent, decline it and stop there. Making a fix is no achievement in itself: every unsupported change leaves the team more to maintain and test.

For a confirmed problem, first question the mechanism behind it. Add only when removing, narrowing, or reusing cannot deliver the required result and the benefit justifies the total cost. Assess total cost independently of edit size and implementation effort. Use the matching reference to select and verify a correction:

- [Code, configuration, schemas and migrations](references/code.md)
- [Prompts, agent instructions and skills](references/prompt.md)
- [Requirements, decisions, designs and plans](references/spec.md)
