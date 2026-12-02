# ADR 0001: Demo state in memory, fixtures as JSON, stateless MCP

**Status:** accepted · 29 Nov 2026

## Context

The demo needs a simulation ledger (refunds, beneficiaries, transfers), uploaded receipts,
approvals, an audit log and the current scenario. Nothing has to survive a restart, and every
extra moving part is something to explain or debug on stage.

## Decision

- Fixtures are plain JSON files in `demo-data/`, validated with zod at start-up and mounted
  read-only into both containers.
- `mcp-tools` keeps the ledger and uploaded receipts in memory. A few admin endpoints
  (`/admin/ledger`, `/admin/state`, `/admin/reset`, `/admin/cases/:caseId/attachment`), protected
  by the shared admin token and never exposed as MCP tools, let the api read and reset them.
- The MCP endpoint is stateless Streamable HTTP: a fresh server and transport per request.
- The api keeps scenario, conversations, approvals and audit in memory; the audit log is also
  appended to `logs/audit.jsonl`.

## Consequences

- No database, no shared state file, no session handling between the containers.
- A restart or `make reset` returns to a clean demo; that is the wanted behaviour.
- Production would replace each in-memory store with a real system of record (see the AWS
  mapping in the implementation plan).
