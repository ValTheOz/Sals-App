import { useState, useMemo } from "react";
import type { ColumnDef } from "./types";

interface DataTableProps {
  columns: ColumnDef[];
  data: any[];
  emptyMessage?: string;
  maxRows?: number;
  searchable?: boolean;
  onRowClick?: (row: any) => void;
}

export function DataTable({ columns, data, emptyMessage = "No data", maxRows = 100, searchable = true, onRowClick }: DataTableProps) {
  const [search, setSearch] = useState("");
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortAsc, setSortAsc] = useState(true);

  const filtered = useMemo(() => {
    let result = [...data];
    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(row =>
        columns.some(c => String(row[c.key] ?? "").toLowerCase().includes(q))
      );
    }
    if (sortKey) {
      result.sort((a, b) => {
        const av = a[sortKey] ?? "";
        const bv = b[sortKey] ?? "";
        const cmp = typeof av === "number" && typeof bv === "number" ? av - bv : String(av).localeCompare(String(bv));
        return sortAsc ? cmp : -cmp;
      });
    }
    return result.slice(0, maxRows);
  }, [data, search, sortKey, sortAsc, columns, maxRows]);

  const toggleSort = (key: string) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else { setSortKey(key); setSortAsc(true); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", flex: 1, minHeight: 0 }}>
      {searchable && (
        <div style={{ display: "flex", gap: 8, alignItems: "center", padding: "6px 8px", borderBottom: "1px solid rgba(255,255,255,0.06)" }}>
          <input
            value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search..."
            style={{
              flex: 1, maxWidth: 260, padding: "4px 8px", background: "#0c0c1a",
              border: "1px solid rgba(255,255,255,0.08)", borderRadius: 4,
              color: "#e0e0ff", fontSize: 10, fontFamily: "monospace", outline: "none",
            }}
          />
          <span style={{ fontSize: 9, color: "#555", fontFamily: "monospace" }}>
            {filtered.length}{data.length > filtered.length ? ` / ${data.length}` : ""} rows
          </span>
        </div>
      )}

      <div style={{ flex: 1, overflowY: "auto", overflowX: "auto" }}>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 10, fontFamily: "monospace" }}>
          <thead>
            <tr>
              {columns.map(c => (
                <th
                  key={c.key}
                  onClick={() => (c.sortable !== false) && toggleSort(c.key)}
                  style={{
                    textAlign: "left", padding: "6px 8px", borderBottom: "1px solid rgba(255,255,255,0.08)",
                    color: "#888", fontWeight: 600, fontSize: 9, position: "sticky", top: 0,
                    background: "#0a0f1a", cursor: c.sortable !== false ? "pointer" : "default",
                    width: c.width, whiteSpace: "nowrap", userSelect: "none",
                  }}
                >
                  {c.label}
                  {sortKey === c.key && (sortAsc ? " \u2191" : " \u2193")}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={columns.length} style={{ padding: "20px 8px", textAlign: "center", color: "#444" }}>{emptyMessage}</td></tr>
            ) : filtered.map((row, i) => (
              <tr
                key={row.id ?? i}
                onClick={() => onRowClick?.(row)}
                style={{ cursor: onRowClick ? "pointer" : "default" }}
                onMouseOver={e => (e.currentTarget.style.background = "rgba(255,255,255,0.02)")}
                onMouseOut={e => (e.currentTarget.style.background = "transparent")}
              >
                {columns.map(c => (
                  <td key={c.key} style={{
                    padding: "5px 8px", borderBottom: "1px solid rgba(255,255,255,0.03)",
                    color: "#c9d1d9", whiteSpace: "nowrap", overflow: "hidden",
                    textOverflow: "ellipsis", maxWidth: c.width || 300,
                  }}>
                    {c.render ? c.render(row[c.key], row) : String(row[c.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
