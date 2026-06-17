#!/usr/bin/env ts-node
/**
 * Chaos Monkey — randomly introduces one of five bug classes into service source files.
 * Usage: npx ts-node scripts/chaos-monkey.ts [--count N] [--service <name>]
 */

import * as fs from 'fs';
import * as path from 'path';

// ── Types ─────────────────────────────────────────────────────────────────────

type BugType =
  | 'SYNTAX_ERROR'
  | 'TYPE_MISMATCH'
  | 'LOGIC_ERROR'
  | 'MISSING_DEPENDENCY'
  | 'CORRUPT_CONFIG';

interface BugResult {
  readonly bugType: BugType;
  readonly file: string;
  readonly lineNumber: number;
  readonly detail: string;
}

type PatchResult = { readonly lines: string[]; readonly lineNumber: number; readonly detail: string };

// ── Constants ─────────────────────────────────────────────────────────────────

const REPO_ROOT = path.resolve(__dirname, '..');
const SERVICES_DIR = path.join(REPO_ROOT, 'services');
const LOG_FILE = path.join(SERVICES_DIR, 'logs', 'chaos.log');

const AVAILABLE_SERVICES = ['auth-service', 'payment-service', 'email-service'] as const;
type ServiceName = (typeof AVAILABLE_SERVICES)[number];

const BUG_TYPES: BugType[] = [
  'SYNTAX_ERROR',
  'TYPE_MISMATCH',
  'LOGIC_ERROR',
  'MISSING_DEPENDENCY',
  'CORRUPT_CONFIG',
];

// ── CLI parsing ───────────────────────────────────────────────────────────────

function parseArgs(): { count: number; service: ServiceName | null } {
  const args = process.argv.slice(2);
  let count = 1;
  let service: ServiceName | null = null;

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--count') {
      const raw = args[++i];
      const n = parseInt(raw, 10);
      if (isNaN(n) || n < 1) {
        process.stderr.write(`Error: --count must be a positive integer, got: "${raw}"\n`);
        process.exit(1);
      }
      count = n;
    } else if (args[i] === '--service') {
      const name = args[++i];
      if (!(AVAILABLE_SERVICES as readonly string[]).includes(name)) {
        process.stderr.write(
          `Error: unknown service "${name}". Valid options: ${AVAILABLE_SERVICES.join(', ')}\n`,
        );
        process.exit(1);
      }
      service = name as ServiceName;
    }
  }

  return { count, service };
}

// ── Utilities ─────────────────────────────────────────────────────────────────

function pick<T>(arr: ReadonlyArray<T>): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function appendLog(message: string): void {
  const ts = new Date().toISOString();
  fs.mkdirSync(path.dirname(LOG_FILE), { recursive: true });
  fs.appendFileSync(LOG_FILE, `[${ts}] CHAOS: ${message}\n`);
}

function listByExt(dir: string, ext: string): string[] {
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(ext))
    .map((f) => path.join(dir, f));
}

// ── Bug 1: SYNTAX_ERROR ───────────────────────────────────────────────────────
// Removes a semicolon, or inserts a stray "$" character mid-line as fallback.

function applySyntaxError(lines: string[]): PatchResult {
  const candidates = lines
    .map((l, i) => [l, i] as const)
    .filter(([l]) => l.includes(';'));

  if (candidates.length > 0) {
    const [l, i] = pick(candidates);
    const pos = l.lastIndexOf(';');
    const patched = [...lines];
    patched[i] = l.slice(0, pos) + l.slice(pos + 1);
    return { lines: patched, lineNumber: i + 1, detail: 'removed semicolon' };
  }

  // Fallback: inject a stray character into any non-empty line
  const nonEmpty = lines.map((l, i) => [l, i] as const).filter(([l]) => l.trim().length > 0);
  const [l, i] = pick(nonEmpty);
  const col = Math.floor(Math.random() * l.length);
  const patched = [...lines];
  patched[i] = l.slice(0, col) + '$' + l.slice(col);
  return { lines: patched, lineNumber: i + 1, detail: `inserted stray "$" at column ${col + 1}` };
}

// ── Bug 2: TYPE_MISMATCH ──────────────────────────────────────────────────────
// Replaces a single/double-quoted string literal with the number 42.

function applyTypeMismatch(lines: string[]): PatchResult | null {
  // Match any quoted string (not inside template literals, not in imports/comments)
  const re = /(['"])[^'"]+\1/;
  const candidates = lines
    .map((l, i) => [l, i] as const)
    .filter(
      ([l]) =>
        re.test(l) &&
        !/^\s*\/\//.test(l) &&
        !/^\s*import\s/.test(l) &&
        !l.includes('`'),
    );

  if (candidates.length === 0) return null;

  const [l, i] = pick(candidates);
  const match = l.match(re) as RegExpMatchArray;
  const patched = [...lines];
  patched[i] = l.replace(re, '42');
  return { lines: patched, lineNumber: i + 1, detail: `replaced ${match[0]} with 42` };
}

// ── Bug 3: LOGIC_ERROR ────────────────────────────────────────────────────────
// Flips === to !== or flips a standalone > to <.

function applyLogicError(lines: string[]): PatchResult | null {
  // Prefer === → !== (most impactful in these services)
  const tripleEq = lines.map((l, i) => [l, i] as const).filter(([l]) => l.includes('==='));
  if (tripleEq.length > 0) {
    const [l, i] = pick(tripleEq);
    const patched = [...lines];
    patched[i] = l.replace('===', '!==');
    return { lines: patched, lineNumber: i + 1, detail: 'flipped === to !==' };
  }

  // Then > → < (avoid => and >=: require a non-operator char before and after)
  const gtLines = lines
    .map((l, i) => [l, i] as const)
    .filter(([l]) => /[^=!<>]>[^=>]/.test(l));
  if (gtLines.length > 0) {
    const [l, i] = pick(gtLines);
    const patched = [...lines];
    patched[i] = l.replace(/([^=!<>])>([^=>])/, '$1<$2');
    return { lines: patched, lineNumber: i + 1, detail: 'flipped > to <' };
  }

  return null;
}

// ── Bug 4: MISSING_DEPENDENCY ─────────────────────────────────────────────────
// Comments out a required import statement.

function applyMissingDependency(lines: string[]): PatchResult | null {
  const importLines = lines
    .map((l, i) => [l, i] as const)
    .filter(([l]) => /^\s*import\s/.test(l) && !/^\s*\/\//.test(l));

  if (importLines.length === 0) return null;

  const [l, i] = pick(importLines);
  const patched = [...lines];
  patched[i] = `// ${l}`;
  return { lines: patched, lineNumber: i + 1, detail: `commented out: ${l.trim()}` };
}

// ── Bug 5: CORRUPT_CONFIG ─────────────────────────────────────────────────────
// Strips the final closing brace, making the JSON unparseable.

function applyCorruptConfig(raw: string): { content: string; detail: string } {
  const idx = raw.lastIndexOf('}');
  if (idx === -1) {
    return { content: raw + '###CORRUPT###', detail: 'appended invalid trailing bytes' };
  }
  return {
    content: raw.slice(0, idx) + raw.slice(idx + 1),
    detail: 'removed final "}" — JSON is now unparseable',
  };
}

// ── Orchestration ─────────────────────────────────────────────────────────────

function introduceBug(service: ServiceName): BugResult {
  const serviceDir = path.join(SERVICES_DIR, service);
  const bugType = pick(BUG_TYPES);

  // CORRUPT_CONFIG targets a JSON file
  if (bugType === 'CORRUPT_CONFIG') {
    const jsonFiles = listByExt(serviceDir, '.json');
    if (jsonFiles.length === 0) throw new Error(`No JSON files found in ${service}`);
    const file = pick(jsonFiles);
    const { content, detail } = applyCorruptConfig(fs.readFileSync(file, 'utf-8'));
    fs.writeFileSync(file, content, 'utf-8');
    return {
      bugType,
      file: `${service}/${path.basename(file)}`,
      lineNumber: content.split('\n').length,
      detail,
    };
  }

  // All other bugs target a non-test .ts source file
  const tsFiles = listByExt(serviceDir, '.ts').filter((f) => !f.endsWith('.test.ts'));
  if (tsFiles.length === 0) throw new Error(`No .ts source files found in ${service}`);
  const file = pick(tsFiles);
  const lines = fs.readFileSync(file, 'utf-8').split('\n');

  type TsApplicator = (l: string[]) => PatchResult | null;
  const applicators: Record<Exclude<BugType, 'CORRUPT_CONFIG'>, TsApplicator> = {
    SYNTAX_ERROR: applySyntaxError,
    TYPE_MISMATCH: applyTypeMismatch,
    LOGIC_ERROR: applyLogicError,
    MISSING_DEPENDENCY: applyMissingDependency,
  };

  // Fall back to SYNTAX_ERROR if the chosen applicator finds no candidates
  const result =
    applicators[bugType as Exclude<BugType, 'CORRUPT_CONFIG'>](lines) ??
    applySyntaxError(lines);

  fs.writeFileSync(file, result.lines.join('\n'), 'utf-8');
  return {
    bugType,
    file: `${service}/${path.basename(file)}`,
    lineNumber: result.lineNumber,
    detail: result.detail,
  };
}

// ── Entry point ───────────────────────────────────────────────────────────────

function main(): void {
  const { count, service } = parseArgs();
  const applied: BugResult[] = [];
  const errors: string[] = [];

  for (let i = 0; i < count; i++) {
    const target = service ?? pick(AVAILABLE_SERVICES);
    try {
      const result = introduceBug(target);
      appendLog(`Applied ${result.bugType} to ${result.file} at line ${result.lineNumber}`);
      applied.push(result);
    } catch (err) {
      errors.push(`${target}: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  const line = '─'.repeat(48);
  process.stdout.write(`\n=== CHAOS MONKEY REPORT ===\n`);
  process.stdout.write(`Bugs requested : ${count}\n`);
  process.stdout.write(`Bugs applied   : ${applied.length}\n`);

  if (applied.length > 0) {
    process.stdout.write(`\n${line}\n`);
    for (const r of applied) {
      process.stdout.write(`[${r.bugType}]\n`);
      process.stdout.write(`  file : ${r.file}\n`);
      process.stdout.write(`  line : ${r.lineNumber}\n`);
      process.stdout.write(`  what : ${r.detail}\n`);
    }
    process.stdout.write(`${line}\n`);
  }

  if (errors.length > 0) {
    process.stdout.write(`\nErrors:\n`);
    for (const e of errors) process.stdout.write(`  x ${e}\n`);
  }

  process.stdout.write(`\nLog : ${LOG_FILE}\n\n`);
}

main();
