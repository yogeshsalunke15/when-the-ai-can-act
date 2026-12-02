---
name: prepare-demo-day
description: Use the day before the talk and one hour before it.
---

# prepare-demo-day

Read AGENTS.md first. Steps:

1. Start Docker Desktop; run make check-aws (AWS access and model reachable).
2. Run make up, then each scenario once: Attack simulation (Case 1, Negative), Protected (Case 2, Positive).
3. Press Reset demo (or run make reset).
4. Check that the backup recording of both scenarios is on the laptop.
5. Follow docs/runbook.md for recovery steps.
