---
name: add-policy-rule
description: Use when adding or changing an authorisation rule in the policy gate (api/src/policy).
---

# add-policy-rule

Read AGENTS.md first. Steps:

1. Create a rule file with a stable rule ID (for example scope.case_customer_only).
2. Write unit tests for both outcomes: one allow, one deny.
3. Add or update a scenario test showing the rule in Case 2.
4. Keep the default: unknown tool or any error means DENY.
5. Document the rule in api/src/policy/README.md.
