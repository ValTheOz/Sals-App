/**
 * SAL'S DETAILED SHINE — Manager Command Center
 *
 * LIVE DATA from localhost:5050/api/dashboard (Flask + Supabase PostgreSQL)
 * Tables: sas_tickets, sas_members, sas_staff, sas_shifts, sas_services
 */
import { useState } from "react";
import type { ProjectDashboardConfig, TabConfig } from "../types";
import { StatusBadge } from "../StatusBadge";
import { BORDER } from "../styles";
import { shellExec } from "../../../shell";

const ACCENT = "#3fc4ff";        // SAS futuristic blue (Helsinki cyan)
const ACCENT_DEEP = "#22a3e6";
const TEXT = "#cfe6ff";
const MUTED = "#7a90b0";
const GREEN = "#3fff8a";
const RED = "#ff5c5c";
const API = "http://localhost:5050";
const CLUB_FEE_PCT = 0.15;
const HOURLY_RATE = 18;

// ── Mock data for today when DB is empty ──
const MOCK_TICKETS = [
  { ticket_ref: "SAS-0412-001", status: "done", customer_name: "John Reeves", service_name: "Executive Detail", vehicle_type: "Sedan", vehicle_info: "BMW 5 Series", license_plate: "7ABC123", service_price: 175, tips: 25, staff_name: "Mike D.", queued_at: new Date().toISOString(), started_at: new Date().toISOString(), completed_at: new Date().toISOString(), member_name: "John Reeves", member_ref: "SAS-001" },
  { ticket_ref: "SAS-0412-002", status: "done", customer_name: "Sarah Chen", service_name: "Deluxe Wash", vehicle_type: "SUV", vehicle_info: "Range Rover", license_plate: "8XYZ789", service_price: 95, tips: 15, staff_name: "Luis R.", queued_at: new Date().toISOString(), started_at: new Date().toISOString(), completed_at: new Date().toISOString(), member_name: null, member_ref: null },
  { ticket_ref: "SAS-0412-003", status: "in_progress", customer_name: "David Park", service_name: "Interior Detail Only", vehicle_type: "Sedan", vehicle_info: "Tesla Model 3", license_plate: "TSLA001", service_price: 65, tips: 0, staff_name: "Carlos M.", queued_at: new Date().toISOString(), started_at: new Date().toISOString(), completed_at: null, member_name: "David Park", member_ref: "SAS-015" },
  { ticket_ref: "SAS-0412-004", status: "queued", customer_name: "Walk-in", service_name: "Super Wash", vehicle_type: "SUV", vehicle_info: "Mercedes GLE", license_plate: "BENZ456", service_price: 46, tips: 0, staff_name: null, queued_at: new Date().toISOString(), started_at: null, completed_at: null, member_name: null, member_ref: null },
  { ticket_ref: "SAS-0412-005", status: "queued", customer_name: "Lisa Morrison", service_name: "Exterior Wash Only", vehicle_type: "Sedan", vehicle_info: "Audi A4", license_plate: "AUDI999", service_price: 20, tips: 0, staff_name: null, queued_at: new Date().toISOString(), started_at: null, completed_at: null, member_name: "Lisa Morrison", member_ref: "SAS-022" },
];

function useMockFallback(data: any): any {
  if (!data || Object.keys(data).length === 0) return null;
  const q = data.queue;
  const hasTickets = q?.tickets?.length > 0;
  if (hasTickets) return data;

  // Inject mock data
  const mockDone = MOCK_TICKETS.filter(t => t.status === "done");
  const mockGross = mockDone.reduce((s, t) => s + t.service_price, 0);
  const mockTips = mockDone.reduce((s, t) => s + t.tips, 0);

  return {
    ...data,
    queue: {
      ...q,
      total_today: MOCK_TICKETS.length,
      queued: MOCK_TICKETS.filter(t => t.status === "queued").length,
      in_progress: MOCK_TICKETS.filter(t => t.status === "in_progress").length,
      completed: mockDone.length,
      cancelled: 0,
      avg_wait_minutes: 8.5,
      tickets: MOCK_TICKETS,
    },
    stats: {
      ...data.stats,
      today_revenue: mockGross,
      today_total: MOCK_TICKETS.length,
      today_queued: 2,
      today_completed: mockDone.length,
      today_tips: mockTips,
      today_avg_ticket: mockGross / mockDone.length,
    },
    revenue: {
      ...data.revenue,
      today: mockGross,
    },
    _mock: true,
  };
}

// ── Helpers ──

function money(n: number): string {
  return "$" + (n || 0).toLocaleString("en-US", { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

function HeroStat({ label, value, sub, color, large }: { label: string; value: string | number; sub?: string; color: string; large?: boolean }) {
  return (
    <div style={{ padding: large ? "16px 20px" : "12px 16px", background: "#0c0c1a", borderRadius: 8, border: `1px solid ${color}20`, flex: 1, minWidth: large ? 140 : 100 }}>
      <div style={{ fontSize: 9, color: "#555", fontFamily: "monospace", textTransform: "uppercase", letterSpacing: 1, marginBottom: 4 }}>{label}</div>
      <div style={{ fontSize: large ? 28 : 20, fontWeight: 800, color, fontFamily: "monospace", lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 8, color: "#444", fontFamily: "monospace", marginTop: 4 }}>{sub}</div>}
    </div>
  );
}

function StatusDot({ status }: { status: string }) {
  const colors: Record<string, string> = { queued: "#f59e0b", in_progress: "#3b82f6", done: "#22c55e", cancelled: "#ef4444" };
  return <div style={{ width: 8, height: 8, borderRadius: "50%", background: colors[status] || "#555", flexShrink: 0 }} />;
}

function RoleChip({ role }: { role: string }) {
  const colors: Record<string, string> = { manager: "#a78bfa", detailer: "#3b82f6", front_desk: "#22d3ee" };
  return (
    <span style={{
      padding: "2px 8px", borderRadius: 4, fontSize: 8, fontFamily: "monospace",
      fontWeight: 700, textTransform: "uppercase",
      background: `${colors[role] || "#555"}15`, color: colors[role] || "#888",
      border: `1px solid ${colors[role] || "#555"}30`,
    }}>{role.replace("_", " ")}</span>
  );
}

function TierBadge({ tier }: { tier: string }) {
  const colors: Record<string, string> = { vip: "#a78bfa", premium: "#f59e0b", standard: "#94a3b8" };
  return (
    <span style={{
      padding: "2px 8px", borderRadius: 4, fontSize: 8, fontFamily: "monospace",
      fontWeight: 700, textTransform: "uppercase",
      background: `${colors[tier] || "#555"}15`, color: colors[tier] || "#888",
      border: `1px solid ${colors[tier] || "#555"}30`,
    }}>{tier}</span>
  );
}

function BarChart({ items, maxVal }: { items: { label: string; value: number; sub?: string; color: string }[]; maxVal?: number }) {
  const max = maxVal || Math.max(...items.map(i => i.value), 1);
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
      {items.map((item, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 9, color: item.color, fontFamily: "monospace", fontWeight: 700, minWidth: 120, textAlign: "right" }}>{item.label}</span>
          <div style={{ flex: 1, height: 18, background: "#0c0c1a", borderRadius: 4, overflow: "hidden", border: `1px solid ${item.color}15` }}>
            <div style={{
              width: `${Math.max((item.value / max) * 100, 0)}%`, height: "100%",
              background: `linear-gradient(90deg, ${item.color}40, ${item.color}80)`,
              borderRadius: 4, display: "flex", alignItems: "center", paddingLeft: 6, minWidth: item.value > 0 ? 2 : 0,
            }}>
              {item.value > 0 && <span style={{ fontSize: 9, color: "#fff", fontFamily: "monospace", fontWeight: 700 }}>{money(item.value)}</span>}
            </div>
          </div>
          {item.sub && <span style={{ fontSize: 8, color: "#444", fontFamily: "monospace", minWidth: 30 }}>{item.sub}</span>}
        </div>
      ))}
    </div>
  );
}

function SectionHeader({ title, color, right }: { title: string; color: string; right?: string }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 6 }}>
      <span style={{ fontSize: 10, fontWeight: 700, color, textTransform: "uppercase", letterSpacing: 1 }}>{title}</span>
      {right && <span style={{ fontSize: 8, color: "#444", fontFamily: "monospace" }}>{right}</span>}
    </div>
  );
}

// ── Overview Tab (matches ticketing app screenshot layout) ──
function OverviewTabContent({ data: rawData, helpers }: { data: any; helpers: any }) {
  const data = useMockFallback(rawData);
  if (!data) return <div style={{ padding: 20, color: "#444", fontSize: 11 }}>Connecting to SAS app (localhost:5050)...</div>;

  const s = data.stats || {};
  const q = data.queue || {};
  const labor = data.labor || {};
  const mt = data.member_tiers || {};
  const daily = data.daily || [];
  const staffPerf = data.staff_perf || [];
  const byService = data.revenue?.by_service || [];

  // P&L calculations
  const gross = s.today_revenue || 0;
  const tips = s.today_tips || 0;
  const clubFee = gross * CLUB_FEE_PCT;
  const laborHrs = labor.total_hours || 0;
  const laborCost = laborHrs * HOURLY_RATE;
  const monthGross = s.month_revenue || 0;
  const monthClubFee = monthGross * CLUB_FEE_PCT;
  const monthLaborCost = laborHrs * HOURLY_RATE;
  const monthNet = monthGross - monthClubFee - monthLaborCost;

  const colors = ["#22c55e", "#3b82f6", "#a78bfa", "#f59e0b", "#22d3ee", "#ec4899"];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      {data._mock && (
        <div style={{ padding: "6px 12px", background: "#f59e0b10", border: "1px solid #f59e0b30", borderRadius: 6, fontSize: 9, color: "#f59e0b", fontFamily: "monospace" }}>
          Showing mock data — no real tickets today
        </div>
      )}

      {/* Hero Stats Row */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <HeroStat label="Today Revenue" value={money(s.today_revenue)} sub={`${s.today_completed || 0} completed`} color="#22c55e" large />
        <HeroStat label="In Queue" value={q.queued || 0} sub="waiting" color="#f59e0b" />
        <HeroStat label="Active" value={q.in_progress || 0} sub="in progress" color="#3b82f6" />
        <HeroStat label="Done" value={s.today_completed || 0} color="#22c55e" />
        <HeroStat label="Avg Ticket" value={money(s.today_avg_ticket)} color="#a78bfa" />
        <HeroStat label="Tips" value={money(tips)} color="#22d3ee" />
      </div>

      {/* Financial Strip */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <HeroStat label="This Week" value={money(s.week_revenue)} sub={`${s.week_tickets || 0} tickets`} color="#3b82f6" />
        <HeroStat label="This Month" value={money(s.month_revenue)} sub={`${s.month_tickets || 0} tickets`} color="#a78bfa" />
        <HeroStat label="All Time" value={money(s.all_revenue)} sub={`${s.all_tickets || 0} tickets`} color="#ec4899" />
        <HeroStat label="Members" value={mt.total || 0} sub={`${mt.new_this_month || 0} new`} color="#22d3ee" />
        <HeroStat label="Staff On" value={labor.staff_count || 0} sub={`${laborHrs.toFixed(0)}h this month`} color="#94a3b8" />
      </div>

      {/* Two-column layout: P&L + Staff Performance */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        {/* P&L Card */}
        <div style={{ flex: 1, minWidth: 260, padding: "14px 16px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #22c55e20` }}>
          <SectionHeader title="P&L — This Month" color="#22c55e" right={`${s.month_tickets || 0} tickets`} />
          <div style={{ display: "flex", flexDirection: "column", gap: 5, marginTop: 8 }}>
            {[
              { label: "Gross Revenue", value: money(monthGross), color: "#22c55e" },
              { label: "Tips Collected", value: money(s.month_tips || 0), color: "#3b82f6" },
              { label: `Club Fee (15%)`, value: `-${money(monthClubFee)}`, color: "#ef4444" },
              { label: `Labor (${laborHrs.toFixed(0)}h x $${HOURLY_RATE})`, value: `-${money(monthLaborCost)}`, color: "#f59e0b" },
            ].map(row => (
              <div key={row.label} style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                padding: "5px 10px", background: "#08081a", borderRadius: 4, border: `1px solid ${BORDER}`,
              }}>
                <span style={{ fontSize: 9, color: "#888", fontFamily: "monospace" }}>{row.label}</span>
                <span style={{ fontSize: 12, fontWeight: 800, color: row.color, fontFamily: "monospace" }}>{row.value}</span>
              </div>
            ))}
            <div style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              padding: "8px 10px", background: monthNet >= 0 ? "#22c55e08" : "#ef444408", borderRadius: 4,
              border: `1px solid ${monthNet >= 0 ? "#22c55e" : "#ef4444"}30`,
            }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: "#e0e0ff", fontFamily: "monospace" }}>Net Profit</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: monthNet >= 0 ? "#22c55e" : "#ef4444", fontFamily: "monospace" }}>{money(monthNet)}</span>
            </div>
          </div>
        </div>

        {/* Staff Performance */}
        <div style={{ flex: 1.5, minWidth: 340, padding: "14px 16px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #3b82f620` }}>
          <SectionHeader title="Staff Hours — Month" color="#3b82f6" right={`${staffPerf.length} staff`} />
          <div style={{ marginTop: 8 }}>
            {/* Header */}
            <div style={{ display: "flex", padding: "4px 8px", borderBottom: `1px solid ${BORDER}`, marginBottom: 4 }}>
              {["Name", "Role", "Hours/Mo", "Hours/Wk", "Labor Cost"].map(h => (
                <span key={h} style={{ flex: h === "Name" ? 2 : 1, fontSize: 8, color: "#555", fontFamily: "monospace", textTransform: "uppercase", fontWeight: 700 }}>{h}</span>
              ))}
            </div>
            {(data.staff_hours || []).map((sh: any) => (
              <div key={sh.id} style={{
                display: "flex", padding: "6px 8px", borderRadius: 4, cursor: "pointer",
                background: "transparent", transition: "background 0.1s",
              }}
              onMouseEnter={e => (e.currentTarget.style.background = "#ffffff06")}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
              onClick={() => helpers.setTab("staff")}
              >
                <span style={{ flex: 2, fontSize: 10, color: "#e0e0ff", fontFamily: "monospace", fontWeight: 600 }}>{sh.full_name}</span>
                <span style={{ flex: 1 }}><RoleChip role={sh.role} /></span>
                <span style={{ flex: 1, fontSize: 10, color: "#f59e0b", fontFamily: "monospace", fontWeight: 700 }}>{(sh.hours_this_month || 0).toFixed(1)}h</span>
                <span style={{ flex: 1, fontSize: 10, color: "#3b82f6", fontFamily: "monospace", fontWeight: 700 }}>{(sh.hours_this_week || 0).toFixed(1)}h</span>
                <span style={{ flex: 1, fontSize: 10, color: "#ef4444", fontFamily: "monospace", fontWeight: 700 }}>{money((sh.hours_this_month || 0) * (sh.hourly_rate || HOURLY_RATE))}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Two-column: Revenue by Service + Last 14 Days */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        {/* Revenue by Service */}
        <div style={{ flex: 1, minWidth: 280, padding: "14px 16px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #a78bfa20` }}>
          <SectionHeader title="Revenue by Service — Month" color="#a78bfa" />
          <div style={{ marginTop: 8 }}>
            <BarChart
              items={byService.map((s: any, i: number) => ({
                label: s.name,
                value: s.total,
                sub: `${s.count}x`,
                color: colors[i % colors.length],
              }))}
            />
            {byService.length === 0 && <span style={{ fontSize: 9, color: "#444", fontFamily: "monospace" }}>No service data yet</span>}
          </div>
        </div>

        {/* Last 14 Days */}
        <div style={{ flex: 1, minWidth: 280, padding: "14px 16px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #22d3ee20` }}>
          <SectionHeader title="Last 14 Days" color="#22d3ee" />
          <div style={{ marginTop: 8 }}>
            {daily.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                {daily.map((d: any) => {
                  const dayStr = new Date(d.day).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
                  const maxRev = Math.max(...daily.map((x: any) => x.revenue), 1);
                  return (
                    <div key={d.day} style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <span style={{ fontSize: 9, color: "#888", fontFamily: "monospace", minWidth: 90, textAlign: "right" }}>{dayStr}</span>
                      <div style={{ flex: 1, height: 16, background: "#08081a", borderRadius: 3, overflow: "hidden" }}>
                        <div style={{
                          width: `${(d.revenue / maxRev) * 100}%`, height: "100%",
                          background: `linear-gradient(90deg, #22d3ee40, #22d3ee80)`, borderRadius: 3,
                          display: "flex", alignItems: "center", paddingLeft: 4, minWidth: d.revenue > 0 ? 2 : 0,
                        }}>
                          {d.revenue > 0 && <span style={{ fontSize: 8, color: "#fff", fontFamily: "monospace", fontWeight: 700 }}>{money(d.revenue)}</span>}
                        </div>
                      </div>
                      <span style={{ fontSize: 8, color: "#555", fontFamily: "monospace", minWidth: 25 }}>{d.tickets}t</span>
                    </div>
                  );
                })}
              </div>
            ) : (
              <span style={{ fontSize: 9, color: "#444", fontFamily: "monospace" }}>No daily data yet</span>
            )}
          </div>
        </div>
      </div>

      {/* Member Tiers Strip */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {[
          { tier: "VIP", count: mt.vip || 0, color: "#a78bfa", perks: "All perks + exclusive" },
          { tier: "Premium", count: mt.premium || 0, color: "#f59e0b", perks: "Priority + free wash/mo" },
          { tier: "Standard", count: mt.standard || 0, color: "#94a3b8", perks: "Priority queue, 10% off" },
        ].map(t => (
          <div key={t.tier} style={{
            flex: 1, minWidth: 120, padding: "10px 14px", background: "#0c0c1a", borderRadius: 8,
            border: `1px solid ${t.color}25`, cursor: "pointer",
          }} onClick={() => helpers.setTab("members")}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <span style={{ fontSize: 10, fontWeight: 700, color: t.color, fontFamily: "monospace" }}>{t.tier}</span>
              <span style={{ fontSize: 16, fontWeight: 800, color: t.color, fontFamily: "monospace" }}>{t.count}</span>
            </div>
            <div style={{ fontSize: 8, color: "#444", fontFamily: "monospace", marginTop: 2 }}>{t.perks}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

// ── Live Queue Tab with date filtering ──
function QueueTabContent({ data: rawData }: { data: any }) {
  const [filter, setFilter] = useState<"today" | "week" | "month" | "all">("today");
  const data = useMockFallback(rawData);
  if (!data) return <div style={{ padding: 20, color: "#444", fontSize: 11 }}>Connecting to SAS app...</div>;

  const q = data.queue || {};
  const s = data.stats || {};

  // Stats based on filter
  const filterStats: Record<string, { revenue: number; tickets: number; label: string }> = {
    today: { revenue: s.today_revenue || 0, tickets: s.today_total || 0, label: "Today" },
    week: { revenue: s.week_revenue || 0, tickets: s.week_tickets || 0, label: "This Week" },
    month: { revenue: s.month_revenue || 0, tickets: s.month_tickets || 0, label: "This Month" },
    all: { revenue: s.all_revenue || 0, tickets: s.all_tickets || 0, label: "All Time" },
  };
  const fs = filterStats[filter];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      {/* Filter buttons */}
      <div style={{ display: "flex", gap: 4 }}>
        {(["today", "week", "month", "all"] as const).map(v => (
          <button key={v} onClick={() => setFilter(v)} style={{
            padding: "4px 12px", borderRadius: 4, fontSize: 9, fontFamily: "monospace", fontWeight: 700,
            background: filter === v ? `${ACCENT}20` : "transparent",
            color: filter === v ? ACCENT : "#555",
            border: `1px solid ${filter === v ? `${ACCENT}40` : BORDER}`, cursor: "pointer",
          }}>{v === "today" ? "Today" : v === "week" ? "Week" : v === "month" ? "Month" : "All"}</button>
        ))}
      </div>

      {/* Stats row */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <HeroStat label={`${fs.label} Revenue`} value={money(fs.revenue)} sub={`${fs.tickets} tickets`} color="#22c55e" />
        <HeroStat label="Queued" value={q.queued || 0} sub="waiting" color="#f59e0b" />
        <HeroStat label="In Progress" value={q.in_progress || 0} color="#3b82f6" />
        <HeroStat label="Done" value={q.completed || 0} color="#22c55e" />
        <HeroStat label="Avg Wait" value={`${(q.avg_wait_minutes || 0).toFixed(0)}m`} color="#22d3ee" />
      </div>

      {data._mock && (
        <div style={{ padding: "4px 10px", background: "#f59e0b10", border: "1px solid #f59e0b30", borderRadius: 4, fontSize: 8, color: "#f59e0b", fontFamily: "monospace" }}>
          Mock data — no real tickets today
        </div>
      )}

      {/* Ticket list */}
      {(!q.tickets || q.tickets.length === 0) ? (
        <div style={{ padding: 20, textAlign: "center", color: "#333", fontSize: 11, fontFamily: "monospace" }}>No tickets</div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {q.tickets.map((t: any) => (
            <div key={t.ticket_ref} style={{
              padding: "10px 14px", background: "#0c0c1a", borderRadius: 8,
              border: `1px solid ${t.status === "in_progress" ? "#3b82f640" : t.status === "done" ? "#22c55e20" : BORDER}`,
              display: "flex", alignItems: "center", gap: 12,
            }}>
              <StatusDot status={t.status} />
              <span style={{ fontSize: 11, fontWeight: 700, color: ACCENT, fontFamily: "monospace", minWidth: 55 }}>{t.ticket_ref}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ fontSize: 10, color: "#e0e0ff", fontFamily: "monospace", fontWeight: 600 }}>
                  {t.customer_name || "Walk-in"} — {t.service_name}
                </div>
                <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace" }}>
                  {t.vehicle_type} {t.vehicle_info} {t.license_plate && `\u00b7 ${t.license_plate}`}
                  {t.member_ref && <span style={{ color: "#a78bfa" }}> \u00b7 {t.member_ref}</span>}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#22c55e", fontFamily: "monospace" }}>{money(t.service_price)}</div>
                {(t.tips || 0) > 0 && <div style={{ fontSize: 8, color: "#3b82f6", fontFamily: "monospace" }}>+{money(t.tips)} tip</div>}
              </div>
              {t.staff_name && <span style={{ fontSize: 8, color: "#888", fontFamily: "monospace", minWidth: 50 }}>{t.staff_name}</span>}
              <StatusBadge status={t.status} colorMap={{ queued: "#f59e0b", in_progress: "#3b82f6", done: "#22c55e", cancelled: "#ef4444" }} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── Revenue & P&L Tab (no separate API call — uses pre-fetched data, no lag) ──
function RevenueTabContent({ data: rawData }: { data: any }) {
  const [period, setPeriod] = useState<"month" | "all">("all");
  const fin = rawData?.financials;
  if (!fin) return <div style={{ padding: 20, color: MUTED, fontSize: 11 }}>Loading real financials from Square…</div>;

  const p = period === "all" ? fin.all : fin.month;
  const gross = p.gross || 0, clubCut = p.club_cut || 0, netRev = p.net_rev || 0, labor = p.labor || 0;
  const expenses = period === "all" ? (fin.all.expenses || 0) : 0;
  const payroll = period === "all" ? (fin.all.payroll || 0) : 0;
  const opex = period === "all" ? (fin.all.opex || 0) : 0;
  const netProfit = period === "all" ? (fin.all.net_profit || 0) : (p.net_profit_after_labor || 0);
  const series = fin.series || [];
  const expRows = fin.expenses || [];
  const maxNet = Math.max(...series.map((m: any) => m.net_rev), 1);

  const waterfall = [
    { label: "Gross tickets", value: money(gross), color: TEXT, big: true },
    { label: "Club cut 15%", value: "−" + money(clubCut), color: MUTED },
    { label: "Net revenue", value: money(netRev), color: ACCENT, big: true },
    { label: "Labor", value: "−" + money(labor), color: TEXT },
    ...(period === "all" ? [{ label: "Expenses + payroll", value: "−" + money(expenses), color: TEXT }] : []),
    { label: "Net profit", value: money(netProfit), color: netProfit >= 0 ? GREEN : RED, big: true },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 14, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      {/* Hero KPIs */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <HeroStat label="Net Profit" value={money(netProfit)} sub={`${(netRev ? netProfit / netRev * 100 : 0).toFixed(1)}% margin`} color={netProfit >= 0 ? GREEN : RED} large />
        <HeroStat label="Net Revenue" value={money(netRev)} sub="after 15% club cut" color={ACCENT} />
        <HeroStat label="Labor (contractors)" value={money(labor)} sub={`${(p.hrs || 0).toFixed(0)} hrs · ${(gross ? labor / gross * 100 : 0).toFixed(0)}% of gross`} color={TEXT} />
        <HeroStat label={period === "all" ? "Expenses + Payroll" : "Tickets"} value={period === "all" ? money(expenses) : p.orders} sub={period === "all" ? `payroll ${money(payroll)}` : "this month"} color={TEXT} />
      </div>

      {/* Period toggle */}
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 10, fontWeight: 700, color: ACCENT, textTransform: "uppercase", letterSpacing: 1 }}>P&amp;L Statement</span>
        {(["all", "month"] as const).map(v => (
          <button key={v} onClick={() => setPeriod(v)} style={{
            padding: "3px 12px", borderRadius: 6, fontSize: 9, fontFamily: "monospace", fontWeight: 700,
            background: period === v ? `${ACCENT}22` : "transparent", color: period === v ? ACCENT : MUTED,
            border: `1px solid ${period === v ? `${ACCENT}55` : "transparent"}`, cursor: "pointer", textTransform: "uppercase",
          }}>{v === "all" ? "All-time" : "This month"}</button>
        ))}
        <span style={{ fontSize: 8, color: MUTED, fontFamily: "monospace", marginLeft: "auto" }}>{p.orders} tickets · live from Square API</span>
      </div>

      {/* Waterfall */}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {waterfall.map(w => (
          <div key={w.label} style={{
            flex: 1, minWidth: 110, padding: "10px 12px", borderRadius: 10,
            background: "rgba(13,19,36,0.6)", border: `1px solid ${w.big ? ACCENT + "33" : BORDER}`,
            boxShadow: w.big ? `0 0 18px ${ACCENT}11` : "none",
          }}>
            <div style={{ fontSize: w.big ? 18 : 14, fontWeight: 800, color: w.color, fontFamily: "monospace" }}>{w.value}</div>
            <div style={{ fontSize: 8, color: MUTED, textTransform: "uppercase", letterSpacing: 0.5, marginTop: 2 }}>{w.label}</div>
          </div>
        ))}
      </div>

      {/* Monthly trend */}
      <SectionHeader title="Monthly — net revenue (bars) vs labor" color={ACCENT} right={`${series.length} months`} />
      <div style={{ display: "flex", alignItems: "flex-end", gap: 3, height: 120, padding: "0 2px" }}>
        {series.map((m: any) => (
          <div key={m.month} title={`${m.month}  net ${money(m.net_rev)}  labor ${money(m.labor)}  profit ${money(m.gp)}`}
            style={{ flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end", alignItems: "center", gap: 1, cursor: "default" }}>
            <div style={{ width: "100%", display: "flex", flexDirection: "column", justifyContent: "flex-end", height: "100%", position: "relative" }}>
              <div style={{ width: "100%", height: `${m.net_rev / maxNet * 100}%`, background: `linear-gradient(180deg, ${ACCENT}, ${ACCENT_DEEP})`, borderRadius: "2px 2px 0 0", minHeight: 2 }} />
              <div style={{ width: "100%", height: `${m.labor / maxNet * 100}%`, background: "#ffb73f66", position: "absolute", bottom: 0, borderRadius: "2px 2px 0 0" }} />
            </div>
            <span style={{ fontSize: 6, color: MUTED, transform: "rotate(-60deg)", transformOrigin: "center", whiteSpace: "nowrap", height: 18 }}>{m.month.slice(2)}</span>
          </div>
        ))}
      </div>

      {/* Expense breakdown */}
      {period === "all" && (
        <>
          <SectionHeader title="Expenses + payroll breakdown (all-time)" color="#a78bfa" right={money(expenses)} />
          <BarChart items={expRows.slice(0, 12).map((e: any, i: number) => ({
            label: e.subcategory ? `${e.category} · ${e.subcategory}` : e.category,
            value: e.amount, sub: "", color: i === 0 ? "#a78bfa" : ACCENT,
          }))} />
        </>
      )}
    </div>
  );
}

// ── Staff & Hours Tab (focus on hours, busy hours analysis) ──
function StaffTabContent({ data: rawData }: { data: any }) {
  const [selected, setSelected] = useState<number | null>(null);
  const data = useMockFallback(rawData);
  if (!data) return <div style={{ padding: 20, color: "#444", fontSize: 11 }}>Loading...</div>;

  const staff = data.staff || [];
  const staffHours = data.staff_hours || [];
  const busyHours = data.busy_hours || [];
  const byDow = data.by_dow || [];
  const labor = data.labor || {};

  const DOW_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const maxHourTickets = Math.max(...busyHours.map((h: any) => h.tickets), 1);
  const maxDowTickets = Math.max(...byDow.map((d: any) => d.tickets), 1);

  // Find peak hours
  const sorted = [...busyHours].sort((a: any, b: any) => b.tickets - a.tickets);
  const peakHours = sorted.slice(0, 3);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      {/* Labor summary */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <HeroStat label="Staff Active" value={staffHours.length} color="#3b82f6" />
        <HeroStat label="Hours This Month" value={`${(labor.total_hours || 0).toFixed(0)}h`} color="#f59e0b" />
        <HeroStat label="Labor Cost (Month)" value={money((labor.total_hours || 0) * HOURLY_RATE)} color="#ef4444" />
        <HeroStat label="Peak Hour" value={peakHours[0] ? `${peakHours[0].hour}:00` : "N/A"} sub={peakHours[0] ? `${peakHours[0].tickets} tickets avg` : ""} color="#22c55e" />
      </div>

      {/* Staff hours cards */}
      <SectionHeader title="Staff Hours" color="#3b82f6" right={`${staffHours.length} active`} />
      {staffHours.map((s: any) => {
        const isSelected = selected === s.id;
        const onShift = staff.find((st: any) => st.id === s.id)?.clock_in;
        const laborCost = (s.hours_this_month || 0) * (s.hourly_rate || HOURLY_RATE);
        return (
          <div key={s.id}>
            <div style={{
              padding: "12px 16px", background: isSelected ? "#0c0c2a" : "#0c0c1a", borderRadius: 8,
              border: `1px solid ${isSelected ? "#3b82f640" : onShift ? "#22c55e30" : BORDER}`,
              display: "flex", alignItems: "center", gap: 14, cursor: "pointer",
            }} onClick={() => setSelected(isSelected ? null : s.id)}>
              <div style={{
                width: 40, height: 40, borderRadius: 10,
                background: `linear-gradient(135deg, ${s.role === "manager" ? "#a78bfa" : "#3b82f6"}30, transparent)`,
                border: `1px solid ${s.role === "manager" ? "#a78bfa" : "#3b82f6"}40`,
                display: "flex", alignItems: "center", justifyContent: "center",
                fontSize: 16, fontWeight: 800, color: s.role === "manager" ? "#a78bfa" : "#3b82f6", fontFamily: "monospace",
              }}>{s.full_name[0]}</div>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#e0e0ff", fontFamily: "monospace" }}>{s.full_name}</span>
                  <RoleChip role={s.role} />
                </div>
                <div style={{ fontSize: 9, color: "#555", fontFamily: "monospace", marginTop: 2 }}>
                  {(s.hours_this_week || 0).toFixed(1)}h this week \u00b7 {(s.hours_this_month || 0).toFixed(1)}h this month \u00b7 {s.shifts_this_week || 0} shifts
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#f59e0b", fontFamily: "monospace" }}>{(s.hours_this_month || 0).toFixed(1)}h</div>
                <div style={{ fontSize: 8, color: "#ef4444", fontFamily: "monospace" }}>{money(laborCost)} cost</div>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: onShift ? "#22c55e" : "#555" }} />
                <span style={{ fontSize: 9, fontWeight: 700, fontFamily: "monospace", textTransform: "uppercase", color: onShift ? "#22c55e" : "#555" }}>
                  {onShift ? "On" : "Off"}
                </span>
              </div>
            </div>
            {isSelected && (
              <div style={{
                padding: "12px 16px", marginTop: 4, background: "#08081a", borderRadius: 8,
                border: `1px solid #3b82f620`, display: "flex", gap: 12, flexWrap: "wrap",
              }}>
                <HeroStat label="This Week" value={`${(s.hours_this_week || 0).toFixed(1)}h`} color="#3b82f6" />
                <HeroStat label="This Month" value={`${(s.hours_this_month || 0).toFixed(1)}h`} color="#f59e0b" />
                <HeroStat label="Shifts/Week" value={s.shifts_this_week || 0} color="#22d3ee" />
                <HeroStat label="Rate" value={`$${s.hourly_rate || HOURLY_RATE}/hr`} color="#94a3b8" />
                <HeroStat label="Cost/Month" value={money(laborCost)} color="#ef4444" />
              </div>
            )}
          </div>
        );
      })}

      {/* Busy Hours Heatmap */}
      <SectionHeader title="Busy Hours (Last 30 Days)" color="#22c55e" right="ticket volume by hour" />
      <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
        {busyHours.map((h: any) => {
          const pct = (h.tickets / maxHourTickets) * 100;
          const isPeak = peakHours.some((p: any) => p.hour === h.hour);
          return (
            <div key={h.hour} style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={{ fontSize: 9, color: isPeak ? "#22c55e" : "#888", fontFamily: "monospace", minWidth: 40, textAlign: "right", fontWeight: isPeak ? 700 : 400 }}>
                {h.hour}:00
              </span>
              <div style={{ flex: 1, height: 16, background: "#08081a", borderRadius: 3, overflow: "hidden" }}>
                <div style={{
                  width: `${pct}%`, height: "100%",
                  background: isPeak
                    ? "linear-gradient(90deg, #22c55e60, #22c55ea0)"
                    : pct > 60 ? "linear-gradient(90deg, #f59e0b40, #f59e0b70)" : "linear-gradient(90deg, #3b82f630, #3b82f660)",
                  borderRadius: 3, display: "flex", alignItems: "center", paddingLeft: 4,
                }}>
                  <span style={{ fontSize: 8, color: "#fff", fontFamily: "monospace", fontWeight: 700 }}>{h.tickets}</span>
                </div>
              </div>
              <span style={{ fontSize: 8, color: "#444", fontFamily: "monospace", minWidth: 50 }}>{money(h.revenue)}</span>
            </div>
          );
        })}
      </div>

      {/* Day of Week Analysis */}
      <SectionHeader title="Volume by Day of Week" color="#a78bfa" right="scheduling insight" />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
        {byDow.map((d: any) => {
          const pct = (d.tickets / maxDowTickets) * 100;
          const isBusy = pct > 70;
          return (
            <div key={d.dow} style={{
              flex: 1, minWidth: 60, padding: "10px 8px", background: "#0c0c1a", borderRadius: 8,
              border: `1px solid ${isBusy ? "#22c55e30" : BORDER}`, textAlign: "center",
            }}>
              <div style={{ fontSize: 10, fontWeight: 700, color: isBusy ? "#22c55e" : "#888", fontFamily: "monospace" }}>{DOW_NAMES[d.dow]}</div>
              <div style={{ fontSize: 16, fontWeight: 800, color: isBusy ? "#22c55e" : "#e0e0ff", fontFamily: "monospace", margin: "4px 0" }}>{d.tickets}</div>
              <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace" }}>{money(d.revenue)}</div>
              <div style={{ fontSize: 7, color: "#444", fontFamily: "monospace" }}>avg {money(d.avg_ticket)}</div>
            </div>
          );
        })}
      </div>

      <div style={{
        padding: "10px 14px", background: "#22c55e08", borderRadius: 8, border: "1px solid #22c55e20",
        fontSize: 9, color: "#888", fontFamily: "monospace",
      }}>
        <span style={{ color: "#22c55e", fontWeight: 700 }}>Scheduling Insight: </span>
        Peak hours: {peakHours.map((p: any) => `${p.hour}:00 (${p.tickets} tickets)`).join(", ")}
        {byDow.length > 0 && ` \u00b7 Busiest day: ${DOW_NAMES[sorted.length > 0 ? [...byDow].sort((a: any, b: any) => b.tickets - a.tickets)[0].dow : 0]}`}
        . Staff 3 during peak, 2 at open/close.
      </div>
    </div>
  );
}

// ── Members Tab with drill-down ──
function MembersTabContent({ data: rawData }: { data: any }) {
  const [loadedMembers, setLoadedMembers] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [selectedRef, setSelectedRef] = useState<string | null>(null);
  const [memberDetail, setMemberDetail] = useState<any>(null);
  const data = useMockFallback(rawData);
  if (!data) return <div style={{ padding: 20, color: "#444", fontSize: 11 }}>Loading...</div>;

  const mt = data.member_tiers || {};

  const loadMembers = async () => {
    if (loadedMembers) return;
    setLoading(true);
    try {
      const out = await shellExec(`curl -s ${API}/api/members 2>/dev/null`);
      if (out) setLoadedMembers(JSON.parse(out));
    } catch { /* ignore */ }
    setLoading(false);
  };

  const loadMemberDetail = async (ref: string) => {
    if (selectedRef === ref) { setSelectedRef(null); setMemberDetail(null); return; }
    setSelectedRef(ref);
    try {
      const out = await shellExec(`curl -s "${API}/api/dashboard/member/${ref}" 2>/dev/null`);
      if (out) setMemberDetail(JSON.parse(out));
    } catch { setMemberDetail(null); }
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      {/* Member tier stats */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <HeroStat label="Total Active" value={mt.total || 0} color="#a78bfa" />
        <HeroStat label="VIP" value={mt.vip || 0} color="#a78bfa" />
        <HeroStat label="Premium" value={mt.premium || 0} color="#f59e0b" />
        <HeroStat label="Standard" value={mt.standard || 0} color="#94a3b8" />
        <HeroStat label="New This Month" value={mt.new_this_month || 0} color="#22c55e" />
      </div>

      {/* Load members button */}
      {!loadedMembers && (
        <button onClick={loadMembers} style={{
          padding: "8px 16px", background: `#a78bfa15`, border: "1px solid #a78bfa30",
          borderRadius: 6, color: "#a78bfa", cursor: "pointer", fontSize: 10, fontFamily: "monospace", fontWeight: 700,
        }}>{loading ? "Loading..." : "Load Member Directory"}</button>
      )}

      {/* Member list */}
      {loadedMembers && loadedMembers.map((m: any) => (
        <div key={m.member_ref}>
          <div style={{
            padding: "10px 14px", background: selectedRef === m.member_ref ? "#0c0c2a" : "#0c0c1a", borderRadius: 8,
            border: `1px solid ${selectedRef === m.member_ref ? "#a78bfa40" : BORDER}`,
            display: "flex", alignItems: "center", gap: 12, cursor: "pointer",
          }} onClick={() => loadMemberDetail(m.member_ref)}>
            <div style={{
              width: 36, height: 36, borderRadius: 8, background: "#a78bfa15", border: "1px solid #a78bfa30",
              display: "flex", alignItems: "center", justifyContent: "center",
              fontSize: 14, fontWeight: 800, color: "#a78bfa", fontFamily: "monospace",
            }}>{(m.full_name || "?")[0]}</div>
            <div style={{ flex: 1 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#e0e0ff", fontFamily: "monospace" }}>{m.full_name}</span>
                <span style={{ fontSize: 9, color: "#f59e0b", fontFamily: "monospace" }}>{m.member_ref}</span>
                {m.membership_tier && <TierBadge tier={m.membership_tier} />}
              </div>
              <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace", marginTop: 2 }}>
                {[m.vehicle_color, m.vehicle_year, m.vehicle_make, m.vehicle_model].filter(Boolean).join(" ") || ""} {m.license_plate && `\u00b7 ${m.license_plate}`}
                {m.phone && ` \u00b7 ${m.phone}`}
              </div>
            </div>
            {!m.is_active && <span style={{ fontSize: 8, color: "#ef4444", fontFamily: "monospace", fontWeight: 700 }}>INACTIVE</span>}
          </div>

          {/* Member detail */}
          {selectedRef === m.member_ref && memberDetail && (
            <div style={{
              padding: "12px 16px", marginTop: 4, background: "#08081a", borderRadius: 8,
              border: "1px solid #a78bfa20",
            }}>
              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 8 }}>
                <HeroStat label="Total Visits" value={memberDetail.total_visits || 0} color="#22c55e" />
                <HeroStat label="Total Spent" value={money(memberDetail.total_spent || 0)} color="#a78bfa" />
                <HeroStat label="Avg Ticket" value={money(memberDetail.avg_ticket || 0)} color="#3b82f6" />
              </div>
              {memberDetail.recent_tickets?.length > 0 && (
                <>
                  <SectionHeader title="Recent Visits" color="#22d3ee" />
                  <div style={{ display: "flex", flexDirection: "column", gap: 3, marginTop: 6 }}>
                    {memberDetail.recent_tickets.slice(0, 5).map((t: any) => (
                      <div key={t.ticket_ref} style={{
                        display: "flex", alignItems: "center", gap: 8, padding: "4px 8px",
                        background: "#0c0c1a", borderRadius: 4, border: `1px solid ${BORDER}`,
                      }}>
                        <StatusDot status={t.status} />
                        <span style={{ fontSize: 9, color: ACCENT, fontFamily: "monospace" }}>{t.ticket_ref}</span>
                        <span style={{ fontSize: 9, color: "#888", fontFamily: "monospace", flex: 1 }}>{t.service_name}</span>
                        <span style={{ fontSize: 9, color: "#22c55e", fontFamily: "monospace", fontWeight: 700 }}>{money(t.service_price)}</span>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

// ── Service Menu Tab ──
const SERVICES = [
  { name: "Vacuum Only", category: "quick", sedan: 15, suv: 20, duration: 15, mobile: false },
  { name: "Exterior Wash Only", category: "wash", sedan: 20, suv: 30, duration: 30, mobile: false },
  { name: "Super Wash", category: "wash", sedan: 36, suv: 46, duration: 45, mobile: true },
  { name: "Interior Detail Only", category: "interior", sedan: 65, suv: 80, duration: 60, mobile: true },
  { name: "Deluxe Wash", category: "detail", sedan: 75, suv: 95, duration: 75, mobile: true },
  { name: "Executive Detail", category: "detail", sedan: 175, suv: 195, duration: 120, mobile: true },
];

const servicesTab: TabConfig = {
  key: "services",
  label: "Service Menu",
  color: "#ec4899",
  render: () => (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      <SectionHeader title={`Service Menu \u2014 ${SERVICES.length} Services`} color="#ec4899" />
      {SERVICES.map(s => {
        const catColors: Record<string, string> = { quick: "#94a3b8", wash: "#3b82f6", interior: "#22d3ee", detail: "#a78bfa" };
        const color = catColors[s.category] || "#888";
        return (
          <div key={s.name} style={{
            padding: "12px 16px", background: "#0c0c1a", borderRadius: 8,
            border: `1px solid ${color}25`, display: "flex", alignItems: "center", gap: 14,
          }}>
            <div style={{
              width: 42, height: 42, borderRadius: 8, background: `${color}15`,
              border: `1px solid ${color}40`, display: "flex", alignItems: "center", justifyContent: "center",
            }}>
              <span style={{ fontSize: 14, fontWeight: 800, color, fontFamily: "monospace" }}>${s.sedan}</span>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color, fontFamily: "monospace" }}>{s.name}</div>
              <div style={{ fontSize: 9, color: "#555", fontFamily: "monospace", marginTop: 2 }}>
                {s.duration}min \u00b7 {s.category} \u00b7 {s.mobile ? "Mobile OK" : "In-store only"}
              </div>
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace" }}>SEDAN</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#22c55e", fontFamily: "monospace" }}>${s.sedan}</div>
              </div>
              <div style={{ textAlign: "center" }}>
                <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace" }}>SUV</div>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#f59e0b", fontFamily: "monospace" }}>${s.suv}</div>
              </div>
            </div>
          </div>
        );
      })}
      <div style={{
        padding: "12px 16px", background: `${ACCENT}08`, borderRadius: 8,
        border: `1px solid ${ACCENT}20`, fontSize: 9, color: "#888", fontFamily: "monospace", marginTop: 8,
      }}>
        <span style={{ color: ACCENT, fontWeight: 700 }}>Business Model: </span>
        Brentwood Country Club \u00b7 15% club fee \u00b7 Staff at $18/hr \u00b7 Tips tracked per ticket
      </div>
    </div>
  ),
};

// ── Schedule Tab — weekly calendar, color-coded shifts, overlap detection ──
function ScheduleTabContent({ data: rawData }: { data: any }) {
  const data = useMockFallback(rawData);
  if (!data) return <div style={{ padding: 20, color: "#444", fontSize: 11 }}>Loading...</div>;

  const shiftsWeek = data.shifts_week || [];
  const staffHours = data.staff_hours || [];
  const busyHours = data.busy_hours || [];

  // Staff colors
  const STAFF_COLORS = ["#3b82f6", "#22c55e", "#a78bfa", "#f59e0b", "#ec4899", "#22d3ee", "#ef4444", "#94a3b8"];
  const staffNames: string[] = Array.from(new Set<string>(staffHours.map((s: any) => s.full_name)));
  const colorMap: Record<string, string> = {};
  staffNames.forEach((name, i) => { colorMap[name] = STAFF_COLORS[i % STAFF_COLORS.length]; });

  // Build week days
  const today = new Date();
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - today.getDay()); // Sunday
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });
  const DOW_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Hours display range: 7am - 7pm
  const HOURS = Array.from({ length: 13 }, (_, i) => i + 7);

  // Group shifts by date
  const shiftsByDate: Record<string, any[]> = {};
  shiftsWeek.forEach((sh: any) => {
    const dateKey = sh.shift_date?.split?.("T")?.[0] || sh.shift_date;
    if (!shiftsByDate[dateKey]) shiftsByDate[dateKey] = [];
    shiftsByDate[dateKey].push(sh);
  });

  // Find peak hours for recommendation
  const peakHoursSorted = [...busyHours].sort((a: any, b: any) => b.tickets - a.tickets);
  const peakRange = peakHoursSorted.length > 0 ? `${peakHoursSorted[0].hour}:00-${(peakHoursSorted[0].hour + 2)}:00` : "N/A";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      {/* Legend */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
        <span style={{ fontSize: 9, color: "#555", fontFamily: "monospace" }}>STAFF:</span>
        {staffNames.map((name) => (
          <span key={name} style={{
            padding: "2px 8px", borderRadius: 4, fontSize: 8, fontFamily: "monospace", fontWeight: 700,
            background: `${colorMap[name]}20`, color: colorMap[name], border: `1px solid ${colorMap[name]}40`,
          }}>{name}</span>
        ))}
      </div>

      {/* Weekly calendar grid */}
      <div style={{ display: "flex", flexDirection: "column", gap: 2, background: "#0c0c1a", borderRadius: 8, border: `1px solid ${BORDER}`, padding: 12 }}>
        {/* Header row */}
        <div style={{ display: "flex", gap: 2, marginBottom: 4 }}>
          <div style={{ width: 50 }} />
          {weekDays.map((d, i) => {
            const isToday = d.toDateString() === today.toDateString();
            return (
              <div key={i} style={{
                flex: 1, textAlign: "center", padding: "4px 2px",
                background: isToday ? "#f59e0b15" : "transparent", borderRadius: 4,
                border: isToday ? "1px solid #f59e0b30" : "1px solid transparent",
              }}>
                <div style={{ fontSize: 9, color: isToday ? "#f59e0b" : "#888", fontFamily: "monospace", fontWeight: 700 }}>{DOW_NAMES[i]}</div>
                <div style={{ fontSize: 8, color: isToday ? "#f59e0b" : "#555", fontFamily: "monospace" }}>{d.getMonth() + 1}/{d.getDate()}</div>
              </div>
            );
          })}
        </div>

        {/* Hour rows */}
        {HOURS.map(hour => {
          // Find peak level for this hour
          const bh = busyHours.find((h: any) => h.hour === hour);
          const isPeak = bh && peakHoursSorted.indexOf(bh) < 3;
          return (
            <div key={hour} style={{ display: "flex", gap: 2, minHeight: 28 }}>
              <div style={{
                width: 50, display: "flex", alignItems: "center", justifyContent: "flex-end", paddingRight: 8,
                fontSize: 8, color: isPeak ? "#22c55e" : "#555", fontFamily: "monospace", fontWeight: isPeak ? 700 : 400,
              }}>
                {hour > 12 ? `${hour - 12}pm` : hour === 12 ? "12pm" : `${hour}am`}
                {isPeak && " \u2605"}
              </div>
              {weekDays.map((d, di) => {
                const dateStr = d.toISOString().split("T")[0];
                const dayShifts = shiftsByDate[dateStr] || [];
                // Find shifts active at this hour
                const activeShifts = dayShifts.filter((sh: any) => {
                  const cin = new Date(sh.clock_in);
                  const cout = sh.clock_out ? new Date(sh.clock_out) : new Date();
                  return cin.getHours() <= hour && cout.getHours() >= hour;
                });
                return (
                  <div key={di} style={{
                    flex: 1, display: "flex", gap: 1, padding: "2px",
                    background: activeShifts.length > 2 ? "#22c55e08" : activeShifts.length > 0 ? "#ffffff03" : "transparent",
                    borderRadius: 3, border: `1px solid ${activeShifts.length > 2 ? "#22c55e15" : "#ffffff06"}`,
                  }}>
                    {activeShifts.map((sh: any, si: number) => (
                      <div key={si} style={{
                        flex: 1, borderRadius: 2,
                        background: `${colorMap[sh.full_name] || "#555"}30`,
                        border: `1px solid ${colorMap[sh.full_name] || "#555"}50`,
                        display: "flex", alignItems: "center", justifyContent: "center",
                      }}>
                        <span style={{ fontSize: 7, color: colorMap[sh.full_name] || "#888", fontWeight: 700, fontFamily: "monospace" }}>
                          {sh.full_name.split(" ")[0][0]}{sh.full_name.split(" ").length > 1 ? sh.full_name.split(" ")[1][0] : ""}
                        </span>
                      </div>
                    ))}
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* Overlap Analysis */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 200, padding: "12px 14px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #22c55e20` }}>
          <SectionHeader title="Staffing Recommendations" color="#22c55e" />
          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 8 }}>
            {[
              { label: "Peak hours", value: peakRange, rec: "3 staff minimum", color: "#22c55e" },
              { label: "Open/Close", value: "7-9am / 5-7pm", rec: "2 staff sufficient", color: "#f59e0b" },
              { label: "Slow hours", value: "Off-peak", rec: "1-2 staff", color: "#94a3b8" },
            ].map(r => (
              <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 8px", background: "#08081a", borderRadius: 4 }}>
                <span style={{ fontSize: 9, color: r.color, fontFamily: "monospace", fontWeight: 700, minWidth: 80 }}>{r.label}</span>
                <span style={{ fontSize: 9, color: "#888", fontFamily: "monospace", flex: 1 }}>{r.value}</span>
                <span style={{ fontSize: 8, color: r.color, fontFamily: "monospace", fontWeight: 600 }}>{r.rec}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Weekly hours summary */}
        <div style={{ flex: 1, minWidth: 200, padding: "12px 14px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #3b82f620` }}>
          <SectionHeader title="Weekly Hours" color="#3b82f6" />
          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 8 }}>
            {staffHours.map((s: any) => (
              <div key={s.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 8px", background: "#08081a", borderRadius: 4 }}>
                <div style={{ width: 6, height: 6, borderRadius: "50%", background: colorMap[s.full_name] || "#555" }} />
                <span style={{ fontSize: 9, color: "#e0e0ff", fontFamily: "monospace", fontWeight: 600, flex: 1 }}>{s.full_name}</span>
                <span style={{ fontSize: 9, color: "#f59e0b", fontFamily: "monospace", fontWeight: 700 }}>{(s.hours_this_week || 0).toFixed(1)}h</span>
                <span style={{ fontSize: 8, color: "#555", fontFamily: "monospace" }}>/ {(s.hours_this_month || 0).toFixed(0)}h mo</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ── Campaigns Tab ──
function CampaignsTabContent({ data: rawData }: { data: any }) {
  const data = useMockFallback(rawData);
  if (!data) return <div style={{ padding: 20, color: "#444", fontSize: 11 }}>Loading...</div>;

  const s = data.stats || {};
  const byDow = data.by_dow || [];
  const busyHours = data.busy_hours || [];
  const DOW_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  // Find slow days/hours for targeting
  const slowDays = [...byDow].sort((a: any, b: any) => a.tickets - b.tickets).slice(0, 2);
  const slowHours = [...busyHours].sort((a: any, b: any) => a.tickets - b.tickets).slice(0, 3);
  const avgTicketPrice = s.month_tickets > 0 ? (s.month_revenue / s.month_tickets) : 60;

  // Campaign ideas based on data
  const campaigns = [
    {
      name: "Slow Day Special",
      type: "discount",
      target: `${slowDays.map((d: any) => DOW_NAMES[d.dow]).join(" & ")} customers`,
      offer: "15% off any service",
      goal: "Fill slow days, even out weekly volume",
      status: "ready",
      impact: `+${slowDays.reduce((s: number, d: any) => s + Math.round(d.tickets * 0.3), 0)} tickets/week est.`,
      color: "#22c55e",
    },
    {
      name: "Peak Hour Upsell",
      type: "upsell",
      target: "Walk-ins during busy hours",
      offer: "Upgrade from wash to detail for +$25",
      goal: "Maximize revenue per car during peak",
      status: "ready",
      impact: `+${money(Math.round(s.month_tickets * 0.1 * 25))} /month est.`,
      color: "#f59e0b",
    },
    {
      name: "Member Referral",
      type: "referral",
      target: "Existing Brentwood CC members",
      offer: "Refer a neighbor, both get free exterior wash",
      goal: "Grow membership base at country club",
      status: "planned",
      impact: "+3-5 members/month est.",
      color: "#a78bfa",
    },
    {
      name: "Morning Early Bird",
      type: "discount",
      target: `Before ${(busyHours[0]?.hour || 9)}:00 AM arrivals`,
      offer: "10% off + priority queue",
      goal: "Spread volume, reduce peak congestion",
      status: "planned",
      impact: "Better throughput, shorter waits",
      color: "#22d3ee",
    },
    {
      name: "VIP Executive Detail Push",
      type: "premium",
      target: "VIP & Premium members",
      offer: "Monthly executive detail subscription $149/mo",
      goal: "Recurring high-value revenue",
      status: "planning",
      impact: `+${money(149 * 5)}/month if 5 subscribers`,
      color: "#ec4899",
    },
    {
      name: "Weekend Warrior Bundle",
      type: "bundle",
      target: "Saturday & Sunday customers",
      offer: "Interior + Exterior combo at 20% off",
      goal: "Increase average ticket on weekends",
      status: "planned",
      impact: `Avg ticket from ${money(avgTicketPrice)} to ${money(avgTicketPrice * 1.3)} est.`,
      color: "#3b82f6",
    },
  ];

  const statusColors: Record<string, string> = { ready: "#22c55e", planned: "#f59e0b", planning: "#94a3b8", active: "#3b82f6" };

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      {/* Campaign performance context */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <HeroStat label="Month Revenue" value={money(s.month_revenue)} sub={`${s.month_tickets || 0} tickets`} color="#22c55e" />
        <HeroStat label="Avg Ticket" value={money(avgTicketPrice)} color="#a78bfa" />
        <HeroStat label="Slowest Day" value={slowDays[0] ? DOW_NAMES[slowDays[0].dow] : "N/A"} sub={slowDays[0] ? `${slowDays[0].tickets} tickets` : ""} color="#ef4444" />
        <HeroStat label="Busiest Day" value={byDow.length > 0 ? DOW_NAMES[[...byDow].sort((a: any, b: any) => b.tickets - a.tickets)[0].dow] : "N/A"} color="#22c55e" />
      </div>

      <SectionHeader title="Campaign Ideas (Data-Driven)" color="#ec4899" right={`${campaigns.length} campaigns`} />

      {campaigns.map(c => (
        <div key={c.name} style={{
          padding: "14px 16px", background: "#0c0c1a", borderRadius: 8,
          border: `1px solid ${c.color}25`,
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
            <span style={{ fontSize: 12, fontWeight: 700, color: c.color, fontFamily: "monospace" }}>{c.name}</span>
            <span style={{
              padding: "2px 8px", borderRadius: 4, fontSize: 8, fontFamily: "monospace", fontWeight: 700,
              textTransform: "uppercase", background: `${statusColors[c.status]}15`, color: statusColors[c.status],
              border: `1px solid ${statusColors[c.status]}30`,
            }}>{c.status}</span>
            <span style={{
              padding: "2px 8px", borderRadius: 4, fontSize: 8, fontFamily: "monospace",
              background: "#ffffff08", color: "#888", border: `1px solid ${BORDER}`,
            }}>{c.type}</span>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 }}>
            {[
              { label: "Target", value: c.target },
              { label: "Offer", value: c.offer },
              { label: "Goal", value: c.goal },
              { label: "Est. Impact", value: c.impact },
            ].map(item => (
              <div key={item.label} style={{ padding: "4px 8px", background: "#08081a", borderRadius: 4 }}>
                <span style={{ fontSize: 8, color: "#555", fontFamily: "monospace", textTransform: "uppercase" }}>{item.label}: </span>
                <span style={{ fontSize: 9, color: "#e0e0ff", fontFamily: "monospace" }}>{item.value}</span>
              </div>
            ))}
          </div>
        </div>
      ))}

      <div style={{
        padding: "10px 14px", background: "#ec489908", borderRadius: 8, border: "1px solid #ec489920",
        fontSize: 9, color: "#888", fontFamily: "monospace",
      }}>
        <span style={{ color: "#ec4899", fontWeight: 700 }}>Campaign System: </span>
        All campaigns are derived from your ticket data \u00b7 Slow day/hour targeting auto-updates \u00b7
        Connect to Square POS for offer codes \u00b7 Track ROI per campaign through ticket source field
      </div>
    </div>
  );
}

// ── Financials Tab ──
function FinancialsTabContent({ data: rawData }: { data: any }) {
  const [period, setPeriod] = useState<"month" | "all">("all");

  // REAL data from Square sync + tracked expenses (data.financials), with month/all-time
  const fin = rawData?.financials;
  const fp = fin ? (period === "all" ? fin.all : fin.month) : null;

  const pd = {
    gross: fp ? fp.gross : 0,
    tips: 0,
    tickets: fp ? fp.orders : 0,
  };
  const laborHrs = fp ? (fp.hrs || 0) : 0;
  const laborCost = fp ? (fp.labor || 0) : 0;
  const clubFee = fp ? (fp.club_cut || 0) : 0;
  const isAll = period === "all";
  const opex = isAll && fin ? (fin.all.opex || 0) : 0;
  const payroll = isAll && fin ? (fin.all.payroll || 0) : 0;
  const net = isAll && fin ? (fin.all.net_profit || 0) : (pd.gross - clubFee - laborCost);
  const margin = pd.gross > 0 ? ((net / pd.gross) * 100).toFixed(1) : "0";

  // Real expense-category breakdown (all-time) for the right panel
  const expCats = (fin?.expenses || []).map((e: any) => ({
    name: e.subcategory ? `${e.category} · ${e.subcategory}` : e.category,
    cost: e.amount,
  }));
  const totalExpenses = expCats.reduce((s: number, x: any) => s + x.cost, 0);

  if (!fin) return <div style={{ padding: 20, color: MUTED, fontSize: 11 }}>Loading real financials from Square…</div>;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      {/* Period selector */}
      <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
        {(["all", "month"] as const).map(v => (
          <button key={v} onClick={() => setPeriod(v)} style={{
            padding: "4px 14px", borderRadius: 6, fontSize: 9, fontFamily: "monospace", fontWeight: 700,
            background: period === v ? `${ACCENT}22` : "transparent",
            color: period === v ? ACCENT : MUTED,
            border: `1px solid ${period === v ? `${ACCENT}55` : BORDER}`, cursor: "pointer", textTransform: "uppercase",
          }}>{v === "all" ? "All-time" : "This month"}</button>
        ))}
        <span style={{ fontSize: 8, color: MUTED, fontFamily: "monospace", marginLeft: "auto" }}>{pd.tickets} tickets · live from Square API</span>
      </div>

      {/* Key financial metrics */}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <HeroStat label="Net Profit" value={money(net)} sub={`${margin}% margin`} color={net >= 0 ? GREEN : RED} large />
        <HeroStat label="Net Revenue" value={money(pd.gross - clubFee)} sub="after 15% club cut" color={ACCENT} large />
        <HeroStat label="Gross Tickets" value={money(pd.gross)} sub={`${pd.tickets} tickets`} color={TEXT} />
        <HeroStat label="Labor" value={money(laborCost)} sub={`${laborHrs.toFixed(0)} hrs`} color={TEXT} />
      </div>

      {/* Full P&L Breakdown */}
      <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
        <div style={{ flex: 1, minWidth: 280, padding: "14px 16px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #22c55e20` }}>
          <SectionHeader title="Profit & Loss Statement" color="#22c55e" />
          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 8 }}>
            <div style={{ fontSize: 9, color: "#22c55e", fontFamily: "monospace", fontWeight: 700, marginBottom: 2 }}>INCOME</div>
            {[
              { label: "Service Revenue", value: money(pd.gross), color: "#22c55e" },
              { label: "Tips", value: money(pd.tips), color: "#3b82f6" },
            ].map(row => (
              <div key={row.label} style={{
                display: "flex", justifyContent: "space-between", padding: "5px 10px",
                background: "#08081a", borderRadius: 4, border: `1px solid ${BORDER}`,
              }}>
                <span style={{ fontSize: 9, color: "#888", fontFamily: "monospace" }}>{row.label}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: row.color, fontFamily: "monospace" }}>{row.value}</span>
              </div>
            ))}

            <div style={{ fontSize: 9, color: "#ef4444", fontFamily: "monospace", fontWeight: 700, marginTop: 8, marginBottom: 2 }}>EXPENSES</div>
            {[
              { label: "Club cut (15%)", value: `-${money(clubFee)}` },
              { label: `Labor (${laborHrs.toFixed(0)}h)`, value: `-${money(laborCost)}` },
              ...(isAll ? [
                { label: "Operating expenses", value: `-${money(opex)}` },
                { label: "Owner payroll", value: `-${money(payroll)}` },
              ] : []),
            ].map(row => (
              <div key={row.label} style={{
                display: "flex", justifyContent: "space-between", padding: "5px 10px",
                background: "#08081a", borderRadius: 4, border: `1px solid ${BORDER}`,
              }}>
                <span style={{ fontSize: 9, color: "#888", fontFamily: "monospace" }}>{row.label}</span>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#ef4444", fontFamily: "monospace" }}>{row.value}</span>
              </div>
            ))}

            <div style={{
              display: "flex", justifyContent: "space-between", padding: "8px 10px", marginTop: 4,
              background: net >= 0 ? "#22c55e08" : "#ef444408", borderRadius: 6,
              border: `1px solid ${net >= 0 ? "#22c55e" : "#ef4444"}30`,
            }}>
              <span style={{ fontSize: 11, fontWeight: 700, color: "#e0e0ff", fontFamily: "monospace" }}>NET PROFIT</span>
              <span style={{ fontSize: 18, fontWeight: 800, color: net >= 0 ? "#22c55e" : "#ef4444", fontFamily: "monospace" }}>{money(net)}</span>
            </div>
          </div>
        </div>

        {/* Labor Breakdown by Staff */}
        <div style={{ flex: 1, minWidth: 260, padding: "14px 16px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #f59e0b20` }}>
          <SectionHeader title="Expense Breakdown (all-time)" color={ACCENT} right={money(totalExpenses)} />
          <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 8, maxHeight: 220, overflowY: "auto" }}>
            {expCats.map((e: any) => {
              const pct = totalExpenses > 0 ? ((e.cost / totalExpenses) * 100).toFixed(0) : 0;
              return (
                <div key={e.name} style={{
                  display: "flex", alignItems: "center", gap: 8, padding: "5px 10px",
                  background: "#08081a", borderRadius: 4, border: `1px solid ${BORDER}`,
                }}>
                  <span style={{ fontSize: 9, color: TEXT, fontFamily: "monospace", fontWeight: 600, flex: 1 }}>{e.name}</span>
                  <span style={{ fontSize: 10, fontWeight: 700, color: TEXT, fontFamily: "monospace", minWidth: 60, textAlign: "right" }}>{money(e.cost)}</span>
                  <span style={{ fontSize: 8, color: MUTED, fontFamily: "monospace", minWidth: 28, textAlign: "right" }}>{pct}%</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Chase Bank Connection */}
      <div style={{
        padding: "14px 16px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #3b82f620`,
      }}>
        <SectionHeader title="Bank Connection — Chase" color="#3b82f6" />
        <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: 8 }}>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
              {[
                { label: "Status", value: "Not Connected", color: "#f59e0b" },
                { label: "Account", value: "Chase Business Checking", color: "#888" },
                { label: "Integration", value: "Plaid API \u2192 Transaction triggers", color: "#888" },
                { label: "Sync", value: "Auto-categorize payments by vendor", color: "#888" },
              ].map(item => (
                <div key={item.label} style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 8px", background: "#08081a", borderRadius: 4 }}>
                  <span style={{ fontSize: 8, color: "#555", fontFamily: "monospace", textTransform: "uppercase", minWidth: 70 }}>{item.label}</span>
                  <span style={{ fontSize: 9, color: item.color, fontFamily: "monospace", fontWeight: item.label === "Status" ? 700 : 400 }}>{item.value}</span>
                </div>
              ))}
            </div>
          </div>
          <div style={{ flex: 1, minWidth: 200 }}>
            <div style={{ fontSize: 9, color: "#888", fontFamily: "monospace", marginBottom: 6 }}>Payment Categories:</div>
            {[
              { cat: "Service Revenue", icon: "\u25cf", color: "#22c55e" },
              { cat: "Supplies & Materials", icon: "\u25cf", color: "#f59e0b" },
              { cat: "Equipment / Tools", icon: "\u25cf", color: "#3b82f6" },
              { cat: "Insurance & Fees", icon: "\u25cf", color: "#a78bfa" },
              { cat: "Marketing / Ads", icon: "\u25cf", color: "#ec4899" },
              { cat: "Payroll", icon: "\u25cf", color: "#ef4444" },
            ].map(c => (
              <div key={c.cat} style={{ display: "flex", alignItems: "center", gap: 6, padding: "2px 8px" }}>
                <span style={{ color: c.color, fontSize: 8 }}>{c.icon}</span>
                <span style={{ fontSize: 9, color: "#888", fontFamily: "monospace" }}>{c.cat}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div style={{
        padding: "10px 14px", background: "#3b82f608", borderRadius: 8, border: "1px solid #3b82f620",
        fontSize: 9, color: "#888", fontFamily: "monospace",
      }}>
        <span style={{ color: "#3b82f6", fontWeight: 700 }}>Next Steps: </span>
        Connect Chase via Plaid API \u00b7 Auto-categorize vendor payments \u00b7
        Trigger n8n workflow on large deposits \u00b7 Monthly P&L auto-report \u00b7
        Tax-ready export for accountant
      </div>
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// ── Shared sub-tab nav + placeholder helpers (used by new tabs) ──
// ══════════════════════════════════════════════════════════════

function SubTabs({ value, onChange, tabs, color }: { value: string; onChange: (k: string) => void; tabs: { key: string; label: string }[]; color: string }) {
  return (
    <div style={{ display: "flex", gap: 0, borderBottom: `1px solid ${BORDER}`, marginBottom: 8 }}>
      {tabs.map(t => (
        <button key={t.key} onClick={() => onChange(t.key)} style={{
          padding: "8px 14px", fontSize: 10, fontFamily: "monospace", fontWeight: 700,
          background: "transparent", border: "none", cursor: "pointer",
          color: value === t.key ? color : "#666",
          borderBottom: `2px solid ${value === t.key ? color : "transparent"}`,
          textTransform: "uppercase", letterSpacing: 0.5,
        }}>{t.label}</button>
      ))}
    </div>
  );
}

function PlaceholderBanner({ color, text }: { color: string; text: string }) {
  return (
    <div style={{
      padding: "6px 12px", background: `${color}10`, border: `1px dashed ${color}40`,
      borderRadius: 6, fontSize: 9, color, fontFamily: "monospace",
    }}>
      <span style={{ fontWeight: 700 }}>PLACEHOLDER · </span>{text}
    </div>
  );
}

// Mock employees used by QuickBooks + Operations placeholder views
const MOCK_EMPLOYEES = [
  { id: 1, name: "Mike Diaz",      role: "manager",     rate: 24, hours_pp: 78, ytd_gross: 28150, tax_withheld: 6334, status: "active" },
  { id: 2, name: "Luis Ramirez",   role: "detailer",    rate: 19, hours_pp: 75, ytd_gross: 21420, tax_withheld: 4498, status: "active" },
  { id: 3, name: "Carlos Mendez",  role: "detailer",    rate: 19, hours_pp: 80, ytd_gross: 22810, tax_withheld: 4790, status: "active" },
  { id: 4, name: "Jamie Cooper",   role: "detailer",    rate: 18, hours_pp: 64, ytd_gross: 17280, tax_withheld: 3628, status: "active" },
  { id: 5, name: "Aaron Reese",    role: "detailer",    rate: 18, hours_pp: 72, ytd_gross: 19440, tax_withheld: 4082, status: "active" },
  { id: 6, name: "Sofia Pereira",  role: "front_desk",  rate: 20, hours_pp: 70, ytd_gross: 19600, tax_withheld: 4115, status: "active" },
  { id: 7, name: "Tom Greene",     role: "detailer",    rate: 18, hours_pp: 0,  ytd_gross: 8640,  tax_withheld: 1814, status: "inactive" },
];

// ══════════════════════════════════════════════════════════════
// ── QuickBooks Tab — payroll, payroll taxes, hours, subscription ──
// ══════════════════════════════════════════════════════════════

function QuickBooksTabContent() {
  const [sub, setSub] = useState<"payroll" | "taxes" | "hours" | "subscription">("payroll");
  const SUB_TABS = [
    { key: "payroll", label: "Payroll" },
    { key: "taxes", label: "Payroll Taxes" },
    { key: "hours", label: "Hours" },
    { key: "subscription", label: "QB Subscription" },
  ];

  const activeEmployees = MOCK_EMPLOYEES.filter(e => e.status === "active");
  const ppGross = activeEmployees.reduce((s, e) => s + e.rate * e.hours_pp, 0);
  const ppTaxes = ppGross * 0.21;
  const ppNet = ppGross - ppTaxes;
  const ytdGross = MOCK_EMPLOYEES.reduce((s, e) => s + e.ytd_gross, 0);
  const ytdTaxes = MOCK_EMPLOYEES.reduce((s, e) => s + e.tax_withheld, 0);
  const ytdHours = MOCK_EMPLOYEES.reduce((s, e) => s + (e.hours_pp * 12), 0);
  const qbMonthly = 300;
  const qbAnnual = qbMonthly * 12;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      <SubTabs value={sub} onChange={k => setSub(k as any)} tabs={SUB_TABS} color="#22c55e" />

      {sub === "payroll" && (
        <>
          <PlaceholderBanner color="#22c55e" text="Mock pay-period data — will pull from QB Payroll API once OAuth is wired" />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <HeroStat label="Pay Period Gross" value={money(ppGross)} sub="bi-weekly" color="#22c55e" large />
            <HeroStat label="Net Direct Deposit" value={money(ppNet)} sub="after taxes" color="#3b82f6" large />
            <HeroStat label="Taxes Withheld" value={money(ppTaxes)} sub="auto-remitted" color="#ef4444" />
            <HeroStat label="Active Employees" value={activeEmployees.length} sub={`${MOCK_EMPLOYEES.length} total`} color="#a78bfa" />
            <HeroStat label="Next Run" value="Fri, 5/29" sub="auto-scheduled" color="#f59e0b" />
          </div>

          <SectionHeader title="Current Pay Period — Bi-Weekly" color="#22c55e" right="ends Fri 5/29" />
          <div style={{ display: "flex", flexDirection: "column", gap: 0, background: "#0c0c1a", borderRadius: 8, border: `1px solid ${BORDER}`, overflow: "hidden" }}>
            <div style={{ display: "flex", padding: "8px 12px", borderBottom: `1px solid ${BORDER}`, background: "#08081a" }}>
              {["Employee", "Role", "Hours", "Rate", "Gross", "Tax", "Net"].map(h => (
                <span key={h} style={{ flex: h === "Employee" ? 2 : 1, fontSize: 8, color: "#555", fontFamily: "monospace", textTransform: "uppercase", fontWeight: 700 }}>{h}</span>
              ))}
            </div>
            {activeEmployees.map(e => {
              const gross = e.rate * e.hours_pp;
              const tax = gross * 0.21;
              const net = gross - tax;
              return (
                <div key={e.id} style={{ display: "flex", padding: "8px 12px", borderBottom: `1px solid ${BORDER}`, alignItems: "center" }}>
                  <span style={{ flex: 2, fontSize: 10, color: "#e0e0ff", fontFamily: "monospace", fontWeight: 600 }}>{e.name}</span>
                  <span style={{ flex: 1 }}><RoleChip role={e.role} /></span>
                  <span style={{ flex: 1, fontSize: 10, color: "#888", fontFamily: "monospace" }}>{e.hours_pp}h</span>
                  <span style={{ flex: 1, fontSize: 10, color: "#888", fontFamily: "monospace" }}>${e.rate}/hr</span>
                  <span style={{ flex: 1, fontSize: 10, color: "#22c55e", fontFamily: "monospace", fontWeight: 700 }}>{money(gross)}</span>
                  <span style={{ flex: 1, fontSize: 10, color: "#ef4444", fontFamily: "monospace" }}>-{money(tax)}</span>
                  <span style={{ flex: 1, fontSize: 10, color: "#3b82f6", fontFamily: "monospace", fontWeight: 700 }}>{money(net)}</span>
                </div>
              );
            })}
            <div style={{ display: "flex", padding: "10px 12px", background: "#22c55e08", alignItems: "center" }}>
              <span style={{ flex: 2, fontSize: 10, color: "#22c55e", fontFamily: "monospace", fontWeight: 800 }}>TOTAL</span>
              <span style={{ flex: 1 }} />
              <span style={{ flex: 1, fontSize: 10, color: "#888", fontFamily: "monospace" }}>{activeEmployees.reduce((s, e) => s + e.hours_pp, 0)}h</span>
              <span style={{ flex: 1 }} />
              <span style={{ flex: 1, fontSize: 11, color: "#22c55e", fontFamily: "monospace", fontWeight: 800 }}>{money(ppGross)}</span>
              <span style={{ flex: 1, fontSize: 11, color: "#ef4444", fontFamily: "monospace", fontWeight: 800 }}>-{money(ppTaxes)}</span>
              <span style={{ flex: 1, fontSize: 11, color: "#3b82f6", fontFamily: "monospace", fontWeight: 800 }}>{money(ppNet)}</span>
            </div>
          </div>

          <div style={{ padding: "10px 14px", background: "#3b82f608", borderRadius: 8, border: "1px solid #3b82f620", fontSize: 9, color: "#888", fontFamily: "monospace" }}>
            <span style={{ color: "#3b82f6", fontWeight: 700 }}>Direct Deposit: </span>
            Auto-remits to each employee's bank on pay date · ACH originated 2 days before · No paper checks
          </div>
        </>
      )}

      {sub === "taxes" && (
        <>
          <PlaceholderBanner color="#ef4444" text="Mock filing data — will sync with QB Tax Center after API connect" />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <HeroStat label="YTD Taxes Paid" value={money(ytdTaxes)} sub="all auto-remitted" color="#ef4444" large />
            <HeroStat label="YTD Gross Wages" value={money(ytdGross)} color="#22c55e" />
            <HeroStat label="Effective Rate" value={`${((ytdTaxes / ytdGross) * 100).toFixed(1)}%`} color="#a78bfa" />
            <HeroStat label="Next 941 Due" value="Jul 31" sub="Q2 2026" color="#f59e0b" />
          </div>

          <SectionHeader title="Tax Filings — Auto-Paid by QuickBooks" color="#ef4444" />
          {[
            { name: "Federal 941 (Quarterly)", due: "Apr 30 2026", status: "filed", amount: 8420, agency: "IRS" },
            { name: "Federal 940 (Annual FUTA)", due: "Jan 31 2027", status: "scheduled", amount: 420, agency: "IRS" },
            { name: "Federal Tax Deposit (Bi-weekly)", due: "May 28 2026", status: "scheduled", amount: ppTaxes, agency: "EFTPS" },
            { name: "CA DE-9 (Quarterly)", due: "Apr 30 2026", status: "filed", amount: 1980, agency: "CA EDD" },
            { name: "CA SDI / PIT Deposit", due: "May 28 2026", status: "scheduled", amount: ppTaxes * 0.18, agency: "CA EDD" },
            { name: "W-2 / W-3 (Annual)", due: "Jan 31 2027", status: "pending", amount: 0, agency: "SSA" },
          ].map(f => {
            const statusColor: Record<string, string> = { filed: "#22c55e", scheduled: "#3b82f6", pending: "#94a3b8", overdue: "#ef4444" };
            return (
              <div key={f.name} style={{ padding: "12px 14px", background: "#0c0c1a", borderRadius: 8, border: `1px solid ${statusColor[f.status]}25`, display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: statusColor[f.status] }} />
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#e0e0ff", fontFamily: "monospace" }}>{f.name}</div>
                  <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace", marginTop: 2 }}>{f.agency} · due {f.due}</div>
                </div>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#ef4444", fontFamily: "monospace" }}>{money(f.amount)}</span>
                <span style={{ padding: "2px 8px", borderRadius: 4, fontSize: 8, fontFamily: "monospace", fontWeight: 700, textTransform: "uppercase", background: `${statusColor[f.status]}15`, color: statusColor[f.status], border: `1px solid ${statusColor[f.status]}30` }}>{f.status}</span>
              </div>
            );
          })}
          <div style={{ padding: "10px 14px", background: "#22c55e08", borderRadius: 8, border: "1px solid #22c55e20", fontSize: 9, color: "#888", fontFamily: "monospace" }}>
            <span style={{ color: "#22c55e", fontWeight: 700 }}>Auto-Remit: </span>
            QB calculates, files, and pays · EFTPS + CA EDD direct withdrawals · We just review + approve monthly
          </div>
        </>
      )}

      {sub === "hours" && (
        <>
          <PlaceholderBanner color="#f59e0b" text="Mock hours — will pull from QB Time after time-clock integration" />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <HeroStat label="YTD Hours" value={`${ytdHours.toLocaleString()}h`} color="#f59e0b" large />
            <HeroStat label="This Pay Period" value={`${activeEmployees.reduce((s, e) => s + e.hours_pp, 0)}h`} color="#22c55e" />
            <HeroStat label="Avg /Employee" value={`${(activeEmployees.reduce((s, e) => s + e.hours_pp, 0) / activeEmployees.length).toFixed(0)}h`} color="#3b82f6" />
            <HeroStat label="OT This PP" value="14h" sub={`${money(14 * 27)} cost`} color="#ef4444" />
          </div>

          <SectionHeader title="Hours by Employee — Pay Period" color="#f59e0b" />
          <BarChart items={activeEmployees.map(e => ({ label: e.name, value: e.hours_pp, sub: `${e.role}`, color: e.role === "manager" ? "#a78bfa" : "#f59e0b" }))} maxVal={80} />

          <SectionHeader title="Time Clock Integrations" color="#3b82f6" />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            {[
              { name: "QB Time (Mobile)", status: "connected", color: "#22c55e", users: 6 },
              { name: "QB Time (Kiosk iPad)", status: "configured", color: "#3b82f6", users: 6 },
              { name: "Geofence Clock-In", status: "off", color: "#94a3b8", users: 0 },
              { name: "Manual Edit Approval", status: "manager only", color: "#a78bfa", users: 1 },
            ].map(i => (
              <div key={i.name} style={{ flex: 1, minWidth: 200, padding: "12px 14px", background: "#0c0c1a", borderRadius: 8, border: `1px solid ${i.color}25` }}>
                <div style={{ fontSize: 10, fontWeight: 700, color: i.color, fontFamily: "monospace" }}>{i.name}</div>
                <div style={{ fontSize: 9, color: "#888", fontFamily: "monospace", marginTop: 4 }}>Status: {i.status}</div>
                <div style={{ fontSize: 9, color: "#555", fontFamily: "monospace" }}>{i.users} users</div>
              </div>
            ))}
          </div>
        </>
      )}

      {sub === "subscription" && (
        <>
          <PlaceholderBanner color="#a78bfa" text="QB Online + Payroll Elite — review what we actually use, downgrade or cut" />
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <HeroStat label="Monthly Cost" value={money(qbMonthly)} sub="charged to Chase" color="#ef4444" large />
            <HeroStat label="Annual" value={money(qbAnnual)} color="#f59e0b" />
            <HeroStat label="Per Employee" value={money(qbMonthly / activeEmployees.length)} sub={`${activeEmployees.length} active`} color="#a78bfa" />
            <HeroStat label="Renews" value="Monthly" sub="auto-renew on" color="#3b82f6" />
          </div>

          <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
            <div style={{ flex: 1, minWidth: 280, padding: "14px 16px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #22c55e25` }}>
              <SectionHeader title="What We Use" color="#22c55e" />
              <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 8 }}>
                {[
                  { f: "Auto payroll runs (bi-weekly)", v: "yes", color: "#22c55e" },
                  { f: "Auto payroll tax filing + payment", v: "yes", color: "#22c55e" },
                  { f: "Direct deposit to employees", v: "yes", color: "#22c55e" },
                  { f: "Hours tracking (QB Time)", v: "yes", color: "#22c55e" },
                  { f: "Year-end W-2 generation", v: "yes", color: "#22c55e" },
                ].map(r => (
                  <div key={r.f} style={{ display: "flex", padding: "5px 10px", background: "#08081a", borderRadius: 4, border: `1px solid ${BORDER}`, alignItems: "center" }}>
                    <span style={{ flex: 1, fontSize: 9, color: "#888", fontFamily: "monospace" }}>{r.f}</span>
                    <span style={{ fontSize: 9, color: r.color, fontFamily: "monospace", fontWeight: 700, textTransform: "uppercase" }}>{r.v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div style={{ flex: 1, minWidth: 280, padding: "14px 16px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #94a3b825` }}>
              <SectionHeader title="What We DON'T Use" color="#94a3b8" right="potential savings" />
              <div style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 8 }}>
                {[
                  "Invoicing + Estimates (using Square)",
                  "Bill Pay / Vendor mgmt",
                  "Inventory tracking",
                  "Multi-currency / Sales tax automation",
                  "Project profitability",
                  "Bank rules / Reconciliation",
                ].map(f => (
                  <div key={f} style={{ display: "flex", padding: "5px 10px", background: "#08081a", borderRadius: 4, border: `1px solid ${BORDER}`, alignItems: "center" }}>
                    <span style={{ flex: 1, fontSize: 9, color: "#666", fontFamily: "monospace" }}>{f}</span>
                    <span style={{ fontSize: 9, color: "#94a3b8", fontFamily: "monospace" }}>unused</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div style={{ padding: "12px 14px", background: "#f59e0b08", borderRadius: 8, border: "1px solid #f59e0b30", fontSize: 10, color: "#e0e0ff", fontFamily: "monospace" }}>
            <div style={{ color: "#f59e0b", fontWeight: 700, marginBottom: 6 }}>⚠ Downgrade Opportunity</div>
            <div style={{ fontSize: 9, color: "#888", lineHeight: 1.5 }}>
              We pay <span style={{ color: "#ef4444", fontWeight: 700 }}>{money(qbMonthly)}/mo</span> ({money(qbAnnual)}/yr) but only use payroll + tax filing.
              Plain Payroll Core = ~$45 + $6/employee = <span style={{ color: "#22c55e", fontWeight: 700 }}>~${45 + activeEmployees.length * 6}/mo</span>.
              Potential save: <span style={{ color: "#22c55e", fontWeight: 700 }}>{money(qbMonthly - (45 + activeEmployees.length * 6))}/mo</span> · <span style={{ color: "#22c55e", fontWeight: 700 }}>{money((qbMonthly - (45 + activeEmployees.length * 6)) * 12)}/yr</span>.
            </div>
          </div>
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// ── Operations Tab — vehicles, supplies, equipment, inventory ──
// ══════════════════════════════════════════════════════════════

function OperationsTabContent() {
  const [sub, setSub] = useState<"vehicles" | "supplies" | "equipment" | "inventory">("vehicles");
  const SUB_TABS = [
    { key: "vehicles", label: "Vehicles" },
    { key: "supplies", label: "Supplies" },
    { key: "equipment", label: "Equipment" },
    { key: "inventory", label: "Inventory" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      <SubTabs value={sub} onChange={k => setSub(k as any)} tabs={SUB_TABS} color="#22d3ee" />
      <PlaceholderBanner color="#22d3ee" text="Operations layer scaffold — wire to fleet + supplies tables once schema exists" />

      {sub === "vehicles" && (
        <>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <HeroStat label="Mobile Units" value={2} sub="vans" color="#22d3ee" large />
            <HeroStat label="In Service" value={2} color="#22c55e" />
            <HeroStat label="Out for Maint." value={0} color="#94a3b8" />
            <HeroStat label="Next Service" value="6/04" sub="Van #2 — oil" color="#f59e0b" />
          </div>
          {[
            { name: "Van #1 — Mobile Detail Unit", plate: "8SAS101", year: 2022, mileage: 38420, last_service: "May 12", next_service: "Jun 12", status: "active" },
            { name: "Van #2 — Mobile Detail Unit", plate: "8SAS202", year: 2024, mileage: 12180, last_service: "Apr 28", next_service: "Jun 04", status: "active" },
          ].map(v => (
            <div key={v.plate} style={{ padding: "14px 16px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #22d3ee25`, display: "flex", alignItems: "center", gap: 14 }}>
              <div style={{ width: 44, height: 44, borderRadius: 8, background: "#22d3ee15", border: "1px solid #22d3ee40", display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🚐</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#e0e0ff", fontFamily: "monospace" }}>{v.name}</div>
                <div style={{ fontSize: 9, color: "#555", fontFamily: "monospace", marginTop: 2 }}>{v.year} · {v.plate} · {v.mileage.toLocaleString()} mi</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: 9, color: "#888", fontFamily: "monospace" }}>Last: {v.last_service}</div>
                <div style={{ fontSize: 9, color: "#f59e0b", fontFamily: "monospace", fontWeight: 700 }}>Next: {v.next_service}</div>
              </div>
              <StatusBadge status={v.status} colorMap={{ active: "#22c55e", maintenance: "#f59e0b", out: "#ef4444" }} />
            </div>
          ))}
        </>
      )}

      {sub === "supplies" && (
        <>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <HeroStat label="Active SKUs" value={18} color="#22d3ee" />
            <HeroStat label="Low Stock" value={3} sub="reorder soon" color="#f59e0b" />
            <HeroStat label="Month Spend" value={money(840)} color="#ef4444" />
            <HeroStat label="Avg Cost / Wash" value={money(2.85)} color="#a78bfa" />
          </div>
          {[
            { name: "Meguiar's Gold Class Shampoo (5gal)", on_hand: 2, reorder_at: 1, monthly_use: 1.5, cost: 89 },
            { name: "Microfiber Towels (Bulk 50ct)", on_hand: 1, reorder_at: 1, monthly_use: 0.8, cost: 42 },
            { name: "Tire Shine (Gallon)", on_hand: 4, reorder_at: 2, monthly_use: 1.2, cost: 34 },
            { name: "Glass Cleaner (Concentrate)", on_hand: 1, reorder_at: 2, monthly_use: 1.0, cost: 28 },
            { name: "Clay Bar (24-pack)", on_hand: 6, reorder_at: 2, monthly_use: 2.0, cost: 95 },
            { name: "Carnauba Wax (Tub)", on_hand: 3, reorder_at: 1, monthly_use: 0.5, cost: 65 },
          ].map(s => {
            const low = s.on_hand <= s.reorder_at;
            return (
              <div key={s.name} style={{ padding: "10px 14px", background: "#0c0c1a", borderRadius: 8, border: `1px solid ${low ? "#f59e0b40" : BORDER}`, display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 10, height: 10, borderRadius: 2, background: low ? "#f59e0b" : "#22c55e" }} />
                <span style={{ flex: 1, fontSize: 10, color: "#e0e0ff", fontFamily: "monospace", fontWeight: 600 }}>{s.name}</span>
                <span style={{ fontSize: 9, color: "#888", fontFamily: "monospace" }}>On-hand: <span style={{ color: low ? "#f59e0b" : "#22c55e", fontWeight: 700 }}>{s.on_hand}</span></span>
                <span style={{ fontSize: 9, color: "#555", fontFamily: "monospace" }}>~{s.monthly_use}/mo</span>
                <span style={{ fontSize: 10, color: "#ef4444", fontFamily: "monospace", fontWeight: 700 }}>{money(s.cost)}</span>
              </div>
            );
          })}
        </>
      )}

      {sub === "equipment" && (
        <>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <HeroStat label="Major Assets" value={9} color="#22d3ee" />
            <HeroStat label="Total Value" value={money(14200)} color="#a78bfa" />
            <HeroStat label="Maint. Due" value={1} sub="this week" color="#f59e0b" />
            <HeroStat label="Warranty Active" value={4} color="#22c55e" />
          </div>
          {[
            { name: "Pressure Washer — Hydrotek HX (Van #1)", purchased: "2024-08", value: 3200, condition: "good", next: "Filter 6/15" },
            { name: "Pressure Washer — Karcher K5 (Van #2)", purchased: "2024-11", value: 2400, condition: "good", next: "—" },
            { name: "Wet/Dry Vac — Bissell BigGreen (x2)", purchased: "2024-07", value: 1100, condition: "good", next: "—" },
            { name: "Steam Cleaner — Dupray Tosca", purchased: "2025-01", value: 1800, condition: "good", next: "Descale 6/01" },
            { name: "Polisher — Rupes BigFoot LHR15", purchased: "2024-09", value: 650, condition: "good", next: "—" },
            { name: "Generator — Honda EU2200i (x2)", purchased: "2024-08", value: 2400, condition: "good", next: "Oil 7/01" },
            { name: "Water Tanks (65gal x2)", purchased: "2024-08", value: 1200, condition: "good", next: "—" },
            { name: "Foam Cannons + Lances (set)", purchased: "2024-09", value: 450, condition: "good", next: "—" },
            { name: "iPad Kiosks (x2) — POS + clock-in", purchased: "2024-06", value: 900, condition: "good", next: "—" },
          ].map(e => (
            <div key={e.name} style={{ padding: "10px 14px", background: "#0c0c1a", borderRadius: 8, border: `1px solid ${BORDER}`, display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ flex: 2, fontSize: 10, color: "#e0e0ff", fontFamily: "monospace", fontWeight: 600 }}>{e.name}</span>
              <span style={{ fontSize: 9, color: "#555", fontFamily: "monospace" }}>Bought {e.purchased}</span>
              <span style={{ fontSize: 10, color: "#a78bfa", fontFamily: "monospace", fontWeight: 700 }}>{money(e.value)}</span>
              <span style={{ fontSize: 9, color: e.next === "—" ? "#444" : "#f59e0b", fontFamily: "monospace", minWidth: 110, textAlign: "right" }}>{e.next}</span>
            </div>
          ))}
        </>
      )}

      {sub === "inventory" && (
        <>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <HeroStat label="Locations" value={2} sub="HQ + Van storage" color="#22d3ee" />
            <HeroStat label="Total Items" value={147} color="#a78bfa" />
            <HeroStat label="Last Audit" value="May 14" color="#22c55e" />
            <HeroStat label="Stock-Out Risk" value={3} sub="items" color="#ef4444" />
          </div>
          <SectionHeader title="By Location" color="#22d3ee" />
          {[
            { loc: "HQ / Shop — Brentwood", items: 89, value: 8400, last: "May 14" },
            { loc: "Van #1 — Mobile", items: 32, value: 2900, last: "May 18" },
            { loc: "Van #2 — Mobile", items: 26, value: 2900, last: "May 18" },
          ].map(l => (
            <div key={l.loc} style={{ padding: "12px 14px", background: "#0c0c1a", borderRadius: 8, border: `1px solid #22d3ee25`, display: "flex", alignItems: "center", gap: 14 }}>
              <span style={{ flex: 1, fontSize: 11, color: "#e0e0ff", fontFamily: "monospace", fontWeight: 700 }}>{l.loc}</span>
              <span style={{ fontSize: 9, color: "#888", fontFamily: "monospace" }}>{l.items} items</span>
              <span style={{ fontSize: 10, color: "#a78bfa", fontFamily: "monospace", fontWeight: 700 }}>{money(l.value)}</span>
              <span style={{ fontSize: 9, color: "#555", fontFamily: "monospace" }}>audit {l.last}</span>
            </div>
          ))}
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// ── Tech / Backend Tab — API health, DB, integrations, logs ──
// ══════════════════════════════════════════════════════════════

function BackendTabContent() {
  const [sub, setSub] = useState<"health" | "db" | "integrations" | "logs">("health");
  const SUB_TABS = [
    { key: "health", label: "API Health" },
    { key: "db", label: "Database" },
    { key: "integrations", label: "Integrations" },
    { key: "logs", label: "Logs" },
  ];

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, flex: 1, minHeight: 0, overflowY: "auto", padding: "4px 0" }}>
      <SubTabs value={sub} onChange={k => setSub(k as any)} tabs={SUB_TABS} color="#94a3b8" />
      <PlaceholderBanner color="#94a3b8" text="Tech layer scaffold — will wire to real probes + Supabase metadata" />

      {sub === "health" && (
        <>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <HeroStat label="Uptime (30d)" value="99.87%" sub="2 brief blips" color="#22c55e" large />
            <HeroStat label="Avg Latency" value="118ms" sub="/api/dashboard" color="#3b82f6" />
            <HeroStat label="Errors (24h)" value={3} color="#f59e0b" />
            <HeroStat label="Build" value="dev" sub="Flask 3.1" color="#94a3b8" />
          </div>
          <SectionHeader title="Endpoints" color="#94a3b8" />
          {[
            { path: "/api/dashboard", method: "GET", p95: 142, status: "ok", last: "2s ago" },
            { path: "/api/members", method: "GET", p95: 88, status: "ok", last: "12s ago" },
            { path: "/api/dashboard/member/<ref>", method: "GET", p95: 64, status: "ok", last: "1m ago" },
            { path: "/api/tickets/create", method: "POST", p95: 210, status: "ok", last: "4m ago" },
            { path: "/api/staff/clock-in", method: "POST", p95: 95, status: "ok", last: "31m ago" },
            { path: "/api/qb/payroll-sync", method: "POST", p95: 0, status: "todo", last: "never" },
          ].map(e => {
            const statusColor: Record<string, string> = { ok: "#22c55e", degraded: "#f59e0b", down: "#ef4444", todo: "#94a3b8" };
            return (
              <div key={e.path} style={{ padding: "10px 14px", background: "#0c0c1a", borderRadius: 8, border: `1px solid ${statusColor[e.status]}25`, display: "flex", alignItems: "center", gap: 12 }}>
                <div style={{ width: 8, height: 8, borderRadius: "50%", background: statusColor[e.status] }} />
                <span style={{ fontSize: 8, color: "#888", fontFamily: "monospace", fontWeight: 700, minWidth: 40 }}>{e.method}</span>
                <span style={{ flex: 1, fontSize: 10, color: "#e0e0ff", fontFamily: "monospace" }}>{e.path}</span>
                <span style={{ fontSize: 9, color: "#3b82f6", fontFamily: "monospace" }}>p95 {e.p95}ms</span>
                <span style={{ fontSize: 9, color: "#555", fontFamily: "monospace", minWidth: 70, textAlign: "right" }}>{e.last}</span>
              </div>
            );
          })}
        </>
      )}

      {sub === "db" && (
        <>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <HeroStat label="Tables" value={9} color="#a78bfa" />
            <HeroStat label="Total Rows" value="14.2k" color="#3b82f6" />
            <HeroStat label="Size" value="38 MB" color="#22d3ee" />
            <HeroStat label="Last Backup" value="6h ago" color="#22c55e" />
          </div>
          <SectionHeader title="Tables" color="#a78bfa" />
          {[
            { name: "sas_tickets", rows: 8420, size: "22 MB", indexed: true },
            { name: "sas_members", rows: 142, size: "1.2 MB", indexed: true },
            { name: "sas_staff", rows: 7, size: "32 KB", indexed: true },
            { name: "sas_shifts", rows: 3120, size: "4.8 MB", indexed: true },
            { name: "sas_services", rows: 12, size: "8 KB", indexed: false },
            { name: "sas_messages", rows: 410, size: "780 KB", indexed: true },
            { name: "sas_promotions", rows: 18, size: "44 KB", indexed: false },
            { name: "sas_qb_payroll_runs", rows: 0, size: "—", indexed: false },
            { name: "sas_qb_tax_filings", rows: 0, size: "—", indexed: false },
          ].map(t => (
            <div key={t.name} style={{ padding: "10px 14px", background: "#0c0c1a", borderRadius: 8, border: `1px solid ${BORDER}`, display: "flex", alignItems: "center", gap: 12 }}>
              <span style={{ flex: 1, fontSize: 10, color: "#e0e0ff", fontFamily: "monospace", fontWeight: 600 }}>{t.name}</span>
              <span style={{ fontSize: 9, color: "#3b82f6", fontFamily: "monospace" }}>{t.rows.toLocaleString()} rows</span>
              <span style={{ fontSize: 9, color: "#888", fontFamily: "monospace", minWidth: 60, textAlign: "right" }}>{t.size}</span>
              <span style={{ fontSize: 8, color: t.indexed ? "#22c55e" : "#94a3b8", fontFamily: "monospace", fontWeight: 700, textTransform: "uppercase" }}>{t.indexed ? "indexed" : "no-idx"}</span>
            </div>
          ))}
        </>
      )}

      {sub === "integrations" && (
        <>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <HeroStat label="Connected" value={3} color="#22c55e" />
            <HeroStat label="Pending" value={2} color="#f59e0b" />
            <HeroStat label="Available" value={6} color="#94a3b8" />
          </div>
          {[
            { name: "QuickBooks Online — Payroll", status: "pending", color: "#f59e0b", note: "OAuth flow needed" },
            { name: "Square POS — Payments", status: "connected", color: "#22c55e", note: "auto-sync transactions" },
            { name: "Chase Bank — Plaid", status: "pending", color: "#f59e0b", note: "account link needed" },
            { name: "Twilio — SMS notifications", status: "connected", color: "#22c55e", note: "ticket status pings" },
            { name: "Stripe — Subscriptions", status: "available", color: "#94a3b8", note: "for VIP monthly plans" },
            { name: "n8n — Workflow webhooks", status: "connected", color: "#22c55e", note: "5 active flows" },
            { name: "Google Calendar — Shifts", status: "available", color: "#94a3b8", note: "sync staff schedule" },
            { name: "Mailgun — Receipts", status: "available", color: "#94a3b8", note: "transactional email" },
          ].map(i => (
            <div key={i.name} style={{ padding: "12px 14px", background: "#0c0c1a", borderRadius: 8, border: `1px solid ${i.color}25`, display: "flex", alignItems: "center", gap: 12 }}>
              <div style={{ width: 8, height: 8, borderRadius: "50%", background: i.color }} />
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: 11, fontWeight: 700, color: "#e0e0ff", fontFamily: "monospace" }}>{i.name}</div>
                <div style={{ fontSize: 8, color: "#555", fontFamily: "monospace", marginTop: 2 }}>{i.note}</div>
              </div>
              <span style={{ padding: "2px 8px", borderRadius: 4, fontSize: 8, fontFamily: "monospace", fontWeight: 700, textTransform: "uppercase", background: `${i.color}15`, color: i.color, border: `1px solid ${i.color}30` }}>{i.status}</span>
            </div>
          ))}
        </>
      )}

      {sub === "logs" && (
        <>
          <PlaceholderBanner color="#94a3b8" text="Tailing latest ~15 log lines — will stream from Flask + n8n once wired" />
          <div style={{ padding: "12px 14px", background: "#000", borderRadius: 8, border: `1px solid ${BORDER}`, fontFamily: "monospace", fontSize: 9 }}>
            {[
              { t: "19:02:15", lvl: "INFO",  msg: "GET /api/dashboard 200 142ms" },
              { t: "19:02:08", lvl: "INFO",  msg: "POST /api/tickets/create 201 ticket=SAS-0522-014" },
              { t: "19:01:55", lvl: "INFO",  msg: "POST /api/staff/clock-in 200 staff=Carlos M." },
              { t: "19:01:42", lvl: "WARN",  msg: "QB Payroll API not configured — skipping sync" },
              { t: "19:01:18", lvl: "INFO",  msg: "GET /api/members 200 88ms" },
              { t: "19:00:31", lvl: "INFO",  msg: "n8n webhook: ticket.completed → SMS sent" },
              { t: "19:00:02", lvl: "ERROR", msg: "Plaid sync failed: account not linked" },
              { t: "18:59:47", lvl: "INFO",  msg: "GET /api/dashboard 200 118ms" },
              { t: "18:58:30", lvl: "INFO",  msg: "Auto-snapshot: 9 tables, 38MB" },
            ].map((l, i) => {
              const lvlColor: Record<string, string> = { INFO: "#22c55e", WARN: "#f59e0b", ERROR: "#ef4444", DEBUG: "#94a3b8" };
              return (
                <div key={i} style={{ display: "flex", gap: 10, padding: "2px 0" }}>
                  <span style={{ color: "#555" }}>{l.t}</span>
                  <span style={{ color: lvlColor[l.lvl], fontWeight: 700, minWidth: 48 }}>{l.lvl}</span>
                  <span style={{ color: "#e0e0ff" }}>{l.msg}</span>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

// ══════════════════════════════════════════════════════════════
// ── Tab Definitions (wrappers — all content in proper React components) ──
// ══════════════════════════════════════════════════════════════

const overviewTab: TabConfig = {
  key: "overview",
  label: "Overview",
  color: "#f59e0b",
  render: (data, helpers) => <OverviewTabContent data={data} helpers={helpers} />,
};

const queueTab: TabConfig = {
  key: "queue",
  label: "Live Queue",
  color: "#22d3ee",
  render: (data) => <QueueTabContent data={data} />,
};

const revenueTab: TabConfig = {
  key: "revenue",
  label: "Revenue & P&L",
  color: "#22c55e",
  render: (data) => <RevenueTabContent data={data} />,
};

const staffTab: TabConfig = {
  key: "staff",
  label: "Staff",
  color: "#3b82f6",
  render: (data) => <StaffTabContent data={data} />,
};

const membersTab: TabConfig = {
  key: "members",
  label: "Members",
  color: "#a78bfa",
  render: (data) => <MembersTabContent data={data} />,
};

const scheduleTab: TabConfig = {
  key: "schedule",
  label: "Schedule",
  color: "#22d3ee",
  render: (data) => <ScheduleTabContent data={data} />,
};

const campaignsTab: TabConfig = {
  key: "campaigns",
  label: "Campaigns",
  color: "#ec4899",
  render: (data) => <CampaignsTabContent data={data} />,
};

const financialsTab: TabConfig = {
  key: "financials",
  label: "Financials",
  color: "#22c55e",
  render: (data) => <FinancialsTabContent data={data} />,
};

const quickbooksTab: TabConfig = {
  key: "quickbooks",
  label: "QuickBooks",
  color: "#22c55e",
  render: () => <QuickBooksTabContent />,
};

const operationsTab: TabConfig = {
  key: "operations",
  label: "Operations",
  color: "#22d3ee",
  render: () => <OperationsTabContent />,
};

const backendTab: TabConfig = {
  key: "backend",
  label: "Tech / Backend",
  color: "#94a3b8",
  render: () => <BackendTabContent />,
};

// ══════════════════════════════════════════════════════════════
// ── Export Config ──
// ══════════════════════════════════════════════════════════════

export const sasConfig: ProjectDashboardConfig = {
  id: "sas",
  name: "Sal's Detailed Shine \u2014 Manager Command Center",
  accentColor: ACCENT,
  background: "radial-gradient(ellipse at 28% 18%, #0a1830 0%, #060c1c 48%, #02060f 100%)",
  pollInterval: 15000,
  dataSource: {
    type: "custom",
    fetch: async () => {
      try {
        const out = await shellExec(`curl -s ${API}/api/dashboard 2>/dev/null`);
        return out ? JSON.parse(out) : {};
      } catch { return {}; }
    },
  },
  stats: [
    { key: "queue", label: "In Queue", color: TEXT, value: d => d?.queue?.queued ?? 0, clickTab: "queue" },
    { key: "active", label: "Active", color: TEXT, value: d => d?.queue?.in_progress ?? 0, clickTab: "queue" },
    { key: "done", label: "Done Today", color: GREEN, value: d => d?.queue?.completed ?? 0 },
    { key: "revenue", label: "Today Rev", color: TEXT, value: d => d?.stats?.today_revenue ? money(d.stats.today_revenue) : "$0", clickTab: "financials" },
    { key: "month", label: "Month Rev", color: ACCENT, value: d => d?.stats?.month_revenue ? money(d.stats.month_revenue) : "$0", clickTab: "financials" },
    { key: "members", label: "Members", color: TEXT, value: d => d?.member_tiers?.total ?? 0, clickTab: "members" },
  ],
  defaultTab: "overview",
  tabs: [overviewTab, queueTab, financialsTab, staffTab, scheduleTab, campaignsTab, membersTab, servicesTab, quickbooksTab, operationsTab, backendTab],
};
