import { useState, useEffect, useCallback, useMemo } from "react";

/* ═══════════════════════════════════════════════════════════════
   SMB Outreach Pipeline — Full infrastructure view
   SOURCES → DISCOVER → ENRICH → AUDIT → CONTENT → BUILD → SEND → DELIVER → TRACK
   9 columns, 48 nodes, 95+ connections
   Based on: outreach_send.py, batch_audit_and_send.py, Apify, PageSpeed, Resend
   ═══════════════════════════════════════════════════════════════ */

type Column = "SOURCES" | "DISCOVER" | "ENRICH" | "AUDIT" | "CONTENT" | "BUILD" | "SEND" | "DELIVER" | "TRACK";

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
  DISCOVER: "#a78bfa",
  ENRICH: "#22d3ee",
  AUDIT: "#f59e0b",
  CONTENT: "#ec4899",
  BUILD: "#f97316",
  SEND: "#22c55e",
  DELIVER: "#3b82f6",
  TRACK: "#ef4444",
};

const NODES: PipelineNode[] = [
  // ── SOURCES — where businesses come from ──
  { id: "src-gmaps", icon: "📍", name: "Google Maps", subtitle: "Apify actor — 20/search", column: "SOURCES", position: { x: 1, y: 5 } },
  { id: "src-yelp", icon: "⭐", name: "Yelp Fusion", subtitle: "API planned", column: "SOURCES", position: { x: 1, y: 22 } },
  { id: "src-csv", icon: "📄", name: "CSV Import", subtitle: "Bulk upload script", column: "SOURCES", position: { x: 1, y: 39 } },
  { id: "src-manual", icon: "✏️", name: "Manual / CLI", subtitle: "/outreach discover", column: "SOURCES", position: { x: 1, y: 56 } },
  { id: "src-n8n-disc", icon: "⚙️", name: "n8n Discovery WF", subtitle: "OOyfTPo9 — Scheduled", column: "SOURCES", position: { x: 1, y: 73 } },
  { id: "src-scrape", icon: "🕷️", name: "Firecrawl MCP", subtitle: "Website scraping", column: "SOURCES", position: { x: 1, y: 90 } },

  // ── DISCOVER — filter, validate, deduplicate ──
  { id: "disc-apify", icon: "🤖", name: "Apify Actor", subtitle: "compass/crawler-google-places", column: "DISCOVER", position: { x: 12, y: 3 }, isOrchestrator: true },
  { id: "disc-chain", icon: "🏪", name: "Chain Filter", subtitle: "17 brands blocked", column: "DISCOVER", position: { x: 14, y: 18 } },
  { id: "disc-rating", icon: "⭐", name: "Rating Gate", subtitle: "≥3.0 stars, ≥5 reviews", column: "DISCOVER", position: { x: 12, y: 33 } },
  { id: "disc-url", icon: "🔗", name: "URL Validator", subtitle: "Skip social/directory URLs", column: "DISCOVER", position: { x: 14, y: 48 } },
  { id: "disc-dedup", icon: "🔄", name: "Deduplicator", subtitle: "ON CONFLICT (website)", column: "DISCOVER", position: { x: 12, y: 63 } },
  { id: "disc-geo", icon: "🌍", name: "Geo Parser", subtitle: "street, city, state, zip", column: "DISCOVER", position: { x: 14, y: 78 } },
  { id: "disc-db", icon: "🗄️", name: "smb_businesses", subtitle: "19,268 rows — Supabase", column: "DISCOVER", position: { x: 12, y: 93 } },

  // ── ENRICH — find & validate emails ──
  { id: "enr-contact", icon: "📧", name: "Contact Scraper", subtitle: "/contact, /about pages", column: "ENRICH", position: { x: 24, y: 3 } },
  { id: "enr-mailto", icon: "📨", name: "Mailto Extractor", subtitle: "mailto: links in DOM", column: "ENRICH", position: { x: 26, y: 18 } },
  { id: "enr-meta", icon: "🏷️", name: "Meta Tags", subtitle: "Structured data scan", column: "ENRICH", position: { x: 24, y: 33 } },
  { id: "enr-regex", icon: "🔍", name: "Email Regex", subtitle: "RFC 5322 pattern", column: "ENRICH", position: { x: 26, y: 48 } },
  { id: "enr-domain", icon: "🌐", name: "Domain Matcher", subtitle: "Email ↔ website domain", column: "ENRICH", position: { x: 24, y: 63 }, isOrchestrator: true },
  { id: "enr-generic", icon: "🚫", name: "Generic Filter", subtitle: "gmail/yahoo/outlook skip", column: "ENRICH", position: { x: 26, y: 78 } },
  { id: "enr-clean", icon: "🧹", name: "/outreach clean", subtitle: "Null bad emails, dedup", column: "ENRICH", position: { x: 24, y: 93 } },

  // ── AUDIT — score websites (6 dimensions) ──
  { id: "aud-ps-perf", icon: "⚡", name: "PageSpeed Perf", subtitle: "Lighthouse performance", column: "AUDIT", position: { x: 36, y: 1 } },
  { id: "aud-ps-seo", icon: "📊", name: "PageSpeed SEO", subtitle: "Lighthouse SEO score", column: "AUDIT", position: { x: 38, y: 12 } },
  { id: "aud-ps-a11y", icon: "♿", name: "PageSpeed A11y", subtitle: "Lighthouse accessibility", column: "AUDIT", position: { x: 36, y: 23 } },
  { id: "aud-ps-bp", icon: "✅", name: "PageSpeed BP", subtitle: "Best practices → mobile", column: "AUDIT", position: { x: 38, y: 34 } },
  { id: "aud-lite", icon: "🪶", name: "Lightweight Audit", subtitle: "HTML analysis fallback", column: "AUDIT", position: { x: 36, y: 47 }, isOrchestrator: true },
  { id: "aud-ssl", icon: "🔒", name: "SSL Check", subtitle: "HTTPS probe", column: "AUDIT", position: { x: 38, y: 58 } },
  { id: "aud-headers", icon: "🛡️", name: "Security Headers", subtitle: "HSTS CSP XFO XCTO PP", column: "AUDIT", position: { x: 36, y: 69 } },
  { id: "aud-brand", icon: "🎨", name: "Brand Extractor", subtitle: "theme-color, favicon", column: "AUDIT", position: { x: 38, y: 80 } },
  { id: "aud-grade", icon: "🏆", name: "Grade Calculator", subtitle: "A-F from mean(6 scores)", column: "AUDIT", position: { x: 36, y: 91 } },
  { id: "aud-db", icon: "🗄️", name: "smb_audits", subtitle: "9,892 rows — Supabase", column: "AUDIT", position: { x: 38, y: 99 } },

  // ── CONTENT — generate email content ──
  { id: "cnt-greet", icon: "👋", name: "Greeting Engine", subtitle: "3 templates × city+rating", column: "CONTENT", position: { x: 50, y: 3 } },
  { id: "cnt-industry", icon: "🏭", name: "Industry Insights", subtitle: "18 industries mapped", column: "CONTENT", position: { x: 52, y: 18 } },
  { id: "cnt-local", icon: "📍", name: "Local Insights", subtitle: "10 cities mapped", column: "CONTENT", position: { x: 50, y: 33 } },
  { id: "cnt-recs", icon: "💡", name: "Recommendation AI", subtitle: "Score-based quick wins", column: "CONTENT", position: { x: 52, y: 48 }, isOrchestrator: true },
  { id: "cnt-findings", icon: "🚨", name: "Findings Builder", subtitle: "severity × emoji × color", column: "CONTENT", position: { x: 50, y: 63 } },
  { id: "cnt-comps", icon: "🏁", name: "Competitor Lookup", subtitle: "Same industry, ↑ reviews", column: "CONTENT", position: { x: 52, y: 78 } },
  { id: "cnt-screenshot", icon: "📸", name: "Screenshot Hero", subtitle: "thum.io 560×400 crop", column: "CONTENT", position: { x: 50, y: 93 } },

  // ── BUILD — assemble HTML email ──
  { id: "bld-subject", icon: "✨", name: "Subject Line", subtitle: "🔍 Audit — {domain} score", column: "BUILD", position: { x: 63, y: 5 } },
  { id: "bld-preheader", icon: "👁️", name: "Preheader Text", subtitle: "Hidden preview snippet", column: "BUILD", position: { x: 65, y: 18 } },
  { id: "bld-html", icon: "🎯", name: "v10 HTML Builder", subtitle: "Nested tables for email", column: "BUILD", position: { x: 63, y: 33 }, isOrchestrator: true },
  { id: "bld-scorecard", icon: "📊", name: "Score Card", subtitle: "Circle badge + 6 bars", column: "BUILD", position: { x: 65, y: 48 } },
  { id: "bld-favicon", icon: "🖼️", name: "Favicon Detect", subtitle: "google.com/s2/favicons", column: "BUILD", position: { x: 63, y: 63 } },
  { id: "bld-mailto", icon: "💌", name: "Reply CTA", subtitle: "mailto: with pre-fill", column: "BUILD", position: { x: 65, y: 78 } },
  { id: "bld-unsub", icon: "🔗", name: "Unsubscribe Link", subtitle: "mailto: oz@oz-ai.dev", column: "BUILD", position: { x: 63, y: 93 } },

  // ── SEND — deliver via API ──
  { id: "snd-key1", icon: "🔑", name: "Resend Key 1", subtitle: "re_N26L… — 100/day", column: "SEND", position: { x: 76, y: 5 } },
  { id: "snd-key2", icon: "🔑", name: "Resend Key 2", subtitle: "re_Ec9L… — 100/day", column: "SEND", position: { x: 78, y: 18 } },
  { id: "snd-rotate", icon: "🔄", name: "Key Rotator", subtitle: "Auto-switch on 429/402", column: "SEND", position: { x: 76, y: 33 } },
  { id: "snd-httpx", icon: "📡", name: "httpx Client", subtitle: "Not urllib (CF 1010)", column: "SEND", position: { x: 78, y: 48 }, isOrchestrator: true },
  { id: "snd-rate", icon: "⏱️", name: "Rate Limiter", subtitle: "2s between sends", column: "SEND", position: { x: 76, y: 63 } },
  { id: "snd-retry", icon: "🔁", name: "Error Handler", subtitle: "422/429/402/403 catch", column: "SEND", position: { x: 78, y: 78 } },
  { id: "snd-log", icon: "🗄️", name: "smb_outreach_log", subtitle: "6,894 rows — Supabase", column: "SEND", position: { x: 76, y: 93 } },

  // ── DELIVER — from address & identity ──
  { id: "dlv-from", icon: "👤", name: "oz@oz-ai.dev", subtitle: "Cloudflare DNS verified", column: "DELIVER", position: { x: 88, y: 10 } },
  { id: "dlv-reply", icon: "↩️", name: "Reply-To", subtitle: "oz@oz-ai.dev", column: "DELIVER", position: { x: 88, y: 30 } },
  { id: "dlv-inbox", icon: "📬", name: "Business Inbox", subtitle: "Domain email only", column: "DELIVER", position: { x: 88, y: 50 } },

  // ── TRACK — monitor outcomes ──
  { id: "trk-unsub", icon: "🚫", name: "smb_unsubscribes", subtitle: "51 — 0.74% rate", column: "TRACK", position: { x: 88, y: 68 } },
  { id: "trk-opens", icon: "👁️", name: "Open Tracking", subtitle: "Resend webhooks (plan)", column: "TRACK", position: { x: 88, y: 82 } },
  { id: "trk-convert", icon: "🤝", name: "Conversions", subtitle: "Reply → Call → Client", column: "TRACK", position: { x: 88, y: 96 } },
];

const CONNECTIONS: [string, string][] = [
  // Sources → Discover
  ["src-gmaps", "disc-apify"], ["src-yelp", "disc-apify"], ["src-n8n-disc", "disc-apify"],
  ["src-csv", "disc-dedup"], ["src-manual", "disc-dedup"],
  ["src-scrape", "enr-contact"],
  ["disc-apify", "disc-chain"], ["disc-apify", "disc-rating"],
  ["disc-chain", "disc-url"], ["disc-rating", "disc-url"],
  ["disc-url", "disc-dedup"], ["disc-dedup", "disc-geo"],
  ["disc-geo", "disc-db"],

  // Discover → Enrich (multi-path email discovery)
  ["disc-db", "enr-contact"], ["disc-db", "enr-mailto"], ["disc-db", "enr-meta"],
  ["enr-contact", "enr-regex"], ["enr-mailto", "enr-regex"], ["enr-meta", "enr-regex"],
  ["enr-regex", "enr-domain"],
  ["enr-domain", "enr-generic"], ["enr-generic", "disc-db"],
  ["enr-clean", "disc-db"],

  // Discover → Audit (parallel scoring paths)
  ["disc-db", "aud-ps-perf"], ["disc-db", "aud-ps-seo"],
  ["disc-db", "aud-ps-a11y"], ["disc-db", "aud-ps-bp"],
  ["disc-db", "aud-lite"],
  ["aud-ps-perf", "aud-grade"], ["aud-ps-seo", "aud-grade"],
  ["aud-ps-a11y", "aud-grade"], ["aud-ps-bp", "aud-grade"],
  ["aud-lite", "aud-grade"],
  ["disc-db", "aud-ssl"], ["disc-db", "aud-headers"],
  ["aud-ssl", "aud-grade"], ["aud-headers", "aud-grade"],
  ["disc-db", "aud-brand"],
  ["aud-grade", "aud-db"], ["aud-brand", "aud-db"],

  // Audit → Content (data feeds content generation)
  ["aud-db", "cnt-greet"], ["aud-db", "cnt-industry"], ["aud-db", "cnt-local"],
  ["aud-db", "cnt-recs"], ["aud-db", "cnt-findings"], ["aud-db", "cnt-comps"],
  ["disc-db", "cnt-comps"], ["disc-db", "cnt-screenshot"],
  ["cnt-greet", "cnt-recs"], ["cnt-industry", "cnt-recs"], ["cnt-local", "cnt-recs"],

  // Content → Build (assemble email)
  ["cnt-recs", "bld-html"], ["cnt-findings", "bld-html"], ["cnt-comps", "bld-html"],
  ["cnt-screenshot", "bld-html"], ["cnt-greet", "bld-html"],
  ["bld-subject", "bld-html"], ["bld-preheader", "bld-html"],
  ["bld-html", "bld-scorecard"], ["bld-html", "bld-favicon"],
  ["bld-html", "bld-mailto"], ["bld-html", "bld-unsub"],
  ["aud-brand", "bld-html"],

  // Build → Send (deliver email)
  ["bld-html", "snd-httpx"], ["bld-subject", "snd-httpx"],
  ["snd-key1", "snd-rotate"], ["snd-key2", "snd-rotate"],
  ["snd-rotate", "snd-httpx"],
  ["snd-httpx", "snd-rate"], ["snd-rate", "snd-retry"],
  ["snd-retry", "snd-rotate"],
  ["snd-httpx", "snd-log"],

  // Send → Deliver (email reaches recipient)
  ["snd-httpx", "dlv-from"], ["dlv-from", "dlv-reply"],
  ["dlv-from", "dlv-inbox"],

  // Deliver → Track
  ["dlv-inbox", "trk-unsub"], ["dlv-inbox", "trk-opens"], ["dlv-inbox", "trk-convert"],
  ["snd-log", "trk-unsub"], ["snd-log", "trk-opens"],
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
  const running = new Set(["disc-apify", "enr-domain", "aud-lite", "cnt-recs", "bld-html", "snd-httpx"]);
  const active = new Set([
    "disc-chain", "disc-rating", "disc-url", "disc-dedup", "disc-geo", "disc-db",
    "enr-contact", "enr-mailto", "enr-meta", "enr-regex", "enr-generic", "enr-clean",
    "aud-ssl", "aud-headers", "aud-brand", "aud-grade", "aud-db",
    "cnt-greet", "cnt-industry", "cnt-local", "cnt-findings", "cnt-comps", "cnt-screenshot",
    "bld-subject", "bld-preheader", "bld-scorecard", "bld-favicon", "bld-mailto", "bld-unsub",
    "snd-key1", "snd-rotate", "snd-rate", "snd-retry", "snd-log",
    "dlv-from", "dlv-reply", "dlv-inbox",
    "trk-unsub",
  ]);
  const paused = new Set(["src-gmaps", "src-n8n-disc", "aud-ps-perf", "aud-ps-seo", "aud-ps-a11y", "aud-ps-bp", "snd-key2"]);
  const planned = new Set(["src-yelp", "trk-opens", "trk-convert"]);

  if (node.isOrchestrator) return "running";
  if (running.has(node.id)) return "running";
  if (active.has(node.id)) return "active";
  if (paused.has(node.id)) return "paused";
  if (planned.has(node.id)) return "planned";
  return "active";
}

function getNodeDetail(nodeId: string): { lines: { label: string; value: string }[] } {
  const details: Record<string, { lines: { label: string; value: string }[] }> = {
    "src-gmaps": { lines: [{ label: "Actor", value: "compass/crawler-google-places" }, { label: "Max", value: "20 results/search" }, { label: "Cost", value: "~$5/1000 results" }, { label: "Status", value: "Paused — credits low" }] },
    "src-yelp": { lines: [{ label: "API", value: "Yelp Fusion v3" }, { label: "Status", value: "Planned" }, { label: "Limit", value: "5000 calls/day" }] },
    "src-csv": { lines: [{ label: "Format", value: "name,website,email,industry,city" }, { label: "Method", value: "Python pandas → SQL" }, { label: "Dedup", value: "ON CONFLICT (website)" }] },
    "src-manual": { lines: [{ label: "Command", value: "/outreach discover" }, { label: "Args", value: "<city> <industry>" }, { label: "Example", value: "/outreach discover LA dental" }] },
    "src-n8n-disc": { lines: [{ label: "Workflow", value: "OOyfTPo9oBsrI3cV" }, { label: "Schedule", value: "Disabled — manual mode" }, { label: "Server", value: "46.225.140.242:5678" }] },
    "src-scrape": { lines: [{ label: "MCP", value: "mcp__firecrawl__*" }, { label: "Mode", value: "Contact page extraction" }, { label: "Fallback", value: "When Apify is down" }] },

    "disc-apify": { lines: [{ label: "Script", value: "discover_businesses.py" }, { label: "Platform", value: "Apify cloud" }, { label: "Fields", value: "title, website, phone, score" }, { label: "Filter", value: "Rating ≥3.0, ≥5 reviews" }] },
    "disc-chain": { lines: [{ label: "Blocked", value: "17 national chains" }, { label: "List", value: "McDonald's, Starbucks, CVS…" }, { label: "Method", value: "Name contains check" }] },
    "disc-rating": { lines: [{ label: "Min Stars", value: "3.0" }, { label: "Min Reviews", value: "5" }, { label: "Source", value: "Google Maps totalScore" }] },
    "disc-url": { lines: [{ label: "Skip", value: "facebook, yelp, google" }, { label: "Skip", value: "instagram, yellowpages" }, { label: "Skip", value: "linkedin URLs" }] },
    "disc-dedup": { lines: [{ label: "Key", value: "website (unique constraint)" }, { label: "SQL", value: "ON CONFLICT DO NOTHING" }, { label: "Dupes blocked", value: "~2000 duplicates" }] },
    "disc-geo": { lines: [{ label: "Fields", value: "street, city, state, zip" }, { label: "Source", value: "Google Maps address" }, { label: "Standard", value: "US address format" }] },
    "disc-db": { lines: [{ label: "Table", value: "smb_businesses" }, { label: "Rows", value: "19,268" }, { label: "Key cols", value: "name, website, email, industry" }, { label: "DB", value: "Supabase (PostgreSQL)" }] },

    "enr-contact": { lines: [{ label: "Pages", value: "/contact, /about, /contact-us" }, { label: "Method", value: "HTTP GET + HTML parse" }, { label: "Timeout", value: "10 seconds" }] },
    "enr-mailto": { lines: [{ label: "Pattern", value: 'href="mailto:..."' }, { label: "Depth", value: "Full page HTML" }, { label: "Priority", value: "Highest signal" }] },
    "enr-meta": { lines: [{ label: "Tags", value: "og:email, schema.org" }, { label: "JSON-LD", value: "contactPoint.email" }, { label: "Check", value: "Meta tags + microdata" }] },
    "enr-regex": { lines: [{ label: "Pattern", value: "RFC 5322 email regex" }, { label: "Validate", value: "Format + TLD check" }, { label: "Strip", value: "Whitespace, quotes" }] },
    "enr-domain": { lines: [{ label: "Rule", value: "Email domain ≈ website" }, { label: "OK", value: "info@acmedental.com" }, { label: "Skip", value: "dr@gmail.com" }, { label: "Key gate", value: "Highest quality filter" }] },
    "enr-generic": { lines: [{ label: "Block", value: "gmail, yahoo, outlook" }, { label: "Block", value: "hotmail, aol, icloud" }, { label: "Block", value: "protonmail, mail.com" }, { label: "Result", value: "Domain emails only" }] },
    "enr-clean": { lines: [{ label: "Command", value: "/outreach clean" }, { label: "Ops", value: "Null bad, dedup, purge" }, { label: "Last run", value: "43 cleaned (Apr 9)" }] },

    "aud-ps-perf": { lines: [{ label: "API", value: "PageSpeed v5 (free)" }, { label: "Metric", value: "Performance score" }, { label: "Measures", value: "FCP, LCP, CLS, TBT" }, { label: "Quota", value: "~600/day (429 after)" }] },
    "aud-ps-seo": { lines: [{ label: "API", value: "PageSpeed v5" }, { label: "Metric", value: "SEO score" }, { label: "Checks", value: "Meta, headings, robots" }] },
    "aud-ps-a11y": { lines: [{ label: "API", value: "PageSpeed v5" }, { label: "Metric", value: "Accessibility score" }, { label: "Standard", value: "WCAG 2.1" }] },
    "aud-ps-bp": { lines: [{ label: "API", value: "PageSpeed v5" }, { label: "Metric", value: "Best Practices → mobile" }, { label: "Proxy", value: "Used as mobile score" }] },
    "aud-lite": { lines: [{ label: "Script", value: "batch_audit_and_send.py" }, { label: "Method", value: "HTML content analysis" }, { label: "Signals", value: "page_size, script_count" }, { label: "Rate", value: "Unlimited — no API" }] },
    "aud-ssl": { lines: [{ label: "Check", value: "HTTPS response OK?" }, { label: "Score", value: "80 (https) or 0 (http)" }, { label: "Method", value: "HEAD request" }] },
    "aud-headers": { lines: [{ label: "HSTS", value: "Strict-Transport-Security" }, { label: "CSP", value: "Content-Security-Policy" }, { label: "XFO", value: "X-Frame-Options" }, { label: "Each", value: "+20 to security score" }] },
    "aud-brand": { lines: [{ label: "Primary", value: "meta theme-color" }, { label: "Fallback", value: "msapplication-TileColor" }, { label: "Default", value: "Industry color map" }, { label: "Output", value: "brand_primary hex" }] },
    "aud-grade": { lines: [{ label: "Formula", value: "mean(perf,seo,a11y,mobile,ssl,sec)" }, { label: "A", value: "80-100" }, { label: "B/C", value: "70-79 / 60-69" }, { label: "D/F", value: "40-59 / 0-39" }] },
    "aud-db": { lines: [{ label: "Table", value: "smb_audits" }, { label: "Rows", value: "9,892" }, { label: "Scores", value: "6 dimensions + grade" }, { label: "Findings", value: "JSON array" }] },

    "cnt-greet": { lines: [{ label: "Templates", value: "3 greeting variants" }, { label: "Vars", value: "name, city, rating, reviews" }, { label: "Dedup", value: "Skip city if in name" }] },
    "cnt-industry": { lines: [{ label: "Industries", value: "18 custom insights" }, { label: "Format", value: "Stat + dollar impact" }, { label: "Example", value: "77% patients research online" }] },
    "cnt-local": { lines: [{ label: "Cities", value: "10 local insights" }, { label: "Format", value: "Competitive angle" }, { label: "Example", value: "In LA, plumber sites that…" }] },
    "cnt-recs": { lines: [{ label: "Engine", value: "Score-based selection" }, { label: "perf<60", value: "Speed Up Your Site" }, { label: "sec<60", value: "Strengthen Security" }, { label: "Count", value: "3 per email (max)" }] },
    "cnt-findings": { lines: [{ label: "Source", value: "Audit score breakdown" }, { label: "Fields", value: "title, severity, emoji, color" }, { label: "Levels", value: "critical/high/medium/low" }] },
    "cnt-comps": { lines: [{ label: "Query", value: "Same industry, more reviews" }, { label: "Display", value: "Abbreviated names" }, { label: "Max", value: "5 competitors" }, { label: "Table", value: "Rating, Reviews, Score" }] },
    "cnt-screenshot": { lines: [{ label: "Service", value: "image.thum.io (free)" }, { label: "Size", value: "width=560, crop=400" }, { label: "Style", value: "Brand color border" }, { label: "Badge", value: "Score overlay" }] },

    "bld-subject": { lines: [{ label: "Format", value: "🔍 Website Audit — {domain}" }, { label: "Score", value: "scored {N}/100 ✨" }, { label: "Length", value: "~50 chars" }] },
    "bld-preheader": { lines: [{ label: "Content", value: "{N} issues found on site" }, { label: "Padding", value: "&zwnj; entities for length" }, { label: "Hidden", value: "display:none in HTML" }] },
    "bld-html": { lines: [{ label: "Template", value: "v10 nested-table email" }, { label: "Compat", value: "Gmail, Outlook, Apple" }, { label: "Sections", value: "8 (hero→CTA→footer)" }, { label: "Size", value: "~25KB HTML" }] },
    "bld-scorecard": { lines: [{ label: "Badge", value: "80px circle + grade" }, { label: "Bars", value: "6 horizontal score bars" }, { label: "Colors", value: "≥80 green, ≥50 amber, red" }, { label: "Method", value: "Nested tables (not CSS)" }] },
    "bld-favicon": { lines: [{ label: "API", value: "google.com/s2/favicons" }, { label: "Size", value: "64×64 → 20×20 display" }, { label: "Detect", value: "HEAD request check" }] },
    "bld-mailto": { lines: [{ label: "Subject", value: "Re: Website Audit — {domain}" }, { label: "Body", value: "Pre-filled interest form" }, { label: "Options", value: "5 numbered choices" }] },
    "bld-unsub": { lines: [{ label: "Method", value: "mailto: unsubscribe" }, { label: "Table", value: "smb_unsubscribes" }, { label: "Subject", value: "Unsubscribe — {domain}" }] },

    "snd-key1": { lines: [{ label: "Key", value: "re_N26LGmX5_Krr…" }, { label: "Limit", value: "100/day" }, { label: "Domain", value: "oz-ai.dev (verified)" }, { label: "Status", value: "Active — primary" }] },
    "snd-key2": { lines: [{ label: "Key", value: "re_Ec9LmNPi_6NW…" }, { label: "Limit", value: "100/day" }, { label: "Domain", value: "oz-ai.dev" }, { label: "Status", value: "Enabled — backup" }] },
    "snd-rotate": { lines: [{ label: "Logic", value: "Switch key on 429/402" }, { label: "Capacity", value: "200/day total" }, { label: "Index", value: "Round-robin" }] },
    "snd-httpx": { lines: [{ label: "Library", value: "httpx (Python)" }, { label: "Why", value: "urllib blocked by CF 1010" }, { label: "Timeout", value: "30 seconds" }, { label: "Sent total", value: "6,894 emails" }] },
    "snd-rate": { lines: [{ label: "Delay", value: "2 seconds between" }, { label: "Batch", value: "~100/run" }, { label: "Daily max", value: "~200 (2 keys)" }] },
    "snd-retry": { lines: [{ label: "422", value: "Bad email → skip" }, { label: "429", value: "Rate limit → rotate key" }, { label: "402", value: "Quota → rotate key" }, { label: "403", value: "Blocked → abort" }] },
    "snd-log": { lines: [{ label: "Table", value: "smb_outreach_log" }, { label: "Rows", value: "6,894" }, { label: "Fields", value: "email_to, subject, resend_id" }, { label: "Status", value: "sent / failed / bounced" }] },

    "dlv-from": { lines: [{ label: "Address", value: "Oz | AI Dev <oz@oz-ai.dev>" }, { label: "DNS", value: "Cloudflare verified" }, { label: "SPF", value: "Configured" }, { label: "DKIM", value: "Resend-signed" }] },
    "dlv-reply": { lines: [{ label: "Address", value: "oz@oz-ai.dev" }, { label: "Routes to", value: "ccaneraoz@gmail.com" }, { label: "Provider", value: "Cloudflare Email Routing" }] },
    "dlv-inbox": { lines: [{ label: "Target", value: "Domain emails only" }, { label: "No", value: "gmail/yahoo/outlook" }, { label: "Match", value: "Email domain ≈ website" }] },

    "trk-unsub": { lines: [{ label: "Table", value: "smb_unsubscribes" }, { label: "Count", value: "51 total" }, { label: "Rate", value: "0.74% (51/6,894)" }, { label: "Method", value: "mailto: link in footer" }] },
    "trk-opens": { lines: [{ label: "Method", value: "Resend webhooks" }, { label: "Event", value: "email.opened" }, { label: "Status", value: "Planned — not wired" }] },
    "trk-convert": { lines: [{ label: "Flow", value: "Reply → Call → Client" }, { label: "Status", value: "Manual tracking" }, { label: "Goal", value: "2-3 clients/month" }] },
  };
  return details[nodeId] || { lines: [] };
}

// ── Component ──
export function OutreachPipelineView({ data }: { data?: any }) {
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
      const isEdge = node.column === "SOURCES" || node.column === "TRACK" || node.column === "DELIVER";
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
            <pattern id="outreach-dotgrid" x="0" y="0" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="1" cy="1" r="0.6" fill="#1a1a2e" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#outreach-dotgrid)" />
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
            <filter id="outreach-glow" x="-50%" y="-50%" width="200%" height="200%">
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
                  filter={isActive ? "url(#outreach-glow)" : undefined}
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
          const isEdge = node.column === "SOURCES" || node.column === "TRACK" || node.column === "DELIVER";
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
              <button onClick={() => setSelectedNode(null)} style={{ background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 14, padding: 0 }}>×</button>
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
