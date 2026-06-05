const DEFAULT_COLORS: Record<string, string> = {
  active: "#22c55e", running: "#22c55e", done: "#22c55e", completed: "#22c55e", approved: "#22c55e",
  pending: "#f59e0b", queued: "#f59e0b", processing: "#f59e0b", in_progress: "#3b82f6",
  error: "#ef4444", failed: "#ef4444", rejected: "#ef4444", blocked: "#ef4444",
  idle: "#6b7280", draft: "#6b7280", paused: "#6b7280",
};

interface StatusBadgeProps {
  status: string;
  colorMap?: Record<string, string>;
  size?: "sm" | "md";
}

export function StatusBadge({ status, colorMap, size = "sm" }: StatusBadgeProps) {
  const colors = { ...DEFAULT_COLORS, ...colorMap };
  const color = colors[status?.toLowerCase()] || "#6b7280";
  const fs = size === "sm" ? 8 : 10;
  return (
    <span style={{
      display: "inline-block", padding: `1px ${size === "sm" ? 6 : 8}px`,
      borderRadius: 3, fontSize: fs, fontWeight: 700, fontFamily: "monospace",
      background: `${color}18`, color, border: `1px solid ${color}30`,
      textTransform: "uppercase", letterSpacing: "0.5px",
    }}>
      {status || "unknown"}
    </span>
  );
}
