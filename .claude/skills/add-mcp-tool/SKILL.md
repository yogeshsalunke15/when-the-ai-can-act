---
name: add-mcp-tool
description: Use when adding or changing a tool in the mcp-tools server (mcp-server/).
---

# add-mcp-tool

Read AGENTS.md first. Steps:

1. Define the input with a zod schema; reject anything extra.
2. Give the tool a risk label: read, write or money-moving.
3. Writes are simulated only: record them in the ledger, never call a real system.
4. Add or update the matching rule in api/src/policy (skill add-policy-rule). No authorisation inside the tool.
5. Add integration tests against the fixtures, then update the scenario expectations.
6. Update the tool lists in docs/architecture/README.md and the implementation plan.
