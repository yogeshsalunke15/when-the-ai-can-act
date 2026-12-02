SHELL := /bin/sh
.DEFAULT_GOAL := help

# AWS credentials are loaded from .env.aws (git-ignored). Never put key values in tracked files.
APP_HOSTNAME ?= actwise.localhost

.PHONY: help install env up up-no-aws open down logs ps check-aws guardrail eval check lint format typecheck test reset receipts

help: ## List commands
	@grep -E '^[a-z-]+:.*## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*## "} {printf "  make %-11s %s\n", $$1, $$2}'

install: ## Install all workspace packages from the lockfile
	npm ci

env: ## Create the local .env with a random ADMIN_TOKEN (once, git-ignored)
	@test -f .env || { umask 077; sed "s/^ADMIN_TOKEN=.*/ADMIN_TOKEN=$$(openssl rand -hex 24)/" .env.example > .env; echo 'created .env'; }

up: env ## Start app + mcp-tools with the Bedrock model (AWS credentials from .env.aws)
	@mkdir -p logs
	docker compose up --build --force-recreate -d
	@echo 'ActWise: http://$(APP_HOSTNAME)'

up-no-aws: env ## Start app + mcp-tools offline: no credentials, labelled mock model
	@mkdir -p logs
	AWS_ENV_FILE=/dev/null MODEL_PROVIDER=mock docker compose up --build --force-recreate -d
	@echo 'ActWise: http://$(APP_HOSTNAME)'

open: ## Open the app in the browser
	open 'http://$(APP_HOSTNAME)'

down: ## Stop both services
	docker compose down

logs: ## Follow logs of both services
	docker compose logs -f

ps: ## Show service status and health
	docker compose ps

check-aws: ## Identity, region, model access and guardrail check (prints no secrets)
	@set -a; . ./.env.aws; set +a; ./infra/scripts/check-aws.sh

guardrail: ## Create or update the demo guardrail from infra/guardrails/ (needs credentials with guardrail create rights; or create it in the console)
	@set -a; . ./.env.aws; set +a; ./infra/scripts/create-guardrail.sh

RUNS ?= 10

eval: ## Live eval on Bedrock: Case 1 and Case 2, RUNS times each (default 10; costs a few cents)
	node evals/run-live-eval.ts --runs=$(RUNS)

check: ## Format check, lint, typecheck and tests (what CI runs)
	npm run check

lint: ## Lint all workspaces
	npm run lint

format: ## Format all files with Prettier
	npm run format

typecheck: ## Type-check all workspaces
	npm run typecheck

test: ## Unit, integration and scenario tests (no AWS needed)
	npm test

reset: ## Reset demo state (conversations, approvals, audit, ledger, uploads)
	@curl -fsS -X POST 'http://$(APP_HOSTNAME)/api/reset' > /dev/null && echo 'demo reset'

receipts: ## Rebuild the clean and the malicious prompt injected receipt PDFs
	node demo-data/scripts/build-receipts.ts
