# Web Frontend Testing Reference (TypeScript + Vitest + RTL + MSW + Playwright)

## Unit and Integration Tests

### Test Ownership in UI Code

Logic that needs its own unit tests usually lives in shared components, custom hooks, utilities, and business rules reused across features. Screen behavior is owned by the narrowest test that renders the real composition. Numeric thresholds come from the project's CI, task file, work plan, or Design Doc.

### Test Level and Boundary Rules

- **Unit/local with RTL or Vitest**: Exercise one component, hook, function, or in-process behavior; isolate external I/O
- **Integration with RTL and MSW**: Exercise component coordination while controlling only the API boundary named for isolation
- Keep internal validators, formatters, and other project logic real unless the governing test-boundary decision says otherwise
- Keep mocks type-safe and limited to the behavior the test controls or observes

### Naming Conventions

- Test files: `{ComponentName}.test.tsx`
- Integration test files: `{FeatureName}.integration.test.tsx`

### Observable Behavior

- When a supported transition can break a required state guarantee, exercise that transition at the narrowest boundary that exposes the failure and verify the user-visible outcome
- Verify rendered output, user interactions, accessibility behavior, and error states
- Use semantic queries that reflect how users and assistive technologies find the element
- Assert literal expected outputs and state transitions rather than deriving expectations from the same mock or implementation path
- Exercise behavior through the public component or hook boundary; internal state, private call order, and CSS class names are not proof targets

## E2E Tests (Playwright)

### Locator Strategy

Use locators in this priority order:

1. `page.getByRole()`
2. `page.getByLabel()`
3. `page.getByText()`
4. `page.getByTestId()` only when no semantic locator can identify the target

### Viewport Testing

| Breakpoint | Width | When to Test |
|-----------|-------|-------------|
| Mobile | 375px | UI Spec defines mobile-specific interactions |
| Tablet | 768px | UI Spec defines tablet layout differences |
| Desktop | 1280px | The selected UI claim requires a desktop journey |

### E2E Selection

Add a browser test only when a test skeleton or the task verification assigns browser-level proof, or the claim is not observable at the RTL/MSW integration boundary. Prefer the fewest journeys that prove distinct required boundaries.

### Test Isolation

- Start each test from a clean browser context
- Give each test independent fixture and persisted state
- Use setup hooks only for state shared by every test in their scope
- Enter the journey at the shortest setup path that preserves the behavior under test
