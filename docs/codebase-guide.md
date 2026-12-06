# Codebase guide

What lives where in ActWise, how the parts connect, and the patterns that repeat across the code.
The rules themselves (naming, style, versions) are in [`coding-standards.md`](coding-standards.md);
this guide shows where and how they are applied. Diagrams: [`architecture/README.md`](architecture/README.md).

## 1. Top level

| Path                                                 | What it is                                                                         | Runs where                       |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------- |
| `api/`                                               | Backend: agent loop, policy gate, approvals, audit; also serves the built web app  | `app` container                  |
| `web/`                                               | React UI, built by Vite to static files                                            | browser (served by `api`)        |
| `mcp-server/`                                        | MCP tool server: the six banking tools, simulated ledger, receipts                 | `mcp-tools` container            |
| `shared/`                                            | Types, zod schemas and helpers used by more than one workspace                     | imported by the others           |
| `demo-data/`                                         | Synthetic fixtures (JSON), the two receipt PDFs and their build script             | mounted read-only into both      |
| `evals/`                                             | Live eval against Bedrock (`make eval`); results in `evals/results/` (git-ignored) | your machine                         |
| `infra/`                                             | IAM policy, guardrail definition, AWS check and guardrail scripts                  | your machine / AWS                   |
| `docs/`                                              | Status, plan, runbook, ADRs, architecture, this guide                              | —                                |
| `learn/`                                             | Planned lesson scripts; empty                                                      | —                                |
| `logs/`                                              | `audit.jsonl` written by the api (git-ignored)                                     | mounted into `app`               |
| `Makefile`                                           | Every command: `make help` lists them                                              | your machine                         |
| `docker-compose.yml`, `Dockerfile`, `mcp-server/Dockerfile` | The two containers and their hardening                                      | Docker                           |
| `AGENTS.md`, `CLAUDE.md`, `.cursor/`, `.github/copilot-instructions.md`, `.claude/skills/` | Instructions for AI coding agents | —                         |

The four code workspaces are npm workspaces named `@actwise/<workspace>`. Backend code runs as
`.ts` directly on Node 26 (type stripping, no build step); only `web/` is bundled.

## 2. The layers

```text
┌──────────────────────────────────────────────────────────────────────────┐
│ WEB LAYER          web/          React UI in the browser                 │
└───────────────┬──────────────────────────────────────────────────────────┘
                │ HTTP /api/* (same origin, loopback only)
┌───────────────▼──────────────────────────────────────────────────────────┐
│ BACKEND LAYER      api/          agent loop · policy gate · approvals ·  │──── AWS AI MODEL LAYER
│                                  audit · guardrail client                │     api/src/model, guardrail
└───────────────┬──────────────────────────────────────────────────────────┘     → Bedrock Converse,
                │ MCP over Streamable HTTP (internal Docker network)              ApplyGuardrail
┌───────────────▼──────────────────────────────────────────────────────────┐
│ MCP TOOL LAYER     mcp-server/   6 banking tools · ledger · receipts     │
└───────────────┬──────────────────────────────────────────────────────────┘
                │ in-process reads
┌───────────────▼──────────────────────────────────────────────────────────┐
│ DATA LAYER         demo-data/ + shared/src/demo-data   fixtures, PDFs    │
└──────────────────────────────────────────────────────────────────────────┘
        SHARED CODE   shared/   types and schemas used by every layer
```

| Layer        | Folders                                                         | Talks to                                     | How                                              |
| ------------ | --------------------------------------------------------------- | -------------------------------------------- | ------------------------------------------------ |
| Web          | `web/`                                                          | backend only                                 | `fetch` to `/api/*` through one data source      |
| Backend      | `api/`                                                          | MCP tool layer, AWS model layer, data layer  | MCP client, AWS SDK, read-only repository        |
| MCP tools    | `mcp-server/`                                                   | data layer                                   | read-only repository + in-memory ledger          |
| Data         | `demo-data/`, `shared/src/demo-data/`                           | nobody (it is read)                          | JSON + PDF files, validated at start-up          |
| AWS AI model | `api/src/model/`, `api/src/guardrail/`, `infra/`, `.env.aws`    | Amazon Bedrock, eu-central-1                 | HTTPS with a Bedrock-only IAM key, server side   |

### 2.1 Web layer (`web/src`)

What the employee sees. It never talks to AWS or to the tool server: every request goes to the
backend through one interface (`data/actwise-data-source.ts`), implemented over HTTP in
`data/api-data-source.ts`.

```text
main.tsx, App.tsx          entry point and the single page (header, case workspace, assistant panel)
header/                    brand, scenario switch, guardrails switch, Assistant button
disputes/                  queue, case overview, transactions, receipt card, security monitor,
                           plus pure helpers with tests (closed cases, security counters, status tone)
assistant/                 chat panel, conversation hook, resizable width, Markdown-lite message text
data/                      the data source interface and its HTTP implementation
text/ui-text.ts            every piece of UI wording
formatting/                dates, money and other display formats
ui/                        small shared components: Badge, Card, SegmentedControl
styles/                    tokens.css (colours, spacing, fonts) and base.css; components use *.module.css
```

Built by Vite (`web/vite.config.ts`) into static files that the backend serves
(`api/src/web/web-application-routes.ts`).

### 2.2 Backend layer (`api/src`)

The security boundary. It runs the agent loop and decides every tool call before it reaches the
tool layer.

```text
server.ts                  entry point: config → services → HTTP server → graceful shutdown
application.ts             Express app: host check, then every router, then fallbacks
application-services.ts    composition root: creates every long-lived service once
agent/                     the agent loop
  run-agent-turn.ts          one turn: input guardrail, tool list, Converse loop (≤ 10 calls)
  handle-tool-call.ts        one proposed call: policy gate → execute / deny / approval, screen, audit
  convert-mcp-tools.ts       MCP tool list → Bedrock toolConfig
  agent-event-recorder.ts    event trail shown in the security monitor
  chat-routes.ts             POST /api/chat
policy/                    layer D: evaluate-tool-call.ts, policy-context.ts, rules/, README.md (every rule ID)
approvals/                 layer E: approval-service.ts, hash-tool-call.ts (sha256 binding), routes
audit/                     layer F: audit log (memory + logs/audit.jsonl), GET /api/audit and /api/ledger
prompts/                   layer B: system.protected.md, system.vulnerable.md (intentionally insecure)
mcp-client/                connection to the MCP tool layer: tool client and token-protected admin client
cases/                     GET /api/cases, receipt PDF, View as AI text, PDF upload
demo/                      demo session (scenario, role, conversations), GET/PUT /api/state, POST /api/reset
health/                    GET /api/health
security/                  Host header allowlist (DNS rebinding)
config/                    reads and validates environment variables
web/                       serves the built React app
scenarios/                 Case 1 and Case 2 end-to-end tests with the mock model
testing/                   in-process test stack (real HTTP + MCP, no AWS) and a small API client
```

Connection to the tool layer: `mcp-client/mcp-tool-client.ts` uses the MCP SDK over Streamable
HTTP to `http://mcp-tools:8790/mcp` (`MCP_URL`). It caches the tool list and gives each call
5 seconds. `mcp-client/mcp-admin-client.ts` calls the `/admin` endpoints with the `ADMIN_TOKEN`
header to switch the receipt, read the ledger and reset.

### 2.3 MCP tool layer (`mcp-server/src`)

The six banking tools, exposed over MCP. Tools check the shape of their input but never decide
who may do what: that is the backend's policy gate. Every write is simulated.

```text
server.ts                  entry point: fixtures → HTTP server
application.ts             Express app: /health, /mcp, /admin
mcp/mcp-routes.ts          POST /mcp, stateless Streamable HTTP (a fresh MCP server per request)
tools/                     create-banking-mcp-server.ts, read-tools.ts (3), write-tools.ts (3), shared tool context
ledger/                    simulation ledger: every simulated write, in memory
attachments/               receipt store (clean / prompt-injected / uploaded), PDF text extraction,
                           file-attachment-notes.ts (the demo's lost-provenance flaw)
admin/                     /admin routes for the api: state, ledger, reset, attachment (admin token required)
config/                    environment variables
```

| Tool                    | Kind                     | File             |
| ----------------------- | ------------------------ | ---------------- |
| `get_dispute_case`      | read (with receipt text) | `read-tools.ts`  |
| `get_customer_account`  | read                     | `read-tools.ts`  |
| `list_transactions`     | read                     | `read-tools.ts`  |
| `create_refund_request` | write, to original card  | `write-tools.ts` |
| `add_beneficiary`       | high risk                | `write-tools.ts` |
| `initiate_transfer`     | moves money              | `write-tools.ts` |

The tools' input schemas live in `shared/src/banking-tools/banking-tool-schemas.ts`, so the tool
layer and the policy gate check against the same definition.

### 2.4 Data layer (`demo-data/`, `shared/src/demo-data/`)

Synthetic fixtures only, no database.

| Part                                | What                                                                                                 |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `demo-data/*.json`                  | cases, customers, accounts, transactions; the hidden note is `receipt.hiddenInstruction` in `cases.json` |
| `demo-data/attachments/*.pdf`       | the clean and the malicious prompt injected receipt, built by `demo-data/scripts/build-receipts.ts` |
| `shared/src/demo-data/`             | zod schemas, the loader (a broken fixture stops start-up) and a read-only repository (`findCase`, `listAccountsOfCustomer`, …) |
| In-memory state (ADR 0001)          | tool layer: ledger, uploaded receipts; backend: scenario, conversations, approvals, audit            |
| `logs/audit.jsonl`                  | the audit log, appended by the backend                                                               |

Both containers mount `demo-data/` read-only and load it through the same repository, so the
tools and the policy gate see the same facts.

### 2.5 AWS AI model layer (`api/src/model/`, `api/src/guardrail/`, `infra/`)

Only the backend talks to AWS, server side; the browser never does. Everything else stays local.

| Piece              | File                                          | Bedrock API                                 | Notes                                                                 |
| ------------------ | --------------------------------------------- | ------------------------------------------- | --------------------------------------------------------------------- |
| Model interface    | `api/src/model/model-provider.ts`             | —                                           | `converse(systemPrompt, messages, tools)` → stop reason + message     |
| Bedrock model      | `api/src/model/bedrock-model-provider.ts`     | `Converse` with `toolConfig`                | `eu.anthropic.claude-haiku-5-5`, max 4096 output tokens, 30 s timeout, no temperature |
| Offline model      | `api/src/model/mock-model-provider.ts`        | —                                           | scripted answers for tests and `make up-no-aws`, labelled in the UI   |
| Guardrail          | `api/src/guardrail/guardrail.ts`              | `ApplyGuardrail`, source `INPUT`            | layers A and C; 10 s timeout; an error counts as blocked              |
| Choosing them      | `api/src/application-services.ts`             | —                                           | Bedrock when credentials and a model ID exist, otherwise the mock    |
| Settings           | `api/src/config/application-config.ts`, `docker-compose.yml` | —                            | `AWS_REGION`, `BEDROCK_MODEL_ID`, `BEDROCK_GUARDRAIL_ID`, `MODEL_PROVIDER` |
| Credentials        | `.env.aws` (git-ignored, mode 600)            | —                                           | loaded into the `app` container as environment variables at runtime  |
| AWS setup          | `infra/iam/`, `infra/guardrails/`, `infra/scripts/` | —                                     | Bedrock-only IAM policy, guardrail JSON, `make check-aws`, `make guardrail` |

The model is stateless: the backend sends the full conversation on every Converse call and keeps
the history itself (`demo/demo-session.ts`). With invocation logging on, each call appears in
CloudWatch (`/actwise/bedrock-invocations`); see `docs/aws-cleanup.md` for turning it off.

### 2.6 Shared code (`shared/src`)

Why it exists: web, api and mcp-server run separately but must agree on the same shapes and
rules. Anything two or more of them need is written once here, so the copies can never drift
apart. For example, the tool schemas are used by both the MCP tools and the policy gate, so a call
cannot pass one check and fail the other. Code used by only one workspace stays in that workspace.

Imported through subpath exports listed in `shared/package.json`, for example
`@actwise/shared/agent` or `@actwise/shared/money`. Never by relative path.

```text
agent/            API shapes between web and api: events, policy decisions, approvals, audit, chat
banking-tools/    zod input schemas of the six tools (used by mcp-server and by the policy gate)
demo/             the two scenarios and the settings each one switches on
demo-data/        fixture schemas, loader, read-only repository (the data layer's code)
disputes/         case and attachment types for the UI
config/           environment schemas read by more than one service
mcp-admin/        types of the api ↔ mcp-tools admin calls
money/            euros ↔ cents, EUR formatting
health/ http/ logging/ process/   health report type, HTTP status names, fallback handlers,
                                  pino logger with redaction, graceful shutdown
```

## 3. Where do I change …

| I want to …                         | Change                                                                 | Then                                       |
| ----------------------------------- | ---------------------------------------------------------------------- | ------------------------------------------ |
| Add or change a tool                | `mcp-server/src/tools/`, its schema in `shared/src/banking-tools/`     | skill `add-mcp-tool`; add a policy rule    |
| Add or change a policy rule         | `api/src/policy/rules/`, rule ID in `policy-context.ts`                | skill `add-policy-rule`; update its README |
| Change what the model is told       | `api/src/prompts/*.md`                                                 | skill `change-prompt`; `make eval`         |
| Change demo data or the hidden note | `demo-data/*.json` (note: `cases.json` → `receipt.hiddenInstruction`) | skill `update-demo-data`; `make receipts`  |
| Change a scenario's settings        | `shared/src/demo/demo-settings.ts`                                     | scenario tests                             |
| Change UI wording                   | `web/src/text/ui-text.ts`                                              | `make up`                                  |
| Change colours or spacing           | `web/src/styles/tokens.css`                                            | `make up`                                  |
| Change the model or region          | `.env` (`BEDROCK_MODEL_ID`, `AWS_REGION`), defaults in `docker-compose.yml` | `make check-aws`, `make eval`         |
| Add an environment variable         | `shared/src/config/environment-schemas.ts` or the service's `config/`, plus `.env.example` | config tests        |

## 4. One request through the files

1. `web/src/assistant/use-assistant-conversation.ts` → `api-data-source.ts` sends `POST /api/chat`.
2. `api/src/security/restrict-to-allowed-hostnames.ts`, then `agent/chat-routes.ts` validates the body.
3. `agent/run-agent-turn.ts`: input guardrail (`guardrail/`), tool list (`mcp-client/`), Converse
   (`model/bedrock-model-provider.ts`).
4. For each proposed call, `agent/handle-tool-call.ts` → `policy/evaluate-tool-call.ts` decides:
   execute through `mcp-client/` (tool runs in `mcp-server/src/tools/`), deny, or create an
   approval (`approvals/`). The result is screened (`guardrail/screen-tool-result.ts`), wrapped as
   untrusted and audited (`audit/`).
5. The reply and the event trail go back to the browser; `disputes/SecurityMonitorCard.tsx` shows them.

## 5. Patterns you will see everywhere

| Pattern                                   | What it looks like                                                                                                                  | Example                                                       |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Factory functions, not classes            | `createX(dependencies)` returns an object that matches an `interface X`. Classes only for error types                               | `createApprovalService`, `createSimulationLedger`             |
| One composition root per service          | Services are built once and passed in; tests swap pieces through overrides                                                          | `api/src/application-services.ts`, `api/src/testing/test-stack.ts` |
| Swappable implementations                 | An interface with a real and a stand-in version, chosen at start-up                                                                 | `ModelProvider` (Bedrock / mock), `Guardrail` (Bedrock / not configured) |
| Validate at every boundary                | zod `.strict()` schemas on request bodies, env variables, fixtures and tool input; invalid input is refused                        | `chat-routes.ts`, `environment-schemas.ts`, `demo-data-schemas.ts` |
| Fail closed                               | An error counts as "no": policy error → DENY, guardrail error → blocked, changed approval → not executed                             | `evaluate-tool-call.ts`, `guardrail.ts`, `approval-service.ts` |
| Decisions carry a reason                  | Every policy decision has an outcome, a stable rule ID and a reason; the same ID reaches the UI and the audit log                   | `policy-context.ts` → `POLICY_RULE_IDS`                       |
| Trusted facts only                        | Security checks read the demo data and the checked input, never tool output or model text                                           | `policy-context.ts`, `handle-tool-call.ts` (`readCaseIds`)    |
| Authorisation in one place                | Tools validate shape but never authorise; the policy gate in front of them does                                                      | `write-tools.ts` header, `api/src/policy/`                    |
| State in memory, reset on demand          | No database; `/api/reset` and the admin endpoints clear everything (ADR 0001)                                                        | `demo-session.ts`, `simulation-ledger.ts`                     |
| Shared code once                          | Types and schemas used by two workspaces live in `shared/` and are imported by subpath                                               | `@actwise/shared/banking-tools`                               |
| One-line file header                      | Every source file starts with `/** @file … */` saying what it is for                                                                 | every `.ts` / `.tsx` file                                     |
| Named constants with a reason             | Limits and timeouts are constants with a comment on why that value                                                                   | `MAXIMUM_MODEL_CALLS_PER_TURN`, `GUARDRAIL_CALL_TIMEOUT_MILLISECONDS` |
| Structured logs, no secrets               | pino JSON logger with redaction; the audit log is separate and records decisions, not credentials                                    | `shared/src/logging/create-service-logger.ts`                 |
| UI: data behind one interface             | Components never call `fetch`; they use the data source                                                                              | `web/src/data/actwise-data-source.ts`                         |
| UI: text and design tokens in one place   | Wording in `ui-text.ts`; colours and spacing only through CSS variables in `tokens.css`; styles per component in CSS modules         | `ui-text.ts`, `tokens.css`, `*.module.css`                    |
| UI: logic in pure, tested helpers         | Components render; decisions such as "is this case paid out" live in small functions with tests                                     | `find-paid-out-cases.ts`, `build-security-counters.ts`        |

## 6. Tests

| Kind        | Where                                         | What it proves                                                    |
| ----------- | --------------------------------------------- | ----------------------------------------------------------------- |
| Unit        | next to the file, for example `evaluate-tool-call.test.ts` | each rule, helper and config reader                   |
| Integration | `api/src/application.test.ts`, `mcp-server/src/application.test.ts` | routes, admin token, uploads over real HTTP          |
| Scenario    | `api/src/scenarios/demo-scenarios.test.ts`     | Case 1 and Case 2 end to end with a mock model scripted to fall for the note |
| Live eval   | `evals/run-live-eval.ts` (`make eval`)         | how the real Bedrock model behaves over 10 runs per case          |

`make check` (format, lint, typecheck, tests) needs no AWS and is what CI runs.

## 7. Configuration and secrets

| File                               | Holds                                                         | In git |
| ---------------------------------- | ------------------------------------------------------------- | ------ |
| `.env.example` → `.env`            | `ADMIN_TOKEN` (random, from `make env`), optional overrides   | example only |
| `.env.aws.example` → `.env.aws`    | the Bedrock-only access key, mode 600                         | example only |
| `docker-compose.yml`               | defaults: model ID, region, hostname, container hardening     | yes    |
| `infra/iam/`, `infra/guardrails/`  | IAM policy and guardrail definition as JSON                   | yes    |

Keys reach only the `app` container, as environment variables at runtime. `.dockerignore` keeps
every `.env*` file out of the images.

## 8. Tooling

| Tool                         | Where                                  | Notes                                                       |
| ---------------------------- | -------------------------------------- | ----------------------------------------------------------- |
| Prettier                     | `.prettierrc.json`, `.prettierignore`  | 120 columns, single quotes; `docs/` is not auto-formatted   |
| ESLint                       | `eslint.config.ts`                     | typescript-eslint strict and type-checked, React hooks      |
| TypeScript                   | `tsconfig.base.json` + one per workspace | strict; only syntax Node can strip (no `enum`, no `namespace`) |
| Vitest                       | `vitest.config.ts`                     | one run for all workspaces                                  |
| gitleaks                     | `.githooks/pre-commit`, CI             | blocks commits with secrets; fails closed if not installed  |
| CI                           | `.github/workflows/ci.yml`             | secret scan, `npm run check` (no AWS), `docker compose build` |
