import { useState, useEffect, useCallback, useMemo } from "react";

/* ═══════════════════════════════════════════════════════════════
   Job Search Pipeline — Full infrastructure view
   SOURCES → SCAN → EVALUATE → TAILOR → APPLY → CAPTCHA → TRACK → INTERVIEW → CLOSE
   10 columns, 62 nodes, 130+ connections
   Based on: mega_scanner.py, auto_apply.py, blast_greenhouse.py, browser_apply.py
   ═══════════════════════════════════════════════════════════════ */

type Column = "SOURCES" | "SCAN" | "EVALUATE" | "TAILOR" | "APPLY" | "CAPTCHA" | "TRACK" | "INTERVIEW" | "CLOSE";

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
  SCAN: "#a78bfa",
  EVALUATE: "#22d3ee",
  TAILOR: "#ec4899",
  APPLY: "#f97316",
  CAPTCHA: "#ef4444",
  TRACK: "#22c55e",
  INTERVIEW: "#3b82f6",
  CLOSE: "#facc15",
};

const NODES: PipelineNode[] = [
  // ── SOURCES — where jobs come from ──
  { id: "src-indeed", icon: "🔍", name: "Indeed Scanner", subtitle: "scan_remote_qa.py", column: "SOURCES", position: { x: 0, y: 2 } },
  { id: "src-google", icon: "🌐", name: "Google Jobs", subtitle: "jobspy_search.py", column: "SOURCES", position: { x: 0, y: 12 } },
  { id: "src-jooble", icon: "📋", name: "Jooble API", subtitle: "jooble_search.py", column: "SOURCES", position: { x: 0, y: 22 } },
  { id: "src-adzuna", icon: "📊", name: "Adzuna API", subtitle: "adzuna_search.py", column: "SOURCES", position: { x: 0, y: 32 } },
  { id: "src-jsearch", icon: "⚡", name: "JSearch RapidAPI", subtitle: "jsearch_rapidapi.py", column: "SOURCES", position: { x: 0, y: 42 } },
  { id: "src-greenhouse", icon: "🏢", name: "Greenhouse Boards", subtitle: "ats_scanner.py", column: "SOURCES", position: { x: 0, y: 52 } },
  { id: "src-ashby", icon: "🏗️", name: "Ashby Boards", subtitle: "45+ companies", column: "SOURCES", position: { x: 0, y: 62 } },
  { id: "src-lever", icon: "🔧", name: "Lever Boards", subtitle: "ATS scanner", column: "SOURCES", position: { x: 0, y: 72 } },
  { id: "src-linkedin", icon: "💼", name: "LinkedIn", subtitle: "linkedin_easy_apply.py", column: "SOURCES", position: { x: 0, y: 82 } },
  { id: "src-wellfound", icon: "🚀", name: "Wellfound", subtitle: "wellfound_apply.py", column: "SOURCES", position: { x: 0, y: 92 } },

  // ── SCAN — aggregate & filter ──
  { id: "scan-mega", icon: "🧠", name: "Mega Scanner", subtitle: "mega_scanner.py — all sources", column: "SCAN", position: { x: 12, y: 5 }, isOrchestrator: true },
  { id: "scan-smart", icon: "🎯", name: "Smart QA Scan", subtitle: "smart_qa_scan.py", column: "SCAN", position: { x: 14, y: 22 } },
  { id: "scan-radar", icon: "📡", name: "Job Radar", subtitle: "radar.py — monitoring", column: "SCAN", position: { x: 12, y: 38 } },
  { id: "scan-filter", icon: "🔬", name: "Filter Results", subtitle: "filter_results.py", column: "SCAN", position: { x: 14, y: 54 } },
  { id: "scan-dedup", icon: "🔄", name: "Deduplicator", subtitle: "Title + company match", column: "SCAN", position: { x: 12, y: 70 } },
  { id: "scan-db", icon: "🗄️", name: "job_postings", subtitle: "Supabase — 416+ rows", column: "SCAN", position: { x: 14, y: 86 } },

  // ── EVALUATE — score & rank jobs ──
  { id: "eval-archetype", icon: "🏷️", name: "Archetype Detect", subtitle: "QA/SDET vs AI/Automation", column: "EVALUATE", position: { x: 25, y: 2 } },
  { id: "eval-match", icon: "📐", name: "CV Match Score", subtitle: "Resume vs JD alignment", column: "EVALUATE", position: { x: 27, y: 15 } },
  { id: "eval-salary", icon: "💰", name: "Salary Analyzer", subtitle: "$100K-200K range check", column: "EVALUATE", position: { x: 25, y: 28 } },
  { id: "eval-stack", icon: "🔧", name: "Stack Matcher", subtitle: "Playwright, Python, CI/CD", column: "EVALUATE", position: { x: 27, y: 41 } },
  { id: "eval-remote", icon: "🏠", name: "Remote Filter", subtitle: "Remote-first preference", column: "EVALUATE", position: { x: 25, y: 54 } },
  { id: "eval-grade", icon: "🏆", name: "A-F Grading", subtitle: "10 weighted dimensions", column: "EVALUATE", position: { x: 27, y: 67 }, isOrchestrator: true },
  { id: "eval-blacklist", icon: "🚫", name: "Company Blacklist", subtitle: "Anthropic, SpaceX blocked", column: "EVALUATE", position: { x: 25, y: 82 } },

  // ── TAILOR — customize resume per job ──
  { id: "tail-qa", icon: "🧪", name: "QA/SDET Resume", subtitle: "resumes/qa_sdet.md", column: "TAILOR", position: { x: 38, y: 2 } },
  { id: "tail-ai", icon: "🤖", name: "AI Automation CV", subtitle: "resumes/ai_automation.md", column: "TAILOR", position: { x: 40, y: 14 } },
  { id: "tail-dev", icon: "💻", name: "AI Developer CV", subtitle: "resumes/ai_dev.md", column: "TAILOR", position: { x: 38, y: 26 } },
  { id: "tail-workflow", icon: "⚙️", name: "Workflow Builder CV", subtitle: "resumes/ai_workflow_builder.md", column: "TAILOR", position: { x: 40, y: 38 } },
  { id: "tail-hybrid", icon: "🔀", name: "Hybrid CV", subtitle: "resumes/hybrid.md", column: "TAILOR", position: { x: 38, y: 50 } },
  { id: "tail-pdf", icon: "📄", name: "PDF Generator", subtitle: "resume_to_docx_pdf.py", column: "TAILOR", position: { x: 40, y: 62 }, isOrchestrator: true },
  { id: "tail-cheat", icon: "📝", name: "Cheat Sheet Gen", subtitle: "/apply — interview prep", column: "TAILOR", position: { x: 38, y: 76 } },
  { id: "tail-star", icon: "⭐", name: "STAR Story Bank", subtitle: "Behavioral answers DB", column: "TAILOR", position: { x: 40, y: 90 } },

  // ── APPLY — submit applications ──
  { id: "app-greenhouse", icon: "🌿", name: "Greenhouse API", subtitle: "auto_apply.py — direct API", column: "APPLY", position: { x: 52, y: 2 } },
  { id: "app-ashby", icon: "🏗️", name: "Ashby API", subtitle: "auto_apply.py", column: "APPLY", position: { x: 54, y: 14 } },
  { id: "app-lever", icon: "🔧", name: "Lever Browser", subtitle: "hCaptcha required", column: "APPLY", position: { x: 52, y: 28 } },
  { id: "app-browser", icon: "🌐", name: "Browser Apply", subtitle: "browser_apply.py — Playwright", column: "APPLY", position: { x: 54, y: 42 } },
  { id: "app-blast", icon: "💥", name: "Blast Mode", subtitle: "blast_greenhouse.py", column: "APPLY", position: { x: 52, y: 56 }, isOrchestrator: true },
  { id: "app-indeed", icon: "🔍", name: "Indeed Apply", subtitle: "indeed_apply.py", column: "APPLY", position: { x: 54, y: 70 } },
  { id: "app-linkedin", icon: "💼", name: "LinkedIn Easy", subtitle: "linkedin_easy_apply.py", column: "APPLY", position: { x: 52, y: 84 } },

  // ── CAPTCHA — anti-bot handling ──
  { id: "cap-solver", icon: "🧩", name: "CapSolver API", subtitle: "Paid — auto-solve", column: "CAPTCHA", position: { x: 64, y: 8 } },
  { id: "cap-hcaptcha", icon: "🛡️", name: "hCaptcha A11y", subtitle: "Accessibility token", column: "CAPTCHA", position: { x: 66, y: 22 } },
  { id: "cap-gmail", icon: "📧", name: "Gmail IMAP", subtitle: "Security code reader", column: "CAPTCHA", position: { x: 64, y: 38 } },
  { id: "cap-chrome", icon: "🖥️", name: "Chrome Profile", subtitle: "chrome_profile.py — 7 profiles", column: "CAPTCHA", position: { x: 66, y: 54 } },
  { id: "cap-persist", icon: "💾", name: "Persistent Browser", subtitle: "Reuse sessions", column: "CAPTCHA", position: { x: 64, y: 70 } },

  // ── TRACK — application tracking ──
  { id: "trk-supabase", icon: "🗄️", name: "job_applications", subtitle: "Supabase table", column: "TRACK", position: { x: 76, y: 5 } },
  { id: "trk-log", icon: "📋", name: "Apply Log", subtitle: "results/apply_log.json", column: "TRACK", position: { x: 78, y: 18 } },
  { id: "trk-sheets", icon: "📊", name: "Google Sheets", subtitle: "push_to_sheets.py", column: "TRACK", position: { x: 76, y: 33 } },
  { id: "trk-excel", icon: "📑", name: "Excel Export", subtitle: "export_excel.py", column: "TRACK", position: { x: 78, y: 48 } },
  { id: "trk-status", icon: "🎯", name: "Status Board", subtitle: "Applied/Interview/Reject", column: "TRACK", position: { x: 76, y: 63 } },

  // ── INTERVIEW — prep & execute ──
  { id: "int-cheat", icon: "📝", name: "Cheat Sheet", subtitle: "Company-specific prep", column: "INTERVIEW", position: { x: 87, y: 5 } },
  { id: "int-star", icon: "⭐", name: "STAR Stories", subtitle: "5-10 master stories", column: "INTERVIEW", position: { x: 89, y: 18 } },
  { id: "int-research", icon: "🔬", name: "Deep Research", subtitle: "Company intel + culture", column: "INTERVIEW", position: { x: 87, y: 33 } },
  { id: "int-negotiate", icon: "💰", name: "Salary Negotiator", subtitle: "$100K-200K range", column: "INTERVIEW", position: { x: 89, y: 48 } },
  { id: "int-practice", icon: "🎙️", name: "Mock Interview", subtitle: "AI-powered practice", column: "INTERVIEW", position: { x: 87, y: 63 } },

  // ── CLOSE — outcomes ──
  { id: "cls-offer", icon: "🎉", name: "Offers", subtitle: "Negotiation phase", column: "CLOSE", position: { x: 93, y: 78 } },
  { id: "cls-reject", icon: "📩", name: "Rejections", subtitle: "Auto-feedback analysis", column: "CLOSE", position: { x: 93, y: 88 } },
  { id: "cls-pipeline", icon: "📈", name: "Active Pipeline", subtitle: "Interview stages", column: "CLOSE", position: { x: 93, y: 98 } },
];

const CONNECTIONS: [string, string][] = [
  // ── Sources → Scan (all sources feed mega scanner) ──
  ["src-indeed", "scan-mega"], ["src-google", "scan-mega"], ["src-jooble", "scan-mega"],
  ["src-adzuna", "scan-mega"], ["src-jsearch", "scan-mega"],
  ["src-greenhouse", "scan-mega"], ["src-ashby", "scan-mega"], ["src-lever", "scan-mega"],
  ["src-indeed", "scan-smart"], ["src-google", "scan-smart"],
  ["src-linkedin", "scan-radar"], ["src-wellfound", "scan-radar"],
  ["src-greenhouse", "scan-smart"], ["src-ashby", "scan-smart"],

  // ── Scan internal flow ──
  ["scan-mega", "scan-filter"], ["scan-smart", "scan-filter"],
  ["scan-radar", "scan-filter"],
  ["scan-filter", "scan-dedup"],
  ["scan-dedup", "scan-db"],
  ["scan-mega", "scan-dedup"],

  // ── Scan → Evaluate (DB feeds evaluation) ──
  ["scan-db", "eval-archetype"], ["scan-db", "eval-match"], ["scan-db", "eval-salary"],
  ["scan-db", "eval-stack"], ["scan-db", "eval-remote"], ["scan-db", "eval-blacklist"],

  // ── Evaluate internal flow ──
  ["eval-archetype", "eval-grade"], ["eval-match", "eval-grade"],
  ["eval-salary", "eval-grade"], ["eval-stack", "eval-grade"],
  ["eval-remote", "eval-grade"], ["eval-blacklist", "eval-grade"],
  ["eval-archetype", "eval-match"],
  ["eval-stack", "eval-match"],

  // ── Evaluate → Tailor (grade determines resume variant) ──
  ["eval-grade", "tail-qa"], ["eval-grade", "tail-ai"], ["eval-grade", "tail-dev"],
  ["eval-grade", "tail-workflow"], ["eval-grade", "tail-hybrid"],
  ["eval-archetype", "tail-qa"], ["eval-archetype", "tail-ai"],
  ["eval-grade", "tail-cheat"], ["eval-grade", "tail-star"],

  // ── Tailor internal flow ──
  ["tail-qa", "tail-pdf"], ["tail-ai", "tail-pdf"], ["tail-dev", "tail-pdf"],
  ["tail-workflow", "tail-pdf"], ["tail-hybrid", "tail-pdf"],
  ["tail-cheat", "tail-star"],
  ["tail-star", "tail-cheat"],

  // ── Tailor → Apply (PDF feeds application channels) ──
  ["tail-pdf", "app-greenhouse"], ["tail-pdf", "app-ashby"], ["tail-pdf", "app-lever"],
  ["tail-pdf", "app-browser"], ["tail-pdf", "app-blast"],
  ["tail-pdf", "app-indeed"], ["tail-pdf", "app-linkedin"],

  // ── Apply internal flow ──
  ["app-blast", "app-greenhouse"], ["app-blast", "app-browser"],
  ["app-browser", "app-indeed"], ["app-browser", "app-lever"],
  ["app-browser", "app-linkedin"],
  ["app-greenhouse", "app-blast"],

  // ── Apply → Captcha (anti-bot support) ──
  ["app-browser", "cap-solver"], ["app-lever", "cap-hcaptcha"],
  ["app-greenhouse", "cap-gmail"], ["app-blast", "cap-gmail"],
  ["app-indeed", "cap-solver"], ["app-linkedin", "cap-chrome"],
  ["app-browser", "cap-chrome"], ["app-blast", "cap-persist"],
  ["cap-solver", "cap-persist"], ["cap-hcaptcha", "cap-persist"],
  ["cap-chrome", "cap-persist"],
  ["cap-gmail", "app-greenhouse"], ["cap-solver", "app-browser"],

  // ── Apply → Track (log all applications) ──
  ["app-greenhouse", "trk-supabase"], ["app-ashby", "trk-supabase"],
  ["app-lever", "trk-supabase"], ["app-blast", "trk-supabase"],
  ["app-indeed", "trk-supabase"], ["app-linkedin", "trk-supabase"],
  ["app-browser", "trk-log"],
  ["app-blast", "trk-log"],

  // ── Track internal flow ──
  ["trk-supabase", "trk-status"], ["trk-log", "trk-status"],
  ["trk-supabase", "trk-sheets"], ["trk-supabase", "trk-excel"],
  ["trk-log", "trk-sheets"], ["trk-sheets", "trk-status"],
  ["trk-excel", "trk-status"],

  // ── Track → Interview (active pipeline feeds prep) ──
  ["trk-status", "int-cheat"], ["trk-status", "int-star"],
  ["trk-status", "int-research"], ["trk-status", "int-negotiate"],
  ["trk-status", "int-practice"],

  // ── Interview internal flow ──
  ["int-cheat", "int-practice"], ["int-star", "int-practice"],
  ["int-research", "int-negotiate"], ["int-research", "int-cheat"],
  ["int-star", "int-cheat"],

  // ── Interview → Close (outcomes) ──
  ["int-negotiate", "cls-offer"], ["int-practice", "cls-offer"],
  ["trk-status", "cls-reject"], ["trk-status", "cls-pipeline"],
  ["int-negotiate", "cls-pipeline"],
  ["cls-reject", "cls-pipeline"],
  ["cls-offer", "cls-pipeline"],

  // ── Cross-column feedback loops ──
  ["cls-reject", "scan-radar"],
  ["trk-status", "eval-grade"],
  ["scan-db", "trk-supabase"],
  ["tail-cheat", "int-cheat"],
  ["tail-star", "int-star"],
  ["cap-persist", "app-blast"],
  ["eval-blacklist", "scan-filter"],
];

const CARD_W = 130;
const CARD_H = 50;
const ORCH_W = 155;
const ORCH_H = 62;

const STATUS_COLORS: Record<string, string> = {
  running: "#22c55e", active: "#3b82f6", paused: "#f59e0b", planned: "#6b7280", idle: "#475569",
};

function makeBezierPath(fromX: number, fromY: number, toX: number, toY: number): string {
  const midX = (fromX + toX) / 2;
  return `M ${fromX} ${fromY} C ${midX} ${fromY}, ${midX} ${toY}, ${toX} ${toY}`;
}

function getNodeStatus(node: PipelineNode): string {
  const running = new Set(["scan-mega", "eval-grade", "tail-pdf", "app-blast"]);
  const active = new Set([
    "src-indeed", "src-google", "src-jooble", "src-adzuna", "src-jsearch",
    "src-greenhouse", "src-ashby",
    "scan-smart", "scan-radar", "scan-filter", "scan-dedup", "scan-db",
    "eval-archetype", "eval-match", "eval-salary", "eval-stack", "eval-remote", "eval-blacklist",
    "tail-qa", "tail-ai", "tail-dev", "tail-workflow", "tail-hybrid", "tail-cheat", "tail-star",
    "app-greenhouse", "app-ashby", "app-browser", "app-indeed",
    "cap-solver", "cap-gmail", "cap-chrome", "cap-persist",
    "trk-supabase", "trk-log", "trk-sheets", "trk-excel", "trk-status",
    "int-cheat", "int-star", "int-research",
  ]);
  const paused = new Set([
    "src-linkedin", "src-lever", "src-wellfound",
    "app-lever", "app-linkedin",
    "cap-hcaptcha",
  ]);
  const planned = new Set([
    "int-practice", "int-negotiate",
    "cls-offer", "cls-reject", "cls-pipeline",
  ]);

  if (node.isOrchestrator) return "running";
  if (running.has(node.id)) return "running";
  if (active.has(node.id)) return "active";
  if (paused.has(node.id)) return "paused";
  if (planned.has(node.id)) return "planned";
  return "active";
}

function getNodeDetail(nodeId: string): { lines: { label: string; value: string }[] } {
  const details: Record<string, { lines: { label: string; value: string }[] }> = {
    // ── SOURCES ──
    "src-indeed": { lines: [{ label: "Script", value: "scan_remote_qa.py" }, { label: "Results", value: "416+ jobs scraped" }, { label: "Regions", value: "Remote US" }, { label: "Method", value: "jobspy + selenium" }] },
    "src-google": { lines: [{ label: "Script", value: "jobspy_search.py" }, { label: "Engine", value: "python-jobspy lib" }, { label: "Queries", value: "QA Engineer, SDET, AI" }, { label: "Filter", value: "Remote, last 7 days" }] },
    "src-jooble": { lines: [{ label: "Script", value: "jooble_search.py" }, { label: "API", value: "Jooble REST v2" }, { label: "Limit", value: "500 results/query" }, { label: "Key", value: "In tools/.jooble_key" }] },
    "src-adzuna": { lines: [{ label: "Script", value: "adzuna_search.py" }, { label: "API", value: "Adzuna v1 REST" }, { label: "Countries", value: "US, Canada" }, { label: "Results", value: "50/page, 10 pages" }] },
    "src-jsearch": { lines: [{ label: "Script", value: "jsearch_rapidapi.py" }, { label: "API", value: "RapidAPI JSearch" }, { label: "Cost", value: "~$0.006/request" }, { label: "Fields", value: "title, company, url, salary" }] },
    "src-greenhouse": { lines: [{ label: "Script", value: "ats_scanner.py" }, { label: "Companies", value: "73 scanned" }, { label: "URLs", value: "job-boards.greenhouse.io" }, { label: "Success", value: "~70% vs 30% boards.*" }] },
    "src-ashby": { lines: [{ label: "Platform", value: "Ashby ATS" }, { label: "Companies", value: "45+ tracked" }, { label: "Method", value: "API + board scraping" }, { label: "Roles", value: "QA, SDET, Automation" }] },
    "src-lever": { lines: [{ label: "Platform", value: "Lever ATS" }, { label: "API", value: "/v0/postings — 404 dead" }, { label: "Method", value: "Browser + hCaptcha" }, { label: "Status", value: "Paused — token missing" }] },
    "src-linkedin": { lines: [{ label: "Script", value: "linkedin_easy_apply.py" }, { label: "Mode", value: "--chrome-profile only" }, { label: "Headless", value: "BLOCKED by LinkedIn" }, { label: "Status", value: "Paused — detection risk" }] },
    "src-wellfound": { lines: [{ label: "Script", value: "wellfound_apply.py" }, { label: "Mode", value: "--chrome-profile only" }, { label: "Headless", value: "BLOCKED by Wellfound" }, { label: "Status", value: "Paused — needs profile" }] },

    // ── SCAN ──
    "scan-mega": { lines: [{ label: "Script", value: "mega_scanner.py" }, { label: "Combines", value: "5+ sources" }, { label: "Output", value: "Deduplicated job list" }, { label: "Run", value: "python3 mega_scanner.py" }] },
    "scan-smart": { lines: [{ label: "Script", value: "smart_qa_scan.py" }, { label: "Focus", value: "QA/SDET roles only" }, { label: "Keywords", value: "20+ QA-specific terms" }, { label: "Filter", value: "Remote, $100K+" }] },
    "scan-radar": { lines: [{ label: "Script", value: "radar.py" }, { label: "Mode", value: "Continuous monitoring" }, { label: "Interval", value: "Every 6 hours" }, { label: "Alerts", value: "New high-match jobs" }] },
    "scan-filter": { lines: [{ label: "Script", value: "filter_results.py" }, { label: "Criteria", value: "Remote, salary, stack" }, { label: "Remove", value: "Clearance, onsite-only" }, { label: "Output", value: "Ranked candidates" }] },
    "scan-dedup": { lines: [{ label: "Key", value: "Title + company hash" }, { label: "Method", value: "Fuzzy + exact match" }, { label: "Dupes caught", value: "~200+ duplicates" }, { label: "SQL", value: "ON CONFLICT DO NOTHING" }] },
    "scan-db": { lines: [{ label: "Table", value: "job_postings" }, { label: "Rows", value: "416+" }, { label: "Fields", value: "title, company, url, salary" }, { label: "DB", value: "Supabase (PostgreSQL)" }] },

    // ── EVALUATE ──
    "eval-archetype": { lines: [{ label: "Types", value: "QA/SDET, AI/Automation" }, { label: "Method", value: "Keyword classification" }, { label: "Output", value: "Role archetype tag" }, { label: "Feeds", value: "Resume selector" }] },
    "eval-match": { lines: [{ label: "Method", value: "Resume vs JD alignment" }, { label: "Sections", value: "Skills, experience, tools" }, { label: "Score", value: "0-100 match percentage" }, { label: "Weight", value: "Highest in grading" }] },
    "eval-salary": { lines: [{ label: "Range", value: "$100K-200K target" }, { label: "Parse", value: "Extract from JD text" }, { label: "Fallback", value: "Glassdoor/Levels.fyi" }, { label: "Flag", value: "<$100K auto-deprioritized" }] },
    "eval-stack": { lines: [{ label: "Must-have", value: "Python, Playwright" }, { label: "Nice-have", value: "CI/CD, Docker, K8s" }, { label: "AI stack", value: "n8n, CrewAI, MCP, LLM" }, { label: "Score", value: "Weighted keyword match" }] },
    "eval-remote": { lines: [{ label: "Prefer", value: "Remote-first" }, { label: "Accept", value: "Hybrid (good roles)" }, { label: "Reject", value: "Onsite-only" }, { label: "Parse", value: "Location field analysis" }] },
    "eval-grade": { lines: [{ label: "Dimensions", value: "10 weighted factors" }, { label: "Formula", value: "Weighted mean" }, { label: "A", value: "4.5+ (top match)" }, { label: "B/C/D/F", value: "3.5+ / 2.5+ / 1.5+ / <1.5" }] },
    "eval-blacklist": { lines: [{ label: "Blocked", value: "Anthropic, SpaceX" }, { label: "Reason", value: "Always fail / banned" }, { label: "Also skip", value: "Reddit, Verkada, Grafana" }, { label: "Method", value: "Company name match" }] },

    // ── TAILOR ──
    "tail-qa": { lines: [{ label: "File", value: "resumes/qa_sdet.md" }, { label: "Focus", value: "Selenium, Playwright, API" }, { label: "Experience", value: "10+ years QA" }, { label: "Projects", value: "TestiGlow, P1QA" }] },
    "tail-ai": { lines: [{ label: "File", value: "resumes/ai_automation.md" }, { label: "Focus", value: "n8n, CrewAI, MCP, LLM" }, { label: "Experience", value: "100+ workflows" }, { label: "Salary", value: "$150K-200K+" }] },
    "tail-dev": { lines: [{ label: "File", value: "resumes/ai_dev.md" }, { label: "Focus", value: "Full-stack AI development" }, { label: "Stack", value: "Python, TS, Next.js" }, { label: "Projects", value: "ModelAI, PolymarketBot" }] },
    "tail-workflow": { lines: [{ label: "File", value: "resumes/ai_workflow_builder.md" }, { label: "Focus", value: "n8n, Zapier, Make" }, { label: "Workflows", value: "100+ production" }, { label: "Use for", value: "Ops/automation roles" }] },
    "tail-hybrid": { lines: [{ label: "File", value: "resumes/hybrid.md" }, { label: "Focus", value: "QA + AI combined" }, { label: "Best for", value: "Generalist roles" }, { label: "Projects", value: "All portfolio pieces" }] },
    "tail-pdf": { lines: [{ label: "Script", value: "resume_to_docx_pdf.py" }, { label: "Output", value: ".pdf + .docx" }, { label: "Template", value: "ATS-friendly format" }, { label: "File", value: "Caner_Oz_QA_Resume_v2.pdf" }] },
    "tail-cheat": { lines: [{ label: "Command", value: "/apply <url>" }, { label: "Output", value: "Company cheat sheet" }, { label: "Includes", value: "Culture, tech, questions" }, { label: "Feed", value: "Interview prep" }] },
    "tail-star": { lines: [{ label: "Stories", value: "5-10 master narratives" }, { label: "Format", value: "Situation-Task-Action-Result" }, { label: "Topics", value: "Leadership, debugging, CI" }, { label: "Customize", value: "Per company context" }] },

    // ── APPLY ──
    "app-greenhouse": { lines: [{ label: "Script", value: "auto_apply.py" }, { label: "Method", value: "Direct API POST" }, { label: "No browser", value: "Pure HTTP requests" }, { label: "Speed", value: "~2 sec/application" }] },
    "app-ashby": { lines: [{ label: "Script", value: "auto_apply.py" }, { label: "Method", value: "Direct API POST" }, { label: "Auth", value: "No API key needed" }, { label: "Fields", value: "name, email, resume, cover" }] },
    "app-lever": { lines: [{ label: "API", value: "/v0/postings — DEAD (404)" }, { label: "Method", value: "Browser + hCaptcha" }, { label: "Status", value: "Paused — token missing" }, { label: "Blocker", value: ".hc_accessibility_token" }] },
    "app-browser": { lines: [{ label: "Script", value: "browser_apply.py" }, { label: "Engine", value: "Playwright + stealth" }, { label: "CAPTCHA", value: "CapSolver + hCaptcha" }, { label: "Supports", value: "GH, Ashby, Lever, Indeed" }] },
    "app-blast": { lines: [{ label: "Script", value: "blast_greenhouse.py" }, { label: "Record", value: "62 apps in one batch" }, { label: "Best target", value: "Celonis (zero captcha)" }, { label: "Command", value: "while IFS= read -r url..." }] },
    "app-indeed": { lines: [{ label: "Script", value: "indeed_apply.py" }, { label: "Mode", value: "--chrome-profile" }, { label: "Headless", value: "BLOCKED — must use real" }, { label: "Method", value: "Playwright persistent ctx" }] },
    "app-linkedin": { lines: [{ label: "Script", value: "linkedin_easy_apply.py" }, { label: "Feature", value: "Easy Apply automation" }, { label: "Headless", value: "BLOCKED" }, { label: "Status", value: "Paused — detection" }] },

    // ── CAPTCHA ──
    "cap-solver": { lines: [{ label: "Service", value: "CapSolver API" }, { label: "Key", value: "tools/.capsolver_key" }, { label: "Cost", value: "~$3/1000 solves" }, { label: "Types", value: "reCAPTCHA, hCaptcha" }] },
    "cap-hcaptcha": { lines: [{ label: "Method", value: "Accessibility cookie" }, { label: "File", value: "tools/.hc_accessibility_token" }, { label: "Status", value: "MISSING — blocks Lever" }, { label: "Fallback", value: "CapSolver API" }] },
    "cap-gmail": { lines: [{ label: "Method", value: "IMAP auto-read" }, { label: "Password", value: "tools/.gmail_app_password" }, { label: "Use", value: "Greenhouse security codes" }, { label: "Latency", value: "~5 sec read delay" }] },
    "cap-chrome": { lines: [{ label: "Script", value: "chrome_profile.py" }, { label: "Profiles", value: "7 (Default + Profile 1-6)" }, { label: "Method", value: "launch_persistent_context" }, { label: "Rule", value: "Must close Chrome first" }] },
    "cap-persist": { lines: [{ label: "Mode", value: "Reuse browser sessions" }, { label: "Benefit", value: "Skip re-auth" }, { label: "Storage", value: "~/.playwright-profiles/" }, { label: "Cleanup", value: "Weekly rotation" }] },

    // ── TRACK ──
    "trk-supabase": { lines: [{ label: "Table", value: "job_applications" }, { label: "Fields", value: "company, role, url, status" }, { label: "Key", value: "applied_at timestamp" }, { label: "DB", value: "Supabase (PostgreSQL)" }] },
    "trk-log": { lines: [{ label: "File", value: "results/apply_log.json" }, { label: "Format", value: "JSON array of objects" }, { label: "Fields", value: "url, company, status, ts" }, { label: "Master", value: "All applications logged" }] },
    "trk-sheets": { lines: [{ label: "Script", value: "push_to_sheets.py" }, { label: "Sheet", value: "Job Applications tracker" }, { label: "Sync", value: "Supabase → Sheets" }, { label: "Columns", value: "15 fields per row" }] },
    "trk-excel": { lines: [{ label: "Script", value: "export_excel.py" }, { label: "Output", value: ".xlsx with formatting" }, { label: "Tabs", value: "All, By Status, Stats" }, { label: "Charts", value: "Application velocity" }] },
    "trk-status": { lines: [{ label: "States", value: "Applied → Screen → Interview" }, { label: "Terminal", value: "Offer / Rejected / Ghost" }, { label: "KPI", value: "100+ apps/week target" }, { label: "Response", value: "~5-10% callback rate" }] },

    // ── INTERVIEW ──
    "int-cheat": { lines: [{ label: "Content", value: "Company-specific prep" }, { label: "Sections", value: "Culture, tech, red flags" }, { label: "Source", value: "/apply pipeline output" }, { label: "Format", value: "Markdown cheat sheet" }] },
    "int-star": { lines: [{ label: "Stories", value: "5-10 master narratives" }, { label: "Categories", value: "Debug, lead, fail, learn" }, { label: "Format", value: "S-T-A-R structured" }, { label: "Adapt", value: "Customize per company" }] },
    "int-research": { lines: [{ label: "Sources", value: "Glassdoor, LinkedIn, Blind" }, { label: "Intel", value: "Comp, culture, interview Q" }, { label: "Depth", value: "Engineering blog, GitHub" }, { label: "Output", value: "Research brief" }] },
    "int-negotiate": { lines: [{ label: "Range", value: "$100K-200K" }, { label: "Strategy", value: "Always counter first offer" }, { label: "Leverage", value: "Multiple offers" }, { label: "Status", value: "Planned" }] },
    "int-practice": { lines: [{ label: "Method", value: "AI mock interview" }, { label: "Types", value: "Behavioral, technical, sys" }, { label: "Feedback", value: "Real-time scoring" }, { label: "Status", value: "Planned" }] },

    // ── CLOSE ──
    "cls-offer": { lines: [{ label: "Goal", value: "$100K+ within 60 days" }, { label: "Negotiate", value: "Always counter" }, { label: "Compare", value: "TC, equity, benefits" }, { label: "Status", value: "Planned" }] },
    "cls-reject": { lines: [{ label: "Analysis", value: "Auto-parse rejection emails" }, { label: "Feedback", value: "Extract reasons" }, { label: "Loop", value: "Feed back to eval" }, { label: "Rate", value: "~90% rejection expected" }] },
    "cls-pipeline": { lines: [{ label: "Stages", value: "Screen → Tech → Onsite → Offer" }, { label: "Track", value: "Days in each stage" }, { label: "Target", value: "3-5 active interviews" }, { label: "Status", value: "Planned" }] },
  };
  return details[nodeId] || { lines: [] };
}

// ── Component ──
export function JobSearchPipelineView({ data }: { data?: any }) {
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
      const isEdge = node.column === "SOURCES" || node.column === "CLOSE";
      const w = isOrch ? ORCH_W : isEdge ? 130 : CARD_W;
      const h = isOrch ? ORCH_H : isEdge ? 48 : CARD_H;
      map[node.id] = {
        cx: (node.position.x / 100) * containerSize.w + w / 2,
        cy: (node.position.y / 100) * containerSize.h + h / 2,
      };
    }
    return map;
  }, [containerSize]);

  const selectedNodeObj = selectedNode ? NODES.find(n => n.id === selectedNode) : null;
  const detailData = selectedNode ? getNodeDetail(selectedNode) : null;

  return (
    <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
      <div ref={containerRef} style={{ position: "relative", width: "100%", height: "100%", background: "#06060f" }}>
        {/* Dot grid background */}
        <svg style={{ position: "absolute", inset: 0, zIndex: 0, pointerEvents: "none" }} width="100%" height="100%">
          <defs>
            <pattern id="jobsearch-dotgrid" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="0.6" fill="#1a1a2e" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#jobsearch-dotgrid)" />
        </svg>

        {/* Column headers */}
        {(Object.keys(COLUMN_COLORS) as Column[]).map((col) => {
          const firstNode = NODES.find(n => n.column === col);
          if (!firstNode) return null;
          return (
            <div key={col} style={{
              position: "absolute",
              left: `${firstNode.position.x}%`,
              top: -2,
              fontSize: 7,
              fontWeight: 800,
              color: `${COLUMN_COLORS[col]}60`,
              textTransform: "uppercase",
              letterSpacing: 1.5,
              zIndex: 4,
            }}>
              {col}
            </div>
          );
        })}

        {/* SVG connections */}
        <svg style={{ position: "absolute", inset: 0, zIndex: 1, pointerEvents: "none" }} width="100%" height="100%">
          <defs>
            <filter id="jobsearch-glow" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3" result="blur" />
              <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
          </defs>
          {CONNECTIONS.map(([fromId, toId], i) => {
            const from = nodePositions[fromId];
            const to = nodePositions[toId];
            if (!from || !to) return null;
            const toNode = NODES.find(n => n.id === toId);
            const color = toNode ? COLUMN_COLORS[toNode.column] : "#475569";
            const isActive = hoveredNode === fromId || hoveredNode === toId || selectedNode === fromId || selectedNode === toId;
            return (
              <g key={i}>
                <path
                  d={makeBezierPath(from.cx, from.cy, to.cx, to.cy)}
                  stroke={color}
                  strokeWidth={isActive ? 2 : 0.7}
                  strokeOpacity={isActive ? 0.7 : 0.12}
                  fill="none"
                  filter={isActive ? "url(#jobsearch-glow)" : undefined}
                  style={{ transition: "stroke-opacity 0.3s ease" }}
                />
                {isActive && (
                  <>
                    <circle cx={from.cx} cy={from.cy} r={2.5} fill={color} fillOpacity={0.5} />
                    <circle cx={to.cx} cy={to.cy} r={2.5} fill={color} fillOpacity={0.5} />
                  </>
                )}
              </g>
            );
          })}
        </svg>

        {/* Pipeline nodes */}
        {NODES.map((node) => {
          const isOrch = !!node.isOrchestrator;
          const isEdge = node.column === "SOURCES" || node.column === "CLOSE";
          const w = isOrch ? ORCH_W : isEdge ? 130 : CARD_W;
          const h = isOrch ? ORCH_H : isEdge ? 48 : CARD_H;
          const st = getNodeStatus(node);
          const stColor = STATUS_COLORS[st] || STATUS_COLORS.idle;
          const colColor = COLUMN_COLORS[node.column];
          const isHovered = hoveredNode === node.id;
          const isSelected = selectedNode === node.id;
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
                border: `1px solid ${isOrch ? `${colColor}70` : isSelected ? colColor : "#21262d"}`,
                borderRadius: isOrch ? 12 : isEdge ? 8 : 8,
                padding: isOrch ? "8px 10px" : "5px 8px",
                display: "flex", flexDirection: "column", justifyContent: "center",
                cursor: "pointer", zIndex: isOrch ? 10 : isSelected ? 9 : 2,
                boxShadow: isOrch ? `0 0 20px ${colColor}20` : isHovered || isSelected ? `0 0 12px ${colColor}22` : "none",
                transition: "box-shadow 0.25s ease, border-color 0.25s ease, transform 0.15s ease",
                transform: isHovered ? "scale(1.04)" : "scale(1)",
                boxSizing: "border-box",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5 }}>
                  <span style={{ fontSize: isOrch ? 16 : 12, lineHeight: 1 }}>{node.icon}</span>
                  <div style={{ overflow: "hidden" }}>
                    <div style={{ fontSize: isOrch ? 11 : 9, fontWeight: 700, color: "#e2e8f0", lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{node.name}</div>
                    <div style={{ fontSize: 7, color: "#64748b", lineHeight: 1.2, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{node.subtitle}</div>
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 3, flexShrink: 0 }}>
                  <span style={{
                    width: 5, height: 5, borderRadius: "50%", background: stColor,
                    opacity: st === "running" ? pulseOpacity : 1,
                  }} />
                </div>
              </div>
            </div>
          );
        })}

        {/* Detail panel */}
        {selectedNodeObj && detailData && (
          <div style={{
            position: "absolute",
            left: Math.min((selectedNodeObj.position.x / 100) * containerSize.w + 80, containerSize.w - 270),
            top: Math.max(0, Math.min((selectedNodeObj.position.y / 100) * containerSize.h - 20, containerSize.h - 200)),
            width: 250,
            background: "#0d1117", border: `1px solid ${COLUMN_COLORS[selectedNodeObj.column]}40`,
            borderRadius: 12, padding: "12px 14px", zIndex: 20,
            boxShadow: `0 0 20px ${COLUMN_COLORS[selectedNodeObj.column]}20`,
          }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <span style={{ fontSize: 16 }}>{selectedNodeObj.icon}</span>
                <div>
                  <div style={{ fontSize: 12, fontWeight: 700, color: COLUMN_COLORS[selectedNodeObj.column] }}>{selectedNodeObj.name}</div>
                  <div style={{ fontSize: 8, color: "#64748b" }}>{selectedNodeObj.subtitle}</div>
                </div>
              </div>
              <button onClick={() => setSelectedNode(null)} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 14, padding: 0 }}>x</button>
            </div>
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
