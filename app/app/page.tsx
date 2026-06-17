'use client';

import { useEffect, useState } from 'react';
import type { ApiIncident, ApiService } from '@/lib/types';
import Header from '@/components/Header';
import SystemHealth from '@/components/SystemHealth';
import IncidentsTable from '@/components/IncidentsTable';
import ResolvedTable from '@/components/ResolvedTable';

/**
 * Fetches current service statuses and all incidents concurrently.
 * @returns {Promise<{ services: ApiService[]; incidents: ApiIncident[] }>} Latest dashboard data.
 */
export async function fetchDashboardData(): Promise<{
  services: ApiService[];
  incidents: ApiIncident[];
}> {
  const [servicesRes, incidentsRes] = await Promise.all([
    fetch('/api/services'),
    fetch('/api/incidents'),
  ]);
  const services: ApiService[] = await servicesRes.json();
  const incidents: ApiIncident[] = await incidentsRes.json();
  return { services, incidents };
}

/**
 * Main Sentinel dashboard page. Auto-refreshes data every 5 seconds.
 * @returns {JSX.Element} Full-page incident resolution dashboard.
 */
export default function DashboardPage() {
  const [services, setServices] = useState<ApiService[]>([]);
  const [incidents, setIncidents] = useState<ApiIncident[]>([]);

  useEffect(() => {
    const refresh = () =>
      fetchDashboardData().then(({ services, incidents }) => {
        setServices(services);
        setIncidents(incidents);
      });

    refresh();
    const id = setInterval(refresh, 5_000);
    return () => clearInterval(id);
  }, []);

  const activeIncidents = incidents.filter((i) => i.status === 'ACTIVE');
  const resolvedIncidents = incidents.filter((i) => i.status === 'RESOLVED');

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-50">
      <Header />
      <main className="mx-auto max-w-7xl px-4 py-8 space-y-10">
        <SystemHealth services={services} />
        <IncidentsTable incidents={activeIncidents} />
        <ResolvedTable incidents={resolvedIncidents} />
      </main>
    </div>
  );
}
