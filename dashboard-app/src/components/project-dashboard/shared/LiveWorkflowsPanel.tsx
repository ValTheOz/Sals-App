/** Live n8n Workflows panel — fetches real execution data from n8n API */
import { useState, useEffect, useCallback } from "react";
import { fetchExecutions, n8nWorkflowUrl, type N8nExecution } from "./n8n-api";

interface WorkflowDef {
  id: string;
  name: string;
  active: boolean;
  group: string;
  cron?: string;
}

interface QuickLink {
  label: string;
  url: string;
  color: string;
}

function timeAgo(dateStr: string): string {
  const s = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

function ExecBar({ execs }: { execs: N8nExecution[] }) {
  // Show last 20 executions as colored bars
  const last20 = execs.slice(0, 20);
  if (last20.length === 0) return <span style={{ fontSize: 8, color: "#333", fontFamily: "monospace" }}>no executions</span>;
  return (
    <div style={{ display: "flex", gap: 1, alignItems: "flex-end", height: 14 }}>
      {last20.map((e, i) => {
        const color = e.status === "success" ? "#22c55e" : e.status === "error" ? "#ef4444" : e.status === "waiting" ? "#f59e0b" : "#3b82f6";
        const duration = e.stoppedAt && e.startedAt
          ? Math.max(2, Math.min(14, (new Date(e.stoppedAt).getTime() - new Date(e.startedAt).getTime()) / 1000))
          : 6;
        return (
          <div
            key={e.id || i}
            title={`${e.status} · ${e.startedAt ? timeAgo(e.startedAt) : "?"} · ${e.stoppedAt && e.startedAt ? `${((new Date(e.stoppedAt).getTime() - new Date(e.startedAt).getTime()) / 1000).toFixed(1)}s` : "running"}`}
            style={{
              width: 4, height: duration, borderRadius: 1,
              background: color, opacity: 0.8,
            }}
          />
        );
      })}
    </div>
  );
}

export function LiveWorkflowsPanel({
  workflows,
  groups,
  quickLinks,
  accentColor,
}: {
  workflows: WorkflowDef[];
  groups: Record<string, string>;
  quickLinks: QuickLink[];
  accentColor: string;
}) {
  const [execData, setExecData] = useState<Record<string, N8nExecution[]>>({});
  const [loading, setLoading] = useState(true);
  const [lastRefresh, setLastRefresh] = useState<Date | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    const ids = workflows.map(w => w.id);
    const data = await fetchExecutions(ids);
    setExecData(data);
    setLastRefresh(new Date());
    setLoading(false);
  }, [workflows]);

  useEffect(() => {
    refresh();
    const iv = setInterval(refresh, 30000); // refresh every 30s
    return () => clearInterval(iv);
  }, [refresh]);

  const totalExecs = Object.values(execData).reduce((s, arr) => s + arr.length, 0);
  const totalErrors = Object.values(execData).reduce((s, arr) => s + arr.filter(e => e.status === "error").length, 0);
  const totalSuccess = Object.values(execData).reduce((s, arr) => s + arr.filter(e => e.status === "success").length, 0);
  const activeCount = workflows.filter(w => w.active).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      {/* Summary bar */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
        {[
          { label: "Active", value: activeCount, total: workflows.length, color: "#22c55e" },
          { label: "Executions", value: totalExecs, color: accentColor },
          { label: "Success", value: totalSuccess, color: "#22c55e" },
          { label: "Errors", value: totalErrors, color: totalErrors > 0 ? "#ef4444" : "#333" },
        ].map(m => (
          <div key={m.label} style={{
            padding: "8px 14px", background: "#0c0c1a", borderRadius: 6,
            border: `1px solid ${m.color}20`, flex: 1, minWidth: 90,
          }}>
            <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace", textTransform: "uppercase", letterSpacing: 0.8 }}>{m.label}</div>
            <div style={{ display: "flex", alignItems: "baseline", gap: 3 }}>
              <span style={{ fontSize: 18, fontWeight: 800, color: m.color, fontFamily: "monospace" }}>{m.value}</span>
              {"total" in m && <span style={{ fontSize: 9, color: "#444", fontFamily: "monospace" }}>/ {m.total}</span>}
            </div>
          </div>
        ))}
        <div style={{ padding: "8px 14px", background: "#0c0c1a", borderRadius: 6, border: "1px solid rgba(255,255,255,0.04)", display: "flex", flexDirection: "column", justifyContent: "center", minWidth: 90 }}>
          <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace", textTransform: "uppercase" }}>Refreshed</div>
          <div style={{ fontSize: 10, color: loading ? "#f59e0b" : "#666", fontFamily: "monospace" }}>
            {loading ? "fetching..." : lastRefresh ? timeAgo(lastRefresh.toISOString()) : "never"}
          </div>
        </div>
      </div>

      {/* Workflow groups */}
      {Object.entries(groups).map(([gKey, gLabel]) => {
        const groupWfs = workflows.filter(w => w.group === gKey);
        if (groupWfs.length === 0) return null;
        const groupExecs = groupWfs.reduce((s, w) => s + (execData[w.id]?.length ?? 0), 0);
        const groupErrors = groupWfs.reduce((s, w) => s + (execData[w.id]?.filter(e => e.status === "error").length ?? 0), 0);

        return (
          <div key={gKey}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <span style={{ fontSize: 9, fontWeight: 700, color: "#888", textTransform: "uppercase", letterSpacing: 1 }}>{gLabel}</span>
              <span style={{ fontSize: 8, color: "#444", fontFamily: "monospace" }}>
                {groupExecs} execs{groupErrors > 0 ? ` · ${groupErrors} errors` : ""}
              </span>
            </div>
            {groupWfs.map(wf => {
              const execs = execData[wf.id] || [];
              const lastExec = execs[0];
              const successRate = execs.length > 0 ? Math.round((execs.filter(e => e.status === "success").length / execs.length) * 100) : null;
              const lastStatus = lastExec?.status || "none";
              const statusColor = lastStatus === "success" ? "#22c55e" : lastStatus === "error" ? "#ef4444" : lastStatus === "waiting" ? "#f59e0b" : lastStatus === "running" ? "#3b82f6" : "#333";

              return (
                <div key={wf.id}
                  onClick={() => window.open(n8nWorkflowUrl(wf.id), "_blank")}
                  style={{
                    padding: "8px 12px", background: "#0c0c1a", borderRadius: 6,
                    border: `1px solid ${lastStatus === "error" ? "#ef444420" : "rgba(255,255,255,0.04)"}`,
                    marginBottom: 4, display: "flex", alignItems: "center", gap: 8,
                    cursor: "pointer", transition: "border-color 0.15s ease",
                  }}
                  onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = `${accentColor}40`; }}
                  onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = lastStatus === "error" ? "#ef444420" : "rgba(255,255,255,0.04)"; }}
                >
                  {/* Status dot */}
                  <div style={{
                    width: 8, height: 8, borderRadius: "50%", flexShrink: 0,
                    background: wf.active ? (lastStatus === "error" ? "#ef4444" : "#22c55e") : "#6b7280",
                    boxShadow: wf.active && lastStatus !== "error" ? "0 0 6px rgba(34,197,94,0.4)" : undefined,
                  }} />

                  {/* Name + cron */}
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 10, color: "#e0e0ff", fontFamily: "monospace", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{wf.name}</span>
                      {wf.cron && <span style={{ fontSize: 7, color: "#f59e0b", fontFamily: "monospace", background: "#f59e0b15", padding: "1px 5px", borderRadius: 3, flexShrink: 0 }}>{wf.cron}</span>}
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 2 }}>
                      <span style={{ fontSize: 8, color: "#444", fontFamily: "monospace" }}>{wf.id}</span>
                      {lastExec && (
                        <span style={{ fontSize: 8, color: "#555", fontFamily: "monospace" }}>
                          last: <span style={{ color: statusColor }}>{lastStatus}</span> {lastExec.startedAt ? timeAgo(lastExec.startedAt) : ""}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Execution bars */}
                  <div style={{ flexShrink: 0 }}>
                    <ExecBar execs={execs} />
                  </div>

                  {/* Success rate */}
                  <div style={{ width: 40, textAlign: "right", flexShrink: 0 }}>
                    {successRate !== null ? (
                      <span style={{
                        fontSize: 10, fontWeight: 700, fontFamily: "monospace",
                        color: successRate >= 90 ? "#22c55e" : successRate >= 70 ? "#f59e0b" : "#ef4444",
                      }}>{successRate}%</span>
                    ) : (
                      <span style={{ fontSize: 9, color: "#333", fontFamily: "monospace" }}>--</span>
                    )}
                  </div>

                  {/* Count */}
                  <div style={{ width: 32, textAlign: "right", flexShrink: 0 }}>
                    <span style={{ fontSize: 9, color: "#555", fontFamily: "monospace" }}>{execs.length}</span>
                  </div>

                  {/* Open icon */}
                  <div style={{ width: 16, textAlign: "center", flexShrink: 0, fontSize: 8, color: "#333" }}>{"\u2197"}</div>
                </div>
              );
            })}
          </div>
        );
      })}

      {/* Quick Links */}
      {quickLinks.length > 0 && (
        <>
          <div style={{ fontSize: 9, fontWeight: 700, color: "#888", textTransform: "uppercase", letterSpacing: 1, marginTop: 8 }}>Quick Links</div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {quickLinks.map(l => (
              <div key={l.label} style={{
                padding: "6px 12px", background: "#0c0c1a", borderRadius: 6,
                border: `1px solid ${l.color}30`, cursor: "pointer",
              }}>
                <span style={{ fontSize: 9, color: l.color, fontFamily: "monospace", fontWeight: 600 }}>{l.label}</span>
                <div style={{ fontSize: 7, color: "#444", fontFamily: "monospace", marginTop: 1, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{l.url}</div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
