# Project Sentinel — Autonomous Incident Resolution Engine

## Architecture
- Monorepo with npm workspaces
- /app: Next.js dashboard (reads from SQLite)
- /services: 3 Node.js microservices (auth, payment, email)
- /scripts: Chaos Monkey + health check utilities
- /docs: Incident history log + post-mortem reports

## Code Standards (2026)
- TypeScript strict mode in all files
- Every exported function must have a JSDoc header with @param and @returns
- Naming: camelCase for variables/functions, PascalCase for components/classes, UPPER_SNAKE_CASE for constants
- No `any` types — use proper interfaces and type definitions
- Use `satisfies` over `as` for type assertions where possible
- All services must have unit tests with Jest
- All components must be functional (no class components)
- Prefer server components by default in Next.js

## Resolution Protocol
- BEFORE applying any fix, read /docs/incident-history.log
- If the same fix pattern has been attempted before and failed, use Thinking Mode to find an alternative approach
- Every fix MUST include a regression test
- After fixing, run the affected service's test suite (npm test) before committing
- Log every resolution to /docs/incident-history.log in this format:
  [ISO_TIMESTAMP] SERVICE: <name> | BUG: <type> | FIX: <description> | TEST: PASS/FAIL
- Never commit a fix that has failing tests

## Service Health Statuses
- HEALTHY: Service running, all tests pass (green)
- WARNING: Service running, some tests failing (yellow)
- CRITICAL: Service crashed or build fails (red)
- INVESTIGATING: Agent is diagnosing the issue (blue)
- RESOLVED: Fix applied and verified (purple)

## Dashboard Rules
- Dark mode only — use Tailwind dark: classes
- All UI built through Claude Code prompts, never manual CSS
- Dashboard reads service status from SQLite database at /data/sentinel.db

## Git Standards
- Conventional Commits (feat:, fix:, refactor:, test:, docs:)
- No commits without passing lint + type check on changed files
