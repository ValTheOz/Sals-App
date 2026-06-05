/** Action Panel — Quick actions, API calls, workflow triggers, health checks */
import { useState, useEffect, useCallback } from "react";

// ── Types ──

export interface ActionDef {
  id: string;
  label: string;
  icon: string;
  color: string;
  /** "api" = HTTP call, "link" = open URL, "n8n" = trigger workflow, "webhook" = POST webhook */
  type: "api" | "link" | "n8n" | "webhook";
  /** URL to call or open */
  url: string;
  /** HTTP method (default GET for api, POST for webhook/n8n) */
  method?: "GET" | "POST" | "PUT" | "DELETE";
  /** Request body (JSON) */
  body?: Record<string, any>;
  /** Custom headers */
  headers?: Record<string, string>;
  /** Description shown on hover */
  desc?: string;
  /** Group label */
  group?: string;
  /** Requires confirmation before executing */
  confirm?: boolean;
}

export interface HealthCheckDef {
  label: string;
  url: string;
  /** Expected status code (default 200) */
  expect?: number;
  /** Custom headers */
  headers?: Record<string, string>;
}

export interface QuickLinkDef {
  label: string;
  url: string;
  icon: string;
  color: string;
  desc?: string;
}

// ── Health Check Component ──

function HealthDot({ check }: { check: HealthCheckDef }) {
  const [status, setStatus] = useState<"checking" | "up" | "down" | "slow">("checking");
  const [latency, setLatency] = useState<number | null>(null);

  const ping = useCallback(async () => {
    setStatus("checking");
    const start = performance.now();
    try {
      const res = await fetch(check.url, {
        method: "GET",
        headers: check.headers || {},
        signal: AbortSignal.timeout(8000),
      });
      const ms = Math.round(performance.now() - start);
      setLatency(ms);
      if (res.ok || res.status === (check.expect ?? 200)) {
        setStatus(ms > 3000 ? "slow" : "up");
      } else {
        setStatus("down");
      }
    } catch {
      setLatency(null);
      setStatus("down");
    }
  }, [check]);

  useEffect(() => {
    ping();
    const iv = setInterval(ping, 45000);
    return () => clearInterval(iv);
  }, [ping]);

  const colors = { checking: "#f59e0b", up: "#22c55e", down: "#ef4444", slow: "#f59e0b" };
  const labels = { checking: "...", up: "UP", down: "DOWN", slow: "SLOW" };

  return (
    <div style={{
      display: "flex", alignItems: "center", gap: 8,
      padding: "5px 10px", background: "#0c0c1a", borderRadius: 4,
      border: `1px solid ${colors[status]}15`,
    }}>
      <div style={{
        width: 8, height: 8, borderRadius: "50%", background: colors[status], flexShrink: 0,
        boxShadow: status === "up" ? `0 0 6px ${colors[status]}50` : undefined,
        animation: status === "checking" ? "pulse 1s infinite" : undefined,
      }} />
      <span style={{ fontSize: 9, color: "#e0e0ff", fontFamily: "monospace", fontWeight: 600, flex: 1 }}>{check.label}</span>
      <span style={{ fontSize: 8, color: colors[status], fontFamily: "monospace", fontWeight: 700 }}>{labels[status]}</span>
      {latency !== null && (
        <span style={{ fontSize: 7, color: "#444", fontFamily: "monospace" }}>{latency}ms</span>
      )}
    </div>
  );
}

// ── Action Button ──

function ActionButton({ action, onResult }: { action: ActionDef; onResult?: (result: ActionResult) => void }) {
  const [state, setState] = useState<"idle" | "running" | "success" | "error">("idle");
  const [lastResult, setLastResult] = useState<string | null>(null);

  const execute = async () => {
    if (action.type === "link") {
      window.open(action.url, "_blank");
      return;
    }
    if (action.confirm && !window.confirm(`Execute "${action.label}"?`)) return;

    setState("running");
    try {
      const method = action.method || (action.type === "webhook" || action.type === "n8n" ? "POST" : "GET");
      const headers: Record<string, string> = { ...action.headers };
      if (action.body) headers["Content-Type"] = "application/json";

      const res = await fetch(action.url, {
        method,
        headers,
        body: action.body ? JSON.stringify(action.body) : undefined,
        signal: AbortSignal.timeout(15000),
      });

      const text = await res.text();
      let preview = text.slice(0, 200);
      try { preview = JSON.stringify(JSON.parse(text), null, 0).slice(0, 200); } catch {}

      if (res.ok) {
        setState("success");
        setLastResult(preview);
        onResult?.({ actionId: action.id, success: true, data: preview, status: res.status });
      } else {
        setState("error");
        setLastResult(`${res.status}: ${preview}`);
        onResult?.({ actionId: action.id, success: false, data: preview, status: res.status });
      }
    } catch (e: any) {
      setState("error");
      setLastResult(e.message || "Failed");
      onResult?.({ actionId: action.id, success: false, data: e.message, status: 0 });
    }
    setTimeout(() => setState("idle"), 4000);
  };

  const stateColors = { idle: action.color, running: "#f59e0b", success: "#22c55e", error: "#ef4444" };
  const stateIcons = { idle: action.icon, running: "\u23F3", success: "\u2713", error: "\u2717" };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
      <button
        onClick={execute}
        disabled={state === "running"}
        title={action.desc || action.label}
        style={{
          display: "flex", alignItems: "center", gap: 6,
          padding: "7px 12px", background: `${stateColors[state]}10`, borderRadius: 6,
          border: `1px solid ${stateColors[state]}35`, cursor: state === "running" ? "wait" : "pointer",
          color: stateColors[state], fontFamily: "monospace", fontSize: 9, fontWeight: 600,
          transition: "all 0.15s ease",
        }}
      >
        <span style={{ fontSize: 11 }}>{stateIcons[state]}</span>
        <span>{action.label}</span>
        {action.type !== "link" && (
          <span style={{ fontSize: 7, color: "#555", marginLeft: "auto", textTransform: "uppercase" }}>{action.type}</span>
        )}
      </button>
      {lastResult && state !== "idle" && (
        <div style={{
          fontSize: 7, color: state === "error" ? "#ef4444" : "#555", fontFamily: "monospace",
          padding: "2px 6px", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap",
        }}>{lastResult}</div>
      )}
    </div>
  );
}

// ── Quick Link Card ──

function QuickLinkCard({ link }: { link: QuickLinkDef }) {
  return (
    <div
      onClick={() => window.open(link.url, "_blank")}
      style={{
        padding: "8px 12px", background: "#0c0c1a", borderRadius: 6,
        border: `1px solid ${link.color}25`, cursor: "pointer", minWidth: 130,
        transition: "border-color 0.15s ease",
      }}
      onMouseEnter={(e) => { (e.currentTarget as HTMLElement).style.borderColor = `${link.color}60`; }}
      onMouseLeave={(e) => { (e.currentTarget as HTMLElement).style.borderColor = `${link.color}25`; }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
        <span style={{ fontSize: 12 }}>{link.icon}</span>
        <span style={{ fontSize: 10, color: link.color, fontFamily: "monospace", fontWeight: 700 }}>{link.label}</span>
      </div>
      {link.desc && <div style={{ fontSize: 7, color: "#555", fontFamily: "monospace", marginTop: 2 }}>{link.desc}</div>}
      <div style={{ fontSize: 7, color: "#333", fontFamily: "monospace", marginTop: 2, maxWidth: 200, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{link.url}</div>
    </div>
  );
}

// ── Result Log ──

interface ActionResult {
  actionId: string;
  success: boolean;
  data: string;
  status: number;
}

// ── Main Panel ──

export function ActionPanel({
  actions,
  healthChecks,
  quickLinks,
  accentColor,
  title = "Command Center",
}: {
  actions: ActionDef[];
  healthChecks?: HealthCheckDef[];
  quickLinks?: QuickLinkDef[];
  accentColor: string;
  title?: string;
}) {
  const [results, setResults] = useState<ActionResult[]>([]);

  const handleResult = (r: ActionResult) => {
    setResults(prev => [r, ...prev].slice(0, 10));
  };

  // Group actions
  const groups: Record<string, ActionDef[]> = {};
  actions.forEach(a => {
    const g = a.group || "Actions";
    if (!groups[g]) groups[g] = [];
    groups[g].push(a);
  });

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      {/* Health Checks */}
      {healthChecks && healthChecks.length > 0 && (
        <>
          <div style={{ fontSize: 9, fontWeight: 700, color: "#22c55e", textTransform: "uppercase", letterSpacing: 1 }}>
            Service Health
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
            {healthChecks.map(hc => <HealthDot key={hc.label} check={hc} />)}
          </div>
        </>
      )}

      {/* Action Groups */}
      {Object.entries(groups).map(([group, acts]) => (
        <div key={group}>
          <div style={{ fontSize: 9, fontWeight: 700, color: accentColor, textTransform: "uppercase", letterSpacing: 1, marginBottom: 6 }}>
            {group}
          </div>
          <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
            {acts.map(a => <ActionButton key={a.id} action={a} onResult={handleResult} />)}
          </div>
        </div>
      ))}

      {/* Quick Links */}
      {quickLinks && quickLinks.length > 0 && (
        <>
          <div style={{ fontSize: 9, fontWeight: 700, color: "#888", textTransform: "uppercase", letterSpacing: 1, marginTop: 4 }}>
            Quick Links
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {quickLinks.map(l => <QuickLinkCard key={l.label} link={l} />)}
          </div>
        </>
      )}

      {/* Result Log */}
      {results.length > 0 && (
        <>
          <div style={{ fontSize: 9, fontWeight: 700, color: "#555", textTransform: "uppercase", letterSpacing: 1, marginTop: 4 }}>
            Recent Actions
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            {results.map((r, i) => (
              <div key={i} style={{
                display: "flex", alignItems: "center", gap: 6,
                padding: "3px 8px", background: "#0c0c1a", borderRadius: 3,
                border: `1px solid ${r.success ? "#22c55e" : "#ef4444"}10`,
              }}>
                <span style={{ fontSize: 9, color: r.success ? "#22c55e" : "#ef4444" }}>{r.success ? "\u2713" : "\u2717"}</span>
                <span style={{ fontSize: 8, color: "#888", fontFamily: "monospace" }}>{r.actionId}</span>
                <span style={{ fontSize: 7, color: "#444", fontFamily: "monospace" }}>{r.status}</span>
                <span style={{ fontSize: 7, color: "#555", fontFamily: "monospace", flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.data}</span>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
