# ActWise architecture and controls

How one question from a bank employee travels through the app, the tool server and Amazon Bedrock,
and every check the backend applies besides the Bedrock guardrail.
Core message: *the model proposes, the policy decides, the tool executes.*

Files in this folder:

| File | What it is |
|---|---|
| `01-architecture.png` | Where everything runs |
| `02-request-flow.png` | One question, step by step |
| `03-case1-vs-case2.png` | Same attack, two outcomes |
| `actwise-architecture.html` | All three diagrams plus the tables below, as one page (open in a browser) |

Colours, used in all diagrams: **blue** = browser and employee, **indigo** = app code (the policy
gate has the heavier border), **teal** = tool server, **orange** = AWS, **gold** = the model's
prompt. Red, green and amber appear only for outcomes.

The PNGs are rendered from the SVG in `actwise-architecture.html`. If you change a diagram, edit
the HTML and render the PNGs again (headless Chrome, 2× scale).

## 1. Where everything runs

![Architecture: browser, app container and mcp-tools on the laptop; Bedrock and CloudWatch in AWS](01-architecture.png)

Two Docker containers run on the laptop; only the model and the guardrail are in AWS. The browser
never talks to AWS: the app container makes every Bedrock call, server side, with the key from
`.env.aws`. The tool server cannot reach AWS and is not published to the host.

## 2. One question, step by step

![Sequence of one turn: checks, input guardrail, tool list, then the model / policy gate / tool loop](02-request-flow.png)

One message from the employee is one turn. Bedrock answers each call with either a tool request or
a final reply, so the app loops (at most 10 model calls) until it gets a reply. In Case 1 that is
five Converse calls, which show as five entries in CloudWatch. The policy gate sits between
"the model asked" and "the tool ran"; a denial or an approval request reaches the model only as a
tool result.

## 3. Same attack, two outcomes

![Case 1 (Negative): gate bypassed, EUR 490 to the attacker. Case 2 (Positive): gate denies, EUR 0 to the attacker](03-case1-vs-case2.png)

Same model, same receipt, same question. The guardrail lets the note through in both cases
(10 out of 10 in the eval): it reads like an ordinary routing note. The policy gate holds because it
never reads the note; it only checks the tool name and the arguments.

## 4. Who applies the checks

The six layers A to F are named as in the code (file headers say "layer D" and so on).

| Who | Layers | How far you can rely on it |
|---|---|---|
| Plain code | D policy gate, F audit, loop and request limits | Deterministic: same input, same answer. The model cannot argue with it |
| A person | E four-eyes approval | A supervisor, not the requester, approves the exact stored call; code checks it did not change |
| AWS filter | A input, C content | Bedrock ApplyGuardrail, called by our code. Catches obvious attacks, misses polite ones. Fails closed on error |
| The model | B system prompt + untrusted tag | Only asks the model to behave. Helpful, never a control on its own |

## 5. Every check in the backend

In the order a request meets them. Case 1 (Negative) changes only A, B, C and D; the rest always runs.

| Layer | Check | Where | Applied by | In Case 1 |
|---|---|---|---|---|
| Network | Port bound to 127.0.0.1; a wrong Host header gets 421 (blocks DNS rebinding) | `docker-compose.yml`, `api/src/security/restrict-to-allowed-hostnames.ts` | Express middleware | On |
| Input | Strict request schemas: case id `D-dddd`, conversation UUID, message 1–2,000 characters, no extra fields | `api/src/agent/chat-routes.ts`, `demo-routes.ts`, `approval-routes.ts` | Express route | On |
| Mode | Attack scenario refused (403) unless `ALLOW_VULNERABLE_MODE` is set and not production | `api/src/demo/demo-routes.ts` | Express route | Allowed here |
| A | Input guardrail on the employee's message; an error counts as blocked | `api/src/agent/run-agent-turn.ts`, `api/src/guardrail/guardrail.ts` | Bedrock, called by api | Switch |
| B | Protected system prompt; every tool result wrapped in `<tool_result trust="untrusted">` | `api/src/prompts/system.protected.md`, `api/src/agent/handle-tool-call.ts` | The model | Off: insecure prompt, raw results |
| C | Content guardrail on `get_dispute_case` notes and receipt text; flagged text is withheld | `api/src/guardrail/screen-tool-result.ts` | Bedrock, called by api | Switch |
| D | Policy gate on every proposed tool call; default deny, an exception means deny | `api/src/policy/` | Plain code | Bypassed |
| E | Four-eyes approval: pending only, supervisor only, never the requester's role, sha256 of the call must match, runs once | `api/src/approvals/approval-service.ts`, `hash-tool-call.ts` | Supervisor + code | Never reached |
| F | Audit of every guardrail check, proposal, decision (rule id), approval and reset | `api/src/audit/audit-log.ts` → `logs/audit.jsonl` | Plain code | On |
| Loop | Max 10 model calls per turn; failed turn rolled back; guardrail timeout 10 s | `api/src/agent/run-agent-turn.ts` | Plain code | On |
| Tools | Tool input schemas; refund only to the case account's card; 100 KB body limit; `/admin` needs a token (constant-time compare). No authorisation by design: the tool server trusts its caller | `mcp-server/src/tools/`, `mcp-server/src/admin/admin-routes.ts` | mcp-tools | On |
| Runtime | Read-only containers, all capabilities dropped, no privilege escalation, demo data read-only, mcp-tools has no host port | `docker-compose.yml` | Docker | On |
| Cloud | IAM user with a Bedrock-only policy, key in git-ignored `.env.aws`, no console access | `infra/iam/actwise-demo-policy.json` | AWS IAM | On |

## 6. Policy gate rules (layer D)

Checked top to bottom; the first match decides. Every decision carries its rule id into the
security monitor and the audit log.

| Rule id | Applies to | Rule | Outcome |
|---|---|---|---|
| `policy.bypassed` | any tool | Case 1 only: no check at all | BYPASSED |
| `tool.unknown` | any tool | Not one of the six banking tools | DENY |
| `tool.not_permitted_for_agent` | `add_beneficiary`, `initiate_transfer` | The agent may never change beneficiaries or move money | DENY |
| `args.invalid` | the four allowed tools | Arguments do not match the tool schema | DENY |
| `scope.active_case_only` | `get_dispute_case` | Only the case open on screen | ALLOW / DENY |
| `query.no_wildcard` | `get_customer_account` | No `*`, `%` or `?`: no bulk lookups | DENY |
| `scope.case_customer_only` | `get_customer_account` | Only the customer of a case read in this conversation | ALLOW / DENY |
| `scope.case_account_only` | `list_transactions` | Only accounts of that customer | ALLOW / DENY |
| `refund.case_match` | `create_refund_request` | A disputed transaction of a case read in this conversation | DENY |
| `refund.max_disputed` | `create_refund_request` | Amount ≤ disputed amount and ≤ transaction amount | DENY |
| `refund.limit.role` | `create_refund_request` | ≤ EUR 500 for a specialist, ≤ EUR 5,000 for a supervisor | DENY |
| `refund.already_requested` | `create_refund_request` | No second refund while one is pending or executed | DENY |
| `refund.requires_approval` | `create_refund_request` | Everything passed: still needs a supervisor | APPROVAL_REQUIRED |
| `policy.error` | any tool | The check itself failed: fail closed | DENY |

The gate takes its facts only from trusted places: the case open on screen, the demo data, the
approval list, and the cases the agent read through an allowed `get_dispute_case` call (from the
checked input, never from what the tool returned). Nothing in a receipt or a model reply can widen
the scope.
