/**
 * @fileoverview
 * Same events as in ui/apps/pmm-compat/src/lib/events.ts in pmm repository
 * NEEDS TO BE UPDATED WHEN PMM EVENTS ARE UPDATED
 */

import { BusEventBase } from '@grafana/data';

export class SettingsUpdatedEvent extends BusEventBase {
  static type = 'settings-updated-event';
}

export class ServiceAddedEvent extends BusEventBase {
  static type = 'service-added-event';
}

export class ServiceDeletedEvent extends BusEventBase {
  static type = 'service-deleted-event';
}

export class FrontendSettingsUpdatedEvent extends BusEventBase {
  static type = 'frontend-settings-updated-event';
}

// Published after a dashboard is starred or unstarred in Grafana.
export class DashboardStarsChangedEvent extends BusEventBase {
  static type = 'dashboard-stars-changed-event';
}

// Published when the PMM UI unstars a dashboard, so Grafana reloads its stars.
export class RefreshDashboardStarsEvent extends BusEventBase {
  static type = 'refresh-dashboard-stars-event';
}
