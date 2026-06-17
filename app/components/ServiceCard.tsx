import type { ApiService, ServiceStatus } from '@/lib/types';

const STATUS_STYLES = {
  HEALTHY: 'bg-green-500/10 text-green-400 ring-green-500/20',
  WARNING: 'bg-yellow-500/10 text-yellow-400 ring-yellow-500/20',
  CRITICAL: 'bg-red-500/10 text-red-400 ring-red-500/20',
  INVESTIGATING: 'bg-blue-500/10 text-blue-400 ring-blue-500/20',
  RESOLVED: 'bg-purple-500/10 text-purple-400 ring-purple-500/20',
} satisfies Record<ServiceStatus, string>;

interface ServiceCardProps {
  service: ApiService;
}

/**
 * Displays health status for a single monitored service.
 * CRITICAL services pulse with a red glow.
 * @param {ServiceCardProps} props - The service data to display.
 * @returns {JSX.Element} A health card showing name, status badge, and last-checked time.
 */
export default function ServiceCard({ service }: ServiceCardProps) {
  const isCritical = service.status === 'CRITICAL';

  return (
    <div
      className={[
        'relative rounded-xl bg-zinc-900 p-6 ring-1 ring-zinc-800',
        isCritical ? 'animate-pulse ring-2 ring-red-500/50' : '',
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <p className="text-sm font-medium text-zinc-400 truncate">{service.name}</p>
      <div className="mt-2 flex items-center gap-3">
        <span
          className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${STATUS_STYLES[service.status]}`}
        >
          {service.status}
        </span>
      </div>
      <p className="mt-3 text-xs text-zinc-500">
        Checked{' '}
        <time dateTime={service.last_checked}>
          {new Date(service.last_checked).toLocaleString()}
        </time>
      </p>
    </div>
  );
}
