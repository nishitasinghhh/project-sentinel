import type { ApiService } from '@/lib/types';
import ServiceCard from './ServiceCard';

interface SystemHealthProps {
  services: ApiService[];
}

/**
 * Displays the health status grid for all monitored services.
 * @param {SystemHealthProps} props - Array of service data to render.
 * @returns {JSX.Element} Responsive grid of ServiceCard components.
 */
export default function SystemHealth({ services }: SystemHealthProps) {
  return (
    <section>
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-widest text-zinc-500">
        System Health
      </h2>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {services.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </div>
    </section>
  );
}
