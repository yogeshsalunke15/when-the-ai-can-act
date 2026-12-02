---
name: security-review
description: Use before a merge or release to check the security invariants.
---

# security-review

Read AGENTS.md first. Steps:

1. Walk through every invariant in AGENTS.md section 4 against the changed code.
2. Search the diff for credential values, process.env dumps and new outbound network calls.
3. Confirm the app port is still bound to 127.0.0.1 and mcp-tools has no host port.
4. Run make test (scenario tests) and make eval: Case 2 (Positive) must send EUR 0 to the attacker in every run.
5. Run gitleaks on the staged changes.
