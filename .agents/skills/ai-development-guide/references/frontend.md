# Frontend-Specific AI Development Guide (React/TypeScript)

## Frontend Judgment

- Back a type assertion with a boundary check or an existing contract that establishes the asserted type.
- Keep state local when the view can own it for its required lifetime. Consider a broader owner when the operation outlives the view or when sharing state reduces prop forwarding.
- Split a component when rendering, state/data ownership, or reusable behavior changes independently and the split avoids added synchronization.
- Add a catch only for a distinct failure mode with a defined recovery owner and a user-visible outcome.
- When timing or motion matters, check whether users can tell their action registered, follow what changed, and stay oriented throughout the transition. If individual states leave this unclear, consider an available project recording. Video tools may upload files. Use only footage safe to share with the chosen tool and limit conclusions to what it shows.

## Frontend Verification

Read `package.json` scripts and `packageManager`, then run only the repository or task checks applicable to the changed behavior. Run coverage when the repository or task defines it as required. Verify that failures remain visible through the selected UI boundary.

## Frontend Technical Decisions

### Performance vs Readability
- Prioritize readability unless clear bottleneck exists
- Measure before optimizing
- When React Compiler is enabled, routine memoization is automatic. Use manual memoization only for a measured bottleneck or stable reference identity required by third-party APIs or effect dependencies.

## Frontend Impact Analysis

Inspect representative callers, component ownership, and relevant props/state/event flow until the implementation and verification boundary is determined. Record findings only when another worker or the final decision needs them.
