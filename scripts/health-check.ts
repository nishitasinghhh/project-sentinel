#!/usr/bin/env ts-node
/// <reference path="./node-sqlite.d.ts" />
/**
 * Health Check — runs TypeScript compilation and Jest tests for each service,
 * updates the sentinel database, and writes a timestamped health log.
 * Usage: npx ts-node scripts/health-check.ts
 */

import * as fs from 'fs';
import * as path from 'path';
import { spawnSync } from 'child_process';
import { DatabaseSync } from 'node:sqlite';

// ── Types ─────────────────────────────────────────────────────────────────────

type ServiceHealth = 'HEALTHY' | 'WARNING' | 'CRITICAL';

type BugType =
  | 'SYNTAX_ERROR'
  | 'TYPE_MISMATCH'
  | 'MISSING_DEPENDENCY'
  | 'CORRUPT_CONFIG';

interface CheckResult {
  readonly service: string;
  readonly status: ServiceHealth;
  readonly tsErrors: number;
  readonly testsPassed: number;
  readonly testsFailed: number;
  readonly bugType: BugType | null;
  readonly errorMessage: string | null;
}

interface ServiceRow {
  readonly id: number;
  readonly status: string;
}

interface CountRow {
  readonly count: number;
}

// ── Constants ─────────────────────────────────────────────────────────────────

const REPO_ROOT = path.resolve(__dirname, '..');
const SERVICES_DIR = path.join(REPO_ROOT, 'services');
const DB_PATH = path.join(REPO_ROOT, 'data', 'sentinel.db');
const LOG_FILE = path.join(SERVICES_DIR, 'logs', 'health.log');

const SERVICES = ['auth-service', 'payment-service', 'email-service'] as const;
type ServiceName = (typeof SERVICES)[number];

const ANSI = {
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  dim: '\x1b[2m',
  reset: '\x1b[0m',
} as const;

const STATUS_COLOR: Record<ServiceHealth, string> = {
  HEALTHY: ANSI.green,
  WARNING: ANSI.yellow,
  CRITICAL: ANSI.red,
};

const STATUS_SYMBOL: Record<ServiceHealth, string> = {
  HEALTHY: '●',
  WARNING: '◐',
  CRITICAL: '✗',
};

// ── Utilities ─────────────────────────────────────────────────────────────────

/**
 * Appends a timestamped line to the health log file.
 * @param {string} message - Message body to record.
 * @returns {void}
 */
function appendLog(message: string): void {
  const ts = new Date().toISOString();
  fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
  fs.appendFileSync(LOG_FILE, `[${ts}] HEALTH: ${message}\n`);
}

/**
 * Runs a child process synchronously and returns its output and exit code.
 * Never throws — a signal kill is treated as exit code 1.
 * @param {string} cmd - Executable name.
 * @param {string[]} args - Arguments passed to the executable.
 * @param {string} cwd - Working directory for the process.
 * @returns {{ stdout: string; stderr: string; exitCode: number }} Combined output and exit status.
 */
function run(
  cmd: string,
  args: string[],
  cwd: string,
): { stdout: string; stderr: string; exitCode: number } {
  const result = spawnSync(cmd, args, { cwd, encoding: 'utf-8' });
  return {
    stdout: result.stdout ?? '',
    stderr: result.stderr ?? '',
    exitCode: result.status ?? 1,
  };
}

// ── TypeScript check ───────────────────────────────────────────────────────────

/**
 * Infers the most likely chaos-monkey bug type from tsc error output.
 * @param {string} output - Combined stdout+stderr from a failed tsc run.
 * @returns {BugType} Best-guess bug category.
 */
function inferBugType(output: string): BugType {
  if (/Cannot find module|has no exported member/.test(output)) return 'MISSING_DEPENDENCY';
  if (/Unexpected token|Expected|unterminated/.test(output)) return 'SYNTAX_ERROR';
  if (/is not assignable|Type '.+' is not/.test(output)) return 'TYPE_MISMATCH';
  if (/JSON|tsconfig/.test(output)) return 'CORRUPT_CONFIG';
  // Fall back: TS1xxx = parse/syntax, TS2xxx = semantic/type
  if (/error TS1\d{3}/.test(output)) return 'SYNTAX_ERROR';
  if (/error TS2\d{3}/.test(output)) return 'TYPE_MISMATCH';
  return 'SYNTAX_ERROR';
}

/**
 * Extracts the first meaningful error line from tsc output for use as an incident message.
 * @param {string} output - Raw tsc error output.
 * @returns {string} Single-line error description.
 */
function extractFirstError(output: string): string {
  return (
    output
      .split('\n')
      .map((l) => l.trim())
      .find((l) => l.includes('error TS')) ?? output.split('\n')[0].trim()
  );
}

/**
 * Runs `npx tsc --noEmit` in the service directory and reports any compiler errors.
 * @param {string} serviceDir - Absolute path to the service directory.
 * @returns {{ errors: number; output: string; bugType: BugType | null }} Compilation result.
 */
function runTypeCheck(serviceDir: string): {
  errors: number;
  output: string;
  bugType: BugType | null;
} {
  const { stdout, stderr, exitCode } = run('npx', ['tsc', '--noEmit'], serviceDir);
  if (exitCode === 0) return { errors: 0, output: '', bugType: null };

  const combined = (stdout + stderr).trim();
  const errorMatches = combined.match(/error TS\d+:/g);
  return {
    errors: errorMatches?.length ?? 1,
    output: combined,
    bugType: inferBugType(combined),
  };
}

// ── Test runner ────────────────────────────────────────────────────────────────

/**
 * Parses Jest's summary line to extract pass/fail counts.
 * @param {string} output - Combined Jest stdout+stderr.
 * @returns {{ passed: number; failed: number }} Test result counts.
 */
function parseJestCounts(output: string): { passed: number; failed: number } {
  const line = output.split('\n').find((l) => /^Tests:/.test(l.trim()));
  if (!line) return { passed: 0, failed: 0 };
  return {
    passed: parseInt(line.match(/(\d+) passed/)?.[1] ?? '0', 10),
    failed: parseInt(line.match(/(\d+) failed/)?.[1] ?? '0', 10),
  };
}

/**
 * Runs `npm test` in the service directory and returns pass/fail counts.
 * @param {string} serviceDir - Absolute path to the service directory.
 * @returns {{ passed: number; failed: number; exitCode: number }} Test execution result.
 */
function runTests(serviceDir: string): {
  passed: number;
  failed: number;
  exitCode: number;
} {
  const { stdout, stderr, exitCode } = run('npm', ['test'], serviceDir);
  const { passed, failed } = parseJestCounts(stdout + stderr);
  return { passed, failed, exitCode };
}

// ── Service check ──────────────────────────────────────────────────────────────

/**
 * Determines the health status from TypeScript and test results.
 * @param {number} tsErrors - Number of TypeScript compiler errors.
 * @param {number} testExitCode - Exit code from the test runner (0 = all pass).
 * @returns {ServiceHealth} Computed health status.
 */
function determineStatus(tsErrors: number, testExitCode: number): ServiceHealth {
  if (tsErrors > 0) return 'CRITICAL';
  if (testExitCode !== 0) return 'WARNING';
  return 'HEALTHY';
}

/**
 * Runs all checks against a single service and returns a structured result.
 * @param {ServiceName} service - Service directory name to inspect.
 * @returns {CheckResult} Full health check result for this service.
 */
function checkService(service: ServiceName): CheckResult {
  const serviceDir = path.join(SERVICES_DIR, service);
  appendLog(`Checking ${service}...`);

  const ts = runTypeCheck(serviceDir);
  const tests = runTests(serviceDir);
  const status = determineStatus(ts.errors, tests.exitCode);

  appendLog(
    `${service}: ${status} — TS errors: ${ts.errors}, ` +
      `tests: ${tests.passed} passed / ${tests.failed} failed`,
  );

  return {
    service,
    status,
    tsErrors: ts.errors,
    testsPassed: tests.passed,
    testsFailed: tests.failed,
    bugType: ts.bugType,
    errorMessage: ts.errors > 0 ? ts.output : null,
  };
}

// ── Database operations ────────────────────────────────────────────────────────

/**
 * Persists health check results to sentinel.db:
 * updates service statuses and inserts an incident when a service transitions to CRITICAL.
 * @param {CheckResult[]} results - All service check results from this run.
 * @returns {void}
 */
function updateDatabase(results: CheckResult[]): void {
  const db = new DatabaseSync(DB_PATH);

  const stmtGet = db.prepare(
    'SELECT id, status FROM services WHERE name = ?',
  );
  const stmtUpdate = db.prepare(
    "UPDATE services SET status = ?, last_checked = datetime('now') WHERE name = ?",
  );
  const stmtActiveCount = db.prepare(
    "SELECT COUNT(*) AS count FROM incidents WHERE service_id = ? AND status = 'ACTIVE'",
  );
  const stmtInsert = db.prepare(
    "INSERT INTO incidents (service_id, bug_type, error_message, status) VALUES (?, ?, ?, 'ACTIVE')",
  );

  for (const r of results) {
    const row = stmtGet.get<ServiceRow>(r.service);
    if (!row) {
      appendLog(`WARNING: "${r.service}" not found in database — skipping`);
      continue;
    }

    const prevStatus = row.status;
    stmtUpdate.run(r.status, r.service);

    if (prevStatus !== r.status) {
      appendLog(`${r.service} status: ${prevStatus} → ${r.status}`);
    }

    if (r.status === 'CRITICAL' && r.bugType && r.errorMessage) {
      const existing = stmtActiveCount.get<CountRow>(row.id);
      if (!existing || existing.count === 0) {
        const errorLine = extractFirstError(r.errorMessage);
        stmtInsert.run(row.id, r.bugType, errorLine);
        appendLog(`Incident created for ${r.service}: [${r.bugType}] ${errorLine}`);
      }
    }
  }

  db.close();
}

// ── Summary table ──────────────────────────────────────────────────────────────

/**
 * Prints a formatted summary table to stdout with ANSI colour coding.
 * @param {CheckResult[]} results - All service check results.
 * @param {number} durationMs - Total elapsed time in milliseconds.
 * @returns {void}
 */
function printSummary(results: CheckResult[], durationMs: number): void {
  const W = 72;
  const divider = '─'.repeat(W);
  const ts = new Date().toISOString();

  process.stdout.write(`\n${ANSI.dim}=== SENTINEL HEALTH CHECK — ${ts} ===${ANSI.reset}\n`);
  process.stdout.write(`${divider}\n`);
  process.stdout.write(
    `${'SERVICE'.padEnd(24)}${'STATUS'.padEnd(16)}${'TS ERRORS'.padEnd(12)}TESTS\n`,
  );
  process.stdout.write(`${divider}\n`);

  for (const r of results) {
    const color = STATUS_COLOR[r.status];
    const symbol = STATUS_SYMBOL[r.status];
    const label = `${color}${symbol} ${r.status}${ANSI.reset}`;
    const testSummary =
      r.testsPassed + r.testsFailed === 0
        ? `${ANSI.dim}n/a${ANSI.reset}`
        : `${ANSI.green}${r.testsPassed} pass${ANSI.reset} / ${r.testsFailed > 0 ? ANSI.red : ''}${r.testsFailed} fail${ANSI.reset}`;

    // Pad manually — ANSI codes inflate .length, so we pad the raw strings
    const svcCol = r.service.padEnd(24);
    const statusCol = `${label}`.padEnd(16 + color.length + ANSI.reset.length);
    const tsCol = (r.tsErrors > 0 ? `${ANSI.red}${r.tsErrors}${ANSI.reset}` : '0').padEnd(
      12 + (r.tsErrors > 0 ? ANSI.red.length + ANSI.reset.length : 0),
    );

    process.stdout.write(`${svcCol}${statusCol}${tsCol}${testSummary}\n`);
  }

  process.stdout.write(`${divider}\n`);

  const healthy = results.filter((r) => r.status === 'HEALTHY').length;
  const warning = results.filter((r) => r.status === 'WARNING').length;
  const critical = results.filter((r) => r.status === 'CRITICAL').length;

  process.stdout.write(
    `${ANSI.green}${healthy} HEALTHY${ANSI.reset}  ` +
      `${ANSI.yellow}${warning} WARNING${ANSI.reset}  ` +
      `${ANSI.red}${critical} CRITICAL${ANSI.reset}` +
      `  ${ANSI.dim}(${durationMs}ms)${ANSI.reset}\n`,
  );
  process.stdout.write(`${ANSI.dim}Log: ${LOG_FILE}${ANSI.reset}\n\n`);
}

// ── Entry point ───────────────────────────────────────────────────────────────

function main(): void {
  const start = Date.now();
  appendLog('Health check started');

  const results: CheckResult[] = SERVICES.map(checkService);
  updateDatabase(results);
  printSummary(results, Date.now() - start);

  appendLog('Health check complete');
}

main();
