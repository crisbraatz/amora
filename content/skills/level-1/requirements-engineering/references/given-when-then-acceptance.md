# Testable Acceptance Criteria (`Given / When / Then`)

Actionable guidance synthesized from the official Cucumber Gherkin Reference.

## Core Rules

1. **Write Observable Behavioral Scenarios**: Express every requirement as an objective state transition rather than internal implementation steps:
   - **Given**: Known initial precondition or system state.
   - **When**: Single concrete user action, command, or event trigger.
   - **Then**: Observable, verifiable outcome (return payload, persisted state, UI state, exit status).
2. **Keep One Behavior Per Criterion**: Split compound outcomes into independent criteria so partial regressions are pinpointed immediately.
3. **Avoid UI/Implementation Coupling in Business Rules**: Describe *what* the system guarantees ("the order total includes tax and rejects negative quantities") rather than fragile CSS selectors or private function names.
4. **Cover Negative and Boundary Cases**: Pair every nominal scenario with invalid-input, unauthorized, missing-resource, and concurrency/idempotency scenarios.
5. **Bind Each Criterion to Verification Evidence**: Every `Given / When / Then` criterion in a task plan must map to an automated test or deterministic check executed before marking the criterion verified.
