import { useState, useEffect, useCallback, useRef } from "react";
import type { ProjectDashboardConfig, DashboardHelpers } from "./types";
import { StatCardsRow } from "./StatCards";
import { fetchAll } from "./supabase";
import { DASH_BG, FONT, BORDER, spinnerCSS, tabBarStyle } from "./styles";

interface Props {
  config: ProjectDashboardConfig;
}

export function ProjectDashboard({ config }: Props) {
  const [data, setData] = useState<any>(null);
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [activeTab, setActiveTab] = useState(config.defaultTab || config.tabs[0]?.key || "");
  const mountedRef = useRef(true);

  const doFetch = useCallback(async () => {
    setSyncing(true);
    setError(null);
    try {
      let result: any;
      if (config.dataSource.type === "supabase") {
        result = await fetchAll(config.dataSource.url, config.dataSource.key, config.dataSource.queries);
      } else {
        result = await config.dataSource.fetch();
      }
      if (mountedRef.current) {
        setData(result);
        setLastSync(new Date());
        if (!ready) setReady(true);
      }
    } catch (e: any) {
      if (mountedRef.current) setError(e.message || "Fetch failed");
    } finally {
      if (mountedRef.current) setSyncing(false);
    }
  }, [config, ready]);

  useEffect(() => {
    mountedRef.current = true;
    doFetch();
    const iv = setInterval(doFetch, config.pollInterval || 30000);
    return () => { mountedRef.current = false; clearInterval(iv); };
  }, [doFetch, config.pollInterval]);

  const helpers: DashboardHelpers = {
    refresh: doFetch,
    setTab: setActiveTab,
  };

  const currentTab = config.tabs.find(t => t.key === activeTab) || config.tabs[0];

  // Loading state
  if (!ready && !error) {
    return (
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, background: DASH_BG, fontFamily: FONT }}>
        <style>{spinnerCSS}</style>
        <div style={{ width: 32, height: 32, border: "2px solid #334155", borderTopColor: config.accentColor, borderRadius: "50%", animation: "ozSpin 0.8s linear infinite" }} />
        <span style={{ fontSize: 11, color: "#64748b" }}>Loading {config.name}...</span>
      </div>
    );
  }

  // Error state
  if (error && !data) {
    return (
      <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 12, background: DASH_BG, fontFamily: FONT }}>
        <span style={{ fontSize: 13, color: "#ef4444" }}>Failed to load {config.name}</span>
        <span style={{ fontSize: 10, color: "#666" }}>{error}</span>
        <button onClick={doFetch} style={{
          padding: "6px 16px", background: `${config.accentColor}20`, border: `1px solid ${config.accentColor}50`,
          borderRadius: 4, color: config.accentColor, cursor: "pointer", fontSize: 11, fontFamily: FONT,
        }}>Retry</button>
      </div>
    );
  }

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", height: "100%", minHeight: 0, background: config.background || DASH_BG, fontFamily: FONT, color: "#c9d1d9" }}>
      <style>{spinnerCSS}</style>

      {/* Header */}
      <div style={{
        display: "flex", alignItems: "center", gap: 10, padding: "6px 12px",
        borderBottom: `1px solid ${BORDER}`, background: "rgba(5,5,16,0.8)", flexShrink: 0,
      }}>
        <span style={{ fontSize: 13, fontWeight: 800, color: config.accentColor }}>{config.name}</span>
        <span style={{ fontSize: 9, color: "#555" }}>
          {lastSync ? `Synced ${lastSync.toLocaleTimeString()}` : ""}
        </span>
        {syncing && (
          <div style={{ width: 12, height: 12, border: "1.5px solid #334155", borderTopColor: config.accentColor, borderRadius: "50%", animation: "ozSpin 0.8s linear infinite" }} />
        )}
        <button onClick={doFetch} style={{
          marginLeft: "auto", padding: "3px 10px", fontSize: 9, fontWeight: 600,
          background: "transparent", border: `1px solid ${BORDER}`, borderRadius: 4,
          color: "#888", cursor: "pointer", fontFamily: FONT,
        }}>Refresh</button>
        <span style={{ fontSize: 8, color: "#22c55e", fontWeight: 700 }}>LIVE</span>
      </div>

      {/* Tab bar */}
      <div style={tabBarStyle}>
        {config.tabs.map(t => (
          <button
            key={t.key}
            onClick={() => setActiveTab(t.key)}
            style={{
              padding: "8px 16px", fontSize: 11, fontWeight: activeTab === t.key ? 700 : 500,
              background: "transparent", border: "none", fontFamily: FONT,
              color: activeTab === t.key ? t.color : "#555",
              borderBottom: activeTab === t.key ? `2px solid ${t.color}` : "2px solid transparent",
              cursor: "pointer", transition: "all 0.15s",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Content */}
      <div style={{ flex: 1, display: "flex", flexDirection: "column", minHeight: 0, overflow: "auto", padding: "10px 12px" }}>
        {/* Stat cards */}
        {config.stats && config.stats.length > 0 && (
          <StatCardsRow stats={config.stats} data={data} activeTab={activeTab} onClickStat={setActiveTab} />
        )}

        {/* Active tab content */}
        {currentTab && currentTab.render(data, helpers)}
      </div>
    </div>
  );
}
