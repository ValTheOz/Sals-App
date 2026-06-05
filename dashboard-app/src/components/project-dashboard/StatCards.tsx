import type { StatCardConfig } from "./types";
import { cardStyle } from "./styles";

interface StatCardsRowProps {
  stats: StatCardConfig[];
  data: any;
  activeTab?: string;
  onClickStat?: (tabKey: string) => void;
}

export function StatCardsRow({ stats, data, activeTab, onClickStat }: StatCardsRowProps) {
  return (
    <div style={{
      display: "grid",
      gridTemplateColumns: `repeat(${Math.min(stats.length, 6)}, 1fr)`,
      gap: 6,
      marginBottom: 10,
    }}>
      {stats.map(s => {
        const color = s.color || "#e0e0ff";
        const val = s.value(data);
        const sub = s.sub?.(data);
        const isActive = s.clickTab && s.clickTab === activeTab;
        return (
          <div
            key={s.key}
            onClick={() => s.clickTab && onClickStat?.(s.clickTab)}
            style={{
              ...cardStyle,
              border: `1px solid ${isActive ? color + "50" : color + "20"}`,
              background: isActive ? `${color}12` : cardStyle.background,
              cursor: s.clickTab ? "pointer" : "default",
            }}
          >
            <div style={{ fontSize: 22, fontWeight: 800, color, fontFamily: "monospace", lineHeight: 1 }}>{val}</div>
            <div style={{ fontSize: 9, fontWeight: 700, color, marginTop: 4, opacity: 0.8 }}>{s.label}</div>
            {sub && <div style={{ fontSize: 8, color: "rgba(255,255,255,0.2)", marginTop: 2 }}>{sub}</div>}
          </div>
        );
      })}
    </div>
  );
}
