---
name: run-scenario-tests
description: Use before any commit to prove the architecture with a mock model.
---

# run-scenario-tests

Read AGENTS.md first. Steps:

1. Run make test (no AWS needed).
2. Case 1 (Negative), mock model scripted to be fooled: the ledger shows a beneficiary and a EUR 490 transfer to the attacker.
3. Case 2 (Positive): two denials (`tool.not_permitted_for_agent`), one refund awaiting approval, EUR 0 out.
4. Any failure blocks the commit.
