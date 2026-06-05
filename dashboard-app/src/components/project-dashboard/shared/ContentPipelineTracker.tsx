/** Content Pipeline Tracker — shows each content item's progression through stages */

interface PipelineStage {
  key: string;
  label: string;
  icon: string;
  color: string;
}

interface ContentItem {
  id: string | number;
  title: string;
  subtitle?: string;
  stages: Record<string, "done" | "active" | "error" | "pending" | "skipped">;
  meta?: { label: string; value: string; color?: string }[];
}

function StageDot({ status, color }: { status: string; color: string }) {
  const bg =
    status === "done" ? color :
    status === "active" ? color :
    status === "error" ? "#ef4444" :
    status === "skipped" ? "#333" : "#1a1a2e";
  const opacity = status === "done" ? 1 : status === "active" ? 0.7 : status === "error" ? 1 : 0.3;
  const glow = status === "active" ? `0 0 8px ${color}60` : undefined;
  const ring = status === "pending" ? `1px solid ${color}30` : status === "skipped" ? "1px solid #333" : "none";
  return (
    <div style={{
      width: 10, height: 10, borderRadius: "50%", background: bg, opacity,
      boxShadow: glow, border: ring, flexShrink: 0,
    }} />
  );
}

function StageConnector({ done }: { done: boolean }) {
  return (
    <div style={{
      width: 18, height: 2, background: done ? "rgba(255,255,255,0.15)" : "rgba(255,255,255,0.04)",
      borderRadius: 1, flexShrink: 0,
    }} />
  );
}

export function ContentPipelineTracker({
  stages,
  items,
  accentColor,
  emptyMessage = "No content items",
}: {
  stages: PipelineStage[];
  items: ContentItem[];
  accentColor: string;
  emptyMessage?: string;
}) {
  const doneCount = items.filter(it => {
    const vals = Object.values(it.stages);
    return vals.length > 0 && vals.every(v => v === "done" || v === "skipped");
  }).length;
  const activeCount = items.filter(it => Object.values(it.stages).some(v => v === "active")).length;
  const errorCount = items.filter(it => Object.values(it.stages).some(v => v === "error")).length;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      {/* Summary */}
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginBottom: 4 }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: accentColor, textTransform: "uppercase", letterSpacing: 1 }}>
          Content Pipeline ({items.length} items)
        </span>
        <div style={{ display: "flex", gap: 8, marginLeft: "auto" }}>
          {[
            { label: "Complete", value: doneCount, color: "#22c55e" },
            { label: "Active", value: activeCount, color: "#3b82f6" },
            { label: "Error", value: errorCount, color: "#ef4444" },
          ].map(m => (
            <span key={m.label} style={{ fontSize: 8, color: m.value > 0 ? m.color : "#333", fontFamily: "monospace" }}>
              {m.value} {m.label}
            </span>
          ))}
        </div>
      </div>

      {/* Stage headers */}
      <div style={{
        display: "flex", alignItems: "center", gap: 0, padding: "0 140px 0 0",
        marginLeft: 200,
      }}>
        {stages.map((s, i) => (
          <div key={s.key} style={{ display: "flex", alignItems: "center" }}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 28 }}>
              <span style={{ fontSize: 8, color: s.color, fontFamily: "monospace", fontWeight: 600, whiteSpace: "nowrap" }}>{s.icon}</span>
              <span style={{ fontSize: 7, color: "#555", fontFamily: "monospace", whiteSpace: "nowrap", marginTop: 1 }}>{s.label}</span>
            </div>
            {i < stages.length - 1 && <div style={{ width: 18, flexShrink: 0 }} />}
          </div>
        ))}
      </div>

      {/* Items */}
      {items.length === 0 ? (
        <div style={{ padding: 20, textAlign: "center", color: "#333", fontFamily: "monospace", fontSize: 10 }}>{emptyMessage}</div>
      ) : (
        items.map(item => (
          <div key={item.id} style={{
            display: "flex", alignItems: "center", gap: 8,
            padding: "8px 12px", background: "#0c0c1a", borderRadius: 6,
            border: `1px solid ${Object.values(item.stages).some(v => v === "error") ? "#ef444420" : "rgba(255,255,255,0.04)"}`,
          }}>
            {/* Title */}
            <div style={{ width: 180, flexShrink: 0, minWidth: 0 }}>
              <div style={{ fontSize: 10, color: "#e0e0ff", fontFamily: "monospace", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {item.title}
              </div>
              {item.subtitle && (
                <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace", marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {item.subtitle}
                </div>
              )}
            </div>

            {/* Stage progression */}
            <div style={{ display: "flex", alignItems: "center", gap: 0 }}>
              {stages.map((s, i) => (
                <div key={s.key} style={{ display: "flex", alignItems: "center" }}>
                  <StageDot status={item.stages[s.key] || "pending"} color={s.color} />
                  {i < stages.length - 1 && <StageConnector done={item.stages[s.key] === "done"} />}
                </div>
              ))}
            </div>

            {/* Meta */}
            {item.meta && (
              <div style={{ display: "flex", gap: 8, marginLeft: "auto", flexShrink: 0 }}>
                {item.meta.map(m => (
                  <span key={m.label} style={{ fontSize: 8, color: m.color || "#555", fontFamily: "monospace" }}>
                    {m.label}: <span style={{ color: m.color || "#888" }}>{m.value}</span>
                  </span>
                ))}
              </div>
            )}
          </div>
        ))
      )}
    </div>
  );
}
