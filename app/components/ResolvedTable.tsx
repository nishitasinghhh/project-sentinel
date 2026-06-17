import type { ApiIncident } from '@/lib/types';

interface ResolvedTableProps {
  incidents: ApiIncident[];
}

/**
 * Formats the elapsed time between two ISO datetime strings.
 * @param {string} start - ISO datetime string for the start of the incident.
 * @param {string | null} end - ISO datetime string for resolution, or null.
 * @returns {string} Human-readable duration like "2h 34m", "12m", or "—" if unresolved.
 */
export function formatDuration(start: string, end: string | null): string {
  if (!end) return '—';
  const ms = new Date(end).getTime() - new Date(start).getTime();
  if (ms < 0) return '—';
  const totalMinutes = Math.floor(ms / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) return `${hours}h ${minutes}m`;
  return `${totalMinutes}m`;
}

/**
 * Displays a table of incidents that have been resolved by Claude.
 * @param {ResolvedTableProps} props - Resolved incidents sorted most-recent-first.
 * @returns {JSX.Element} Resolved incidents table, or an empty-state message.
 */
export default function ResolvedTable({ incidents }: ResolvedTableProps) {
  return (
    <section>
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-zinc-500">
        Resolved by Claude
      </h2>
      <div className="overflow-x-auto rounded-xl ring-1 ring-zinc-800">
        {incidents.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-zinc-500">
            <p>No resolutions yet</p>
          </div>
        ) : (
          <table className="min-w-full divide-y divide-zinc-800">
            <thead className="bg-zinc-900">
              <tr>
                {['Service', 'Bug Type', 'Fix Description', 'Time to Resolve', 'Resolved At'].map(
                  (col) => (
                    <th
                      key={col}
                      className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-zinc-500"
                    >
                      {col}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-800">
              {incidents.map((incident) => (
                <tr key={incident.id} className="bg-purple-500/5">
                  <td className="px-4 py-3 text-sm font-medium text-zinc-200 whitespace-nowrap">
                    {incident.service_name}
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-300 whitespace-nowrap">
                    {incident.bug_type ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-400 max-w-xs truncate">
                    {incident.fix_description ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-300 whitespace-nowrap font-mono">
                    {formatDuration(incident.created_at, incident.resolved_at)}
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-400 whitespace-nowrap">
                    {incident.resolved_at
                      ? new Date(incident.resolved_at).toLocaleString()
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
