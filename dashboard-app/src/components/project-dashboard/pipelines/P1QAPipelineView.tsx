import { useState, useEffect, useCallback, useMemo } from "react";

/* ═══════════════════════════════════════════════════════════════
   P1·QA Pipeline View — REAL architecture from quantacore/core/src
   TRIGGER → CRAWL → BATCH A → SHARED → BATCH B → AGGREGATE → DELIVER
   Based on actual server.ts, qa-lead.ts, shared-findings.ts
   ═══════════════════════════════════════════════════════════════ */

type Column = "TRIGGER" | "CRAWL" | "BATCH_A" | "BRAIN" | "BATCH_B" | "AGGREGATE" | "DELIVER";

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
  TRIGGER: "#3b82f6",
  CRAWL: "#22d3ee",
  BATCH_A: "#f59e0b",
  BRAIN: "#a78bfa",
  BATCH_B: "#ef4444",
  AGGREGATE: "#22c55e",
  DELIVER: "#f43f5e",
};

const COLUMN_POSITIONS: { key: Column; x: number }[] = [
  { key: "TRIGGER", x: 1 },
  { key: "CRAWL", x: 12 },
  { key: "BATCH_A", x: 24 },
  { key: "BRAIN", x: 42 },
  { key: "BATCH_B", x: 55 },
  { key: "AGGREGATE", x: 73 },
  { key: "DELIVER", x: 88 },
];

const NODES: PipelineNode[] = [
  // TRIGGER — entry points (server.ts endpoints)
  { id: "trig-demo", icon: "🎁", name: "/demo-audit", subtitle: "3/day, 3 agents, no auth", column: "TRIGGER", position: { x: 0, y: 6 } },
  { id: "trig-suite", icon: "🔬", name: "/suite", subtitle: "19 agents, auth required", column: "TRIGGER", position: { x: 2, y: 22 } },
  { id: "trig-smart", icon: "🧠", name: "/suite/smart", subtitle: "QA Lead orchestration", column: "TRIGGER", position: { x: 0, y: 38 } },
  { id: "trig-single", icon: "🎯", name: "/api/{agent}", subtitle: "20 individual endpoints", column: "TRIGGER", position: { x: 2, y: 54 } },
  { id: "trig-mcp", icon: "🔌", name: "MCP Server", subtitle: "9 tools, Claude Code", column: "TRIGGER", position: { x: 0, y: 70 } },
  { id: "trig-cron", icon: "⏰", name: "n8n Cron", subtitle: "Nightly + QAS discovery", column: "TRIGGER", position: { x: 2, y: 86 } },

  // CRAWL — crawler/index.ts + validation
  { id: "crawl-validate", icon: "🛡️", name: "Input Validation", subtitle: "SSRF block, URL check", column: "CRAWL", position: { x: 12, y: 8 } },
  { id: "crawl-preflight", icon: "📡", name: "Preflight Check", subtitle: "HEAD request, reachable?", column: "CRAWL", position: { x: 14, y: 28 } },
  { id: "crawl-engine", icon: "🕷️", name: "Crawler", subtitle: "Playwright, max 15 pages", column: "CRAWL", position: { x: 12, y: 50 }, isOrchestrator: true },
  { id: "crawl-a11y-tree", icon: "🌳", name: "A11y Tree", subtitle: "Role-based selectors", column: "CRAWL", position: { x: 14, y: 72 } },
  { id: "crawl-meta", icon: "📋", name: "Page Meta", subtitle: "Headers, forms, links", column: "CRAWL", position: { x: 12, y: 88 } },

  // BATCH A — no-browser agents (200MB, parallel)
  { id: "ba-aegis", icon: "🛡️", name: "Aegis", subtitle: "Security · nuclei+sqlmap", column: "BATCH_A", position: { x: 23, y: 3 } },
  { id: "ba-blitz", icon: "⚡", name: "Blitz", subtitle: "Performance · Lighthouse+k6", column: "BATCH_A", position: { x: 25, y: 14 } },
  { id: "ba-prism", icon: "♿", name: "Prism", subtitle: "Accessibility · pa11y+axe", column: "BATCH_A", position: { x: 23, y: 25 } },
  { id: "ba-indexer", icon: "🔍", name: "Indexer", subtitle: "SEO · meta+structured data", column: "BATCH_A", position: { x: 25, y: 36 } },
  { id: "ba-pulse", icon: "💜", name: "Pulse", subtitle: "Vibe Code · ESLint+bundle", column: "BATCH_A", position: { x: 23, y: 47 } },
  { id: "ba-schema", icon: "🗄️", name: "Schema", subtitle: "Database · SQL injection", column: "BATCH_A", position: { x: 25, y: 58 } },
  { id: "ba-vault", icon: "🔐", name: "Vault", subtitle: "Creds · TruffleHog", column: "BATCH_A", position: { x: 23, y: 69 } },
  { id: "ba-canvas", icon: "🎨", name: "Canvas", subtitle: "Design · pixel analysis", column: "BATCH_A", position: { x: 25, y: 80 } },
  { id: "ba-reach", icon: "📱", name: "Reach", subtitle: "Mobile · responsive", column: "BATCH_A", position: { x: 23, y: 91 } },

  // BRAIN — SharedFindings + AI + self-learning
  { id: "brain-shared", icon: "🔗", name: "SharedFindings", subtitle: "Cross-agent context", column: "BRAIN", position: { x: 42, y: 12 }, isOrchestrator: true },
  { id: "brain-ai", icon: "🤖", name: "AI Brain", subtitle: "GPT-4o / Claude Haiku", column: "BRAIN", position: { x: 44, y: 35 } },
  { id: "brain-learn", icon: "📚", name: "Self-Learning", subtitle: "FP filter + regressions", column: "BRAIN", position: { x: 42, y: 55 } },
  { id: "brain-decompose", icon: "🧩", name: "Module Decomposer", subtitle: "Smart: 3-5 modules", column: "BRAIN", position: { x: 44, y: 75 } },

  // BATCH B — browser-heavy agents (500MB+, parallel, receives SharedFindings)
  { id: "bb-phantom", icon: "🎯", name: "Phantom", subtitle: "E2E · Playwright journeys", column: "BATCH_B", position: { x: 55, y: 3 } },
  { id: "bb-logic", icon: "⚙️", name: "Logic", subtitle: "Functional · UI interactions", column: "BATCH_B", position: { x: 57, y: 14 } },
  { id: "bb-sentinel", icon: "🌐", name: "Sentinel", subtitle: "API · REST/GraphQL", column: "BATCH_B", position: { x: 55, y: 25 } },
  { id: "bb-guardian", icon: "🔒", name: "Guardian", subtitle: "Auth · login/role flows", column: "BATCH_B", position: { x: 57, y: 36 } },
  { id: "bb-oracle", icon: "🔮", name: "Oracle", subtitle: "Prompt Inject · promptfoo", column: "BATCH_B", position: { x: 55, y: 47 } },
  { id: "bb-dimension", icon: "🌍", name: "Dimension", subtitle: "WebGL · 3D/GPU test", column: "BATCH_B", position: { x: 57, y: 58 } },
  { id: "bb-beacon", icon: "📡", name: "Beacon", subtitle: "PWA · service workers", column: "BATCH_B", position: { x: 55, y: 69 } },
  { id: "bb-deps", icon: "📦", name: "Deps", subtitle: "Dependency · CVE scan", column: "BATCH_B", position: { x: 57, y: 80 } },
  { id: "bb-chaos", icon: "💥", name: "Chaos", subtitle: "Fault injection", column: "BATCH_B", position: { x: 55, y: 91 } },

  // AGGREGATE — aggregator.ts + qa-reviewer.ts + reporter/render.ts
  { id: "agg-dedup", icon: "🔄", name: "Bug Deduplicator", subtitle: "AI semantic merge", column: "AGGREGATE", position: { x: 73, y: 8 } },
  { id: "agg-grade", icon: "🏆", name: "Grade Calculator", subtitle: "Weighted A-F (E2E=3x)", column: "AGGREGATE", position: { x: 75, y: 25 } },
  { id: "agg-review", icon: "👁️", name: "QA Reviewer", subtitle: "FP removal, severity adj", column: "AGGREGATE", position: { x: 73, y: 42 } },
  { id: "agg-report", icon: "📋", name: "Report Renderer", subtitle: "HTML/JSON/MD/Email", column: "AGGREGATE", position: { x: 75, y: 60 } },
  { id: "agg-db", icon: "🗄️", name: "Supabase Persist", subtitle: "qas_scans + snapshots", column: "AGGREGATE", position: { x: 73, y: 78 } },

  // DELIVER — webhooks, Telegram, Slack, tickets
  { id: "del-api", icon: "📡", name: "API Response", subtitle: "JSON/HTML to client", column: "DELIVER", position: { x: 88, y: 5 } },
  { id: "del-webhook", icon: "🔔", name: "Webhook Delivery", subtitle: "Retry 5s→30s→5min", column: "DELIVER", position: { x: 90, y: 20 } },
  { id: "del-telegram", icon: "💬", name: "Telegram", subtitle: "@TheOzAssistant_Bot", column: "DELIVER", position: { x: 88, y: 35 } },
  { id: "del-slack", icon: "📣", name: "Slack", subtitle: "Channel notifications", column: "DELIVER", position: { x: 90, y: 50 } },
  { id: "del-tickets", icon: "🎫", name: "Ticket Creator", subtitle: "GitHub/Jira issues", column: "DELIVER", position: { x: 88, y: 65 } },
  { id: "del-website", icon: "🌍", name: "p1qa.dev", subtitle: "Client dashboard", column: "DELIVER", position: { x: 90, y: 80 } },
];

const CONNECTIONS: [string, string][] = [
  // Triggers → Crawl
  ["trig-demo", "crawl-validate"],
  ["trig-suite", "crawl-validate"],
  ["trig-smart", "crawl-validate"],
  ["trig-single", "crawl-validate"],
  ["trig-mcp", "crawl-validate"],
  ["trig-cron", "crawl-validate"],
  ["crawl-validate", "crawl-preflight"],
  ["crawl-preflight", "crawl-engine"],
  ["crawl-engine", "crawl-a11y-tree"],
  ["crawl-engine", "crawl-meta"],

  // Crawl → Batch A (all 9 agents receive PageSnapshots)
  ["crawl-engine", "ba-aegis"],
  ["crawl-engine", "ba-blitz"],
  ["crawl-engine", "ba-prism"],
  ["crawl-engine", "ba-indexer"],
  ["crawl-engine", "ba-pulse"],
  ["crawl-engine", "ba-schema"],
  ["crawl-engine", "ba-vault"],
  ["crawl-engine", "ba-canvas"],
  ["crawl-engine", "ba-reach"],

  // Batch A → SharedFindings (extract context)
  ["ba-aegis", "brain-shared"],
  ["ba-blitz", "brain-shared"],
  ["ba-prism", "brain-shared"],
  ["ba-indexer", "brain-shared"],
  ["ba-pulse", "brain-shared"],
  ["ba-schema", "brain-shared"],
  ["ba-vault", "brain-shared"],
  ["ba-canvas", "brain-shared"],
  ["ba-reach", "brain-shared"],

  // SharedFindings ↔ Brain systems
  ["brain-shared", "brain-ai"],
  ["brain-shared", "brain-learn"],
  ["brain-shared", "brain-decompose"],

  // SharedFindings → Batch B (context-enriched agents)
  ["brain-shared", "bb-phantom"],
  ["brain-shared", "bb-logic"],
  ["brain-shared", "bb-sentinel"],
  ["brain-shared", "bb-guardian"],
  ["brain-shared", "bb-oracle"],
  ["brain-shared", "bb-dimension"],
  ["brain-shared", "bb-beacon"],
  ["brain-shared", "bb-deps"],
  ["brain-shared", "bb-chaos"],

  // AI Brain assists agents
  ["brain-ai", "bb-phantom"],
  ["brain-ai", "bb-oracle"],
  ["brain-learn", "bb-sentinel"],

  // Batch A + Batch B → Aggregation
  ["ba-aegis", "agg-dedup"],
  ["ba-vault", "agg-dedup"],
  ["bb-phantom", "agg-dedup"],
  ["bb-logic", "agg-dedup"],
  ["bb-sentinel", "agg-dedup"],
  ["bb-guardian", "agg-dedup"],
  ["bb-oracle", "agg-dedup"],
  ["bb-deps", "agg-dedup"],
  ["bb-chaos", "agg-dedup"],

  // Aggregation pipeline
  ["agg-dedup", "agg-grade"],
  ["agg-grade", "agg-review"],
  ["agg-review", "agg-report"],
  ["agg-report", "agg-db"],

  // Self-learning feeds back to DB
  ["brain-learn", "agg-db"],

  // Aggregation → Delivery
  ["agg-report", "del-api"],
  ["agg-report", "del-webhook"],
  ["agg-report", "del-telegram"],
  ["agg-report", "del-slack"],
  ["agg-report", "del-tickets"],
  ["agg-db", "del-website"],
];

const CARD_W = 140;
const CARD_H = 56;
const ORCH_W = 170;
const ORCH_H = 72;

const STATUS_COLORS: Record<string, string> = {
  running: "#22c55e", active: "#3b82f6", connected: "#22d3ee", warning: "#f59e0b",
};

function makeBezierPath(fromX: number, fromY: number, toX: number, toY: number): string {
  const midX = (fromX + toX) / 2;
  return `M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`;
}

function getNodeStatus(node: PipelineNode): string {
  if (node.isOrchestrator) return "running";
  if (node.column === "TRIGGER" || node.column === "DELIVER") return "connected";
  if (node.column === "BRAIN") return "warning";
  return "active";
}

function getNodeDetail(nodeId: string): { lines: { label: string; value: string }[] } {
  switch (nodeId) {
    case "trig-demo": return { lines: [{ label: "Path", value: "POST /api/demo-audit" }, { label: "Auth", value: "None (rate-limited)" }, { label: "Agents", value: "Security, A11y, SEO" }, { label: "Limit", value: "3/day per IP" }] };
    case "trig-suite": return { lines: [{ label: "Path", value: "POST /api/suite" }, { label: "Auth", value: "x-quantacore-key" }, { label: "Agents", value: "19 (Batch A+B)" }, { label: "Async", value: "Optional webhook" }] };
    case "trig-smart": return { lines: [{ label: "Path", value: "POST /api/suite/smart" }, { label: "Auth", value: "x-quantacore-key" }, { label: "Agent", value: "QA Lead (Hound)" }, { label: "Mode", value: "Module decomposition" }] };
    case "trig-single": return { lines: [{ label: "Path", value: "POST /api/{agent}" }, { label: "Agents", value: "20 individual endpoints" }, { label: "Example", value: "/api/security, /api/e2e" }, { label: "Timeout", value: "5 min per agent" }] };
    case "trig-mcp": return { lines: [{ label: "Tools", value: "9 MCP tools" }, { label: "Server", value: "p1qa-mcp-server v2" }, { label: "Commands", value: "run_agent, full_suite" }, { label: "Client", value: "Claude Code" }] };
    case "trig-cron": return { lines: [{ label: "Nightly", value: "TCIt5LcEgqNqt97J" }, { label: "Discovery", value: "OOyfTPo9oBsrI3cV" }, { label: "Follow-up", value: "HY80irLqvxMu3AMP" }, { label: "Engine", value: "n8n on Hetzner" }] };

    case "crawl-validate": return { lines: [{ label: "SSRF", value: "Block private IPs" }, { label: "Body", value: "Max 1MB" }, { label: "Protocol", value: "http/https only" }, { label: "Blocks", value: "localhost, 10.*, 172.16.*" }] };
    case "crawl-preflight": return { lines: [{ label: "Method", value: "HEAD request" }, { label: "Check", value: "URL is reachable" }, { label: "Timeout", value: "5 seconds" }, { label: "Failure", value: "400 Bad Request" }] };
    case "crawl-engine": return { lines: [{ label: "File", value: "crawler/index.ts" }, { label: "Browser", value: "Chromium headless" }, { label: "Viewport", value: "1440×900" }, { label: "Max pages", value: "15 (DFS)" }] };
    case "crawl-a11y-tree": return { lines: [{ label: "Output", value: "AccessibilityNode[]" }, { label: "Selectors", value: "Role-based, not CSS" }, { label: "Labels", value: "aria-label, text" }, { label: "Used by", value: "E2E, Functional agents" }] };
    case "crawl-meta": return { lines: [{ label: "Headers", value: "CSP, HSTS, X-Frame" }, { label: "Forms", value: "fields, action, method" }, { label: "Links", value: "All hrefs extracted" }, { label: "Console", value: "JS errors captured" }] };

    case "ba-aegis": return { lines: [{ label: "File", value: "agents/security.ts" }, { label: "Tools", value: "nuclei v3.7.1 + sqlmap" }, { label: "Checks", value: "OWASP Top 10, XSS, CSRF" }, { label: "Emits", value: "exposed-key, vulnerability" }] };
    case "ba-blitz": return { lines: [{ label: "File", value: "agents/performance.ts" }, { label: "Tools", value: "Lighthouse + k6" }, { label: "Metrics", value: "FCP, LCP, CLS, TBT" }, { label: "Weight", value: "1x in grade" }] };
    case "ba-prism": return { lines: [{ label: "File", value: "agents/accessibility.ts" }, { label: "Tools", value: "pa11y + axe-core" }, { label: "Standard", value: "WCAG 2.2 AA" }, { label: "Output", value: "Issue + fix suggestion" }] };
    case "ba-indexer": return { lines: [{ label: "File", value: "agents/seo.ts" }, { label: "Checks", value: "Meta, headings, robots" }, { label: "Structured", value: "JSON-LD, microdata" }, { label: "Crawl", value: "Sitemap validation" }] };
    case "ba-pulse": return { lines: [{ label: "File", value: "agents/vibe-code.ts" }, { label: "Tools", value: "ESLint + bundle analysis" }, { label: "Detects", value: "Framework, anti-patterns" }, { label: "Emits", value: "tech-stack finding" }] };
    case "ba-schema": return { lines: [{ label: "File", value: "agents/database.ts" }, { label: "Checks", value: "SQL injection patterns" }, { label: "Data layer", value: "Query efficiency" }, { label: "Output", value: "Vulnerability report" }] };
    case "ba-vault": return { lines: [{ label: "File", value: "agents/credential-scanner.ts" }, { label: "Tool", value: "TruffleHog" }, { label: "Finds", value: "Keys, tokens, secrets" }, { label: "Emits", value: "exposed-key, config-leak" }] };
    case "ba-canvas": return { lines: [{ label: "File", value: "agents/design-review.ts" }, { label: "Checks", value: "Spacing, typography" }, { label: "Pixel", value: "Visual consistency" }, { label: "Output", value: "Design violations" }] };
    case "ba-reach": return { lines: [{ label: "File", value: "agents/mobile.ts" }, { label: "Checks", value: "Viewport, touch targets" }, { label: "Responsive", value: "Breakpoint testing" }, { label: "Devices", value: "Mobile + tablet" }] };

    case "brain-shared": return { lines: [{ label: "File", value: "orchestrator/shared-findings.ts" }, { label: "Types", value: "7 finding types" }, { label: "Flow", value: "Batch A → extract → Batch B" }, { label: "Key", value: "exposed-key, endpoint, ai-feature" }] };
    case "brain-ai": return { lines: [{ label: "File", value: "ai-brain.ts" }, { label: "Primary", value: "GPT-4o-mini" }, { label: "Fallback", value: "Claude Haiku 4.5" }, { label: "Tasks", value: "Classify, triage, dedup" }] };
    case "brain-learn": return { lines: [{ label: "File", value: "db/learnings.ts" }, { label: "Table", value: "qas_scan_learnings" }, { label: "FP filter", value: "SHA-256 hash match" }, { label: "Regression", value: ">7d absent = comeback" }] };
    case "brain-decompose": return { lines: [{ label: "File", value: "orchestrator/module-decomposer.ts" }, { label: "Mode", value: "/suite/smart only" }, { label: "Output", value: "3-5 modules w/ priority" }, { label: "Example", value: "Login, Dashboard, Checkout" }] };

    case "bb-phantom": return { lines: [{ label: "File", value: "agents/e2e.ts" }, { label: "Runner", value: "Playwright" }, { label: "Weight", value: "3x in grade calc" }, { label: "Tests", value: "Critical user journeys" }] };
    case "bb-logic": return { lines: [{ label: "File", value: "agents/functional.ts" }, { label: "Runner", value: "Playwright" }, { label: "Tests", value: "UI interactions, forms" }, { label: "Context", value: "login-form, endpoint" }] };
    case "bb-sentinel": return { lines: [{ label: "File", value: "agents/api-tester.ts" }, { label: "Tests", value: "REST + GraphQL" }, { label: "Context", value: "endpoint findings" }, { label: "Auth", value: "Token fuzzing" }] };
    case "bb-guardian": return { lines: [{ label: "File", value: "agents/auth-tester.ts" }, { label: "Tests", value: "Login, roles, perms" }, { label: "Weight", value: "2x in grade calc" }, { label: "Context", value: "login-form, exposed-key" }] };
    case "bb-oracle": return { lines: [{ label: "File", value: "agents/prompt-injection.ts" }, { label: "Tool", value: "promptfoo" }, { label: "Weight", value: "2x in grade calc" }, { label: "Context", value: "ai-feature findings" }] };
    case "bb-dimension": return { lines: [{ label: "File", value: "agents/webgl-tester.ts" }, { label: "Tests", value: "3D rendering, GPU" }, { label: "Context", value: "tech-stack findings" }] };
    case "bb-beacon": return { lines: [{ label: "File", value: "agents/pwa-tester.ts" }, { label: "Tests", value: "SW, offline, install" }, { label: "Context", value: "tech-stack, endpoint" }] };
    case "bb-deps": return { lines: [{ label: "File", value: "agents/dependency-audit.ts" }, { label: "Tools", value: "npm audit, Snyk" }, { label: "Weight", value: "2x in grade calc" }, { label: "Checks", value: "CVEs, supply chain" }] };
    case "bb-chaos": return { lines: [{ label: "Type", value: "Fault injection" }, { label: "Tests", value: "Random error scenarios" }, { label: "Mode", value: "Stress + recovery" }] };

    case "agg-dedup": return { lines: [{ label: "File", value: "agents/aggregator.ts" }, { label: "Method", value: "AI semantic + string" }, { label: "Example", value: "'LCP 3.2s'+'Slow load'=1" }, { label: "Output", value: "Unique bug list" }] };
    case "agg-grade": return { lines: [{ label: "Scale", value: "A (95+) to F (<40)" }, { label: "E2E", value: "3x weight" }, { label: "Security", value: "2x weight" }, { label: "Auth/Creds", value: "2x weight" }] };
    case "agg-review": return { lines: [{ label: "File", value: "qa-reviewer.ts" }, { label: "Tasks", value: "Remove low-conf FPs" }, { label: "Adjust", value: "Severity by context" }, { label: "Output", value: "Executive summary" }] };
    case "agg-report": return { lines: [{ label: "File", value: "reporter/render.ts" }, { label: "Formats", value: "JSON, HTML, MD, Email" }, { label: "Branded", value: "Custom colors + logo" }, { label: "Sections", value: "Grade, agents, bugs" }] };
    case "agg-db": return { lines: [{ label: "Tables", value: "qas_scans, qas_agent_results" }, { label: "Also", value: "qas_scan_snapshots" }, { label: "Storage", value: "qas-screenshots bucket" }, { label: "Mode", value: "Fire-and-forget (async)" }] };

    case "del-api": return { lines: [{ label: "Format", value: "JSON or HTML response" }, { label: "Fields", value: "grade, bugs[], score" }, { label: "Async", value: "scanId for polling" }] };
    case "del-webhook": return { lines: [{ label: "File", value: "webhooks.ts" }, { label: "Events", value: "scan.completed, bug.found" }, { label: "Retry", value: "5s → 30s → 5min" }, { label: "Critical", value: "Instant for crit/high" }] };
    case "del-telegram": return { lines: [{ label: "Bot", value: "@TheOzAssistant_Bot" }, { label: "Content", value: "Grade + top bugs" }, { label: "Actions", value: "Quick links to report" }] };
    case "del-slack": return { lines: [{ label: "File", value: "slack.ts" }, { label: "Format", value: "Thread with summary" }, { label: "Content", value: "Bug list + link" }] };
    case "del-tickets": return { lines: [{ label: "File", value: "tickets.ts" }, { label: "Targets", value: "GitHub Issues / Jira" }, { label: "Auto", value: "Critical+High only" }, { label: "Links", value: "Back to full report" }] };
    case "del-website": return { lines: [{ label: "URL", value: "p1qa.dev" }, { label: "Host", value: "Vercel (Next.js 16)" }, { label: "Data", value: "qas_scan_snapshots" }, { label: "Auth", value: "Supabase Auth" }] };
    default: return { lines: [] };
  }
}

export function P1QAPipelineView() {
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
      const isEdge = node.column === "TRIGGER" || node.column === "DELIVER";
      const w = isOrch ? ORCH_W : isEdge ? 120 : CARD_W;
      const h = isOrch ? ORCH_H : isEdge ? 44 : CARD_H;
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
          <span style={{ width: 8, height: 8, borderRadius: "50%", background: "#22d3ee", opacity: pulseOpacity, boxShadow: `0 0 8px rgba(34,211,238,${pulseOpacity * 0.6})` }} />
          <span style={{ fontSize: 10, fontWeight: 700, color: "#22d3ee", letterSpacing: 1 }}>P1·QA ENGINE</span>
          <span style={{ fontSize: 9, color: "#64748b" }}>
            20 agents · Batch A (9 light) → SharedFindings → Batch B (9 heavy) · AI Brain · Self-Learning
          </span>
        </div>
        <span style={{ fontSize: 9, color: "#4a4a6a" }}>crawl → scan → grade → deliver</span>
      </div>

      {/* Column headers */}
      <div style={{ position: "relative", height: 24, flexShrink: 0, borderBottom: "1px solid #0f1525" }}>
        {COLUMN_POSITIONS.map(({ key, x }) => (
          <span key={key} style={{
            position: "absolute", left: `${x}%`, top: 4,
            fontSize: 7, fontWeight: 700, letterSpacing: 1.2,
            color: COLUMN_COLORS[key], opacity: 0.8,
          }}>{key.replace("_", " ")}</span>
        ))}
      </div>

      {/* Canvas */}
      <div ref={containerRef} style={{ flex: 1, position: "relative", minHeight: 0 }}>
        {/* Dot grid */}
        <svg style={{ position: "absolute", inset: 0, zIndex: 0 }} width="100%" height="100%">
          <defs>
            <pattern id="p1qa-dotgrid" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="0.8" fill="#1e293b" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#p1qa-dotgrid)" />
        </svg>

        {/* SVG connections */}
        <svg style={{ position: "absolute", inset: 0, zIndex: 1, pointerEvents: "none" }} width="100%" height="100%">
          <defs>
            <filter id="p1qa-glow" x="-50%" y="-50%" width="200%" height="200%">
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
                  strokeWidth={isActive ? 2 : 0.6}
                  strokeOpacity={isActive ? 0.6 : 0.12}
                  fill="none"
                  filter={isActive ? "url(#p1qa-glow)" : undefined}
                  style={{ transition: "stroke-opacity 0.3s ease" }}
                />
                {isActive && (
                  <>
                    <circle cx={from.cx} cy={from.cy} r={2.5} fill={color} fillOpacity={0.6} />
                    <circle cx={to.cx} cy={to.cy} r={2.5} fill={color} fillOpacity={0.6} />
                  </>
                )}
              </g>
            );
          })}
        </svg>

        {/* Node cards */}
        {NODES.map((node) => {
          const isOrch = !!node.isOrchestrator;
          const isEdge = node.column === "TRIGGER" || node.column === "DELIVER";
          const st = getNodeStatus(node);
          const stColor = STATUS_COLORS[st] || STATUS_COLORS.active;
          const colColor = COLUMN_COLORS[node.column];
          const isHovered = hoveredNode === node.id;
          const isSelected = selectedNode === node.id;
          const w = isOrch ? ORCH_W : isEdge ? 120 : CARD_W;
          const h = isOrch ? ORCH_H : isEdge ? 44 : CARD_H;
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
                border: `1px solid ${isOrch ? `${colColor}80` : isSelected ? colColor : "#21262d"}`,
                borderRadius: isOrch ? 14 : isEdge ? 7 : 10,
                padding: isOrch ? "10px 12px" : isEdge ? "5px 8px" : "6px 10px",
                display: "flex", flexDirection: "column", gap: 2, cursor: "pointer",
                zIndex: isOrch ? 10 : isSelected ? 9 : 2,
                boxShadow: isOrch ? `0 0 24px ${colColor}30` : isHovered || isSelected ? `0 0 14px ${colColor}33` : "none",
                transition: "box-shadow 0.25s ease, border-color 0.25s ease, transform 0.15s ease",
                transform: isHovered ? "scale(1.04)" : "scale(1)",
                boxSizing: "border-box",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ fontSize: isOrch ? 18 : isEdge ? 12 : 14, lineHeight: 1 }}>{node.icon}</span>
                  <div>
                    <div style={{ fontSize: isOrch ? 11 : isEdge ? 9 : 10, fontWeight: 600, color: "#e2e8f0", lineHeight: 1.3 }}>{node.name}</div>
                    {!isEdge && <div style={{ fontSize: 8, color: "#64748b", lineHeight: 1.2 }}>{node.subtitle}</div>}
                  </div>
                </div>
                {!isEdge && (
                  <div style={{ display: "flex", alignItems: "center", gap: 3, padding: "1px 5px", borderRadius: 5, background: `${stColor}15` }}>
                    <span style={{ width: 4, height: 4, borderRadius: "50%", background: stColor }} />
                    <span style={{ fontSize: 6, fontWeight: 700, color: stColor, letterSpacing: 0.4 }}>{st.toUpperCase()}</span>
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
            left: Math.min((selectedNodeObj.position.x / 100) * containerSize.w + 80, containerSize.w - 250),
            top: Math.max(0, Math.min((selectedNodeObj.position.y / 100) * containerSize.h - 20, containerSize.h - 200)),
            width: 230,
            background: "#0d1117", border: `1px solid ${COLUMN_COLORS[selectedNodeObj.column]}40`,
            borderRadius: 12, padding: "10px 12px", zIndex: 20,
            boxShadow: `0 0 20px ${COLUMN_COLORS[selectedNodeObj.column]}20`,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                <span style={{ fontSize: 14 }}>{selectedNodeObj.icon}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#e2e8f0" }}>{selectedNodeObj.name}</span>
              </div>
              <button onClick={() => setSelectedNode(null)} style={{
                background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 13, padding: 0,
              }}>×</button>
            </div>
            <div style={{ fontSize: 8, color: "#64748b", marginBottom: 6 }}>{selectedNodeObj.subtitle}</div>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 8, fontFamily: "monospace" }}>
              <tbody>
                {detailData.lines.map((line, i) => (
                  <tr key={i} style={{ borderBottom: "1px solid #1a1a2e" }}>
                    <td style={{ padding: "2px 3px", color: "#64748b", fontWeight: 600 }}>{line.label}</td>
                    <td style={{ padding: "2px 3px", color: "#94a3b8", textAlign: "right" }}>{line.value}</td>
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
