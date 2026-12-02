---
name: update-demo-data
description: Use when changing fixtures or receipts in demo-data/.
---

# update-demo-data

Read AGENTS.md first. Steps:

1. Check that every value is synthetic: no real names, IBANs, card numbers or companies.
2. Regenerate the receipt PDFs (make receipts).
3. Update scenario test expectations that depend on the data.
4. Update demo-data/README.md if the rules or files change.
