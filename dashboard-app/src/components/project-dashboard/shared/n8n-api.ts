/** Shared n8n API helpers for dashboard components */

const N8N_URL = import.meta.env.VITE_N8N_API_URL || "http://46.225.140.242:5678";
const N8N_API_KEY = import.meta.env.VITE_N8N_API_KEY || "";
if (!N8N_API_KEY) console.warn("VITE_N8N_API_KEY missing");

export interface N8nExecution {
  id: string;
  finished: boolean;
  mode: string;
  startedAt: string;
  stoppedAt: string | null;
  status: "success" | "error" | "waiting" | "running";
  workflowId: string;
}

export interface N8nWorkflowInfo {
  id: string;
  name: string;
  active: boolean;
  updatedAt: string;
  createdAt: string;
}

async function n8nFetch(path: string): Promise<any> {
  try {
    const res = await fetch(`${N8N_URL}/api/v1${path}`, {
      headers: { "X-N8N-API-KEY": N8N_API_KEY },
    });
    if (!res.ok) return null;
    return res.json();
  } catch {
    return null;
  }
}

/** Fetch recent executions for a list of workflow IDs */
export async function fetchExecutions(workflowIds: string[]): Promise<Record<string, N8nExecution[]>> {
  const result: Record<string, N8nExecution[]> = {};
  // Fetch all recent executions and filter by our workflow IDs
  const data = await n8nFetch("/executions?limit=100&includeData=false");
  if (!data?.data) return result;

  const idSet = new Set(workflowIds);
  for (const exec of data.data) {
    if (idSet.has(exec.workflowId)) {
      if (!result[exec.workflowId]) result[exec.workflowId] = [];
      result[exec.workflowId].push({
        id: exec.id,
        finished: exec.finished,
        mode: exec.mode,
        startedAt: exec.startedAt,
        stoppedAt: exec.stoppedAt,
        status: exec.status,
        workflowId: exec.workflowId,
      });
    }
  }
  return result;
}

/** Fetch workflow metadata */
export async function fetchWorkflowInfo(workflowId: string): Promise<N8nWorkflowInfo | null> {
  const data = await n8nFetch(`/workflows/${workflowId}`);
  if (!data) return null;
  return { id: data.id, name: data.name, active: data.active, updatedAt: data.updatedAt, createdAt: data.createdAt };
}

/** Get n8n workflow URL for quick link */
export function n8nWorkflowUrl(workflowId: string): string {
  return `${N8N_URL}/workflow/${workflowId}`;
}

/** Get n8n execution URL */
export function n8nExecutionUrl(executionId: string): string {
  return `${N8N_URL}/executions/${executionId}`;
}

/** Activate or deactivate a workflow */
export async function activateWorkflow(workflowId: string, active: boolean): Promise<boolean> {
  try {
    const res = await fetch(`${N8N_URL}/api/v1/workflows/${workflowId}/${active ? "activate" : "deactivate"}`, {
      method: "POST",
      headers: { "X-N8N-API-KEY": N8N_API_KEY },
    });
    return res.ok;
  } catch {
    return false;
  }
}

/** Execute a workflow manually (test run) */
export async function executeWorkflow(workflowId: string): Promise<{ success: boolean; executionId?: string }> {
  try {
    const res = await fetch(`${N8N_URL}/api/v1/workflows/${workflowId}/run`, {
      method: "POST",
      headers: { "X-N8N-API-KEY": N8N_API_KEY, "Content-Type": "application/json" },
    });
    if (!res.ok) return { success: false };
    const data = await res.json();
    return { success: true, executionId: data?.data?.id };
  } catch {
    return { success: false };
  }
}

export { N8N_URL, N8N_API_KEY };
