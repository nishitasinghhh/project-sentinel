# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
# Install all workspace dependencies from root
npm install

# Run Next.js dev server
npm run dev

# Test all services
npm run test:services
# or per-service:
npm run test --workspace=services/auth-service
npm run test --workspace=services/payment-service
npm run test --workspace=services/email-service

# Build a service
npm run build --workspace=services/auth-service

# Run a service (ts-node, from its directory)
npm run start --workspace=services/auth-service
```

## Architecture

This is an **npm workspaces monorepo** with three top-level workspace groups:

| Workspace | Purpose |
|-----------|---------|
| `app/` | Next.js (App Router) frontend dashboard — TypeScript + Tailwind |
| `services/*` | Independent Node.js + TypeScript microservices |
| `scripts/` | Utility and chaos-engineering scripts (populated later) |

### Services

All three services follow the same functional pattern:

- **`services/auth-service`** — `authenticateUser(userId)` → randomly succeeds/fails (70% pass rate)
- **`services/payment-service`** — `processPayment(amount, currency)` → validates amount > 0 and ISO 4217 currency, randomly succeeds/fails (80% pass rate)
- **`services/email-service`** — `sendEmail(to, subject, body)` → validates email format and non-empty subject, randomly succeeds/fails (85% pass rate)

Every service exports:
- A primary async function (the service operation)
- `healthCheck()` → `{ status: 'HEALTHY', uptime: number }`

All service functions write timestamped entries to `services/logs/<service-name>.log` (created on first write; the directory is gitignored).

### TypeScript conventions

- Strict mode enabled (`"strict": true`) — no `any` types
- JSDoc required on all exported functions
- Each service compiles with its own `tsconfig.json` (`outDir: ./dist`)
- Tests use `ts-jest`; the `testMatch` pattern is `**/*.test.ts`
- Log paths use `path.resolve(__dirname, '../logs/<service>.log')` — correct when running via `ts-node` from the service root; adjust `LOG_DIR` env var for compiled runs from `dist/`

### Key paths

- `services/logs/` — runtime log files (gitignored, directory kept via `.gitkeep`)
- `docs/incident-history.log` — manually maintained incident record
