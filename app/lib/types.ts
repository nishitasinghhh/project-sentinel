/**
 * @description Valid health statuses for a monitored service.
 */
export type ServiceStatus =
  | 'HEALTHY'
  | 'WARNING'
  | 'CRITICAL'
  | 'INVESTIGATING'
  | 'RESOLVED';

/**
 * @description Valid lifecycle statuses for an incident.
 */
export type IncidentStatus = 'ACTIVE' | 'RESOLVED';

/**
 * @description Raw database row shape for the services table.
 * @property {number} id - Primary key.
 * @property {string} name - Service identifier (e.g. "auth-service").
 * @property {string} status - Raw status string from SQLite.
 * @property {string} last_checked - ISO datetime string of last health check.
 */
export interface ServiceRow {
  id: number;
  name: string;
  status: string;
  last_checked: string;
}

/**
 * @description Raw database row shape for the incidents table.
 * @property {number} id - Primary key.
 * @property {number} service_id - Foreign key to services.id.
 * @property {string | null} bug_type - Category of bug injected.
 * @property {string | null} error_message - Human-readable error description.
 * @property {string} status - Raw status string from SQLite.
 * @property {string | null} fix_description - Description of the applied fix.
 * @property {string} created_at - ISO datetime string of incident creation.
 * @property {string | null} resolved_at - ISO datetime string of resolution, or null.
 */
export interface IncidentRow {
  id: number;
  service_id: number;
  bug_type: string | null;
  error_message: string | null;
  status: string;
  fix_description: string | null;
  created_at: string;
  resolved_at: string | null;
}

/**
 * @description Consumer-facing service shape returned by GET /api/services.
 * @property {number} id - Primary key.
 * @property {string} name - Service identifier.
 * @property {ServiceStatus} status - Typed status union.
 * @property {string} last_checked - ISO datetime string of last health check.
 */
export interface ApiService {
  id: number;
  name: string;
  status: ServiceStatus;
  last_checked: string;
}

/**
 * @description Consumer-facing incident shape returned by GET /api/incidents.
 * @property {number} id - Primary key.
 * @property {number} service_id - Foreign key to services.id.
 * @property {string} service_name - Joined service name.
 * @property {string | null} bug_type - Category of bug injected.
 * @property {string | null} error_message - Human-readable error description.
 * @property {IncidentStatus} status - Typed status union.
 * @property {string | null} fix_description - Description of the applied fix.
 * @property {string} created_at - ISO datetime string of incident creation.
 * @property {string | null} resolved_at - ISO datetime string of resolution, or null.
 */
export interface ApiIncident {
  id: number;
  service_id: number;
  service_name: string;
  bug_type: string | null;
  error_message: string | null;
  status: IncidentStatus;
  fix_description: string | null;
  created_at: string;
  resolved_at: string | null;
}
