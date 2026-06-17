import { getDb } from '@/lib/db';
import type { ApiService } from '@/lib/types';

export const dynamic = 'force-dynamic';

/**
 * Returns current health status for all monitored services.
 * @returns {Promise<Response>} JSON array of ApiService objects, or 500 on error.
 */
export async function GET(): Promise<Response> {
  try {
    const db = getDb();
    const rows = db
      .prepare('SELECT id, name, status, last_checked FROM services')
      .all<ApiService>();
    return Response.json(rows);
  } catch {
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
