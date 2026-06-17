import { getDb } from '@/lib/db';
import type { ApiIncident } from '@/lib/types';

export const dynamic = 'force-dynamic';

const INCIDENTS_QUERY = `
  SELECT
    i.id,
    i.service_id,
    s.name AS service_name,
    i.bug_type,
    i.error_message,
    i.status,
    i.fix_description,
    i.created_at,
    i.resolved_at
  FROM incidents i
  JOIN services s ON i.service_id = s.id
  ORDER BY i.created_at DESC
`;

/**
 * Returns all incidents joined with their service name, sorted newest first.
 * @returns {Promise<Response>} JSON array of ApiIncident objects, or 500 on error.
 */
export async function GET(): Promise<Response> {
  try {
    const db = getDb();
    const rows = db.prepare(INCIDENTS_QUERY).all<ApiIncident>();
    return Response.json(rows);
  } catch {
    return Response.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
