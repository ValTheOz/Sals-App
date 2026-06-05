import type { ReactNode } from "react";

/** Data source config */
export type DataSource =
  | { type: "supabase"; url: string; key: string; queries: Record<string, string> }
  | { type: "custom"; fetch: () => Promise<any> };

/** Stat card in the top metrics row */
export interface StatCardConfig {
  key: string;
  label: string;
  color?: string;
  value: (data: any) => string | number;
  sub?: (data: any) => string;
  /** Click to switch to this tab key */
  clickTab?: string;
}

/** Column definition for DataTable */
export interface ColumnDef {
  key: string;
  label: string;
  width?: number | string;
  render?: (value: any, row: any) => ReactNode;
  sortable?: boolean;
}

/** Dashboard tab */
export interface TabConfig {
  key: string;
  label: string;
  color: string;
  render: (data: any, helpers: DashboardHelpers) => ReactNode;
}

export interface DashboardHelpers {
  refresh: () => void;
  setTab: (key: string) => void;
}

/** Full project dashboard config */
export interface ProjectDashboardConfig {
  id: string;
  name: string;
  accentColor: string;
  /** Optional CSS background for the dashboard root (e.g. deep-space gradient). Falls back to DASH_BG. */
  background?: string;
  dataSource: DataSource;
  pollInterval?: number;
  stats?: StatCardConfig[];
  tabs: TabConfig[];
  defaultTab?: string;
}
