/** Live DB Panel — fetches actual row counts from Supabase REST API */
import { useState, useEffect, useCallback } from "react";

interface TableDef {
  name: string;
  desc: string;
}

const SB_URL = import.meta.env.VITE_SUPABASE_URL || "https://wnecyogohwosrlphmwsg.supabase.co";
// LiveDbPanel uses ANON key on purpose — RLS-respecting row counts, not service_role
const SB_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || "";
if (!SB_KEY) console.warn("VITE_SUPABASE_ANON_KEY missing");

async function fetchRowCount(table: string): Promise<number | null> {
  try {
    const res = await fetch(`${SB_URL}/rest/v1/${table}?select=count`, {
      headers: {
        apikey: SB_KEY,
        Authorization: `Bearer ${SB_KEY}`,
        Prefer: "count=exact",
        Range: "0-0",
      },
    });
    if (!res.ok) return null;
    const range = res.headers.get("content-range");
    if (range) {
      const total = range.split("/")[1];
      return total === "*" ? null : parseInt(total, 10);
    }
    return null;
  } catch {
    return null;
  }
}

export function LiveDbPanel({
  tables,
  connections,
  accentColor,
}: {
  tables: TableDef[];
  connections: { label: string; status: "live" | "warning" | "offline" | "planned"; detail: string }[];
  accentColor: string;
}) {
  const [counts, setCounts] = useState<Record<string, number | null>>({});
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    setLoading(true);
    const results: Record<string, number | null> = {};
    await Promise.all(
      tables.map(async (t) => {
        results[t.name] = await fetchRowCount(t.name);
      })
    );
    setCounts(results);
    setLoading(false);
  }, [tables]);

  useEffect(() => {
    refresh();
    const iv = setInterval(refresh, 60000); // refresh every 60s
    return () => clearInterval(iv);
  }, [refresh]);

  const totalRows = Object.values(counts).reduce<number>((s, c) => s + (c ?? 0), 0);
  const liveTables = Object.values(counts).filter(c => c !== null).length;
  const statusColor = { live: "#22c55e", warning: "#f59e0b", offline: "#ef4444", planned: "#6b7280" };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      {/* Summary */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 4 }}>
        <div style={{ padding: "8px 14px", background: "#0c0c1a", borderRadius: 6, border: `1px solid ${accentColor}20`, flex: 1, minWidth: 100 }}>
          <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace", textTransform: "uppercase" }}>Tables</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: accentColor, fontFamily: "monospace" }}>{liveTables}<span style={{ fontSize: 9, color: "#444" }}>/{tables.length}</span></div>
        </div>
        <div style={{ padding: "8px 14px", background: "#0c0c1a", borderRadius: 6, border: "1px solid rgba(255,255,255,0.04)", flex: 1, minWidth: 100 }}>
          <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace", textTransform: "uppercase" }}>Total Rows</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: (totalRows ?? 0) > 0 ? "#e0e0ff" : "#333", fontFamily: "monospace" }}>{loading ? "..." : (totalRows ?? 0).toLocaleString()}</div>
        </div>
        <div style={{ padding: "8px 14px", background: "#0c0c1a", borderRadius: 6, border: "1px solid rgba(255,255,255,0.04)", flex: 1, minWidth: 100 }}>
          <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace", textTransform: "uppercase" }}>Connections</div>
          <div style={{ fontSize: 18, fontWeight: 800, color: "#22c55e", fontFamily: "monospace" }}>
            {connections.filter(c => c.status === "live").length}<span style={{ fontSize: 9, color: "#444" }}>/{connections.length}</span>
          </div>
        </div>
      </div>

      {/* Tables with live counts */}
      <div style={{ fontSize: 10, fontWeight: 700, color: accentColor, textTransform: "uppercase", letterSpacing: 1 }}>Database Tables</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        {tables.map(t => {
          const count = counts[t.name];
          const hasData = count !== null && count > 0;
          return (
            <div key={t.name} style={{
              padding: "6px 12px", background: "#0c0c1a", borderRadius: 4,
              border: "1px solid rgba(255,255,255,0.04)", display: "flex", alignItems: "center", gap: 8,
            }}>
              <div style={{
                width: 6, height: 6, borderRadius: "50%", flexShrink: 0,
                background: count === null ? "#ef4444" : hasData ? "#22c55e" : "#6b7280",
              }} />
              <span style={{ fontSize: 10, color: "#3ecf8e", fontFamily: "monospace", fontWeight: 600, minWidth: 160 }}>{t.name}</span>
              <span style={{ fontSize: 8, color: "#555", fontFamily: "monospace", flex: 1 }}>{t.desc}</span>
              <span style={{
                fontSize: 10, fontWeight: 700, fontFamily: "monospace", minWidth: 60, textAlign: "right",
                color: count === null ? "#ef4444" : hasData ? "#e0e0ff" : "#333",
              }}>
                {loading ? "..." : count === null ? "ERR" : count.toLocaleString()}
              </span>
              {/* Mini bar showing relative size */}
              {count !== null && totalRows !== null && totalRows > 0 && (
                <div style={{ width: 40, height: 4, background: "#1a1a2e", borderRadius: 2, flexShrink: 0, overflow: "hidden" }}>
                  <div style={{
                    width: `${Math.max(2, (count / totalRows) * 100)}%`,
                    height: "100%", background: accentColor, borderRadius: 2, opacity: 0.6,
                  }} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Connections */}
      <div style={{ fontSize: 10, fontWeight: 700, color: "#888", textTransform: "uppercase", letterSpacing: 1, marginTop: 8 }}>Infrastructure</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
        {connections.map(c => (
          <div key={c.label} style={{
            padding: "5px 10px", background: "#0c0c1a", borderRadius: 4,
            border: "1px solid rgba(255,255,255,0.04)", display: "flex", alignItems: "center", gap: 8,
          }}>
            <div style={{ width: 6, height: 6, borderRadius: "50%", background: statusColor[c.status], flexShrink: 0 }} />
            <span style={{ fontSize: 9, color: "#e0e0ff", fontFamily: "monospace", fontWeight: 600, minWidth: 120 }}>{c.label}</span>
            <span style={{ fontSize: 8, color: "#666", fontFamily: "monospace" }}>{c.detail}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
