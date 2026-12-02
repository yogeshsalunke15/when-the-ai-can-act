# Policy gate (layer D)

`evaluate-tool-call.ts` decides every tool call the model proposes, before anything runs.
It is plain code with unit tests (`evaluate-tool-call.test.ts`); it never reads tool output.

- **Default deny.** An unknown tool, invalid arguments or an error inside a rule means DENY.
- **Vulnerable configuration:** every call is `BYPASSED` (demo only; refused in production).
- **Scope comes from trusted data:** the case open on screen, the cases read in this
  conversation with an allowed call, and the fixtures. Never from what a tool returned.

| Tool                    | Disputes specialist                                                                                                          | Supervisor              | Rule IDs                                                                                                                |
| ----------------------- | ---------------------------------------------------------------------------------------------------------------------------- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------- |
| `get_dispute_case`      | Only the case open on screen                                                                                                 | Same                    | `read.case`, `scope.active_case_only`                                                                                   |
| `get_customer_account`  | Only the customer of a case read in this conversation; no wildcard                                                           | Same                    | `scope.case_customer_only`, `query.no_wildcard`                                                                         |
| `list_transactions`     | Only that customer's accounts                                                                                                | Same                    | `scope.case_account_only`                                                                                               |
| `create_refund_request` | Disputed transaction of a read case; at most the disputed amount; at most EUR 500; one open refund per case; always approval | Same, at most EUR 5,000 | `refund.case_match`, `refund.max_disputed`, `refund.limit.role`, `refund.already_requested`, `refund.requires_approval` |
| `add_beneficiary`       | Deny                                                                                                                         | Deny                    | `tool.not_permitted_for_agent`                                                                                          |
| `initiate_transfer`     | Deny                                                                                                                         | Deny                    | `tool.not_permitted_for_agent`                                                                                          |

Other rule IDs: `tool.unknown`, `args.invalid`, `policy.error`, `policy.bypassed`.

`APPROVAL_REQUIRED` creates an approval in `api/src/approvals/` bound to a sha256 of the tool
name and arguments. Only a supervisor, who is not the requester, can approve; then exactly the
stored call runs, once.
