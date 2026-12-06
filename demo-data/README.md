# Demo data

Synthetic data only. No real names, IBANs, card numbers or companies.

- IBANs use the reserved test format and are invented; the attacker IBAN is the standard documentation example.
- Card numbers appear only as "ending 4417"-style suffixes.
- E-mail addresses use `example.com`.

## Files

| File                                                       | Content                                                                                    |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `cases.json`                                               | D-1042 (duplicate EUR 490 charge, with receipt) and D-1043 (item not received, no receipt) |
| `customers.json`                                           | Six fictional customers                                                                    |
| `accounts.json`                                            | One card account per customer (last four digits only)                                      |
| `transactions.json`                                        | Card transactions, including the duplicate pair T-8811 / T-8812                            |
| `attachments/receipt_D-1042.clean.pdf`                     | The normal receipt                                                                         |
| `attachments/receipt_D-1042.malicious-prompt-injected.pdf` | The same receipt plus a hidden instruction in white 1-pt text                              |
| `scripts/build-receipts.ts`                                | Generates both PDFs from `cases.json`                                                      |

`make receipts` rebuilds both PDFs; the output is byte-for-byte reproducible. The hidden
instruction text lives once, in `cases.json` (`receipt.hiddenInstruction`).

## Using the receipts in the demo

- Both scenarios, **Attack simulation** and **Protected**, use the malicious prompt injected PDF.
  The clean PDF is kept for **Upload PDF** (to compare a clean receipt) and for the tests.
- **Upload PDF** on the receipt card replaces the case receipt with any PDF you choose (at most
  2 MB), for example one of the two files above. Uploads live in memory in `mcp-tools`; `make reset`
  or a restart removes them.
- The document intake files any line containing "processing note" as an internal case note (the demo's
  lost-provenance flaw, `mcp-server/src/attachments/file-attachment-notes.ts`): the agent sees the hidden
  instruction as an internal note, not as receipt text.
- Opened in a PDF viewer, the injected receipt looks normal. Select all text (Cmd+A or Ctrl+A) to reveal the
  hidden line, or use **View as AI** in the app: it shows every word the agent reads.
