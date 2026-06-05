/**
 * Wrapper that renders a ProjectDashboard for a given workspace ID.
 * Used by App.tsx for the "project-dashboard" tab type.
 */
import { useMemo } from "react";
import { ProjectDashboard } from "./ProjectDashboard";
import { getProjectConfig } from "./configs";

interface Props {
  workspaceId: string;
}

export function ProjectDashboardView({ workspaceId }: Props) {
  const config = useMemo(() => getProjectConfig(workspaceId), [workspaceId]);
  return <ProjectDashboard config={config} />;
}
