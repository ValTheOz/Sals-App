import { useState, useEffect, useCallback, useMemo } from "react";

/* ═══════════════════════════════════════════════════════════════
   TikTok Content Factory — Visual content pipeline canvas
   SOURCES → SCRIPT → GENERATE → QC → PUBLISH → PLATFORMS
   Curved SVG bezier connections between pipeline stages
   ═══════════════════════════════════════════════════════════════ */

type Column = "SOURCES" | "SCRIPT" | "GENERATE" | "QC" | "PUBLISH" | "PLATFORMS";

interface PipelineNode {
  id: string;
  icon: string;
  name: string;
  subtitle: string;
  column: Column;
  position: { x: number; y: number };
  isOrchestrator?: boolean;
}

const COLUMN_COLORS: Record<Column, string> = {
  SOURCES: "#60a5fa",
  SCRIPT: "#f59e0b",
  GENERATE: "#a78bfa",
  QC: "#22c55e",
  PUBLISH: "#ff0050",
  PLATFORMS: "#22d3ee",
};

const COLUMN_POSITIONS: { key: Column; x: number }[] = [
  { key: "SOURCES", x: 3 },
  { key: "SCRIPT", x: 17 },
  { key: "GENERATE", x: 34 },
  { key: "QC", x: 54 },
  { key: "PUBLISH", x: 72 },
  { key: "PLATFORMS", x: 89 },
];

const NODES: PipelineNode[] = [
  // SOURCES — content inspiration & data
  { id: "src-trends", icon: "📈", name: "TikTok Trends", subtitle: "Viral content tracking", column: "SOURCES", position: { x: 2, y: 10 } },
  { id: "src-prompts", icon: "📝", name: "Video Prompts", subtitle: "33 prompts DB", column: "SOURCES", position: { x: 4, y: 30 } },
  { id: "src-scripts", icon: "📖", name: "Voice Scripts", subtitle: "6 scripts library", column: "SOURCES", position: { x: 2, y: 50 } },
  { id: "src-music", icon: "🎵", name: "Music Library", subtitle: "16 background tracks", column: "SOURCES", position: { x: 4, y: 70 } },
  { id: "src-supabase", icon: "🗄️", name: "Supabase", subtitle: "Content pipeline DB", column: "SOURCES", position: { x: 2, y: 88 } },

  // SCRIPT — content planning & writing
  { id: "scr-baby-cron", icon: "⏰", name: "Daily Cron", subtitle: "9r4V19lJ — 20:00 TRT", column: "SCRIPT", position: { x: 16, y: 10 } },
  { id: "scr-baby-gen", icon: "👶", name: "Baby Script Gen", subtitle: "MCxJhql5 — Comedy AI", column: "SCRIPT", position: { x: 18, y: 30 } },
  { id: "scr-monk-master", icon: "🧘", name: "Monk Master", subtitle: "oDBjtWDk — Orchestrator", column: "SCRIPT", position: { x: 16, y: 55 }, isOrchestrator: true },
  { id: "scr-monk-writer", icon: "✍️", name: "Monk Script", subtitle: "0HtPRAzc — Writer AI", column: "SCRIPT", position: { x: 18, y: 80 } },

  // GENERATE — image, voice, video creation
  { id: "gen-midjourney", icon: "🎨", name: "Midjourney", subtitle: "7Q9Tj8VV — Baby images", column: "GENERATE", position: { x: 34, y: 8 } },
  { id: "gen-elevenlabs", icon: "🎤", name: "ElevenLabs", subtitle: "TTS voiceover", column: "GENERATE", position: { x: 36, y: 28 } },
  { id: "gen-monk-batch", icon: "⚡", name: "Batch Generator", subtitle: "Ep6PAQjo — Monk content", column: "GENERATE", position: { x: 34, y: 48 } },
  { id: "gen-voiceover", icon: "🗣️", name: "Voiceover Gen", subtitle: "dWfekOHy — Monk voice", column: "GENERATE", position: { x: 36, y: 68 } },
  { id: "gen-lipsync", icon: "👄", name: "Lip Sync", subtitle: "scEucf3N — Video sync", column: "GENERATE", position: { x: 34, y: 88 } },

  // QC — review & approval
  { id: "qc-telegram", icon: "💬", name: "Telegram Approve", subtitle: "Oz reviews via bot", column: "QC", position: { x: 54, y: 15 } },
  { id: "qc-approve-wh", icon: "✅", name: "Approve Gate", subtitle: "wK53FJcB — Webhook", column: "QC", position: { x: 56, y: 38 } },
  { id: "qc-quality", icon: "🔍", name: "Quality Check", subtitle: "Audio sync, resolution", column: "QC", position: { x: 54, y: 60 } },
  { id: "qc-repurpose", icon: "♻️", name: "Repurpose", subtitle: "u34PFEGT — Multi-format", column: "QC", position: { x: 56, y: 82 } },

  // PUBLISH — posting & scheduling
  { id: "pub-baby-pub", icon: "🚀", name: "Baby Publisher", subtitle: "vd93BF4G — TG→IG", column: "PUBLISH", position: { x: 72, y: 15 } },
  { id: "pub-scheduler", icon: "📅", name: "Post Scheduler", subtitle: "Queue & timing", column: "PUBLISH", position: { x: 74, y: 38 } },
  { id: "pub-adspower", icon: "🌐", name: "AdsPower", subtitle: "Anti-detect browser", column: "PUBLISH", position: { x: 72, y: 60 } },
  { id: "pub-captions", icon: "📝", name: "Caption AI", subtitle: "Hashtags & hooks", column: "PUBLISH", position: { x: 74, y: 82 } },

  // PLATFORMS — output destinations
  { id: "plat-tiktok-baby", icon: "🎵", name: "TikTok Baby", subtitle: "@babyvidestr", column: "PLATFORMS", position: { x: 89, y: 10 } },
  { id: "plat-tiktok-monk", icon: "🎵", name: "TikTok Monk", subtitle: "@theyunamaya", column: "PLATFORMS", position: { x: 87, y: 30 } },
  { id: "plat-ig", icon: "📱", name: "Instagram", subtitle: "Reels cross-post", column: "PLATFORMS", position: { x: 91, y: 50 } },
  { id: "plat-youtube", icon: "▶️", name: "YouTube Shorts", subtitle: "Cross-platform", column: "PLATFORMS", position: { x: 87, y: 70 } },
  { id: "plat-x", icon: "𝕏", name: "X (Clips)", subtitle: "Viral clips", column: "PLATFORMS", position: { x: 91, y: 88 } },
];

const CONNECTIONS: [string, string][] = [
  // Sources → Script
  ["src-trends", "scr-baby-gen"],
  ["src-prompts", "scr-baby-gen"],
  ["src-prompts", "scr-monk-master"],
  ["src-scripts", "scr-monk-writer"],
  ["src-music", "scr-monk-master"],
  ["src-supabase", "scr-baby-cron"],
  ["src-supabase", "scr-monk-master"],
  ["scr-baby-cron", "scr-baby-gen"],
  ["scr-monk-master", "scr-monk-writer"],

  // Script → Generate
  ["scr-baby-gen", "gen-midjourney"],
  ["scr-baby-gen", "gen-elevenlabs"],
  ["scr-monk-writer", "gen-monk-batch"],
  ["scr-monk-master", "gen-monk-batch"],
  ["gen-monk-batch", "gen-voiceover"],
  ["gen-voiceover", "gen-lipsync"],
  ["gen-midjourney", "gen-elevenlabs"],

  // Generate → QC
  ["gen-midjourney", "qc-quality"],
  ["gen-elevenlabs", "qc-quality"],
  ["gen-lipsync", "qc-quality"],
  ["gen-monk-batch", "qc-quality"],
  ["qc-quality", "qc-telegram"],
  ["qc-telegram", "qc-approve-wh"],
  ["qc-approve-wh", "qc-repurpose"],

  // QC → Publish
  ["qc-approve-wh", "pub-baby-pub"],
  ["qc-repurpose", "pub-scheduler"],
  ["pub-scheduler", "pub-adspower"],
  ["pub-baby-pub", "pub-adspower"],
  ["pub-scheduler", "pub-captions"],
  ["pub-captions", "pub-adspower"],

  // Publish → Platforms
  ["pub-adspower", "plat-tiktok-baby"],
  ["pub-adspower", "plat-tiktok-monk"],
  ["pub-adspower", "plat-ig"],
  ["pub-baby-pub", "plat-ig"],
  ["pub-adspower", "plat-youtube"],
  ["pub-adspower", "plat-x"],
];

const CARD_W = 155;
const CARD_H = 64;
const ORCH_W = 180;
const ORCH_H = 80;

const STATUS_COLORS: Record<string, string> = {
  running: "#22c55e", idle: "#f59e0b", error: "#ef4444", active: "#3b82f6", connected: "#22d3ee",
};

function makeBezierPath(fromX: number, fromY: number, toX: number, toY: number): string {
  const midX = (fromX + toX) / 2;
  return `M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`;
}

function getNodeStatus(node: PipelineNode): string {
  if (node.isOrchestrator) return "running";
  if (node.column === "SOURCES" || node.column === "PLATFORMS") return "connected";
  return "active";
}

function getNodeDetail(nodeId: string): { lines: { label: string; value: string }[] } {
  switch (nodeId) {
    case "src-trends": return { lines: [{ label: "Source", value: "TikTok trending feeds" }, { label: "Niche", value: "Baby comedy, wisdom" }, { label: "Frequency", value: "Daily scan" }] };
    case "src-prompts": return { lines: [{ label: "Table", value: "video_prompts" }, { label: "Count", value: "33 templates" }, { label: "Types", value: "Comedy, spiritual, viral" }] };
    case "src-scripts": return { lines: [{ label: "Table", value: "voice_scripts" }, { label: "Count", value: "6 scripts" }, { label: "Voices", value: "TR baby, EN wisdom" }] };
    case "src-music": return { lines: [{ label: "Table", value: "music_library" }, { label: "Tracks", value: "16 background tracks" }, { label: "Licensed", value: "Royalty-free" }] };
    case "src-supabase": return { lines: [{ label: "DB", value: "wnecyogohwosrlphmwsg" }, { label: "Tables", value: "9 content tables" }, { label: "Region", value: "us-west-2" }] };
    case "scr-baby-cron": return { lines: [{ label: "WF ID", value: "9r4V19lJ7ukC5OZd" }, { label: "Schedule", value: "Daily 20:00 TRT" }, { label: "Action", value: "Trigger baby pipeline" }, { label: "Status", value: "ACTIVE" }] };
    case "scr-baby-gen": return { lines: [{ label: "WF ID", value: "MCxJhql51NHcnvi0" }, { label: "AI", value: "GPT-4o comedy writer" }, { label: "Style", value: "Turkish baby stand-up" }, { label: "Output", value: "Script + image prompt" }] };
    case "scr-monk-master": return { lines: [{ label: "WF ID", value: "oDBjtWDkUiT093da" }, { label: "Role", value: "Full monk pipeline" }, { label: "Steps", value: "Script→Voice→Video" }, { label: "Status", value: "ACTIVE" }] };
    case "scr-monk-writer": return { lines: [{ label: "WF ID", value: "0HtPRAzcp7EE1xMN" }, { label: "AI", value: "Wisdom script writer" }, { label: "Tone", value: "Calm, philosophical" }, { label: "Length", value: "30-60 seconds" }] };
    case "gen-midjourney": return { lines: [{ label: "WF ID", value: "7Q9Tj8VVC9i5XZqI" }, { label: "Model", value: "Midjourney via n8n" }, { label: "Style", value: "Cartoon baby images" }, { label: "Resolution", value: "1080x1920 (9:16)" }] };
    case "gen-elevenlabs": return { lines: [{ label: "Service", value: "ElevenLabs TTS" }, { label: "Voice", value: "Turkish child voice" }, { label: "Quality", value: "High (128kbps)" }, { label: "Duration", value: "15-45 seconds" }] };
    case "gen-monk-batch": return { lines: [{ label: "WF ID", value: "Ep6PAQjoTxeur3LR" }, { label: "Mode", value: "Batch content gen" }, { label: "Output", value: "Image + script sets" }, { label: "Queue", value: "content_pipeline table" }] };
    case "gen-voiceover": return { lines: [{ label: "WF ID", value: "dWfekOHyDFzCAK5n" }, { label: "Service", value: "ElevenLabs / Azure" }, { label: "Voice", value: "Calm male narrator" }, { label: "Sync", value: "Timestamped output" }] };
    case "gen-lipsync": return { lines: [{ label: "WF ID", value: "scEucf3NEIoq8Zg0" }, { label: "Tech", value: "Lip sync video gen" }, { label: "Input", value: "Image + audio" }, { label: "Output", value: "MP4 speaking video" }] };
    case "qc-telegram": return { lines: [{ label: "Bot", value: "@TheOzAssistant_Bot" }, { label: "Flow", value: "Preview → approve/reject" }, { label: "Rule", value: "NOTHING posts without Oz" }, { label: "Response", value: "Inline keyboard" }] };
    case "qc-approve-wh": return { lines: [{ label: "WF ID", value: "wK53FJcBE3EmyDz6" }, { label: "Webhook", value: "/babystandup/approve" }, { label: "Action", value: "Mark approved in DB" }, { label: "Trigger", value: "Telegram callback" }] };
    case "qc-quality": return { lines: [{ label: "Checks", value: "Audio sync, resolution" }, { label: "Video", value: "1080x1920 minimum" }, { label: "Audio", value: "Sync within 50ms" }, { label: "Duration", value: "15-60s optimal" }] };
    case "qc-repurpose": return { lines: [{ label: "WF ID", value: "u34PFEGTKofPlLjG" }, { label: "Formats", value: "TikTok, Reels, Shorts" }, { label: "Crops", value: "9:16, 1:1, 16:9" }, { label: "Captions", value: "Platform-specific" }] };
    case "pub-baby-pub": return { lines: [{ label: "WF ID", value: "vd93BF4GGeDOY8Jg" }, { label: "Flow", value: "TG approve → post IG" }, { label: "Account", value: "Baby Videos TR" }, { label: "Status", value: "ACTIVE" }] };
    case "pub-scheduler": return { lines: [{ label: "Table", value: "pending_posts" }, { label: "Logic", value: "Optimal time posting" }, { label: "Zones", value: "TR peak hours" }, { label: "Queue", value: "FIFO with priority" }] };
    case "pub-adspower": return { lines: [{ label: "Profiles", value: "k1b4votn, k1b4vov8" }, { label: "API", value: "local.adspower.net" }, { label: "Connect", value: "Playwright WebSocket" }, { label: "Rule", value: "Human-like delays" }] };
    case "pub-captions": return { lines: [{ label: "AI", value: "GPT-4o caption gen" }, { label: "Hashtags", value: "Trending + niche mix" }, { label: "Hooks", value: "First 3 seconds" }, { label: "CTA", value: "Follow + save prompts" }] };
    case "plat-tiktok-baby": return { lines: [{ label: "Handle", value: "@babyvidestr" }, { label: "Niche", value: "Turkish baby comedy" }, { label: "AdsPower", value: "k1b4votn" }, { label: "Status", value: "Setting up" }] };
    case "plat-tiktok-monk": return { lines: [{ label: "Handle", value: "@theyunamaya" }, { label: "Niche", value: "Spiritual wisdom" }, { label: "AdsPower", value: "k1b4vov8" }, { label: "Status", value: "Setting up" }] };
    case "plat-ig": return { lines: [{ label: "Format", value: "Reels cross-post" }, { label: "Content", value: "Same videos, IG format" }, { label: "Captions", value: "Platform-optimized" }] };
    case "plat-youtube": return { lines: [{ label: "Format", value: "YouTube Shorts" }, { label: "Status", value: "Planned" }, { label: "Content", value: "Vertical short-form" }] };
    case "plat-x": return { lines: [{ label: "Format", value: "Viral clips" }, { label: "Duration", value: "15-30s highlights" }, { label: "Status", value: "Planned" }] };
    default: return { lines: [] };
  }
}

export function TikTokPipelineView() {
  const [selectedNode, setSelectedNode] = useState<string | null>(null);
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [containerSize, setContainerSize] = useState({ w: 1200, h: 700 });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 2000);
    return () => clearInterval(id);
  }, []);

  const containerRef = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const { width, height } = entries[0].contentRect;
      setContainerSize({ w: width, h: height });
    });
    ro.observe(el);
    setContainerSize({ w: el.clientWidth, h: el.clientHeight });
  }, []);

  const pulseOpacity = 0.6 + 0.4 * Math.abs(Math.sin(tick * 0.5));

  const nodePositions = useMemo(() => {
    const map: Record<string, { cx: number; cy: number }> = {};
    for (const node of NODES) {
      const isOrch = !!node.isOrchestrator;
      const isEdge = node.column === "SOURCES" || node.column === "PLATFORMS";
      const w = isOrch ? ORCH_W : isEdge ? 130 : CARD_W;
      const h = isOrch ? ORCH_H : isEdge ? 48 : CARD_H;
      map[node.id] = {
        cx: (node.position.x / 100) * containerSize.w + w / 2,
        cy: (node.position.y / 100) * containerSize.h + h / 2,
      };
    }
    return map;
  }, [containerSize]);

  const detailData = useMemo(() => selectedNode ? getNodeDetail(selectedNode) : null, [selectedNode]);
  const selectedNodeObj = selectedNode ? NODES.find((n) => n.id === selectedNode) : null;

  return (
    <div style={{ flex: 1, display: "flex", flexDirection: "column", background: "#060a12", position: "relative", overflow: "hidden" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 14px", borderBottom: "1px solid #1a1a2e" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#ff0050", opacity: pulseOpacity, boxShadow: `0 0 8px rgba(255,0,80,${pulseOpacity * 0.6})` }} />
          <span style={{ fontSize: 10, fontWeight: 700, color: "#ff0050", letterSpacing: 1 }}>CONTENT FACTORY ACTIVE</span>
          <span style={{ fontSize: 9, color: "#64748b" }}>
            2 accounts · 15 workflows · 9 tables
          </span>
        </div>
        <span style={{ fontSize: 9, color: "#4a4a6a" }}>Script → generate → approve → publish</span>
      </div>

      {/* Column headers */}
      <div style={{ position: "relative", height: 24, flexShrink: 0, borderBottom: "1px solid #0f1525" }}>
        {COLUMN_POSITIONS.map(({ key, x }) => (
          <span key={key} style={{
            position: "absolute", left: `${x}%`, top: 4,
            fontSize: 8, fontWeight: 700, letterSpacing: 1.5,
            color: COLUMN_COLORS[key], opacity: 0.8,
          }}>{key}</span>
        ))}
      </div>

      {/* Canvas */}
      <div ref={containerRef} style={{ flex: 1, position: "relative", minHeight: 0 }}>
        {/* Dot grid background */}
        <svg style={{ position: "absolute", inset: 0, zIndex: 0 }} width="100%" height="100%">
          <defs>
            <pattern id="tiktok-dotgrid" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="0.8" fill="#1e293b" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#tiktok-dotgrid)" />
        </svg>

        {/* SVG connections */}
        <svg style={{ position: "absolute", inset: 0, zIndex: 1, pointerEvents: "none" }} width="100%" height="100%">
          <defs>
            <filter id="tiktok-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          {CONNECTIONS.map(([fromId, toId]) => {
            const from = nodePositions[fromId];
            const to = nodePositions[toId];
            if (!from || !to) return null;
            const toNode = NODES.find(n => n.id === toId);
            const color = toNode ? COLUMN_COLORS[toNode.column] : "#475569";
            const isActive = hoveredNode === fromId || hoveredNode === toId || selectedNode === fromId || selectedNode === toId;
            return (
              <g key={`${fromId}-${toId}`}>
                <path
                  d={makeBezierPath(from.cx, from.cy, to.cx, to.cy)}
                  stroke={color}
                  strokeWidth={isActive ? 2 : 0.8}
                  strokeOpacity={isActive ? 0.6 : 0.15}
                  fill="none"
                  filter={isActive ? "url(#tiktok-glow)" : undefined}
                  style={{ transition: "stroke-opacity 0.3s ease" }}
                />
                {isActive && (
                  <>
                    <circle cx={from.cx} cy={from.cy} r={3} fill={color} fillOpacity={0.6} />
                    <circle cx={to.cx} cy={to.cy} r={3} fill={color} fillOpacity={0.6} />
                  </>
                )}
              </g>
            );
          })}
        </svg>

        {/* Node cards */}
        {NODES.map((node) => {
          const isOrch = !!node.isOrchestrator;
          const isEdge = node.column === "SOURCES" || node.column === "PLATFORMS";
          const st = getNodeStatus(node);
          const stColor = STATUS_COLORS[st] || STATUS_COLORS.idle;
          const colColor = COLUMN_COLORS[node.column];
          const isHovered = hoveredNode === node.id;
          const isSelected = selectedNode === node.id;
          const w = isOrch ? ORCH_W : isEdge ? 130 : CARD_W;
          const h = isOrch ? ORCH_H : isEdge ? 48 : CARD_H;
          const px = (node.position.x / 100) * containerSize.w;
          const py = (node.position.y / 100) * containerSize.h;

          return (
            <div
              key={node.id}
              onClick={() => setSelectedNode((prev) => (prev === node.id ? null : node.id))}
              onMouseEnter={() => setHoveredNode(node.id)}
              onMouseLeave={() => setHoveredNode(null)}
              style={{
                position: "absolute", left: px, top: py, width: w, height: h,
                background: "#0d1117",
                border: `1px solid ${isOrch ? "rgba(255,0,80,0.5)" : isSelected ? colColor : "#21262d"}`,
                borderRadius: isOrch ? 16 : isEdge ? 8 : 12,
                padding: isOrch ? "12px 14px" : isEdge ? "6px 10px" : "8px 12px",
                display: "flex", flexDirection: "column", gap: 3, cursor: "pointer",
                zIndex: isOrch ? 10 : isSelected ? 9 : 2,
                boxShadow: isOrch ? "0 0 30px rgba(255,0,80,0.2)" : isHovered || isSelected ? `0 0 16px ${colColor}33` : "none",
                transition: "box-shadow 0.25s ease, border-color 0.25s ease, transform 0.15s ease",
                transform: isHovered ? "scale(1.03)" : "scale(1)",
                boxSizing: "border-box",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <span style={{ fontSize: isOrch ? 20 : isEdge ? 13 : 16, lineHeight: 1 }}>{node.icon}</span>
                  <div>
                    <div style={{ fontSize: isOrch ? 13 : isEdge ? 10 : 11, fontWeight: 600, color: "#e2e8f0", lineHeight: 1.3 }}>{node.name}</div>
                    {!isEdge && <div style={{ fontSize: 9, color: "#64748b", lineHeight: 1.3 }}>{node.subtitle}</div>}
                  </div>
                </div>
                {!isEdge && (
                  <div style={{ display: "flex", alignItems: "center", gap: 4, padding: "2px 6px", borderRadius: 6, background: `${stColor}15` }}>
                    <span style={{ width: 5, height: 5, borderRadius: "50%", background: stColor }} />
                    <span style={{ fontSize: 7, fontWeight: 700, color: stColor, letterSpacing: 0.5 }}>{st.toUpperCase()}</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Detail panel */}
        {selectedNodeObj && detailData && (
          <div style={{
            position: "absolute",
            left: Math.min((selectedNodeObj.position.x / 100) * containerSize.w + 80, containerSize.w - 260),
            top: Math.max(0, Math.min((selectedNodeObj.position.y / 100) * containerSize.h - 20, containerSize.h - 200)),
            width: 240,
            background: "#0d1117", border: `1px solid ${COLUMN_COLORS[selectedNodeObj.column]}40`,
            borderRadius: 12, padding: "12px 14px", zIndex: 20,
            boxShadow: `0 0 20px ${COLUMN_COLORS[selectedNodeObj.column]}20`,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 16 }}>{selectedNodeObj.icon}</span>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#e2e8f0" }}>{selectedNodeObj.name}</span>
              </div>
              <button onClick={() => setSelectedNode(null)} style={{
                background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 14, padding: 0,
              }}>×</button>
            </div>
            <div style={{ fontSize: 9, color: "#64748b", marginBottom: 8 }}>{selectedNodeObj.subtitle}</div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 9, fontFamily: "monospace" }}>
              <tbody>
                {detailData.lines.map((line, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #1a1a2e" }}>
                    <td style={{ padding: "3px 4px", color: "#64748b", fontWeight: 600 }}>{line.label}</td>
                    <td style={{ padding: "3px 4px", color: "#94a3b8", textAlign: "right" }}>{line.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
