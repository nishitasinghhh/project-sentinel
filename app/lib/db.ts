import { DatabaseSync } from 'node:sqlite';
import path from 'path';

const DB_PATH = path.resolve(process.cwd(), '../data/sentinel.db');

// Survive Next.js hot-reload module re-evaluation in development.
const globalForDb = globalThis as unknown as {
  _sentinelDb: DatabaseSync | undefined;
};

/**
 * Returns the singleton SQLite database connection.
 * Opens the database in read-only mode on first call and caches it on globalThis.
 * @returns {DatabaseSync} The shared read-only database instance.
 */
export function getDb(): DatabaseSync {
  if (!globalForDb._sentinelDb) {
    globalForDb._sentinelDb = new DatabaseSync(DB_PATH, { readOnly: true });
  }
  return globalForDb._sentinelDb;
}
