import type { ApiIncident } from '@/lib/types';

interface IncidentsTableProps {
  incidents: ApiIncident[];
}

const STATUS_ROW_STYLES: Record<string, string> = {
  ACTIVE: 'bg-red-500/5',
  RESOLVED: 'bg-green-500/5',
};

/**
 * Displays a table of active incidents, or an "all clear" message when empty.
 * @param {IncidentsTableProps} props - Active incidents to display.
 * @returns {JSX.Element} Incidents table or empty-state message.
 */
export default function IncidentsTable({ incidents }: IncidentsTableProps) {
  return (
    <section>
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-zinc-500">
        Active Incidents
      </h2>
      <div className="overflow-x-auto rounded-xl ring-1 ring-zinc-800">
        {incidents.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-zinc-500">
            <p>All systems operational</p>
          </div>
        ) : (
          <table className="min-w-full divide-y divide-zinc-800">
            <thead className="bg-zinc-900">
              <tr>
                {['Service', 'Bug Type', 'Error Message', 'Status', 'Time Detected'].map(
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
                <tr
                  key={incident.id}
                  className={STATUS_ROW_STYLES[incident.status] ?? ''}
                >
                  <td className="px-4 py-3 text-sm font-medium text-zinc-200 whitespace-nowrap">
                    {incident.service_name}
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-300 whitespace-nowrap">
                    {incident.bug_type ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-400 max-w-xs truncate">
                    {incident.error_message ?? '—'}
                  </td>
                  <td className="px-4 py-3 text-sm whitespace-nowrap">
                    <span className="inline-flex items-center rounded-full bg-red-500/10 px-2.5 py-0.5 text-xs font-semibold text-red-400 ring-1 ring-inset ring-red-500/20">
                      {incident.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-sm text-zinc-400 whitespace-nowrap">
                    {new Date(incident.created_at).toLocaleString()}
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
