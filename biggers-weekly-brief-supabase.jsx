import { useState, useEffect } from "react";
import { createClient } from "@supabase/supabase-js";

const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

const getWeekBounds = (date) => {
  const d = new Date(date);
  const day = d.getDay();
  const monday = new Date(d);
  monday.setDate(d.getDate() - (day === 0 ? 6 : day - 1));
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return { monday, sunday };
};
const fmt = (d) => d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
const getEffectiveDate = () => { const now = new Date(); return now.getDay() === 0 ? new Date(now.getTime() + 86400000) : now; };
const THIS_WEEK = () => { const b = getWeekBounds(getEffectiveDate()); return { monday: b.monday, sunday: b.sunday, label: `${fmt(b.monday)} – ${fmt(b.sunday)}` }; };
const PRIOR_YEAR_WEEK = () => { const base = getEffectiveDate(); const py = new Date(base); py.setDate(py.getDate() - 364); const b = getWeekBounds(py); return { monday: b.monday, sunday: b.sunday, label: `${fmt(b.monday)} – ${fmt(b.sunday)}` }; };
const PRIOR_WEEK = () => { const base = getEffectiveDate(); const pw = new Date(base); pw.setDate(pw.getDate() - 7); const b = getWeekBounds(pw); return { monday: b.monday, sunday: b.sunday, label: `${fmt(b.monday)} – ${fmt(b.sunday)}` }; };
const PRIOR_YEAR_PRIOR_WEEK = () => { const base = getEffectiveDate(); const py = new Date(base); py.setDate(py.getDate() - 371); const b = getWeekBounds(py); return { monday: b.monday, sunday: b.sunday, label: `${fmt(b.monday)} – ${fmt(b.sunday)}` }; };
const weekKeyFromMonday = (mon) => { const jan1 = new Date(mon.getFullYear(), 0, 1); const week = Math.ceil(((mon - jan1) / 86400000 + jan1.getDay() + 1) / 7); return `${mon.getFullYear()}-W${String(week).padStart(2, "0")}`; };
const WEEK_KEY = () => { const now = new Date(); const base = now.getDay() === 0 ? new Date(now.getTime() + 86400000) : now; return weekKeyFromMonday(getWeekBounds(base).monday); };
const WEEK_LABEL = () => { const now = new Date(); const base = now.getDay() === 0 ? new Date(now.getTime() + 86400000) : now; const b = getWeekBounds(base); return `${fmt(b.monday)} – ${fmt(b.sunday)}`; };
const getPastWeekKeys = (n) => { const keys = []; const now = new Date(); for (let i = 0; i < n; i++) { const d = new Date(now); d.setDate(d.getDate() - i * 7); const bounds = getWeekBounds(d); keys.push({ key: weekKeyFromMonday(bounds.monday), label: `${fmt(bounds.monday)} – ${fmt(bounds.sunday)}` }); } return keys; };
const isFirstMonday = () => { const d = new Date(); return d.getDay() === 1 && d.getDate() <= 7; };
const getUpcomingHolidays = () => {
  const today = new Date(); today.setHours(0,0,0,0);
  const y = today.getFullYear();
  // nth weekday helper: e.g. nthWeekday(y, 5, 0, 2) = 2nd Sunday in June
  const nthWeekday = (year, month, dow, n) => { const d = new Date(year, month, 1); const diff = (dow - d.getDay() + 7) % 7; d.setDate(1 + diff + (n-1)*7); return d; };
  const lastWeekday = (year, month, dow) => { const d = new Date(year, month+1, 0); const diff = (d.getDay() - dow + 7) % 7; d.setDate(d.getDate() - diff); return d; };
  const fixed = (month, day, name) => ({ name, date: new Date(y, month, day) });
  const holidays = [
    fixed(0,  1,  "New Year's Day"),
    fixed(1,  14, "Valentine's Day"),
    { name: "St. Patrick's Day",   date: new Date(y, 2, 17) },
    { name: "Easter",              date: (() => { const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*m+114)/31),dy=((h+l-7*m+114)%31)+1; return new Date(y,mo-1,dy); })() },
    { name: "Mother's Day",        date: nthWeekday(y, 4, 0, 2) },
    { name: "Memorial Day",        date: lastWeekday(y, 4, 1) },
    { name: "Father's Day",        date: nthWeekday(y, 5, 0, 3) },
    fixed(6,  4,  "4th of July"),
    { name: "Labor Day",           date: nthWeekday(y, 8, 1, 1) },
    { name: "Columbus Day",        date: nthWeekday(y, 9, 1, 2) },
    fixed(10, 11, "Veterans Day"),
    { name: "Thanksgiving",        date: nthWeekday(y, 10, 4, 4) },
    fixed(11, 24, "Christmas Eve"),
    fixed(11, 25, "Christmas Day"),
    fixed(11, 31, "New Year's Eve"),
    // next year rollover
    { name: "New Year's Day",      date: new Date(y+1, 0, 1) },
    { name: "Valentine's Day",     date: new Date(y+1, 1, 14) },
    { name: "Mother's Day",        date: nthWeekday(y+1, 4, 0, 2) },
  ];
  const inWeek  = holidays.filter(h => { const d=(h.date-today)/86400000; return d>=0 && d<=7; });
  const inMonth = holidays.filter(h => { const d=(h.date-today)/86400000; return d>7  && d<=35; });
  const fmtH = (h) => `${h.name} (${h.date.toLocaleDateString("en-US",{month:"short",day:"numeric"})})`;
  const weekPart  = inWeek.length  ? ` Holidays in the next 7 days: ${inWeek.map(fmtH).join(", ")}.`  : "";
  const monthPart = inMonth.length ? ` Coming up in the next month: ${inMonth.map(fmtH).join(", ")}.` : "";
  return weekPart + monthPart;
};
const isBriefDay = () => { const d = new Date().getDay(); return d === 0 || d === 1; };
const daysUntil = (dueDateStr) => { if (!dueDateStr) return null; const due = new Date(dueDateStr + "T00:00:00"); const today = new Date(); today.setHours(0, 0, 0, 0); return Math.ceil((due - today) / 86400000); };
const THIRTY_DAYS_AGO = (() => { const d = new Date(); d.setDate(d.getDate() - 30); return d; })();
const mondayOfWeekKey = (weekKey) => { const [ys, ws] = weekKey.split("-W"); const year = parseInt(ys), wk = parseInt(ws); const jan1 = new Date(year, 0, 1); const approx = (wk - 1) * 7 - jan1.getDay(); for (let o = -7; o <= 7; o++) { const c = new Date(year, 0, 1 + approx + o); if (c.getDay() === 1 && weekKeyFromMonday(c) === weekKey) return c; } return null; };
const priorWeekOf = (weekKey) => { const mon = mondayOfWeekKey(weekKey); if (!mon) return null; const pm = new Date(mon); pm.setDate(mon.getDate() - 7); return weekKeyFromMonday(pm); };
// mondayOfWeekKey returns a Date; this gives the "YYYY-MM-DD" string form (matches agenda_items.week_of / weekEndDate/dateInWeek's expected input).
const weekOfDateStrFromWeekKey = (weekKey) => { const mon = mondayOfWeekKey(weekKey); return mon ? mon.toISOString().split("T")[0] : null; };

const CEO_PIN = "9999";
const OWNERSHIP_USERS = {
  andrew: { pin: "9997", label: "Andrew Cameron", role: "Ownership Partner", color: "#2d4a1e" },
  wells:  { pin: "9998", label: "Wells Struble",  role: "Ownership Partner", color: "#1e2d4a" },
};
const MANAGERS = {
  tamara: { pin: "1001", label: "Tamara Thomas",     role: "GM, Market Street",          color: "#1a4a2e" },
  quinn:  { pin: "1002", label: "Quinn Miller",      role: "GM, Carolina Beach Road",    color: "#1a2e5c" },
  mason:  { pin: "1003", label: "Mason G.",           role: "Bar Manager",                color: "#5c2d0e" },
  emily:  { pin: "1004", label: "Emily Bailey",      role: "Kitchen Operations Manager", color: "#4a1a3a" },
  kate:   { pin: "1005", label: "Kate Wade",         role: "Delivery Manager",           color: "#1a3a4a" },
  ashley: { pin: "1006", label: "Ashley Massengill", role: "Marketing & CX Manager",     color: "#3a2800" },
};

// ── SUPABASE: OPEN ITEMS ──────────────────────────────────────────────────────
async function getOpenItems(managerId) {
  try { const { data } = await supabase.from("open_items").select("*").eq("manager_id", managerId).not("added_by", "eq", "granola").not("added_by", "eq", "telegram").not("added_by", "eq", "email").not("added_by", "eq", "ownership_proposal").order("created_at", { ascending: true }); return data || []; } catch { return []; }
}
async function addOpenItem(managerId, itemText, dueDate, addedBy, taskGroupId) {
  try { const payload = { manager_id: managerId, item_text: itemText, due_date: dueDate, added_by: addedBy, week_added: WEEK_KEY(), completed: false }; if (taskGroupId) payload.task_group_id = taskGroupId; const { data, error } = await supabase.from("open_items").insert(payload).select().single(); if (error) throw error; return data; } catch (e) { console.error(e); return null; }
}
async function completeOpenItem(itemId) {
  try {
    const now = new Date().toISOString();
    await supabase.from("open_items").update({ completed: true, completed_at: now }).eq("id", itemId);
    const { data: item } = await supabase.from("open_items").select("task_group_id").eq("id", itemId).single();
    if (item?.task_group_id) { await supabase.from("open_items").update({ completed: true, completed_at: now }).eq("task_group_id", item.task_group_id).neq("id", itemId); }
  } catch (e) { console.error(e); }
}
async function uncompleteOpenItem(itemId) {
  try {
    await supabase.from("open_items").update({ completed: false, completed_at: null }).eq("id", itemId);
    const { data: item } = await supabase.from("open_items").select("task_group_id").eq("id", itemId).single();
    if (item?.task_group_id) { await supabase.from("open_items").update({ completed: false, completed_at: null }).eq("task_group_id", item.task_group_id).neq("id", itemId); }
  } catch (e) { console.error(e); }
}
async function deleteOpenItem(itemId) {
  try { await supabase.from("open_items").delete().eq("id", itemId); } catch (e) { console.error(e); }
}
async function updateOpenItem(itemId, itemText, dueDate) {
  const fields = {};
  if (itemText !== undefined) fields.item_text = itemText;
  if (dueDate !== undefined) fields.due_date = dueDate || null;
  try { await supabase.from("open_items").update(fields).eq("id", itemId); } catch (e) { console.error(e); }
}
async function getGranolaQueue() {
  try { const { data } = await supabase.from("open_items").select("*").in("added_by", ["granola", "telegram", "ownership_proposal", "email"]).eq("completed", false).order("created_at", { ascending: true }); return data || []; } catch { return []; }
}
async function approveGranolaItem(id, managerId, dueDate) {
  try { await supabase.from("open_items").update({ added_by: "ceo", manager_id: managerId, due_date: dueDate || null }).eq("id", id); } catch (e) { console.error(e); }
}
async function approveGranolaItemVisible(id) {
  try { await supabase.from("open_items").update({ added_by: "granola-approved" }).eq("id", id); } catch (e) { console.error(e); }
}
async function reassignGranolaItem(id, newManagerId) {
  try { await supabase.from("open_items").update({ manager_id: newManagerId }).eq("id", id); } catch (e) { console.error(e); }
}

// ── SUPABASE: THREAD SNOOZE ───────────────────────────────────────────────────
async function snoozeThread(id, days) {
  const d = new Date(); d.setDate(d.getDate() + days);
  const snoozedUntil = d.toISOString().split("T")[0];
  try { await supabase.from("strategic_threads").update({ snoozed_until: snoozedUntil, updated_at: new Date().toISOString() }).eq("id", id); return snoozedUntil; } catch (e) { console.error(e); return null; }
}
async function clearThreadSnooze(id) {
  try { await supabase.from("strategic_threads").update({ snoozed_until: null, updated_at: new Date().toISOString() }).eq("id", id); } catch (e) { console.error(e); }
}

// ── SUPABASE: CEO NOTES ───────────────────────────────────────────────────────
async function getCEONote(managerId) {
  try { const { data } = await supabase.from("ceo_notes").select("*").eq("manager_id", managerId).maybeSingle(); return data; } catch { return null; }
}
async function dismissCEONote(managerId) {
  try { await supabase.from("ceo_notes").update({ dismissed: true }).eq("manager_id", managerId); } catch (e) { console.error(e); }
}

// ── SUPABASE: DEV FOCUS ───────────────────────────────────────────────────────
async function getDevFocus(managerId) {
  try { const { data } = await supabase.from("dev_focus").select("*").eq("manager_id", managerId).maybeSingle(); return data; } catch { return null; }
}
async function saveDevFocus(managerId, focusText) {
  try { await supabase.from("dev_focus").upsert({ manager_id: managerId, focus_text: focusText, updated_at: new Date().toISOString() }, { onConflict: "manager_id" }); } catch (e) { console.error(e); }
}

// ── SUPABASE: SUBMISSIONS ─────────────────────────────────────────────────────
async function saveSub(id, data) {
  try { await supabase.from("submissions").upsert({ manager_id: id, week_key: WEEK_KEY(), data: { ...data, ts: new Date().toISOString(), week: WEEK_KEY(), id } }, { onConflict: "manager_id,week_key" }); } catch (e) { console.error(e); }
}
async function updateSub(id, weekKey, data) {
  try { await supabase.from("submissions").update({ data }).eq("manager_id", id).eq("week_key", weekKey); } catch (e) { console.error(e); }
}
async function getSub(id, week) {
  try { const { data } = await supabase.from("submissions").select("data").eq("manager_id", id).eq("week_key", week).maybeSingle(); return data ? data.data : null; } catch { return null; }
}
async function getAllForWeek(weekKey) {
  const out = {};
  for (const id of Object.keys(MANAGERS)) out[id] = await getSub(id, weekKey);
  return out;
}
async function getAllSubsForManager(managerId) {
  const { data, error } = await supabase.from("submissions").select("id, week_key, data, created_at").eq("manager_id", managerId).order("week_key", { ascending: false });
  if (error) return [];
  return data || [];
}

// ── SUPABASE: STRATEGIC THREADS ──────────────────────────────────────────────
async function getStrategicThreads() {
  try { const { data } = await supabase.from("strategic_threads").select("*").in("status", ["pending", "active", "paused", "complete", "cancelled", "closed"]).order("updated_at", { ascending: false }); return data || []; } catch { return []; }
}
async function addStrategicThread(title, description, openQuestions, horizon) {
  try { const { data, error } = await supabase.from("strategic_threads").insert({ title, description: description || null, open_questions: openQuestions || null, horizon: horizon || "long_term", status: "active", source: "manual" }).select().single(); if (error) throw error; return data; } catch (e) { console.error(e); return null; } }
async function addPendingThread(title, description, openQuestions, horizon, source) {
  try { const { data, error } = await supabase.from("strategic_threads").insert({ title, description: description || null, open_questions: openQuestions || null, horizon: horizon || "long_term", status: "pending", source: source || "manual" }).select().single(); if (error) throw error; return data; } catch (e) { console.error(e); return null; } }
async function updateStrategicThread(id, updates) {
  try { await supabase.from("strategic_threads").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", id); } catch (e) { console.error(e); }
}
async function deleteStrategicThread(id) {
  try { await supabase.from("strategic_threads").delete().eq("id", id); } catch (e) { console.error(e); }
}

// ── SUPABASE: THREAD NOTES ───────────────────────────────────────────────────
async function getThreadNotes(threadId) {
  try { const { data } = await supabase.from("thread_notes").select("*").eq("thread_id", threadId).not("note_type", "eq", "advisor").eq("status", "active").order("created_at", { ascending: true }); return data || []; } catch { return []; }
}
async function getAdvisorNotes(threadId) {
  try { const { data } = await supabase.from("thread_notes").select("*").eq("thread_id", threadId).eq("note_type", "advisor").eq("status", "active").order("created_at", { ascending: false }); return data || []; } catch { return []; }
}
async function getPendingThreadNotes() {
  try { const { data } = await supabase.from("thread_notes").select("*").eq("status", "pending").order("created_at", { ascending: true }); return data || []; } catch { return []; }
}
async function approvePendingThreadNote(id) {
  try { await supabase.from("thread_notes").update({ status: "active", updated_at: new Date().toISOString() }).eq("id", id); } catch (e) { console.error(e); }
}
async function declinePendingThreadNote(id) {
  try { await supabase.from("thread_notes").delete().eq("id", id); } catch (e) { console.error(e); }
}
async function addThreadNote(threadId, noteText, noteType, parentId) {
  try { const { data, error } = await supabase.from("thread_notes").insert({ thread_id: threadId, note_text: noteText, note_type: noteType || "note", parent_id: parentId || null, status: "active" }).select().single(); if (error) throw error; return data; } catch (e) { console.error(e); return null; } }
async function updateThreadNote(id, updates) {
  try { await supabase.from("thread_notes").update({ ...updates, updated_at: new Date().toISOString() }).eq("id", id); } catch (e) { console.error(e); }
}
async function resolveThreadNote(id, resolvedAnswer) {
  try { await supabase.from("thread_notes").update({ resolved: true, resolved_at: new Date().toISOString(), resolved_answer: resolvedAnswer || null, updated_at: new Date().toISOString() }).eq("id", id); } catch (e) { console.error(e); }
}
async function deleteThreadNote(id) {
  try {
    const { error } = await supabase.from("thread_notes").delete().eq("id", id);
    if (error) { console.error("deleteThreadNote error:", error); return { error }; }
    return { error: null };
  } catch (e) { console.error(e); return { error: e }; }
}

// ── SUPABASE: DISMISSED ESCALATIONS ──────────────────────────────────────────
async function getDismissedEscalations() {
  try { const { data, error } = await supabase.from("dismissed_escalations").select("manager_id, week_key"); if (error) { console.error("getDismissedEscalations error:", error); return []; } return data || []; } catch (e) { console.error("getDismissedEscalations exception:", e); return []; }
}
async function dismissEscalation(managerId, weekKey) {
  try { const { error } = await supabase.from("dismissed_escalations").upsert({ manager_id: managerId, week_key: weekKey }, { onConflict: "manager_id,week_key" }); if (error) console.error("dismissEscalation error:", error); } catch (e) { console.error("dismissEscalation exception:", e); }
}

// ── SUPABASE: DASHBOARD ACTIVITY ─────────────────────────────────────────────
async function logDashboardAccess(managerId) {
  try { await supabase.from("dashboard_activity").insert({ manager_id: managerId, accessed_at: new Date().toISOString() }); } catch (e) { console.error(e); }
}

// ── MEETING AGENDAS ───────────────────────────────────────────────────────────
const MEETING_TYPES = ["tamara", "quinn", "mason", "emily", "kate", "ashley", "ownership"];
const MEETING_LABEL = (mt) => mt === "ownership" ? "Ownership Meeting" : (MANAGERS[mt]?.label || mt);
const CURRENT_AGENDA_WEEK = () => { const mon = THIS_WEEK().monday; return mon.toISOString().split("T")[0]; };
// agenda_items.week_of is a plain "YYYY-MM-DD" Monday date; submissions are keyed by week_key ("YYYY-Wnn").
// This converts one to the other so the agenda card can pull the right week's brief submission.
const weekKeyFromDateStr = (weekOf) => weekKeyFromMonday(new Date(weekOf + "T00:00:00"));
const weeksBetween = (earlierDateStr, laterDateStr) => Math.round((new Date(laterDateStr + "T00:00:00") - new Date(earlierDateStr + "T00:00:00")) / (7 * 86400000));
const weekEndDate = (weekOf) => { const d = new Date(weekOf + "T00:00:00"); d.setDate(d.getDate() + 6); return d.toISOString().split("T")[0]; };
// True if an ISO timestamp's date portion falls within [weekOf, weekOf+6] inclusive — used to scope
// completed action items / closed discussion topics to a specific week for the History section.
const dateInWeek = (isoTimestamp, weekOf) => { if (!isoTimestamp) return false; const d = isoTimestamp.slice(0, 10); return d >= weekOf && d <= weekEndDate(weekOf); };
const weekRangeLabel = (weekOf) => { const d = new Date(weekOf + "T00:00:00"); const end = new Date(d); end.setDate(d.getDate() + 6); return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`; };

// Manager preview timing: JS Date.getDay() — Sun=0, Mon=1, Tue=2, Wed=3
const MEETING_DAY = { tamara: 1, emily: 1, mason: 1, kate: 2, ashley: 2, quinn: 3 };
const isOddISOWeek = () => { const wk = parseInt(weekKeyFromMonday(THIS_WEEK().monday).split("-W")[1], 10); return wk % 2 === 1; };
// Preview is visible the day before the meeting through the meeting day itself (day-granularity, matches the brief's existing "day before" convention).
const shouldShowAgendaPreview = (managerId) => {
  const meetingDay = MEETING_DAY[managerId];
  if (meetingDay === undefined) return false;
  if (managerId === "mason" && !isOddISOWeek()) return false;
  const today = new Date().getDay();
  return today === meetingDay || today === meetingDay - 1;
};

// Fixed discussion-topic taxonomy — a small inline tag on each topic rather than full sub-headings,
// since the AGENDA DISCUSSION TOPIC BAR keeps this list sparse (often 1-3 items/meeting) and fixed
// headings would mostly render empty. Chip color comes from the theme's role tokens, not a rainbow.
const AGENDA_CATEGORIES = {
  staffing:   { label: "Staffing & Scheduling",  bg: "#e6f1fb", fg: "#0c447c" },
  sales:      { label: "Sales & Merchandising",  bg: "#eaf3de", fg: "#27500a" },
  facilities: { label: "Facilities & Equipment", bg: "#faeeda", fg: "#633806" },
  customer:   { label: "Customer Experience",    bg: "#fbeaf0", fg: "#72243e" },
  marketing:  { label: "Marketing & Brand",      bg: "#eeedfe", fg: "#3c3489" },
  strategic:  { label: "Strategic / Ownership",  bg: "#faece7", fg: "#712b13" },
};
const CategorySelect = ({ value, onChange }) => (
  <select value={value} onChange={e => onChange(e.target.value)} style={{ fontSize: 12, padding: "5px 8px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff" }}>
    <option value="">No category</option>
    {Object.entries(AGENDA_CATEGORIES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
  </select>
);
// Lets the CEO move a proposed topic to a different manager's meeting before approving it —
// the auto-scan can misjudge who a topic belongs to, this is the correction path.
const MeetingSelect = ({ value, onChange }) => (
  <select value={value} onChange={e => onChange(e.target.value)} style={{ fontSize: 12, padding: "5px 8px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff" }}>
    {MEETING_TYPES.map(mt => <option key={mt} value={mt}>{MEETING_LABEL(mt)}</option>)}
  </select>
);
const CategoryChip = ({ category }) => {
  const c = AGENDA_CATEGORIES[category];
  if (!c) return null;
  return <span style={{ marginLeft: 8, fontSize: 9, fontWeight: 600, padding: "2px 7px", borderRadius: 3, background: c.bg, color: c.fg }}>{c.label}</span>;
};
// Compact inline empty-state note — the shared `.empty` class (48px vertical padding) is meant for a
// whole tab/screen being empty; reusing it per-section inside a dense card is what made agendas feel
// enormous on quiet weeks. This is the same information at 1/8th the height.
const EmptyNote = ({ children }) => <div style={{ padding: "4px 0 8px", color: "var(--ink4)", fontSize: 13 }}>{children}</div>;

// ── SUPABASE: AGENDA ITEMS ────────────────────────────────────────────────────
async function getAgendaItems(meetingType, weekOf) {
  try { const { data } = await supabase.from("agenda_items").select("*").eq("meeting_type", meetingType).eq("week_of", weekOf).order("created_at", { ascending: true }); return data || []; } catch { return []; }
}
// Living view: every agenda_items row for this meeting, regardless of week_of.
// Pending (proposed) and open (approved && !resolved) topics are "living" — they carry forward
// until explicitly acted on, same philosophy as open_items. Closed items (rejected / resolved)
// are kept here too so the card can show a cumulative history log.
async function getAllAgendaItemsForMeeting(meetingType) {
  try { const { data } = await supabase.from("agenda_items").select("*").eq("meeting_type", meetingType).order("week_of", { ascending: true }); return data || []; } catch { return []; }
}
async function getAgendaWeeks(meetingType) {
  try { const { data } = await supabase.from("agenda_items").select("week_of").eq("meeting_type", meetingType).order("week_of", { ascending: false }); if (!data) return []; return [...new Set(data.map(r => r.week_of))]; } catch { return []; }
}
async function addAgendaItem(meetingType, itemText, source, status, weekOf, category) {
  try { const { data, error } = await supabase.from("agenda_items").insert({ meeting_type: meetingType, item_text: itemText, source: source || "manual", status: status || "approved", week_of: weekOf || CURRENT_AGENDA_WEEK(), category: category || null }).select().single(); if (error) throw error; return data; } catch (e) { console.error(e); return null; }
}
async function updateAgendaItem(id, itemText, category) {
  try { const fields = { item_text: itemText, updated_at: new Date().toISOString() }; if (category !== undefined) fields.category = category || null; await supabase.from("agenda_items").update(fields).eq("id", id); } catch (e) { console.error(e); }
}
async function setAgendaItemStatus(id, status) {
  try { await supabase.from("agenda_items").update({ status, updated_at: new Date().toISOString() }).eq("id", id); } catch (e) { console.error(e); }
}
// Reassigns a proposed topic to a different manager's meeting — used when the auto-scan
// (or the CEO) guesses wrong about whose agenda a topic belongs on.
async function updateAgendaItemMeeting(id, meetingType) {
  try { await supabase.from("agenda_items").update({ meeting_type: meetingType, updated_at: new Date().toISOString() }).eq("id", id); } catch (e) { console.error(e); }
}
async function deleteAgendaItem(id) {
  try { await supabase.from("agenda_items").delete().eq("id", id); } catch (e) { console.error(e); }
}
async function toggleAgendaVisibility(id, visible) {
  try { await supabase.from("agenda_items").update({ manager_visible: visible, updated_at: new Date().toISOString() }).eq("id", id); } catch (e) { console.error(e); }
}
async function getAgendaQueue() {
  try { const { data } = await supabase.from("agenda_items").select("*").eq("status", "proposed").order("created_at", { ascending: true }); return data || []; } catch { return []; }
}
// Closes out a discussion topic ("it was talked about, we're done with it") without deleting it —
// it drops out of the living Discussion Topics list and into the Closed history log.
async function resolveAgendaItem(id) {
  try { await supabase.from("agenda_items").update({ resolved: true, resolved_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", id); } catch (e) { console.error(e); }
}
async function reopenAgendaItem(id) {
  try { await supabase.from("agenda_items").update({ resolved: false, resolved_at: null, updated_at: new Date().toISOString() }).eq("id", id); } catch (e) { console.error(e); }
}
async function toggleOpenItemVisibility(id, visible) {
  try { await supabase.from("open_items").update({ manager_visible: visible }).eq("id", id); } catch (e) { console.error(e); }
}

// ── DISPLAY HELPERS ───────────────────────────────────────────────────────────
// Strip currency symbols, commas, and percent signs before parsing to number.
// Handles cases where managers type "$11,200" or "9.2%" into numeric fields.
function parseNum(v) {
  if (v == null || v === "") return NaN;
  return Number(String(v).replace(/[$,%]/g, "").trim());
}

// ── QUESTIONS ─────────────────────────────────────────────────────────────────
const LEADERSHIP = [
  { id: "team_coaching", label: "Who needed direct coaching this week and what specifically did you address?", type: "textarea", good: "Jordan was walking past customers who looked lost. I pulled her aside after the shift, described exactly what I saw, and we role-played the correct approach twice. She executed it correctly the next morning.", bad: "I talked to a couple team members about customer service." },
  { id: "standard_slip", label: "Where did the standard slip this week and how did you address it in the moment?", type: "textarea", good: "The east wall display was picked over and not restocked until 2pm Saturday. I coached the hospitality lead on floor monitoring cadence and added a display check to the hourly walk.", bad: "Things were mostly good. A couple small moments where things got messy." },
  { id: "obstacle", label: "What is the biggest unresolved problem heading into next week?", type: "textarea", good: "Two open shifts on Saturday with no qualified covers identified yet. If not resolved by Wednesday the floor will be understaffed on our highest volume day.", bad: "Just the usual stuff. Nothing too serious." },
  { id: "obstacle_followup", label: "Does this obstacle need a decision or resource from ownership to move forward?", type: "select", options: ["No, I can resolve it", "Yes, needs CEO input"] },
  { id: "forward_bridge", label: "Is there anything you are going to do differently this week?", type: "textarea", hint: "If nothing, write 'none'", good: "I coached reactively all week instead of setting expectations at Monday's huddle. This week I am opening Monday with the two specific standards I need the team to execute and naming the person responsible for each. No more correcting after the fact.", bad: "Going to try to be more proactive overall." },
  { id: "escalation", label: "What do you need from ownership this week to move forward on anything?", type: "textarea", hint: "If nothing, write 'none'", good: "I need a decision on whether to approve Saturday overtime or pull from the CB team. I cannot resolve the staffing gap without one of those two options being approved.", bad: "Nothing right now." },
  { id: "marketing_interaction", label: "How did you interact with the marketing manager this week?", type: "textarea", good: "Ashley asked for floor highlights for Tuesday's post. I sent her three specific things happening this week by Sunday noon: the new jam selection, the cheese tasting Saturday, and the stone fruit display. She had content ready by Monday.", bad: "We talked a bit about social media." },
];

const ASHLEY_LEADERSHIP = [
  { id: "collab_manager", label: "Which manager did you collaborate with most this week and was the handoff or output clean? Where was there friction or misalignment?", type: "textarea", good: "Worked most closely with Kate on delivery email copy. Handoff was clean — she gave me the product brief Monday morning and I had a draft back by noon. Friction point: she did not flag the strawberry inventory risk until after I had already written the hook around it. We need a standing check-in before I write.", bad: "Worked with a few managers this week. Things went okay overall." },
  { id: "input_quality", label: "Did you get what you needed from Kate and the unit managers to execute content and emails this week? If not, what was missing and how did you handle it?", type: "textarea", good: "Did not get Tamara's floor highlights until Wednesday which pushed the Tuesday post to Thursday. I flagged it to her directly and we agreed on a Sunday noon deadline for her to send me the top three things happening on the floor that week.", bad: "Mostly got what I needed. A few things came in late but I made it work." },
  { id: "brand_standard", label: "Where did you see something in the market, on social, or in any external communication this week that was off-brand? What did you do about it?", type: "textarea", good: "Quinn's team posted a photo to the CB location tag that used a generic stock-looking background. I messaged Quinn directly, explained why it missed, and offered to reshoot with the actual floor as the setting. She said yes and we scheduled it for Thursday.", bad: "Things looked mostly on brand this week." },
  { id: "self_development", label: "What did you learn this week that made you better at this job?", type: "textarea", good: "I tested posting the same Reel at 7am versus our usual noon slot. The 7am post got 40% more reach in the first two hours. I am shifting all weekday video posts to early morning going forward.", bad: "Learned a lot about content this week. Always improving." },
  { id: "obstacle", label: "What is the one thing heading into next week that is not resolved and needs a decision or resource to move forward?", type: "textarea", good: "I cannot build the fall content calendar without knowing the event lineup for September and October. That is Mason's lane. I need his confirmed event dates by Wednesday or the calendar will have gaps I am filling blind.", bad: "A few things still in progress. Should be fine." },
  { id: "obstacle_followup", label: "Does this obstacle need a decision or resource from ownership to move forward?", type: "select", options: ["No, I can resolve it", "Yes, needs CEO input"] },
  { id: "forward_bridge", label: "Is there anything you are going to do differently this week?", type: "textarea", hint: "If nothing, write 'none'", good: "I have been waiting for managers to send me content inputs instead of prompting them with a deadline. This week I am sending a one-line message to each manager Sunday night with exactly what I need from them and when.", bad: "Going to be more proactive about communication." },
  { id: "escalation", label: "What do you need from ownership this week to move forward on anything?", type: "textarea", hint: "If nothing, write 'none'", good: "Need a decision on whether we are running a Labor Day promotion. If yes, I need to know the offer and the budget by Tuesday to build the campaign. If no, I am planning organic content only.", bad: "Nothing right now." },
];

const ONGOING_ISSUES_Q = {
  id: "ongoing_issues", label: "What carried over unresolved from last week that affects this week?", type: "textarea", hint: "If nothing, write 'none'",
  good: "The Saturday staffing gap from last week is still open. I have one confirmed cover but need a second. If not resolved by Wednesday this becomes a floor risk for the weekend.",
  bad: "Not much carried over. Things are mostly resolved."
};

const MAINTENANCE_Q = { id: "maintenance", label: "Open maintenance or facility issues this week?", type: "textarea", placeholder: "Describe each issue and how long it has been open. Write 'none' if clear." };

const QUESTIONS = () => ({
  tamara: {
    kpis: [
      { id: "ly_sales",      label: `Sales — ${PRIOR_YEAR_WEEK().label}`,             type: "number", placeholder: "Clover → Reports → Sales Summary. Set date range to the dates above. e.g. 11400" },
      { id: "ly_labor_pct",  label: `Labor % — ${PRIOR_YEAR_WEEK().label}`,           type: "number", placeholder: "Homebase → Reports → Labor vs Sales. Set same date range. e.g. 10.8" },
      { id: "ly_txn_count",  label: `Transaction Count — ${PRIOR_YEAR_WEEK().label}`, type: "number", placeholder: "Clover → Reports → Transactions. Set date range. e.g. 312" },
      { id: "ly_avg_basket", label: `Avg Basket Size — ${PRIOR_YEAR_WEEK().label}`,   type: "number", placeholder: "Clover → Reports → Sales Summary. Divide total sales by transaction count. e.g. 36.50" },
      { id: "ly_top_cat",    label: `Top Selling Category — ${PRIOR_YEAR_WEEK().label}`, type: "text", placeholder: "Clover → Reports → Categories. e.g. Produce" },
    ],
    retrospective: [
      { id: "pw_sales",      label: `Total Sales — ${PRIOR_WEEK().label}`,                       type: "number", placeholder: "Last week total sales. Clover → Reports → Sales Summary. Set date range to the dates above. e.g. 11200" },
      { id: "pyp_sales",     label: `Total Sales — ${PRIOR_YEAR_PRIOR_WEEK().label}`,            type: "number", placeholder: "Prior year same week. Clover → Reports → Sales Summary. Set date range to dates above. e.g. 10800" },
      { id: "pw_labor_pct",  label: `Labor % — ${PRIOR_WEEK().label}`,                          type: "number", placeholder: "Last week labor %. Homebase → Reports → Labor vs Sales. e.g. 11.2" },
      { id: "pyp_labor_pct", label: `Labor % — ${PRIOR_YEAR_PRIOR_WEEK().label}`,               type: "number", placeholder: "Prior year same week labor %. Homebase → same report, set prior year date range. e.g. 10.8" },
      { id: "pw_txn_count",  label: `Transaction Count — ${PRIOR_WEEK().label}`,                type: "number", placeholder: "Last week transaction count. Clover → Reports → Transactions. e.g. 308" },
      { id: "pyp_txn_count", label: `Transaction Count — ${PRIOR_YEAR_PRIOR_WEEK().label}`,     type: "number", placeholder: "Prior year same week. Clover → Reports → Transactions. Set date range above. e.g. 290" },
      { id: "pw_avg_basket", label: `Avg Basket — ${PRIOR_WEEK().label}`,                       type: "number", placeholder: "Last week avg basket. Total sales ÷ transaction count. e.g. 37.20" },
      { id: "pyp_avg_basket",label: `Avg Basket — ${PRIOR_YEAR_PRIOR_WEEK().label}`,            type: "number", placeholder: "Prior year same week avg basket. e.g. 36.50" },
      { id: "pw_top_cat",    label: `Top Category — ${PRIOR_WEEK().label}`,                     type: "text",   placeholder: "Last week top category. Clover → Reports → Categories. e.g. Produce" },
      { id: "pyp_top_cat",   label: `Top Category — ${PRIOR_YEAR_PRIOR_WEEK().label}`,          type: "text",   placeholder: "Prior year same week top category. e.g. Produce" },
    ],
    narrative: [
      { id: "week_outlook", label: "Based on last year's numbers, what do you anticipate this year's numbers to look like?", type: "textarea", good: "Last year this week we did $11,400 with labor at 10.8%. Blueberries drove it. We have the same product coming in Tuesday. I am front-loading the blueberry display on the east wall and briefing the team Monday morning to talk them up actively. My target is $12,500.", bad: "Last year was a pretty good week so we will try to match it." },
      { id: "floor_focus", label: "What is the one thing about the floor this week that will most directly affect your number?", type: "textarea", good: "Saturday register coverage. We have a vendor market running simultaneously and need all four lanes staffed by 9am or we get line backup that drives people out before they finish shopping.", bad: "Just need the team focused and doing a good job." },
      { id: "basket_strategy", label: "What is your specific plan this week to increase average basket size?", type: "textarea", good: "Stone fruit and tomatoes are both peaking. I am setting up a caprese bundle display with both plus mozzarella from the cooler. Team is briefed to mention it during floor engagement. Target is to move average basket from $36 to $40.", bad: "We will try to upsell where we can." },
      { id: "customer_learning", label: "What did you learn from a customer this week that you would not have known without paying close attention?", type: "textarea", good: "A regular mentioned she switched from Saturdays to Thursdays because weekends got too crowded to shop comfortably. She is probably not alone. That is a weekday traffic signal worth acting on.", bad: "Customers seemed happy this week overall." },
      MAINTENANCE_Q,
      { id: "priorities", label: "Top 3 priorities this week. Each must be specific, owned by someone, and have a clear completion point.", type: "textarea", good: "1. Tamara: Confirm Saturday staffing by Wednesday EOD.\n2. Noelle: East wall display reset daily by 11am and checked at 2pm.\n3. Tamara: One-on-one with Marcus Tuesday to begin shift leadership development.", bad: "1. Keep floor running well. 2. Work on staffing. 3. Train team." },
    ],
    leadership: LEADERSHIP,
  },

  quinn: {
    kpis: [
      { id: "ly_sales",      label: `Sales — ${PRIOR_YEAR_WEEK().label}`,                     type: "number", placeholder: "Clover → Reports → Sales Summary. Set date range to dates above. e.g. 6800" },
      { id: "ly_labor_pct",  label: `Labor % — ${PRIOR_YEAR_WEEK().label}`,                  type: "number", placeholder: "Homebase → Reports → Labor vs Sales. Set same dates. e.g. 13.2" },
      { id: "ly_txn_count",  label: `Transaction Count — ${PRIOR_YEAR_WEEK().label}`,         type: "number", placeholder: "Clover → Reports → Transactions. Set date range. e.g. 198" },
      { id: "ly_avg_basket", label: `Avg Basket Size — ${PRIOR_YEAR_WEEK().label}`,           type: "number", placeholder: "Clover total sales divided by transaction count. e.g. 34.00" },
      { id: "ly_top_cat",    label: `Top Selling Category — ${PRIOR_YEAR_WEEK().label}`,      type: "text",   placeholder: "Clover → Reports → Categories. e.g. Plants" },
    ],
    retrospective: [
      { id: "pw_sales",      label: `Total Sales — ${PRIOR_WEEK().label}`,                       type: "number", placeholder: "Last week total sales. Clover → Reports → Sales Summary. Set date range to dates above. e.g. 7200" },
      { id: "pyp_sales",     label: `Total Sales — ${PRIOR_YEAR_PRIOR_WEEK().label}`,            type: "number", placeholder: "Prior year same week. Clover → Reports → Sales Summary. Set date range above. e.g. 6800" },
      { id: "pw_labor_pct",  label: `Labor % — ${PRIOR_WEEK().label}`,                           type: "number", placeholder: "Last week labor %. Homebase → Reports → Labor vs Sales. e.g. 13.5" },
      { id: "pyp_labor_pct", label: `Labor % — ${PRIOR_YEAR_PRIOR_WEEK().label}`,               type: "number", placeholder: "Prior year same week. Set date range above. e.g. 13.2" },
      { id: "pw_txn_count",  label: `Transaction Count — ${PRIOR_WEEK().label}`,                type: "number", placeholder: "Last week transaction count. Clover → Reports → Transactions. e.g. 202" },
      { id: "pyp_txn_count", label: `Transaction Count — ${PRIOR_YEAR_PRIOR_WEEK().label}`,     type: "number", placeholder: "Prior year same week. e.g. 198" },
      { id: "pw_avg_basket", label: `Avg Basket — ${PRIOR_WEEK().label}`,                       type: "number", placeholder: "Last week avg basket. Total sales ÷ transaction count. e.g. 35.60" },
      { id: "pyp_avg_basket",label: `Avg Basket — ${PRIOR_YEAR_PRIOR_WEEK().label}`,            type: "number", placeholder: "Prior year same week avg basket. e.g. 34.00" },
      { id: "pw_top_cat",    label: `Top Category — ${PRIOR_WEEK().label}`,                     type: "text",   placeholder: "Last week top category. Clover → Reports → Categories. e.g. Plants" },
      { id: "pyp_top_cat",   label: `Top Category — ${PRIOR_YEAR_PRIOR_WEEK().label}`,          type: "text",   placeholder: "Prior year same week top category. e.g. Plants" },
    ],
    narrative: [
      { id: "week_outlook", label: "Based on last year's numbers, what do you anticipate this year's numbers to look like?", type: "textarea", good: "Last year CB did $6,800 this week driven by spring plant sales. Same hanging basket inventory arrives Tuesday. I am setting up the outdoor plant area by Wednesday open and briefing the team on the top five varieties so they can answer care questions confidently. My target is $7,400.", bad: "Last year was decent. Hopefully we can match it." },
      { id: "andrew_lane", label: "What tasks did ownership need to assist with last week, if any?", type: "textarea", hint: "If none, write 'none'", good: "Ownership helped resolve the drainage issue in the plant area that was beyond my scope to fix directly. Everything else I handled independently.", bad: "A few things came up but we figured it out." },
      { id: "floor_focus", label: "What is the one thing about the floor this week that will most directly affect your number?", type: "textarea", good: "The outdoor plant area needs to be fully merchandised and staffed with someone who knows the product by Saturday open. If it is not ready we lose weekend plant buyers to a competitor who has their displays set.", bad: "Need everyone to do their jobs and stay focused on customers." },
      { id: "basket_strategy", label: "What is your specific plan this week to increase average basket size?", type: "textarea", good: "Spring plants and herb starters are both peaking. I am pairing herb starters with a recipe card near the register and briefing the team to mention them during checkout. Target is to move average basket from $34 to $38.", bad: "We will try to upsell where we can." },
      { id: "customer_learning", label: "What did you learn from a customer this week that you would not have known without paying close attention?", type: "textarea", good: "A regular mentioned she drives past two other stores to come to CB specifically for the plant selection. She named a competitor whose plant area has gotten worse. That is a positioning signal worth acting on — our plant knowledge and variety is a real differentiator.", bad: "Customers seemed happy this week overall." },
      MAINTENANCE_Q,
      { id: "priorities", label: "Top 3 priorities this week. Specific, owned by someone, with a clear completion point.", type: "textarea", good: "1. Quinn: Plant area fully set by Wednesday 9am.\n2. Preston: Restock hanging baskets daily by 8am Saturday and Sunday.\n3. Quinn: Resolve drainage issue with Andrew by Thursday EOD.", bad: "1. Plants. 2. Staffing. 3. Customer service." },
    ],
    leadership: LEADERSHIP,
  },

  mason: {
    kpis: [
      { id: "ly_bar_sales",    label: `Bar Sales — ${PRIOR_YEAR_WEEK().label}`,          type: "number", placeholder: "Clover → Reports → Sales Summary. Filter by Bar category. Set date range to dates above. e.g. 2900" },
      { id: "ly_labor_pct",    label: `Bar Labor % — ${PRIOR_YEAR_WEEK().label}`,        type: "number", placeholder: "Homebase → Reports → Labor vs Sales. Filter bar staff only. Set same dates. e.g. 21" },
      { id: "ly_events",       label: `Events or Music Nights Run — ${PRIOR_YEAR_WEEK().label}`, type: "number", placeholder: "How many paid or scheduled events ran that week. e.g. 2" },
      { id: "ly_top_seller",   label: `Top Selling Item — ${PRIOR_YEAR_WEEK().label}`,   type: "text",   placeholder: "Clover → Reports → Items. Filter bar category. e.g. Local IPA" },
      { id: "ly_bev_cost_pct", label: `Beverage Cost % — ${PRIOR_YEAR_WEEK().label}`,   type: "number", placeholder: "Add up that week's bar invoices. Divide by bar sales. Multiply by 100. e.g. 24" },
    ],
    retrospective: [
      { id: "pw_bar_sales",     label: `Bar Sales — ${PRIOR_WEEK().label}`,                       type: "number", placeholder: "Clover → Reports → Sales Summary. Filter by Bar category. Set date range to dates above. e.g. 3200" },
      { id: "pyp_bar_sales",    label: `Bar Sales — ${PRIOR_YEAR_PRIOR_WEEK().label}`,            type: "number", placeholder: "Prior year same week. Clover → Reports → Sales Summary. Filter by Bar category. Set date range above. e.g. 2900" },
      { id: "pw_labor_pct",     label: `Bar Labor % — ${PRIOR_WEEK().label}`,                     type: "number", placeholder: "Homebase → Reports → Labor vs Sales. Filter bar staff only. Set same dates. e.g. 18" },
      { id: "pyp_labor_pct",    label: `Bar Labor % — ${PRIOR_YEAR_PRIOR_WEEK().label}`,          type: "number", placeholder: "Prior year same week. Homebase → same report, filter bar staff, set prior year date range. e.g. 21" },
      { id: "pw_bev_cost_pct",  label: `Beverage Cost % — ${PRIOR_WEEK().label}`,                 type: "number", placeholder: "Add up last week's bar invoices. Divide by bar sales. Multiply by 100. e.g. 26" },
      { id: "pyp_bev_cost_pct", label: `Beverage Cost % — ${PRIOR_YEAR_PRIOR_WEEK().label}`,      type: "number", placeholder: "Prior year same week beverage cost %. e.g. 24" },
      { id: "pw_events",        label: `Events or Music Nights Run — ${PRIOR_WEEK().label}`,      type: "number", placeholder: "How many paid or scheduled events ran last week. e.g. 3" },
      { id: "pyp_events",       label: `Events or Music Nights Run — ${PRIOR_YEAR_PRIOR_WEEK().label}`, type: "number", placeholder: "Prior year same week event count. e.g. 2" },
      { id: "pw_top_seller",    label: `Top Selling Item — ${PRIOR_WEEK().label}`,                type: "text",   placeholder: "Clover → Reports → Items. Filter bar category. e.g. Frosé" },
      { id: "pyp_top_seller",   label: `Top Selling Item — ${PRIOR_YEAR_PRIOR_WEEK().label}`,     type: "text",   placeholder: "Prior year same week top seller. e.g. Local IPA" },
    ],
    narrative: [
      { id: "week_outlook", label: "Based on last year's numbers, what do you anticipate this year's numbers to look like?", type: "textarea", good: "Last year this week we did $2,900 with two music nights. Same schedule this year. I am promoting Thursday Run Club on Instagram by Wednesday and putting a drink special on the board Friday open to capture early traffic. Target is $3,400.", bad: "Should be similar to last year. We will see how it goes." },
      { id: "upcoming_events", label: `What holidays or local events are coming up that could affect bar traffic?${getUpcomingHolidays()} Also include local festivals, neighborhood events, or community gatherings in the area — not concerts or theater. Cover both the next 7 days and the next month.`, type: "textarea", good: "Next week: Azalea Festival runs Saturday and Sunday two blocks away — we typically see a 20 to 30 percent walk-in spike on Saturday afternoon. I am adding a third bar staff member Saturday and prepping a festival-day cocktail special. Next month: 4th of July falls on a Friday this year. I am planning a Thursday evening pre-celebration event and will have a patriotic cocktail menu ready by June 25.", bad: "Nothing major coming up that I know of." },
      { id: "revenue_per_event", label: "Did the event nights from the previous week underperform, overperform, or perform to standard, and why do you think they did?", type: "textarea", good: "Friday underperformed. The band did not promote on their own social which hurt early traffic. Saturday overperformed — the band drew a crowd by 3pm instead of 5pm. Earlier arrivals stay longer and spend more. I am adding social promotion as a requirement for future bookings.", bad: "Both nights were decent. Saturday was better." },
      MAINTENANCE_Q,
      { id: "customer_feedback_mason", label: "Did you receive any customer feedback this week about anything?", type: "textarea", hint: "If none, write 'none'", good: "A customer mentioned the bar felt loud and crowded on Friday night and said they might not come back during peak hours. Worth flagging — if that is a recurring sentiment it affects our repeat rate on weekends.", bad: "No complaints this week." },
      { id: "priorities", label: "Top 3 priorities this week. Specific, owned by someone, with a clear completion point.", type: "textarea", good: "1. Mason: Thursday band promotion posted by Tuesday noon.\n2. Mason: Build large group seating protocol and brief staff by Wednesday.\n3. Mason: Pull beverage cost report by Friday for CEO review.", bad: "1. Promote events. 2. Keep bar running well. 3. Watch costs." },
    ],
    leadership: [
      ...LEADERSHIP.filter(q => q.id !== "forward_bridge"),
      { id: "forward_bridge", label: "Is there anything you are going to do differently this week?", type: "textarea", hint: "If nothing, write 'none'", good: "Yes — I have been letting slow nights run without adjusting the floor. This week I am cutting one bar staff member early on nights where sales drop below $300 by 9pm instead of waiting until close.", bad: "Not really, things went well." },
    ],
  },

  emily: {
    kpis: [
      { id: "ly_kitchen_sales", label: `Kitchen Sales — ${PRIOR_YEAR_WEEK().label}`,        type: "number", placeholder: "Clover → Reports → Sales Summary. Filter Kitchen category. Set date range to dates above. e.g. 3800" },
      { id: "ly_labor_pct",     label: `Kitchen Labor % — ${PRIOR_YEAR_WEEK().label}`,      type: "number", placeholder: "Homebase → Reports → Labor vs Sales. Filter kitchen staff. Set same dates. e.g. 27" },
      { id: "ly_sysco",         label: `Sysco Invoice Total — ${PRIOR_YEAR_WEEK().label}`,  type: "number", placeholder: "Sysco.com → Order History. Find invoices from that week. Add them up. e.g. 1640" },
      { id: "ly_usfoods",       label: `US Foods Invoice Total — ${PRIOR_YEAR_WEEK().label}`, type: "number", placeholder: "USFoods.com → My Orders → Order History. Find invoices from that week. Add them up. e.g. 580" },
      { id: "ly_food_cost_pct", label: `Food Cost % — ${PRIOR_YEAR_WEEK().label}`,          type: "number", placeholder: "Add Sysco + US Foods invoice totals. Divide by kitchen sales. Multiply by 100. e.g. 31" },
      { id: "ly_top_seller",    label: `Top Selling Item — ${PRIOR_YEAR_WEEK().label}`,     type: "text",   placeholder: "Clover → Reports → Items. Filter kitchen category. e.g. Chicken Salad" },
    ],
    retrospective: [
      { id: "pw_kitchen_sales",  label: `Kitchen Sales — ${PRIOR_WEEK().label}`,              type: "number", placeholder: "Last week kitchen total sales. Clover → Reports → Sales Summary. Filter Kitchen. e.g. 3900" },
      { id: "pyp_kitchen_sales", label: `Kitchen Sales — ${PRIOR_YEAR_PRIOR_WEEK().label}`,   type: "number", placeholder: "Prior year same week. Clover → Reports → Sales Summary. Set date range above. e.g. 3600" },
      { id: "pw_labor_pct",      label: `Kitchen Labor % — ${PRIOR_WEEK().label}`,            type: "number", placeholder: "Last week kitchen labor %. Homebase → Filter kitchen staff. e.g. 26" },
      { id: "pyp_labor_pct",     label: `Kitchen Labor % — ${PRIOR_YEAR_PRIOR_WEEK().label}`, type: "number", placeholder: "Prior year same week. Set date range above. e.g. 28" },
      { id: "pw_food_cost_pct",  label: `Food Cost % — ${PRIOR_WEEK().label}`,                type: "number", placeholder: "Last week food cost. (Sysco + USFoods invoices) ÷ kitchen sales × 100. e.g. 31" },
      { id: "pyp_food_cost_pct", label: `Food Cost % — ${PRIOR_YEAR_PRIOR_WEEK().label}`,     type: "number", placeholder: "Prior year same week food cost %. e.g. 30" },
    ],
    narrative: [
      { id: "week_outlook", label: "Based on last year's numbers, what do you anticipate this week's kitchen output to look like?", type: "textarea", good: "Last year this week we did $3,800 with food cost at 31%. Chicken salad was the top seller because it was peak summer. Same product is available now. I am increasing batch size by 20% and adding a grab-and-go version to capture lunch traffic. Target is $4,200 with food cost under 30%.", bad: "Should be a similar week. Will try to do a little better." },
      { id: "market_floor_connection", label: "Is the kitchen menu this week built around what is peaking on the market floor? What specifically connects the two?", type: "textarea", good: "Tomatoes and basil are both peaking on the floor. I added a bruschetta special at the window and a caprese grab-and-go. Both use the same product Tamara is trying to move this week. We coordinated on Tuesday morning.", bad: "We try to use seasonal ingredients when we can." },
      { id: "waste_spoilage", label: "What was thrown out this week, what caused it, and what will you do differently?", type: "textarea", good: "About $80 in corn chowder that did not sell through. I over-produced Monday assuming weekend demand would carry it. It did not. I am cutting the Monday batch by half and making a second smaller batch Thursday instead.", bad: "A little waste but not too bad." },
      { id: "operational_issues", label: "What operational issues carried over from last week — packaging, equipment, prep, inventory — and what is the resolution plan?", type: "textarea", hint: "If none, write 'none'", good: "Two issues: ran out of 8oz soup containers mid-week and had to use a larger size which threw off pricing — reordered, arriving Thursday, adding container check to Monday prep list. Walk-in compressor is running loud, flagged to Sven, waiting on vendor call.", bad: "Nothing major this week." },
      { id: "customer_learning", label: "What did you learn from a customer this week that you would not have known without paying close attention?", type: "textarea", good: "A customer mentioned she comes specifically on Thursdays because the grab-and-go case is freshest then. She is probably not alone. That is a rotation signal worth acting on.", bad: "Customers seemed happy with the food this week." },
      { id: "priorities", label: "Top 3 priorities this week. Specific, owned by someone, with a clear completion point.", type: "textarea", good: "1. Emily: Increase chicken salad batch by 20% by Tuesday open.\n2. Emily: Pull food cost report by Thursday and flag anything over 32%.\n3. Emily: Coordinate with Tamara by Monday noon on what produce is peaking for this week's window special.", bad: "1. Keep kitchen running. 2. Watch food costs. 3. Make good food." },
    ],
    leadership: LEADERSHIP,
  },

  kate: {
    kpis: [
      { id: "ly_orders",          label: `Total Orders — ${PRIOR_YEAR_WEEK().label}`,               type: "number", placeholder: "Shopify → Analytics → Reports → Sales by date. Set date range to the dates above (same week last year). Total order count. e.g. 19" },
      { id: "ly_total_sales",     label: `Total Delivery Sales — ${PRIOR_YEAR_WEEK().label}`,       type: "number", placeholder: "Same Shopify report. Total sales column. Set date range to dates above. e.g. 1650" },
      { id: "ly_avg_order",       label: `Avg Order Value — ${PRIOR_YEAR_WEEK().label}`,            type: "number", placeholder: "Total sales ÷ total orders. Or Shopify → Analytics → Dashboard. Set date range to dates above. e.g. 86.84" },
      { id: "ly_top_2",           label: `2nd Top Selling Item — ${PRIOR_YEAR_WEEK().label}`,       type: "text",   placeholder: "Shopify → Analytics → Reports → Sales by product. Set date range to dates above. Second item by units sold. e.g. Blueberries" },
      { id: "ly_email_revenue",   label: `Revenue from Emails — ${PRIOR_YEAR_WEEK().label}`,        type: "number", placeholder: "e.g. 480", hint: "Shopify → Marketing → Campaigns. Find campaigns sent that week. Sum the 'Revenue' column." },
      { id: "ly_top_category",    label: `Top Category by Revenue — ${PRIOR_YEAR_WEEK().label}`,   type: "text",   placeholder: "Shopify → Analytics → Reports → Sales by product type. Set date range to dates above. Top category by total revenue. e.g. Produce" },
      { id: "ly_email2_open",     label: `Email 2 Open Rate % — ${PRIOR_YEAR_WEEK().label}`,       type: "number", placeholder: "Shopify Email → Campaigns. Find the second email sent that week. Open rate. e.g. 28" },
      { id: "ly_email2_ctr",      label: `Email 2 CTR % — ${PRIOR_YEAR_WEEK().label}`,             type: "number", placeholder: "Same campaign summary screen. CTR percentage. e.g. 3.9" },
      { id: "ly_cb_cogs",         label: `Est. CB Inventory Cost Used — ${PRIOR_YEAR_WEEK().label}`, type: "number", placeholder: "Estimate based on average unit cost of items pulled from CB that week. e.g. 580" },
    ],
    retrospective: [
      { id: "pw_orders",          label: `Total Orders — ${PRIOR_WEEK().label}`,                         type: "number", placeholder: "Shopify → Analytics → Reports → Sales by date. Set date range to dates above. Total order count. e.g. 22" },
      { id: "pyp_orders",         label: `Total Orders — ${PRIOR_YEAR_PRIOR_WEEK().label}`,              type: "number", placeholder: "Same Shopify report — set date range to the prior year dates above. e.g. 19" },
      { id: "pw_total_sales",     label: `Total Delivery Sales — ${PRIOR_WEEK().label}`,                 type: "number", placeholder: "Shopify total sales column. Set date range to dates above. e.g. 1820" },
      { id: "pyp_total_sales",    label: `Total Delivery Sales — ${PRIOR_YEAR_PRIOR_WEEK().label}`,      type: "number", placeholder: "Same Shopify report — set date range to prior year dates above. e.g. 1650" },
      { id: "pw_avg_order",       label: `Avg Order Value — ${PRIOR_WEEK().label}`,                      type: "number", placeholder: "Total sales ÷ total orders. Set date range to dates above. e.g. 82.73" },
      { id: "pyp_avg_order",      label: `Avg Order Value — ${PRIOR_YEAR_PRIOR_WEEK().label}`,           type: "number", placeholder: "Same calculation — set date range to prior year dates above. e.g. 86.84" },
      { id: "pw_fulfill",         label: `Fulfillment Rate % — ${PRIOR_WEEK().label}`,                   type: "number", placeholder: "Orders fully fulfilled ÷ total orders × 100. Set date range to dates above. e.g. 91" },
      { id: "pyp_fulfill",        label: `Fulfillment Rate % — ${PRIOR_YEAR_PRIOR_WEEK().label}`,        type: "number", placeholder: "Same calculation — set date range to prior year dates above. e.g. 88" },
      { id: "pw_items_per_order", label: `Avg Items Per Order — ${PRIOR_WEEK().label}`,                  type: "number", placeholder: "Total units sold ÷ total orders. Set date range to dates above. e.g. 6.8" },
      { id: "pyp_items_per_order",label: `Avg Items Per Order — ${PRIOR_YEAR_PRIOR_WEEK().label}`,       type: "number", placeholder: "Same calculation — set date range to prior year dates above. e.g. 6.2" },
      { id: "pw_top_1",           label: `Top Selling Item — ${PRIOR_WEEK().label}`,                     type: "text",   placeholder: "Shopify → Analytics → Sales by product. Set date range to dates above. Top item by units. e.g. Strawberries" },
      { id: "pyp_top_1",          label: `Top Selling Item — ${PRIOR_YEAR_PRIOR_WEEK().label}`,          type: "text",   placeholder: "Same report — set date range to prior year dates above. e.g. Blueberries" },
      { id: "pw_email1_open",     label: `Email 1 Open Rate % — ${PRIOR_WEEK().label}`,                  type: "number", placeholder: "Shopify Email → Campaigns. First email sent last week. Open rate. e.g. 34" },
      { id: "pyp_email1_open",    label: `Email 1 Open Rate % — ${PRIOR_YEAR_PRIOR_WEEK().label}`,       type: "number", placeholder: "Same campaign screen — find the first email from that prior year week. e.g. 31" },
      { id: "pw_email1_ctr",      label: `Email 1 CTR % — ${PRIOR_WEEK().label}`,                        type: "number", placeholder: "CTR = clicked ÷ delivered. Last week's first email. e.g. 5.2" },
      { id: "pyp_email1_ctr",     label: `Email 1 CTR % — ${PRIOR_YEAR_PRIOR_WEEK().label}`,             type: "number", placeholder: "Same calculation — prior year first email. e.g. 4.8" },
    ],
    narrative: [
      { id: "week_outlook", label: "Based on last year's numbers, what do you anticipate this year's numbers to look like?", type: "textarea", good: "Last year this week we did 19 orders at $86.84 average. Strawberries were the top seller and we have the same product available now. Last year I did not lead the email with a specific bundle. This week I am opening with a strawberry and kitchen item bundle and sending Email 1 on Wednesday at 10am instead of Thursday. Target is 24 orders at $90 average.", bad: "Should be a decent week. Will try to beat last year." },
      { id: "box_experience", label: "What did you put in boxes this week to deepen the customer relationship, and what response did you get?", type: "textarea", good: "Included a printed farmer card about the strawberry grower we source from. Two customers replied to the delivery email specifically mentioning the card. One said it was the reason she ordered again. Testing a seasonal recipe card next week.", bad: "Just the regular order this week. Will think about adding something next week." },
      { id: "box_idea", label: "Are there any new ideas for the box experience you want to test in the next two weeks? If so, what are they?", type: "textarea", hint: "If none, write 'none'", good: "A handwritten note for customers who have ordered three or more times with a piece of free produce included. Low cost, high personal impact. Builds the kind of loyalty that drives word of mouth. Want to start with our top 5 most frequent customers.", bad: "Maybe a flyer or something." },
      { id: "retention_action", label: "Did you do anything this week to bring back any customers who had not ordered recently?", type: "textarea", hint: "If none, write 'none'", good: "Identified 4 customers who ordered in March but not since. Sent a personal note through Shopify referencing what they ordered and letting them know their favorite strawberries are back. Two ordered within 48 hours.", bad: "Sent the regular email which goes to everyone on the list." },
      { id: "customer_feedback", label: "What customer feedback did you receive last week?", type: "textarea", good: "One customer emailed saying her box had a damaged container of soup. I replaced it same day with a credit and an extra item. She replied thanking me and said she will reorder. One customer asked why we do not carry oat milk — worth flagging to Emily.", bad: "No major complaints this week." },
      MAINTENANCE_Q,
      { id: "priorities", label: "Top 3 priorities this week. Specific, owned by someone, with a clear completion point.", type: "textarea", good: "1. Kate: Email 1 copy to Ashley by Monday 3pm for review. Final approved by Tuesday noon.\n2. Kate: Check inventory availability with Tamara Wednesday noon before orders close.\n3. Kate: Write and insert farmer cards into all boxes by Thursday pack time.", bad: "1. Get orders out. 2. Send emails. 3. Check inventory." },
    ],
    leadership: LEADERSHIP.filter(q => q.id !== "team_ready"),
    cohorts: [
      { id: "coh_new_awaiting",   label: "New — Awaiting 2nd Order",  type: "number", goodDir: "neutral", definition: "First and only order ever, placed within the last 30 days. Highest-leverage cohort — conversion to a 2nd order is the biggest known funnel leak.", query: "number_of_orders = 1 AND last_order_date >= -30d", placeholder: "e.g. 8" },
      { id: "coh_active_core",    label: "Active / Core",             type: "number", goodDir: "up",      definition: "2 or more orders in the last 30 days. Twice-monthly or better. Top tier — no automated email needed.", query: "orders_placed(count_at_least: 2, since: -30d) = true", placeholder: "e.g. 12" },
      { id: "coh_regular",        label: "Regular",                   type: "number", goodDir: "up",      definition: "1 order in the last 30 days AND 2+ orders in the last 90 days (not Active/Core). Roughly monthly — healthy baseline. No automated email needed.", query: "orders_placed(count_at_least: 1, since: -30d) = true AND orders_placed(count_at_least: 2, since: -90d) = true AND orders_placed(count_at_least: 2, since: -30d) != true", placeholder: "e.g. 18" },
      { id: "coh_one_done_stale", label: "One-and-Done, Stale",      type: "number", goodDir: "down",    definition: "Only 1 order ever, placed 31–120 days ago. Never reordered. Needs a feedback-seeking message, not a habit reminder — there was no habit to break.", query: "number_of_orders = 1 AND last_order_date <= -31d AND last_order_date >= -120d", placeholder: "e.g. 14" },
      { id: "coh_at_risk",        label: "At Risk",                   type: "number", goodDir: "down",    definition: "Last order 31–50 days ago AND 2+ orders in the last 120 days. Established habit just missed its window. Highest recovery odds — needs a simple check-in now.", query: "last_order_date <= -31d AND last_order_date >= -50d AND orders_placed(count_at_least: 2, since: -120d) = true", placeholder: "e.g. 6" },
      { id: "coh_lapsed",         label: "Lapsed",                    type: "number", goodDir: "down",    definition: "Last order 51–75 days ago AND 2+ orders in the last 150 days. Habit broken. At Risk check-in didn't land or came too late. Needs a stronger reason to return.", query: "last_order_date <= -51d AND last_order_date >= -75d AND orders_placed(count_at_least: 2, since: -150d) = true", placeholder: "e.g. 4" },
      { id: "coh_dormant",        label: "Dormant",                   type: "number", goodDir: "down",    definition: "Last order 76+ days ago. Catches everyone else including one-and-done customers whose order was 120+ days ago. Effectively inactive — seasonal or quarterly reactivation only.", query: "last_order_date <= -76d", placeholder: "e.g. 9" },
    ],
  },

  ashley: {
    kpiPeriod: "prior_week",
    kpis: [
      { id: "ly_ig_reach",      label: `Instagram Reach — Prior Week (${PRIOR_WEEK().label})`,          type: "number", placeholder: "Instagram app → Profile → Professional Dashboard → Accounts Reached. Set date range to last week's dates above. e.g. 3800" },
      { id: "ly_ig_engage",     label: `Instagram Engagement Rate % — Prior Week (${PRIOR_WEEK().label})`, type: "number", placeholder: "Professional Dashboard → Engagement. Total interactions divided by reach, times 100. e.g. 3.2" },
      { id: "ly_ig_follower_count", label: `Total Followers — Current`,                                  type: "number", autoNet: true, placeholder: "Instagram app → Profile → tap your follower count. Enter today's total. e.g. 4280" },
      { id: "ly_profile_visits",label: `Profile Visits — Prior Week (${PRIOR_WEEK().label})`,            type: "number", placeholder: "Professional Dashboard → Accounts Reached → Profile Visits. Same date range. e.g. 210" },
      { id: "ly_story_reach",   label: `Story Reach — Prior Week (${PRIOR_WEEK().label})`,               type: "number", placeholder: "Professional Dashboard → Content → Stories tab. Sum reach across all stories last week. e.g. 880" },
      { id: "ly_posts",         label: `Posts Published — Prior Week (${PRIOR_WEEK().label})`,           type: "number", placeholder: "Count from your content calendar or Instagram profile grid. e.g. 4" },
      { id: "ly_ig_saves",       label: `Saves — Prior Week (${PRIOR_WEEK().label})`,                     type: "number", placeholder: "Professional Dashboard → Content. Tap each post → View Insights → Saves. Sum across all posts last week. e.g. 42" },
      { id: "ly_gbp_dir_ms",     label: `Direction Requests — Market Street — Prior Week (${PRIOR_WEEK().label})`,       type: "number", placeholder: "Go to business.google.com → select the Market Street location → Performance → set the date range to last week's dates above → find 'Direction requests' in the summary. e.g. 48" },
      { id: "ly_gbp_dir_cb",     label: `Direction Requests — Carolina Beach Rd — Prior Week (${PRIOR_WEEK().label})`,   type: "number", placeholder: "Go to business.google.com → select the Carolina Beach Road location → Performance → set the date range to last week's dates above → find 'Direction requests' in the summary. e.g. 31" },
      { id: "ly_gbp_dir_kit",    label: `Direction Requests — The Kitchen — Prior Week (${PRIOR_WEEK().label})`,         type: "number", placeholder: "Go to business.google.com → select The Kitchen location → Performance → set the date range to last week's dates above → find 'Direction requests' in the summary. e.g. 22" },
      { id: "ly_email_open",    label: `Newsletter Open Rate % — Prior Week (${PRIOR_WEEK().label})`,    type: "number", placeholder: "AWeber → Reports → Broadcasts. Find the newsletter sent last week. Open rate in the campaign row. If no newsletter went out last week, write 'none'. e.g. 26" },
      { id: "ly_email_ctr",     label: `Newsletter CTR % — Prior Week (${PRIOR_WEEK().label})`,          type: "number", placeholder: "Same campaign row in AWeber. CTR = unique clicks divided by emails delivered. If no newsletter went out last week, write 'none'. e.g. 3.8" },
      { id: "ly_list_size",     label: `Email List Size — Current`,           type: "number", autoNet: true, placeholder: "AWeber → Subscribers tab. Total active subscribers as of today. e.g. 1840" },
    ],
    narrative: [
      { id: "week_outlook", label: "Based on last year's performance, what is your content plan this week and what will you do differently to improve on it?", type: "textarea", good: "Last year this week we did 3,800 reach with 2 video and 2 still posts. Engagement was 3.2%. Still posts underperformed. This week I am going 4 video 1 still. I am also posting the strawberry harvest video Tuesday at 7am instead of noon because our analytics show morning posts get 40% more weekday reach.", bad: "Will try to post more this week and improve engagement." },
      { id: "content_outcome", label: "What content went out last week and what evidence do you have that it moved a customer toward a visit, an order, or a return?", type: "textarea", good: "The Tuesday strawberry Reel got 6,200 reach. Wednesday Shopify delivery orders spiked 30% compared to the prior Wednesday. The connection is not proven but the timing is not a coincidence. Testing the same format with blueberries this week to see if it repeats.", bad: "Posts got good engagement. People seem to be responding well." },
      { id: "five_test", label: "Run the weakest piece of content from last week through the five-test check. Which test did it fail and why?", type: "textarea", hint: "Five tests: Useful? Specific? Consistent with who we are? Obvious value? Moves customer toward a deeper relationship with Biggers?", good: "The Monday hours post failed the specificity test. It told people we were open but gave no reason to come in that specific day. A better version would have led with what was arriving that morning and used the hours as supporting detail, not the headline.", bad: "Most content passed the tests. Maybe one post could have been more specific." },
      { id: "list_growth_action", label: "What did you do this week to grow the owned email list and how many new subscribers resulted?", type: "textarea", good: "Added a sign-up prompt to the Instagram bio link and mentioned the newsletter in two Stories. Gained 22 new subscribers versus 8 last week. The Stories mention is clearly driving it. Testing a dedicated sign-up Story once per week going forward.", bad: "The list grows as people sign up. Did not do anything specific this week." },
      { id: "priorities", label: "Top 3 priorities this week. Specific, owned by someone, with a clear completion point.", type: "textarea", good: "1. Ashley: Strawberry harvest Reel filmed and edited by Tuesday 6am for 7am post.\n2. Ashley: Delivery email copy to Kate by Monday 3pm.\n3. Ashley: Review AWeber list growth report by Friday and identify top referral source.", bad: "1. Post more video. 2. Work on the email. 3. Improve engagement." },
    ],
    leadership: ASHLEY_LEADERSHIP,
  },
});

// ── CSS ───────────────────────────────────────────────────────────────────────
const S = `
@import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@500;700&family=IBM+Plex+Mono:wght@400;500&family=Source+Sans+3:wght@400;600;700&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0}
:root{
  --bg:#ffffff;--surface:#f7f6f3;--border:#d0ccc4;--border-strong:#999490;
  --ink:#111111;--ink2:#2a2a2a;--ink3:#444444;--ink4:#777777;
  --accent:#1b4d0e;--accent-hover:#256614;--accent-light:#eaf3e4;
  --warn:#b01e1e;--warn-light:#fdf1f1;--gold:#7a5800;--gold-light:#fdf7e3;
  --blue:#1a3570;--blue-light:#edf2fc;--green:#1a6e2e;--green-light:#e8f5ec;
}
body{background:var(--bg);color:var(--ink);font-family:'Source Sans 3',sans-serif;font-size:16px;line-height:1.55}
.page{min-height:100vh;display:flex;flex-direction:column}
.hdr{background:#111111;padding:0 28px;display:flex;align-items:stretch;justify-content:space-between;min-height:56px}
.hdr-brand{display:flex;align-items:center;gap:12px}
.hdr-mark{width:34px;height:34px;background:var(--accent);border-radius:3px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.hdr-mark span{color:#fff;font-family:'Playfair Display',serif;font-size:17px;font-weight:700}
.hdr-title{color:#ffffff;font-family:'Playfair Display',serif;font-size:17px;font-weight:700}
.hdr-sub{color:#888888;font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;margin-top:1px}
.hdr-r{display:flex;align-items:center}
.hdr-week{color:#666666;font-family:'IBM Plex Mono',monospace;font-size:10px}
.screen{flex:1;display:flex;justify-content:center;padding:36px 20px 60px;align-items:flex-start}
.screen-center{align-items:center}
.wrap{width:100%;max-width:600px}
.wrap-wide{width:100%;max-width:1000px}
.login-card{background:#fff;border:2px solid var(--border);border-radius:6px;padding:40px;box-shadow:0 4px 20px rgba(0,0,0,.07)}
.login-eyebrow{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.12em;color:var(--ink4);margin-bottom:8px}
.login-h1{font-family:'Playfair Display',serif;font-size:30px;font-weight:700;color:var(--ink);margin-bottom:6px;line-height:1.15}
.login-sub{font-size:14px;color:var(--ink3);margin-bottom:28px;line-height:1.55}
.field{margin-bottom:20px}
.field-label{display:block;font-size:14px;font-weight:700;color:var(--ink2);margin-bottom:6px}
.field select,.field input,.field textarea{width:100%;padding:11px 13px;border:2px solid var(--border);background:#ffffff;color:var(--ink);font-family:'Source Sans 3',sans-serif;font-size:15px;border-radius:4px;outline:none;appearance:none;transition:border-color .15s,box-shadow .15s;line-height:1.5}
.field select:focus,.field input:focus,.field textarea:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(27,77,14,.1)}
.field textarea{resize:vertical;min-height:88px}
.field input[type=password]{font-family:'IBM Plex Mono',monospace;letter-spacing:.25em;font-size:20px}
.field-hint{font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--ink4);margin-top:5px;line-height:1.45;background:var(--surface);padding:8px 10px;border-radius:3px;border-left:3px solid var(--border-strong)}
.ex-toggle{background:none;border:none;cursor:pointer;font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4);text-transform:uppercase;letter-spacing:.08em;padding:5px 0;display:flex;align-items:center;gap:5px;margin-top:5px;transition:color .15s}
.ex-toggle:hover{color:var(--accent)}
.ex-box{background:var(--surface);border:1px solid var(--border);border-radius:4px;padding:14px 16px;margin-top:6px}
.ex-row{display:flex;gap:10px;margin-bottom:10px}
.ex-row:last-child{margin-bottom:0}
.ex-badge{flex-shrink:0;font-family:'IBM Plex Mono',monospace;font-size:9px;font-weight:500;text-transform:uppercase;letter-spacing:.06em;padding:3px 8px;border-radius:3px;margin-top:1px;height:fit-content}
.ex-good{background:#ceebc3;color:#1a4a0e}
.ex-bad{background:#fdd8d8;color:#8a1a1a}
.ex-text{font-size:13px;color:var(--ink3);line-height:1.55;font-style:italic}
.btn{display:block;width:100%;padding:13px 20px;background:var(--accent);color:#fff;border:none;cursor:pointer;font-family:'Source Sans 3',sans-serif;font-size:15px;font-weight:700;letter-spacing:.02em;border-radius:4px;transition:background .15s;text-align:center}
.btn:hover{background:var(--accent-hover)}
.btn:disabled{opacity:.5;cursor:not-allowed}
.btn-ghost{background:transparent;color:var(--accent);border:2px solid var(--accent)}
.btn-ghost:hover{background:var(--accent-light)}
.btn-sm{width:auto;padding:8px 18px;font-size:13px}
.btn-row{display:flex;gap:12px}
.btn-row .btn{flex:1}
.logout-hdr{background:transparent;border:1px solid #555;color:#aaa;padding:6px 13px;font-size:10px;font-family:'IBM Plex Mono',monospace;cursor:pointer;border-radius:3px;text-transform:uppercase;letter-spacing:.06em;transition:all .15s}
.logout-hdr:hover{border-color:#fff;color:#fff}
.logout-form{background:transparent;border:1px solid var(--border-strong);color:var(--ink3);padding:6px 13px;font-size:10px;font-family:'IBM Plex Mono',monospace;cursor:pointer;border-radius:3px;text-transform:uppercase;letter-spacing:.06em;transition:all .15s}
.logout-form:hover{border-color:var(--ink);color:var(--ink)}
.err{background:#fff0f0;border:2px solid #f0b0b0;color:var(--warn);padding:12px 16px;font-size:14px;border-radius:4px;margin-bottom:18px;font-weight:600}
.bench-banner{background:var(--surface);border:2px solid var(--border);border-left:5px solid var(--accent);border-radius:4px;padding:14px 18px;margin-bottom:24px}
.bench-title{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.12em;color:var(--accent);font-weight:500;margin-bottom:4px}
.bench-dates{font-size:15px;font-weight:700;color:var(--ink)}
.bench-desc{font-size:13px;color:var(--ink3);margin-top:3px}
.form-hdr{background:var(--surface);border:1px solid var(--border);border-radius:6px;padding:18px 22px;margin-bottom:28px;display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap}
.form-name{font-family:'Playfair Display',serif;font-size:22px;font-weight:700;color:var(--ink);margin-bottom:2px}
.form-role-text{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4)}
.role-pill{display:inline-block;padding:4px 12px;border-radius:20px;font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:500;text-transform:uppercase;letter-spacing:.07em;color:#fff;margin-bottom:6px}
.step-bar{display:flex;margin-bottom:28px;border:1px solid var(--border);border-radius:4px;overflow:hidden}
.step-item{flex:1;padding:10px 6px;text-align:center;font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:var(--ink4);background:var(--surface);border-right:1px solid var(--border);transition:all .2s;cursor:default;line-height:1.3}
.step-item:last-child{border-right:none}
.step-item.active{color:#fff;background:var(--accent);font-weight:500}
.step-item.done{color:var(--accent);background:var(--accent-light);cursor:pointer}
.sec{margin-bottom:32px}
.sec-head{display:flex;align-items:center;gap:10px;margin-bottom:18px;padding-bottom:12px;border-bottom:2px solid var(--border)}
.sec-num{width:26px;height:26px;border-radius:50%;background:var(--ink);color:#fff;font-family:'IBM Plex Mono',monospace;font-size:11px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.sec-title{font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:500;text-transform:uppercase;letter-spacing:.14em;color:var(--ink2)}
.sec-desc{font-size:13px;color:var(--ink4);margin-top:2px}
.monthly-banner{background:var(--blue-light);border:2px solid #7aabe0;border-left:5px solid var(--blue);padding:14px 18px;border-radius:4px;margin-bottom:20px}
.monthly-title{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:var(--blue);font-weight:500;margin-bottom:4px}
.monthly-desc{font-size:13px;color:var(--blue)}
.conf-grid{display:flex;gap:10px;margin-bottom:8px}
.conf-btn{flex:1;padding:13px;border:2px solid var(--border);background:#fff;cursor:pointer;font-family:'IBM Plex Mono',monospace;font-size:20px;font-weight:500;border-radius:4px;transition:all .15s;color:var(--ink3);text-align:center}
.conf-btn:hover{border-color:var(--accent);color:var(--accent)}
.conf-btn.sel{background:var(--accent);color:#fff;border-color:var(--accent)}
.conf-labels{display:flex;justify-content:space-between}
.conf-lbl{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4)}
.done-card{background:#f0f9ea;border:2px solid #6ab84a;border-radius:6px;padding:40px;text-align:center}
.done-icon{font-size:44px;margin-bottom:12px}
.done-h{font-family:'Playfair Display',serif;font-size:26px;font-weight:700;color:var(--accent);margin-bottom:8px}
.done-p{font-size:15px;color:var(--ink3);margin-bottom:24px;line-height:1.55}
.oi-screen{background:var(--surface);border:2px solid var(--border);border-radius:6px;padding:24px;margin-bottom:0}
.oi-screen-title{font-family:'Playfair Display',serif;font-size:20px;font-weight:700;color:var(--ink);margin-bottom:4px}
.oi-screen-sub{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4);text-transform:uppercase;letter-spacing:.1em;margin-bottom:20px}
.oi-list{margin-bottom:16px}
.oi-row{display:flex;align-items:center;gap:10px;padding:10px 12px;background:#fff;border:1px solid var(--border);border-radius:4px;margin-bottom:6px}
.oi-row.overdue-ceo{border-left:4px solid var(--warn);background:var(--warn-light)}
.oi-row.overdue-mgr{border-left:4px solid var(--gold);background:var(--gold-light)}
.oi-row.completed{opacity:.75}
.oi-check{width:18px;height:18px;border:2px solid var(--border-strong);border-radius:3px;cursor:pointer;flex-shrink:0;display:flex;align-items:center;justify-content:center;transition:all .15s;background:#fff}
.oi-check.checked{background:var(--accent);border-color:var(--accent);color:#fff;font-size:11px}
.oi-check:hover{border-color:var(--accent)}
.oi-content{flex:1;min-width:0}
.oi-text{font-size:13px;font-weight:600;color:var(--ink);line-height:1.4}
.oi-text.done-text{color:var(--ink3);font-weight:400}
.oi-meta{display:flex;gap:8px;align-items:center;margin-top:3px;flex-wrap:wrap}
.oi-by{font-family:'IBM Plex Mono',monospace;font-size:9px;color:var(--ink4);text-transform:uppercase;letter-spacing:.05em}
.oi-chip{font-family:'IBM Plex Mono',monospace;font-size:9px;font-weight:500;padding:2px 7px;border-radius:10px;text-transform:uppercase;letter-spacing:.05em}
.chip-green{background:#ceebc3;color:#1a4a0e}
.chip-gold{background:var(--gold-light);color:var(--gold)}
.chip-red{background:#fdd8d8;color:#8a1a1a}
.chip-blue{background:var(--blue-light);color:var(--blue)}
.oi-add-form{background:#fff;border:1px solid var(--border);border-radius:4px;padding:14px;margin-top:10px}
.oi-add-title{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--ink4);margin-bottom:10px}
.oi-add-row{display:flex;gap:8px;flex-wrap:wrap}
.oi-add-row input,.oi-add-row input[type=date]{flex:1;min-width:140px;padding:9px 11px;border:1px solid var(--border);border-radius:4px;font-family:'Source Sans 3',sans-serif;font-size:13px;color:var(--ink);background:#fff;outline:none}
.oi-add-row input:focus{border-color:var(--accent)}
.oi-add-btn{padding:9px 16px;background:var(--accent);color:#fff;border:none;border-radius:4px;font-family:'IBM Plex Mono',monospace;font-size:11px;cursor:pointer;white-space:nowrap;text-transform:uppercase;letter-spacing:.06em}
.oi-add-btn:disabled{opacity:.5;cursor:not-allowed}
.oi-history-toggle{background:none;border:none;cursor:pointer;font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4);text-transform:uppercase;letter-spacing:.08em;padding:8px 0;display:flex;align-items:center;gap:5px;margin-top:8px;transition:color .15s}
.oi-history-toggle:hover{color:var(--accent)}
.oi-history-item{display:flex;align-items:center;gap:10px;padding:8px 12px;background:var(--surface);border:1px solid var(--border);border-radius:4px;margin-bottom:4px;opacity:.7}
.oi-history-text{font-size:12px;color:var(--ink3);flex:1}
.oi-history-date{font-family:'IBM Plex Mono',monospace;font-size:9px;color:var(--ink4)}
.ceo-note-banner{position:relative;background:#fffbe6;border:2px solid #e6c84a;border-left:5px solid var(--gold);border-radius:4px;padding:14px 40px 14px 16px;margin-bottom:20px}
.ceo-note-label{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--gold);font-weight:500;margin-bottom:5px}
.ceo-note-text{font-size:14px;color:var(--ink);line-height:1.55}
.ceo-note-dismiss{position:absolute;top:10px;right:12px;background:none;border:none;cursor:pointer;font-size:16px;color:var(--ink4);line-height:1;padding:2px 4px;border-radius:3px}
.ceo-note-dismiss:hover{color:var(--ink);background:var(--surface)}
.dev-focus-banner{background:var(--blue-light);border:1px solid #7aabe0;border-left:4px solid var(--blue);border-radius:4px;padding:12px 16px;margin-bottom:20px}
.dev-focus-label{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--blue);font-weight:500;margin-bottom:4px}
.dev-focus-text{font-size:14px;color:var(--ink2)}
.dash-top{display:flex;align-items:flex-start;justify-content:space-between;margin-bottom:16px;flex-wrap:wrap;gap:14px}
.dash-h{font-family:'Playfair Display',serif;font-size:24px;font-weight:700;color:var(--ink)}
.dash-sub{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4);margin-top:3px}
.dash-tabs{display:flex;border-bottom:2px solid var(--border);margin-bottom:24px;overflow-x:auto}
.tab{padding:10px 20px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.08em;font-family:'IBM Plex Mono',monospace;cursor:pointer;border:none;background:transparent;color:var(--ink4);border-bottom:3px solid transparent;transition:all .15s;margin-bottom:-2px;white-space:nowrap}
.tab.on{color:var(--accent);border-bottom-color:var(--accent)}
.week-selector{display:flex;align-items:center;gap:10px;margin-bottom:24px;padding:12px 16px;background:var(--surface);border:1px solid var(--border);border-radius:4px}
.week-selector-label{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.1em;color:var(--ink4);white-space:nowrap}
.week-selector select{flex:1;padding:7px 10px;border:1px solid var(--border);background:#fff;color:var(--ink);font-family:'IBM Plex Mono',monospace;font-size:11px;border-radius:3px;outline:none;cursor:pointer}
.week-selector select:focus{border-color:var(--accent)}
.status-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:10px;margin-bottom:20px}
.status-card{border:2px solid var(--border);border-radius:4px;padding:12px 14px;background:var(--surface)}
.status-card.ok{border-color:#5cb840;background:#f2faea}
.status-card.missing{border-color:#e08080;background:var(--warn-light)}
.status-name{font-size:14px;font-weight:700;color:var(--ink);margin-bottom:2px}
.status-role{font-family:'IBM Plex Mono',monospace;font-size:9px;color:var(--ink4);margin-bottom:8px}
.badge{font-family:'IBM Plex Mono',monospace;font-size:9px;font-weight:500;text-transform:uppercase;letter-spacing:.06em;padding:3px 8px;border-radius:3px;display:inline-block}
.badge-g{background:#ceebc3;color:#1a4a0e}
.badge-r{background:#fdd8d8;color:#8a1a1a}
.badge-a{background:var(--gold-light);color:var(--gold)}
.badge-overdue{background:#fdd8d8;color:#8a1a1a;font-weight:700}
.mgr-card{background:#fff;border:2px solid var(--border);border-radius:6px;margin-bottom:18px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,.04)}
.mgr-head{padding:16px 22px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px}
.mgr-head-name{font-family:'Playfair Display',serif;font-size:18px;font-weight:700;color:#fff;margin-bottom:2px}
.mgr-head-role{font-family:'IBM Plex Mono',monospace;font-size:10px;color:rgba(255,255,255,.65)}
.mgr-body{padding:22px}
.kpi-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(138px,1fr));gap:10px;margin-bottom:20px}
.kpi{background:var(--surface);border:1px solid var(--border);padding:12px 13px;border-radius:4px}
.kpi-lbl{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--ink4);margin-bottom:4px}
.kpi-val{font-family:'IBM Plex Mono',monospace;font-size:15px;font-weight:500;color:var(--ink)}
.r-block{margin-bottom:15px;padding-bottom:15px;border-bottom:1px solid var(--surface)}
.r-block:last-child{border-bottom:none;margin-bottom:0;padding-bottom:0}
.r-lbl{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--ink4);margin-bottom:5px}
.r-q{font-size:12px;color:var(--ink3);margin-bottom:5px;font-style:italic;line-height:1.45}
.r-text{font-size:14px;color:var(--ink2);line-height:1.65}
.flag{border-left:4px solid var(--gold);background:var(--gold-light);padding:12px 16px;margin-bottom:10px;border-radius:0 4px 4px 0}
.flag-warn{border-left-color:var(--warn);background:var(--warn-light)}
.flag-lbl{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--gold);margin-bottom:4px;font-weight:600}
.flag-warn .flag-lbl{color:var(--warn)}
.flag-text{font-size:14px;color:var(--ink);font-weight:600}
.sum-row{display:flex;align-items:center;gap:12px;padding:12px 16px;background:#fff;border:2px solid var(--border);margin-bottom:8px;border-radius:4px;flex-wrap:wrap}
.sum-mgr{font-size:14px;font-weight:700;color:var(--ink);min-width:90px}
.sum-issue{font-size:13px;color:var(--ink3);flex:1}
.prio-list{list-style:none}
.prio-list li{padding:7px 0;border-bottom:1px solid var(--surface);font-size:14px;color:var(--ink2);line-height:1.5;display:flex;gap:12px}
.prio-list li:last-child{border-bottom:none}
.prio-n{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4);min-width:16px;margin-top:3px}
.pips{display:inline-flex;gap:5px;align-items:center}
.pip{width:10px;height:10px;border-radius:50%;background:var(--border)}
.pip.on{background:var(--accent)}
.no-sub{padding:32px;text-align:center;color:var(--ink4);font-size:14px}
.empty{text-align:center;padding:48px 20px;color:var(--ink4);font-size:14px}
.submit-area{padding-top:22px;border-top:2px solid var(--border)}
.cohort-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}
.ceo-oi-card{background:#fff;border:2px solid var(--border);border-radius:6px;margin-bottom:16px;overflow:hidden}
.ceo-oi-head{padding:14px 18px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;cursor:pointer;user-select:none}
.ceo-oi-name{font-family:'Playfair Display',serif;font-size:16px;font-weight:700;color:#fff}
.ceo-oi-role{font-family:'IBM Plex Mono',monospace;font-size:9px;color:rgba(255,255,255,.65);margin-top:1px}
.ceo-oi-body{padding:16px 18px}
.ceo-oi-row{display:flex;align-items:center;gap:10px;padding:8px 10px;background:var(--surface);border:1px solid var(--border);border-radius:4px;margin-bottom:5px}
.ceo-oi-row.overdue-ceo{border-left:4px solid var(--warn);background:var(--warn-light)}
.ceo-oi-row.overdue-mgr{border-left:4px solid var(--gold);background:var(--gold-light)}
.ceo-oi-row.completed{opacity:.65}
.ceo-oi-text{flex:1;font-size:13px;font-weight:600;color:var(--ink)}
.ceo-oi-text.done-text{color:var(--ink4);font-weight:400}
.ceo-oi-meta{font-family:'IBM Plex Mono',monospace;font-size:9px;color:var(--ink4);white-space:nowrap}
.ceo-oi-del{background:none;border:none;cursor:pointer;color:var(--ink4);font-size:13px;padding:2px 5px;border-radius:2px;line-height:1}
.ceo-oi-del:hover{color:var(--warn);background:var(--warn-light)}
.ceo-note-editor{margin-top:14px;border-top:1px solid var(--border);padding-top:14px}
.ceo-note-editor-label{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:var(--ink4);margin-bottom:8px}
.ceo-note-input{width:100%;padding:9px 11px;border:1px solid var(--border);border-radius:4px;font-family:'Source Sans 3',sans-serif;font-size:13px;color:var(--ink);background:#fff;outline:none;resize:none;min-height:60px;line-height:1.5}
.ceo-note-input:focus{border-color:var(--accent)}
.ceo-note-save{margin-top:6px;padding:7px 16px;background:var(--accent);color:#fff;border:none;border-radius:4px;font-family:'IBM Plex Mono',monospace;font-size:10px;cursor:pointer;text-transform:uppercase;letter-spacing:.06em}
.ceo-note-save:hover{background:var(--accent-hover)}
.ceo-note-saved{font-family:'IBM Plex Mono',monospace;font-size:9px;color:var(--green);margin-left:8px}
.dev-focus-editor{margin-top:10px}
.dev-focus-input{width:100%;padding:9px 11px;border:1px solid var(--border);border-radius:4px;font-family:'Source Sans 3',sans-serif;font-size:13px;color:var(--ink);background:#fff;outline:none;line-height:1.5}
.dev-focus-input:focus{border-color:var(--blue)}
.dev-focus-save{margin-top:6px;padding:7px 16px;background:var(--blue);color:#fff;border:none;border-radius:4px;font-family:'IBM Plex Mono',monospace;font-size:10px;cursor:pointer;text-transform:uppercase;letter-spacing:.06em}
.mgr-collapse{border:1px solid var(--border);border-radius:6px;margin-bottom:10px;overflow:hidden}
.mgr-collapse-head{display:flex;align-items:center;justify-content:space-between;padding:13px 16px;background:var(--surface);cursor:pointer;user-select:none}
.mgr-collapse-name{font-family:'IBM Plex Mono',monospace;font-size:12px;font-weight:600;color:var(--ink);text-transform:uppercase;letter-spacing:.06em}
.mgr-collapse-count{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4)}
.mgr-collapse-body{background:#fff;border-top:1px solid var(--border)}
.sub-row{display:flex;align-items:center;gap:10px;padding:10px 16px;border-bottom:1px solid var(--border)}
.sub-row:last-child{border-bottom:none}
.sub-week{font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--ink2);flex:1}
.sub-row-btn{padding:5px 12px;font-family:'IBM Plex Mono',monospace;font-size:10px;border-radius:3px;border:1px solid var(--border);background:#fff;cursor:pointer;color:var(--ink2);text-transform:uppercase;letter-spacing:.05em}
.sub-row-btn:hover{border-color:var(--ink3);color:var(--ink)}
.sub-row-del{color:var(--warn);border-color:var(--warn)}
.sub-modal-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:200;display:flex;align-items:flex-start;justify-content:center;padding:40px 16px;overflow-y:auto}
.sub-modal{background:#fff;border-radius:8px;width:100%;max-width:680px;padding:28px;position:relative}
.sub-modal-close{position:absolute;top:14px;right:16px;background:none;border:none;font-size:18px;cursor:pointer;color:var(--ink4);line-height:1}
.sub-modal-title{font-family:'Playfair Display',serif;font-size:20px;font-weight:700;color:var(--ink);margin-bottom:4px}
.sub-modal-sub{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4);text-transform:uppercase;letter-spacing:.08em;margin-bottom:20px}
.confirm-modal-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:300;display:flex;align-items:center;justify-content:center;padding:20px}
.confirm-modal{background:#fff;border-radius:6px;padding:24px;max-width:380px;width:100%;box-shadow:0 8px 32px rgba(0,0,0,.2)}
.confirm-modal-title{font-size:16px;font-weight:700;color:var(--ink);margin-bottom:8px}
.confirm-modal-body{font-size:14px;color:var(--ink3);margin-bottom:20px;line-height:1.5}
.confirm-modal-btns{display:flex;gap:10px;justify-content:flex-end}
.confirm-modal-btns button{padding:8px 18px;border-radius:4px;font-family:'IBM Plex Mono',monospace;font-size:11px;cursor:pointer;text-transform:uppercase;letter-spacing:.05em;border:none}
.read-only-view{background:var(--surface);border:1px solid var(--border);border-radius:6px;padding:20px;margin-top:16px}
.read-only-title{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.12em;color:var(--accent);margin-bottom:16px;font-weight:500}
.st-card{background:#fff;border:2px solid #c4b5e8;border-left:5px solid #6b4fbb;border-radius:6px;margin-bottom:16px;overflow:hidden}
.st-head{padding:14px 18px;background:#f5f0ff;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap}
.st-title{font-family:'Playfair Display',serif;font-size:17px;font-weight:700;color:#2d1a6e;margin-bottom:4px}
.st-badges{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.st-badge{font-family:'IBM Plex Mono',monospace;font-size:9px;font-weight:500;text-transform:uppercase;letter-spacing:.06em;padding:3px 8px;border-radius:3px}
.st-badge-active{background:#ceebc3;color:#1a4a0e}
.st-badge-paused{background:var(--gold-light);color:var(--gold)}
.st-badge-near{background:#dff0ff;color:#1a3570}
.st-badge-long{background:#f0e8ff;color:#6b4fbb}
.st-body{padding:18px}
.st-section{margin-bottom:14px;padding-bottom:14px;border-bottom:1px solid #ede8fa}
.st-section:last-child{border-bottom:none;margin-bottom:0;padding-bottom:0}
.st-section-lbl{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:#8a7ab0;margin-bottom:5px}
.st-section-text{font-size:14px;color:var(--ink2);line-height:1.65}
.st-advisor{background:#f5f0ff;border-radius:4px;padding:10px 14px;font-size:13px;color:#2d1a6e;line-height:1.6;font-style:italic}
.st-actions{display:flex;gap:8px;flex-wrap:wrap;margin-top:14px;padding-top:14px;border-top:1px solid #ede8fa}
.st-btn{padding:6px 14px;font-family:'IBM Plex Mono',monospace;font-size:10px;border-radius:3px;border:1px solid;cursor:pointer;text-transform:uppercase;letter-spacing:.05em;transition:all .15s}
.st-btn-pause{border-color:var(--gold);color:var(--gold);background:#fff}.st-btn-pause:hover{background:var(--gold-light)}
.st-btn-close{border-color:var(--border-strong);color:var(--ink4);background:#fff}.st-btn-close:hover{border-color:var(--warn);color:var(--warn)}
.st-btn-open{border-color:#6b4fbb;color:#6b4fbb;background:#fff}.st-btn-open:hover{background:#f5f0ff}
.st-add-panel{background:#f5f0ff;border:2px dashed #c4b5e8;border-radius:6px;padding:20px;margin-bottom:20px}
.st-input{width:100%;padding:10px 12px;border:1px solid #c4b5e8;border-radius:4px;font-family:'Source Sans 3',sans-serif;font-size:14px;color:var(--ink);background:#fff;outline:none;margin-bottom:10px}
.st-input:focus{border-color:#6b4fbb;box-shadow:0 0 0 3px rgba(107,79,187,.1)}
.st-textarea{width:100%;padding:10px 12px;border:1px solid #c4b5e8;border-radius:4px;font-family:'Source Sans 3',sans-serif;font-size:14px;color:var(--ink);background:#fff;outline:none;resize:vertical;min-height:70px;line-height:1.5;margin-bottom:10px}
.st-textarea:focus{border-color:#6b4fbb;box-shadow:0 0 0 3px rgba(107,79,187,.1)}
.st-add-btn{padding:10px 20px;background:#6b4fbb;color:#fff;border:none;border-radius:4px;font-family:'IBM Plex Mono',monospace;font-size:11px;cursor:pointer;text-transform:uppercase;letter-spacing:.06em;transition:background .15s}
.st-add-btn:hover{background:#5a3ea8}.st-add-btn:disabled{opacity:.5;cursor:not-allowed}
.st-empty{text-align:center;padding:48px 20px;color:#8a7ab0;font-size:14px}
.st-updated{font-family:'IBM Plex Mono',monospace;font-size:9px;color:#8a7ab0;margin-top:4px}
.st-pending-card{background:#fff;border:2px solid #fbbf24;border-left:5px solid #d97706;border-radius:6px;margin-bottom:14px;overflow:hidden}
.st-pending-head{padding:9px 16px;background:#fffbeb;display:flex;align-items:center;justify-content:space-between;gap:8px}
.st-pending-badge{font-family:'IBM Plex Mono',monospace;font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;padding:3px 9px;border-radius:3px;background:#fef3c7;color:#92400e}
.st-pending-body{padding:16px 18px}
.st-group-header{display:flex;align-items:center;justify-content:space-between;padding:9px 14px;background:var(--surface);border:1px solid var(--border);border-radius:4px;margin-bottom:12px;cursor:pointer;user-select:none}
.st-group-label{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.12em;color:var(--ink3);font-weight:600}
.st-group-count{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4)}
.st-section-title{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.12em;font-weight:600;margin-bottom:12px;display:flex;align-items:center;gap:8px}
.st-btn-accept{border-color:var(--green);color:var(--green);background:#fff}.st-btn-accept:hover{background:var(--green-light)}
.st-btn-delete{border-color:var(--warn);color:var(--warn);background:#fff}.st-btn-delete:hover{background:var(--warn-light)}
.st-btn-convert{border-color:var(--blue);color:var(--blue);background:#fff}.st-btn-convert:hover{background:var(--blue-light)}
.st-archived-card{background:var(--surface);border:1px solid var(--border);border-radius:6px;margin-bottom:8px;padding:14px 16px}
.st-to-thread-btn{background:none;border:none;cursor:pointer;color:#8a7ab0;font-size:10px;font-family:'IBM Plex Mono',monospace;padding:2px 6px;border-radius:2px;white-space:nowrap;text-transform:uppercase;letter-spacing:.04em}
.st-to-thread-btn:hover{color:#6b4fbb;background:#f5f0ff}
.convert-modal-backdrop{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:300;display:flex;align-items:center;justify-content:center;padding:20px}
.convert-modal{background:#fff;border-radius:6px;padding:24px;max-width:420px;width:100%;box-shadow:0 8px 32px rgba(0,0,0,.2)}
/* ── THREAD INLINE EDIT ── */
.st-inline-edit-wrap{display:flex;align-items:flex-start;gap:6px}
.st-edit-icon{background:none;border:none;cursor:pointer;color:#c4b5e8;font-size:12px;padding:2px 4px;border-radius:2px;flex-shrink:0;margin-top:2px;line-height:1}
.st-edit-icon:hover{color:#6b4fbb;background:#f0e8ff}
.st-inline-input{width:100%;padding:6px 10px;border:1px solid #c4b5e8;border-radius:4px;font-family:'Playfair Display',serif;font-size:17px;font-weight:700;color:#2d1a6e;background:#fff;outline:none}
.st-inline-input:focus{border-color:#6b4fbb;box-shadow:0 0 0 3px rgba(107,79,187,.1)}
.st-inline-textarea{width:100%;padding:8px 10px;border:1px solid #c4b5e8;border-radius:4px;font-family:'Source Sans 3',sans-serif;font-size:14px;color:var(--ink2);background:#fff;outline:none;resize:vertical;min-height:60px;line-height:1.65}
.st-inline-textarea:focus{border-color:#6b4fbb;box-shadow:0 0 0 3px rgba(107,79,187,.1)}
.st-inline-actions{display:flex;gap:6px;margin-top:6px}
.st-inline-save{padding:5px 14px;background:#6b4fbb;color:#fff;border:none;border-radius:3px;font-family:'IBM Plex Mono',monospace;font-size:10px;cursor:pointer;text-transform:uppercase;letter-spacing:.05em}
.st-inline-save:hover{background:#5a3ea8}
.st-inline-cancel{padding:5px 14px;background:#fff;color:var(--ink4);border:1px solid var(--border);border-radius:3px;font-family:'IBM Plex Mono',monospace;font-size:10px;cursor:pointer;text-transform:uppercase;letter-spacing:.05em}
.st-inline-cancel:hover{border-color:var(--ink3);color:var(--ink2)}
/* ── THREAD NOTES ── */
.tn-section{margin-top:14px;padding-top:14px;border-top:1px solid #ede8fa}
.tn-header{display:flex;align-items:center;justify-content:space-between;margin-bottom:10px}
.tn-title{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.1em;color:#8a7ab0;cursor:pointer;display:flex;align-items:center;gap:5px}
.tn-title:hover{color:#6b4fbb}
.tn-add-btn{background:none;border:1px dashed #c4b5e8;color:#8a7ab0;font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.06em;padding:3px 8px;border-radius:3px;cursor:pointer}
.tn-add-btn:hover{border-color:#6b4fbb;color:#6b4fbb;background:#f5f0ff}
.tn-feed{display:flex;flex-direction:column;gap:8px;margin-bottom:10px}
.tn-note{border-radius:4px;padding:10px 12px;background:#fafafa;border:1px solid #ede8fa;position:relative}
.tn-note.tn-resolved{opacity:.7;background:#f7f7f7}
.tn-note-top{display:flex;align-items:flex-start;gap:8px;margin-bottom:6px}
.tn-badge{font-family:'IBM Plex Mono',monospace;font-size:8px;font-weight:600;text-transform:uppercase;letter-spacing:.07em;padding:2px 7px;border-radius:2px;white-space:nowrap;flex-shrink:0;margin-top:2px}
.tn-badge-note{background:#e8eaed;color:#444}
.tn-badge-decision{background:#ceebc3;color:#1a4a0e}
.tn-badge-question{background:#dff0ff;color:#1a3570}
.tn-badge-update{background:var(--gold-light);color:var(--gold)}
.tn-note-text{font-size:13px;color:var(--ink2);line-height:1.55;flex:1}
.tn-note-text.tn-resolved-text{text-decoration:line-through;color:var(--ink4)}
.tn-note-meta{font-family:'IBM Plex Mono',monospace;font-size:9px;color:#b0a3d4;display:flex;flex-wrap:wrap;gap:8px;margin-top:5px}
.tn-answers-tag{font-family:'IBM Plex Mono',monospace;font-size:9px;color:#6b4fbb;background:#f0e8ff;padding:1px 6px;border-radius:2px;margin-top:4px;display:inline-block}
.tn-note-actions{display:flex;gap:5px;margin-top:7px;flex-wrap:wrap}
.tn-action-btn{background:none;border:1px solid var(--border);color:var(--ink4);font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.04em;padding:2px 8px;border-radius:2px;cursor:pointer}
.tn-action-btn:hover{border-color:var(--ink3);color:var(--ink2)}
.tn-action-btn.tn-resolve-btn{border-color:#2d8a3e;color:#2d8a3e}.tn-action-btn.tn-resolve-btn:hover{background:#ceebc3}
.tn-action-btn.tn-delete-btn:hover{border-color:var(--warn);color:var(--warn)}
.tn-resolve-modal{background:#f5f0ff;border:1px solid #c4b5e8;border-radius:4px;padding:12px 14px;margin-top:8px}
.tn-resolve-modal-title{font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.08em;color:#6b4fbb;margin-bottom:8px}
.tn-add-form{background:#f5f0ff;border:1px dashed #c4b5e8;border-radius:4px;padding:12px 14px;margin-top:6px}
.tn-type-row{display:flex;gap:6px;margin-bottom:8px;flex-wrap:wrap}
.tn-type-btn{padding:3px 10px;border-radius:3px;border:1px solid #c4b5e8;background:#fff;color:#8a7ab0;font-family:'IBM Plex Mono',monospace;font-size:9px;text-transform:uppercase;letter-spacing:.05em;cursor:pointer}
.tn-type-btn.active{border-color:#6b4fbb;color:#6b4fbb;background:#f0e8ff}
.tn-submit-btn{padding:6px 14px;background:#6b4fbb;color:#fff;border:none;border-radius:3px;font-family:'IBM Plex Mono',monospace;font-size:10px;cursor:pointer;text-transform:uppercase;letter-spacing:.05em}
.tn-submit-btn:hover{background:#5a3ea8}.tn-submit-btn:disabled{opacity:.5;cursor:not-allowed}
.tn-csv-btn{padding:6px 14px;background:#fff;color:#6b4fbb;border:1px solid #6b4fbb;border-radius:4px;font-family:'IBM Plex Mono',monospace;font-size:10px;cursor:pointer;text-transform:uppercase;letter-spacing:.06em;transition:all .15s}
.tn-csv-btn:hover{background:#f5f0ff}
@media(max-width:620px){
  .kpi-grid{grid-template-columns:1fr 1fr}
  .cohort-grid{grid-template-columns:1fr 1fr}
  .hdr{padding:0 16px}
  .login-card{padding:28px 20px}
  .conf-grid{gap:6px}
  .btn-row{flex-direction:column}
  .week-selector{flex-direction:column;align-items:flex-start}
  .dash-tabs{overflow-x:auto}
  .tab{padding:10px 14px;white-space:nowrap}
  .oi-add-row{flex-direction:column}
  .oi-add-row input{min-width:unset;width:100%}
}
.retro-pair{background:#fff;border:1px solid var(--border);border-radius:6px;padding:16px 18px;margin-bottom:12px}
.retro-pair-metric{font-family:'IBM Plex Mono',monospace;font-size:10px;font-weight:600;text-transform:uppercase;letter-spacing:.12em;color:var(--ink2);margin-bottom:10px;padding-bottom:8px;border-bottom:1px solid var(--surface)}
.retro-pair-cols{display:grid;grid-template-columns:1fr 1fr;gap:14px}
.retro-col-head{font-family:'IBM Plex Mono',monospace;font-size:9px;font-weight:600;text-transform:uppercase;letter-spacing:.08em;margin-bottom:3px}
.retro-col-head.this-year{color:var(--accent)}
.retro-col-head.prior-year{color:var(--ink4)}
.retro-col-dates{font-family:'IBM Plex Mono',monospace;font-size:9px;color:var(--ink4);margin-bottom:6px;line-height:1.3}
.retro-col input{width:100%;padding:10px 12px;border:2px solid var(--border);background:#fff;color:var(--ink);font-family:'IBM Plex Mono',monospace;font-size:17px;font-weight:500;border-radius:4px;outline:none;transition:border-color .15s,box-shadow .15s}
.retro-col input:focus{border-color:var(--accent);box-shadow:0 0 0 3px rgba(27,77,14,.1)}
.retro-pair-hint{font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--ink4);margin-top:10px;line-height:1.45;background:var(--surface);padding:8px 10px;border-radius:3px;border-left:3px solid var(--border-strong)}
@media(max-width:520px){.retro-pair-cols{grid-template-columns:1fr}}
.hosp-panel{background:#fff;border:2px solid var(--border);border-radius:6px;padding:16px 18px;margin:0 0 18px}
.hosp-head{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:6px;margin-bottom:10px}
.hosp-title{font-family:'Playfair Display',serif;font-size:16px;font-weight:700;color:var(--ink)}
.hosp-range{font-family:'IBM Plex Mono',monospace;font-size:10px;color:var(--ink4)}
.hosp-stats{display:flex;flex-wrap:wrap;gap:12px;font-family:'IBM Plex Mono',monospace;font-size:11px;color:var(--ink3);margin-bottom:10px}
.hosp-sub{font-family:'IBM Plex Mono',monospace;font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:var(--ink4);margin:14px 0 6px}
.hosp-list{margin:0 0 6px 18px;padding:0;font-size:14px;color:var(--ink2);line-height:1.55}
.hosp-muted{font-size:13px;color:var(--ink4)}
.hosp-warn{font-size:13px;color:var(--warn);font-weight:600;margin:4px 0}
.hosp-row{cursor:pointer}
.hosp-time-row{display:flex;gap:12px}.hosp-time-row .field{flex:1}
.hosp-btn-row{display:flex;gap:10px;flex-wrap:wrap}
.hosp-file-btn{flex:1;text-align:center;cursor:pointer;margin:0}
.hosp-thumbs{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}
.hosp-thumb{position:relative;width:84px;height:110px;border:1px solid var(--border);border-radius:4px;overflow:hidden}
.hosp-thumb img{width:100%;height:100%;object-fit:cover}
.hosp-thumb button{position:absolute;top:2px;right:2px;background:rgba(0,0,0,.6);color:#fff;border:none;border-radius:3px;font-size:11px;padding:2px 5px;cursor:pointer}
.hosp-full{width:100%;border:1px solid var(--border);border-radius:4px;margin-bottom:12px}
`;

// ── COMPONENTS ────────────────────────────────────────────────────────────────
function ConfirmModal({ title, body, confirmLabel = "Confirm", confirmStyle = {}, onConfirm, onCancel }) {
  return (
    <div className="confirm-modal-backdrop">
      <div className="confirm-modal">
        <div className="confirm-modal-title">{title}</div>
        <div className="confirm-modal-body">{body}</div>
        <div className="confirm-modal-btns">
          <button onClick={onCancel} style={{ background: "var(--surface)", color: "var(--ink3)", border: "1px solid var(--border)" }}>Cancel</button>
          <button onClick={onConfirm} style={{ background: "var(--accent)", color: "#fff", ...confirmStyle }}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

function ExBox({ good, bad }) {
  const [open, setOpen] = useState(false);
  if (!good && !bad) return null;
  return (
    <div>
      <button className="ex-toggle" onClick={() => setOpen(o => !o)}>
        <span>{open ? "▲" : "▼"}</span>{open ? "Hide examples" : "Show good vs weak example"}
      </button>
      {open && (
        <div className="ex-box">
          {good && <div className="ex-row"><span className="ex-badge ex-good">Good</span><span className="ex-text">{good}</span></div>}
          {bad && <div className="ex-row"><span className="ex-badge ex-bad">Weak</span><span className="ex-text">{bad}</span></div>}
        </div>
      )}
    </div>
  );
}

function Field({ q, value, onChange }) {
  const v = value ?? "";
  return (
    <div className="field">
      <label className="field-label">{q.label}</label>
      {q.type === "select" && (
        <select value={v} onChange={e => onChange(q.id, e.target.value)}>
          <option value="">Select...</option>
          {q.options.map(o => <option key={o}>{o}</option>)}
        </select>
      )}
      {q.type === "textarea" && (
        <textarea value={v} onChange={e => onChange(q.id, e.target.value)} placeholder={q.placeholder || ""} />
      )}
      {(q.type === "number" || q.type === "text") && (
        <input type="text" inputMode={q.type === "number" ? "decimal" : "text"} value={v} onChange={e => onChange(q.id, e.target.value)} placeholder={q.placeholder || ""} />
      )}
      {q.hint && <div className="field-hint">{q.hint}</div>}
      <ExBox good={q.good} bad={q.bad} />
    </div>
  );
}

function RetroCompare({ fields, values, onChange }) {
  // Group fields into pw_/pyp_ pairs (alternating: [0,1], [2,3], ...)
  const pairs = [];
  for (let i = 0; i + 1 < fields.length; i += 2) pairs.push([fields[i], fields[i + 1]]);
  if (fields.length % 2 !== 0) pairs.push([fields[fields.length - 1], null]);

  return (
    <div>
      {pairs.map(([pwF, pypF], i) => {
        const metric = pwF.label.split(" — ")[0];
        const pwDates = pwF.label.split(" — ")[1] || "";
        const pypDates = pypF ? (pypF.label.split(" — ")[1] || "") : "";
        // Derive a concise hint: strip the "Last week X." or "Prior year X." prefix and the "e.g. N" suffix
        const rawHint = pwF.hint || (pwF.placeholder ? pwF.placeholder.replace(/^[^.]+\.\s*/, "").replace(/\s*e\.g\.[^"]*$/, "").trim() : "");
        return (
          <div key={i} className="retro-pair">
            <div className="retro-pair-metric">{metric}</div>
            <div className="retro-pair-cols">
              <div className="retro-col">
                <div className="retro-col-head this-year">Last Week</div>
                <div className="retro-col-dates">{pwDates}</div>
                <input
                  type="text"
                  inputMode={pwF.type === "number" ? "decimal" : "text"}
                  value={values[pwF.id] ?? ""}
                  onChange={e => onChange(pwF.id, e.target.value)}
                  placeholder={pwF.type === "number" ? "—" : "—"}
                />
              </div>
              {pypF && (
                <div className="retro-col">
                  <div className="retro-col-head prior-year">Prior Year Same Week</div>
                  <div className="retro-col-dates">{pypDates}</div>
                  <input
                    type="text"
                    inputMode={pypF.type === "number" ? "decimal" : "text"}
                    value={values[pypF.id] ?? ""}
                    onChange={e => onChange(pypF.id, e.target.value)}
                    placeholder={pypF.type === "number" ? "—" : "—"}
                  />
                </div>
              )}
            </div>
            {rawHint && <div className="retro-pair-hint">{rawHint}</div>}
          </div>
        );
      })}
    </div>
  );
}

function DaysChip({ item }) {
  const d = daysUntil(item.due_date);
  if (d === null) return null;
  if (d < 0) return <span className="oi-chip chip-red">Overdue {Math.abs(d)}d</span>;
  if (d === 0) return <span className="oi-chip chip-red">Due today</span>;
  if (d <= 3) return <span className="oi-chip chip-gold">{d}d left</span>;
  return <span className="oi-chip chip-green">{d}d left</span>;
}

function sortItems(items) {
  return [...items].sort((a, b) => {
    const da = daysUntil(a.due_date); const db = daysUntil(b.due_date);
    const aOC = da !== null && da < 0 && a.added_by === "ceo";
    const bOC = db !== null && db < 0 && b.added_by === "ceo";
    const aOM = da !== null && da < 0 && a.added_by !== "ceo";
    const bOM = db !== null && db < 0 && b.added_by !== "ceo";
    if (aOC && !bOC) return -1; if (!aOC && bOC) return 1;
    if (aOM && !bOM) return -1; if (!aOM && bOM) return 1;
    return (da ?? 999) - (db ?? 999);
  });
}

// ── COHORT FIELD (Kate weekly delivery cohort entry) ─────────────────────────
function CohortField({ q, value, onChange, prevValue }) {
  const [showQuery, setShowQuery] = useState(false);
  const cur  = (value    != null && value    !== "") ? Number(String(value).replace(/[^0-9.-]/g, ""))    : null;
  const prev = (prevValue != null && prevValue !== "") ? Number(String(prevValue).replace(/[^0-9.-]/g, "")) : null;
  const delta = (cur !== null && !isNaN(cur) && prev !== null && !isNaN(prev)) ? cur - prev : null;
  const gd = q.goodDir || "neutral";
  let dColor = "var(--ink4)", dLabel = "";
  if (delta !== null) {
    dLabel = delta === 0 ? "→ same" : delta > 0 ? `+${delta}` : String(delta);
    if (delta !== 0) {
      if (gd === "up")   dColor = delta > 0 ? "var(--green)" : "var(--warn)";
      if (gd === "down") dColor = delta < 0 ? "var(--green)" : "var(--warn)";
      if (gd === "neutral") dColor = "var(--ink3)";
    }
  }
  return (
    <div style={{ background: "#fff", border: "1px solid var(--border)", borderRadius: 6, padding: "14px 16px", marginBottom: 10 }}>
      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 10, marginBottom: 6 }}>
        <div style={{ flex: 1 }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink2)", marginBottom: 4 }}>{q.label}</div>
          <div style={{ fontSize: 12, color: "var(--ink4)", lineHeight: 1.55 }}>{q.definition}</div>
        </div>
        {delta !== null && (
          <div style={{ flexShrink: 0, textAlign: "right" }}>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 15, fontWeight: 700, color: dColor }}>{dLabel}</div>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", textTransform: "uppercase", letterSpacing: ".05em" }}>vs last wk</div>
          </div>
        )}
      </div>
      <button onClick={() => setShowQuery(v => !v)} style={{ background: "none", border: "none", cursor: "pointer", fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", textTransform: "uppercase", letterSpacing: ".06em", padding: "2px 0 6px", display: "flex", alignItems: "center", gap: 4 }}>
        {showQuery ? "▲ hide shopify query" : "▼ show shopify query"}
      </button>
      {showQuery && (
        <div style={{ background: "var(--surface)", border: "1px solid var(--border)", borderLeft: "3px solid var(--border-strong)", borderRadius: 3, padding: "7px 10px", marginBottom: 8, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "var(--ink3)", lineHeight: 1.7, wordBreak: "break-word" }}>
          {q.query}
        </div>
      )}
      <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
        <input
          type="text" inputMode="numeric"
          value={value ?? ""}
          onChange={e => onChange(q.id, e.target.value)}
          placeholder={q.placeholder || "—"}
          style={{ flex: 1, padding: "10px 13px", border: "2px solid var(--border)", background: "#fff", color: "var(--ink)", fontFamily: "'IBM Plex Mono', monospace", fontSize: 22, fontWeight: 500, borderRadius: 4, outline: "none", transition: "border-color .15s" }}
          onFocus={e => e.target.style.borderColor = "var(--accent)"}
          onBlur={e => e.target.style.borderColor = "var(--border)"}
        />
        {prev !== null && !isNaN(prev) && (
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "var(--ink4)", whiteSpace: "nowrap", lineHeight: 1.4 }}>
            Last wk<br /><strong style={{ fontSize: 14, color: "var(--ink3)" }}>{prev}</strong>
          </div>
        )}
      </div>
    </div>
  );
}

// ── OPEN ITEMS LIST (manager view) ────────────────────────────────────────────
function AgendaPreviewPanel({ managerId }) {
  const [openItems, setOpenItems] = useState([]);
  const [agendaItems, setAgendaItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [worryText, setWorryText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const weekOf = CURRENT_AGENDA_WEEK();

  useEffect(() => {
    (async () => {
      setLoading(true);
      // Living list, same as the CEO's AgendaCard: a topic keeps showing here until it's marked
      // discussed or rejected, regardless of which week it originated in — so a carried-over topic
      // doesn't silently disappear from the manager's own view of their meeting.
      const [oi, ai] = await Promise.all([getOpenItems(managerId), getAllAgendaItemsForMeeting(managerId)]);
      setOpenItems(oi.filter(i => !i.completed && i.manager_visible !== false));
      setAgendaItems(ai.filter(i => i.status === "approved" && !i.resolved && i.manager_visible !== false));
      setLoading(false);
    })();
  }, [managerId]);

  const myNotes = agendaItems.filter(i => i.source === "manager_flag");
  const topics = agendaItems.filter(i => i.source !== "manager_flag");

  const handleSubmit = async () => {
    if (!worryText.trim()) return;
    setSubmitting(true);
    const item = await addAgendaItem(managerId, worryText.trim(), "manager_flag", "approved", weekOf);
    if (item) { setAgendaItems(prev => [...prev, item]); setWorryText(""); setSubmitted(true); }
    setSubmitting(false);
  };

  if (loading) return null;

  return (
    <div style={{ background: "#f5f7fa", border: "1px solid var(--border)", borderRadius: 6, padding: "14px 16px", marginBottom: 20 }}>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".1em", color: "var(--ink4)", marginBottom: 10 }}>
        Your Meeting Agenda — {WEEK_LABEL()}
      </div>
      {openItems.length === 0 && topics.length === 0 && myNotes.length === 0 && (
        <div style={{ fontSize: 13, color: "var(--ink4)", marginBottom: 10 }}>Nothing on the agenda yet.</div>
      )}
      {openItems.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--ink3)", marginBottom: 4 }}>Open Action Items</div>
          {openItems.map(i => <div key={i.id} style={{ fontSize: 13, color: "var(--ink3)", padding: "3px 0" }}>• {i.item_text}</div>)}
        </div>
      )}
      {topics.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--ink3)", marginBottom: 4 }}>Discussion Topics</div>
          {topics.map(i => <div key={i.id} style={{ fontSize: 13, color: "var(--ink3)", padding: "3px 0" }}>• {i.item_text}</div>)}
        </div>
      )}
      {myNotes.length > 0 && (
        <div style={{ marginBottom: 10 }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: "var(--ink3)", marginBottom: 4 }}>Your Notes</div>
          {myNotes.map(i => <div key={i.id} style={{ fontSize: 13, color: "var(--ink3)", padding: "3px 0", fontStyle: "italic" }}>• {i.item_text}</div>)}
        </div>
      )}
      <div style={{ marginTop: 12, borderTop: "1px solid var(--border)", paddingTop: 12 }}>
        <div style={{ fontSize: 12, color: "var(--ink3)", marginBottom: 6 }}>Anything on your mind for this meeting?</div>
        <div style={{ display: "flex", gap: 6 }}>
          <input
            value={worryText}
            onChange={e => setWorryText(e.target.value)}
            placeholder="Add a note…"
            style={{ flex: 1, fontSize: 13, padding: "6px 8px", border: "1px solid var(--border)", borderRadius: 4 }}
            onKeyDown={e => e.key === "Enter" && handleSubmit()}
          />
          <button onClick={handleSubmit} disabled={submitting || !worryText.trim()} style={{ padding: "6px 12px", border: "none", borderRadius: 4, background: "var(--accent, #1a4a2e)", color: "#fff", fontSize: 12, cursor: submitting ? "default" : "pointer" }}>Add</button>
        </div>
        {submitted && <div style={{ fontSize: 11, color: "var(--ink4)", marginTop: 6 }}>Added — Sven will see this too. You can't edit or remove it here, but you can add more.</div>}
      </div>
    </div>
  );
}

function OpenItemsList({ managerId, mgrLabel, onBack }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newText, setNewText] = useState("");
  const [newDue, setNewDue] = useState("");
  const [adding, setAdding] = useState(false);
  const [addErr, setAddErr] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const [itemsOpen, setItemsOpen] = useState(true);
  const [ceoNote, setCeoNote] = useState(null);
  const [devFocus, setDevFocus] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");

  useEffect(() => {
    (async () => {
      logDashboardAccess(managerId);
      const [its, note, focus] = await Promise.all([getOpenItems(managerId), getCEONote(managerId), getDevFocus(managerId)]);
      setItems(its);
      if (note && note.note_text && !note.dismissed) setCeoNote(note);
      if (focus) setDevFocus(focus.focus_text);
      setLoading(false);
    })();
  }, [managerId]);

  const handleCheckClick = (item) => {
    if (item.completed) {
      setConfirm({ item, action: "uncomplete" });
    } else {
      setConfirm({ item, action: "complete" });
    }
  };

  const handleConfirm = async () => {
    const { item, action } = confirm;
    setConfirm(null);
    if (action === "complete") {
      await completeOpenItem(item.id);
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, completed: true, completed_at: new Date().toISOString() } : i));
    } else {
      await uncompleteOpenItem(item.id);
      setItems(prev => prev.map(i => i.id === item.id ? { ...i, completed: false, completed_at: null } : i));
    }
  };

  const handleAdd = async () => {
    if (!newText.trim()) { setAddErr("Enter a task."); return; }
    if (!newDue) { setAddErr("Set a due date."); return; }
    setAdding(true); setAddErr("");
    const item = await addOpenItem(managerId, newText.trim(), newDue, managerId);
    if (item) { setItems(prev => [...prev, item]); setNewText(""); setNewDue(""); }
    setAdding(false);
  };

  const handleDismissNote = async () => {
    await dismissCEONote(managerId);
    setCeoNote(null);
  };

  const handleEditSave = async (itemId) => {
    if (!editText.trim()) return;
    await updateOpenItem(itemId, editText.trim());
    setItems(prev => prev.map(i => i.id === itemId ? { ...i, item_text: editText.trim() } : i));
    setEditingId(null);
    setEditText("");
  };

  if (loading) return <div className="screen screen-center"><div className="wrap"><p style={{ color: "var(--ink4)" }}>Loading...</p></div></div>;

  const active = sortItems(items.filter(i => !i.completed));
  const completed30 = items.filter(i => i.completed && i.completed_at && new Date(i.completed_at) >= THIRTY_DAYS_AGO).sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at));
  const today = new Date().toISOString().split("T")[0];

  return (
    <div className="screen"><div className="wrap">
      {confirm && (
        <ConfirmModal
          title={confirm.action === "complete" ? "Mark as complete?" : "Mark as incomplete?"}
          body={confirm.action === "complete" ? `"${confirm.item.item_text}" — mark this done?` : `Move "${confirm.item.item_text}" back to active?`}
          confirmLabel={confirm.action === "complete" ? "Mark Complete" : "Mark Incomplete"}
          confirmStyle={confirm.action === "complete" ? { background: "var(--accent)" } : { background: "var(--blue)" }}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
      <div className="oi-screen">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <div className="oi-screen-title">{mgrLabel}</div>
            <div className="oi-screen-sub">Your Agenda</div>
          </div>
          <button className="logout-form" onClick={onBack}>← Menu</button>
        </div>

        {devFocus && (
          <div className="dev-focus-banner">
            <div className="dev-focus-label">Your Development Focus</div>
            <div className="dev-focus-text">{devFocus}</div>
          </div>
        )}

        {ceoNote && (
          <div className="ceo-note-banner">
            <button className="ceo-note-dismiss" onClick={handleDismissNote} title="Dismiss">✕</button>
            <div className="ceo-note-label">Note from Sven</div>
            <div className="ceo-note-text">{ceoNote.note_text}</div>
          </div>
        )}

        {shouldShowAgendaPreview(managerId) && <AgendaPreviewPanel managerId={managerId} />}

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 8 }}>
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".1em", color: "var(--ink4)" }}>Open Items ({active.length})</span>
          <button className="oi-history-toggle" style={{ margin: 0, padding: 0 }} onClick={() => setItemsOpen(o => !o)}><span>{itemsOpen ? "▲" : "▼"}</span>{itemsOpen ? "Hide" : "Show"}</button>
        </div>

        {itemsOpen && active.length === 0 && <div style={{ textAlign: "center", padding: "20px 0", color: "var(--ink4)", fontSize: 14 }}>No open items.</div>}

        {itemsOpen && <div className="oi-list">
          {active.map(item => {
            const d = daysUntil(item.due_date);
            const isOC = d !== null && d < 0 && item.added_by === "ceo";
            const isOM = d !== null && d < 0 && item.added_by !== "ceo";
            const isEditing = editingId === item.id;
            return (
              <div key={item.id} className={`oi-row${isOC ? " overdue-ceo" : isOM ? " overdue-mgr" : ""}`}>
                <div className="oi-check" onClick={() => !isEditing && handleCheckClick(item)} />
                <div className="oi-content" style={{ flex: 1 }}>
                  {isEditing ? (
                    <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                      <input type="text" value={editText} onChange={e => setEditText(e.target.value)} onKeyDown={e => { if (e.key === "Enter") handleEditSave(item.id); if (e.key === "Escape") { setEditingId(null); setEditText(""); } }} autoFocus style={{ flex: 1, padding: "5px 8px", border: "1px solid var(--accent)", borderRadius: 3, fontFamily: "'Source Sans 3', sans-serif", fontSize: 13, color: "var(--ink)", outline: "none" }} />
                      <button onClick={() => handleEditSave(item.id)} style={{ padding: "4px 10px", background: "var(--accent)", color: "#fff", border: "none", borderRadius: 3, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, cursor: "pointer" }}>Save</button>
                      <button onClick={() => { setEditingId(null); setEditText(""); }} style={{ padding: "4px 8px", background: "var(--surface)", color: "var(--ink3)", border: "1px solid var(--border)", borderRadius: 3, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, cursor: "pointer" }}>Cancel</button>
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <div className="oi-text" style={{ flex: 1 }}>{item.item_text}</div>
                      {item.task_group_id && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, background: "#e0f2fe", color: "#0369a1", borderRadius: 3, padding: "1px 6px", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".05em", flexShrink: 0 }}>Shared</span>}
                      <button onClick={() => { setEditingId(item.id); setEditText(item.item_text); }} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink4)", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", padding: "2px 4px", borderRadius: 2 }} title="Edit">✎</button>
                    </div>
                  )}
                  <div className="oi-meta">
                    <span className="oi-by">{item.added_by === "ceo" ? "From Sven" : "Self"}</span>
                    <DaysChip item={item} />
                    {item.created_at && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginLeft: 8 }}>Created {new Date(item.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
                  </div>
                </div>
              </div>
            );
          })}
        </div>}

        <div className="oi-add-form">
          <div className="oi-add-title">Add an item</div>
          {addErr && <div style={{ color: "var(--warn)", fontSize: 12, marginBottom: 8 }}>{addErr}</div>}
          <div className="oi-add-row">
            <input type="text" placeholder="Enter an action item or task" value={newText} onChange={e => { setNewText(e.target.value); setAddErr(""); }} onKeyDown={e => e.key === "Enter" && handleAdd()} />
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <label style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)" }}>Due Date</label>
              <input type="date" value={newDue} min={today} onChange={e => { setNewDue(e.target.value); setAddErr(""); }} />
            </div>
            <button className="oi-add-btn" onClick={handleAdd} disabled={adding}>{adding ? "Adding..." : "Add"}</button>
          </div>
        </div>

        {completed30.length > 0 && (
          <div>
            <button className="oi-history-toggle" onClick={() => setHistoryOpen(o => !o)}>
              <span>{historyOpen ? "▲" : "▼"}</span>{historyOpen ? "Hide" : "Show"} completed ({completed30.length} in last 30 days)
            </button>
            {historyOpen && (
              <div>
                {completed30.map(item => (
                  <div key={item.id} className="oi-history-item" style={{ cursor: "pointer" }} onClick={() => handleCheckClick(item)} title="Click to reopen">
                    <div className="oi-history-text">{item.item_text}</div>
                    <span className="oi-chip chip-blue" style={{ marginRight: 6, flexShrink: 0 }}>Reopen</span>
                    <div className="oi-history-date">{new Date(item.completed_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

      </div>
    </div></div>
  );
}

function BriefReadOnlyView({ managerId, mgrLabel, currentWeekSub, prevSubData, onBack, weekLabel, embedded = false }) {
  const qs = QUESTIONS()[managerId];
  const allBriefQs = qs ? [ONGOING_ISSUES_Q, ...(qs.kpis || []), ...(qs.narrative || []), ...(qs.monthly || []), ...(qs.leadership || [])] : [];
  const label = weekLabel || WEEK_LABEL();

  if (!currentWeekSub) {
    const emptyMsg = <div style={{ textAlign: "center", padding: "30px 0", color: "var(--ink4)", fontSize: 14 }}>{embedded ? `No brief submitted for ${label}.` : "Your brief for this week isn't available to view right now. Try going back and reopening it — if this keeps happening, flag it to Sven."}</div>;
    if (embedded) return emptyMsg;
    return (
      <div className="screen"><div className="wrap">
        <div className="oi-screen">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
            <div>
              <div className="oi-screen-title">{mgrLabel}</div>
              <div className="oi-screen-sub">Your Brief</div>
            </div>
            <button className="logout-form" onClick={onBack}>← Menu</button>
          </div>
          {emptyMsg}
        </div>
      </div></div>
    );
  }

  const body = (
        <div className="read-only-view">
          <div className="read-only-title">Your Brief — {label}</div>

          {/* KPI grid — Prior Year Same Week benchmark */}
          {qs?.kpis?.some(q => currentWeekSub[q.id] != null && currentWeekSub[q.id] !== "") && (
            <div style={{ marginBottom: 18 }}>
              <div className="r-lbl" style={{ marginBottom: 8 }}>{qs.kpiPeriod === "prior_week" ? "Prior Week" : "Prior Year Same Week — Your Benchmark"}</div>
              <div className="kpi-grid">
                {qs.kpis.filter(q => currentWeekSub[q.id] != null && currentWeekSub[q.id] !== "").map(q => {
                  const shortLbl = q.label.split(" — ")[0];
                  const v = currentWeekSub[q.id];
                  let display;
                  if (/pct|_open|_ctr|fulfill/.test(q.id)) { const n = parseNum(v); display = isNaN(n) ? v : `${n}%`; }
                  else if (/sales|basket|avg_order|avg_basket|revenue|cogs/.test(q.id)) { const n = parseNum(v); display = isNaN(n) ? v : `$${n.toLocaleString()}`; }
                  else { display = String(v); }
                  let deltaEl = null;
                  const hasPrev = prevSubData && prevSubData[q.id] != null && prevSubData[q.id] !== "";
                  if (hasPrev) {
                    const cur = parseNum(v); const prev = parseNum(prevSubData[q.id]);
                    if (!isNaN(cur) && !isNaN(prev)) {
                      const delta = cur - prev;
                      const dColor = delta > 0 ? "var(--green)" : delta < 0 ? "var(--warn)" : "var(--ink4)";
                      if (q.autoNet) {
                        const dLabel = delta === 0 ? "→" : delta > 0 ? `+${delta}` : String(delta);
                        deltaEl = <div style={{ fontFamily: "IBM Plex Mono", fontSize: 10, color: dColor, marginTop: 3 }}>{dLabel} vs prev wk</div>;
                      } else if (qs.kpiPeriod === "prior_week" && prev !== 0) {
                        const pct = ((delta / prev) * 100).toFixed(1);
                        const pctLabel = delta === 0 ? "→" : delta > 0 ? `+${pct}%` : `${pct}%`;
                        deltaEl = <div style={{ fontFamily: "IBM Plex Mono", fontSize: 10, color: dColor, marginTop: 3 }}>{pctLabel} vs prev wk</div>;
                      }
                    }
                  }
                  return <div key={q.id} className="kpi"><div className="kpi-lbl">{shortLbl}</div><div className="kpi-val">{display}</div>{deltaEl}</div>;
                })}
              </div>
            </div>
          )}

          {/* PW vs PY comparison — same as CEO view */}
          {["pw_sales","pw_kitchen_sales","pw_bar_sales","pw_labor_pct","pw_avg_basket","pw_txn_count","pw_food_cost_pct","pw_orders","pw_total_sales","pw_fulfill","pw_avg_order","pw_bev_cost_pct","pw_events"].some(k => currentWeekSub[k] != null && currentWeekSub[k] !== "") && (
            <div style={{ background: "var(--blue-light)", border: "1px solid #7aabe0", borderRadius: 4, padding: "14px 16px", marginBottom: 18 }}>
              <div className="r-lbl" style={{ color: "var(--blue)", marginBottom: 10 }}>Prior Week (PW) vs Prior Year Same Week (PY)</div>
              <div className="kpi-grid">
                {[
                  { lbl: "Sales",          pw: currentWeekSub.pw_sales || currentWeekSub.pw_kitchen_sales, pyp: currentWeekSub.pyp_sales || currentWeekSub.pyp_kitchen_sales, fmt: v => `$${parseNum(v).toLocaleString()}`, goodDir: "up" },
                  { lbl: "Bar Sales",      pw: currentWeekSub.pw_bar_sales,       pyp: currentWeekSub.pyp_bar_sales,       fmt: v => `$${parseNum(v).toLocaleString()}`,                                                     goodDir: "up" },
                  { lbl: "Labor %",        pw: currentWeekSub.pw_labor_pct,       pyp: currentWeekSub.pyp_labor_pct,       fmt: v => `${parseNum(v)}%`,                                                                       goodDir: "down" },
                  { lbl: "Beverage Cost %",pw: currentWeekSub.pw_bev_cost_pct,    pyp: currentWeekSub.pyp_bev_cost_pct,    fmt: v => `${parseNum(v)}%`,                                                                       goodDir: "down" },
                  { lbl: "Events",         pw: currentWeekSub.pw_events,          pyp: currentWeekSub.pyp_events,          fmt: v => v,                                                                                       goodDir: "up" },
                  { lbl: "Top Seller",     pw: currentWeekSub.pw_top_seller,      pyp: currentWeekSub.pyp_top_seller,      fmt: v => v },
                  { lbl: "Transactions",   pw: currentWeekSub.pw_txn_count,       pyp: currentWeekSub.pyp_txn_count,       fmt: v => v,                                                                                       goodDir: "up" },
                  { lbl: "Avg Basket",     pw: currentWeekSub.pw_avg_basket,      pyp: currentWeekSub.pyp_avg_basket,      fmt: v => { const n = parseNum(v); return isNaN(n) ? v : `$${n.toFixed(2)}`; },                    goodDir: "up" },
                  { lbl: "Top Category",   pw: currentWeekSub.pw_top_cat,         pyp: currentWeekSub.pyp_top_cat,         fmt: v => v },
                  { lbl: "Food Cost %",    pw: currentWeekSub.pw_food_cost_pct,   pyp: currentWeekSub.pyp_food_cost_pct,   fmt: v => `${parseNum(v)}%`,                                                                       goodDir: "down" },
                  { lbl: "Delivery Orders",pw: currentWeekSub.pw_orders,          pyp: currentWeekSub.pyp_orders,          fmt: v => v,                                                                                       goodDir: "up" },
                  { lbl: "Delivery Sales", pw: currentWeekSub.pw_total_sales,     pyp: currentWeekSub.pyp_total_sales,     fmt: v => { const n = parseNum(v); return isNaN(n) ? v : `$${n.toLocaleString()}`; },              goodDir: "up" },
                  { lbl: "Avg Order",      pw: currentWeekSub.pw_avg_order,       pyp: currentWeekSub.pyp_avg_order,       fmt: v => { const n = parseNum(v); return isNaN(n) ? v : `$${n.toFixed(2)}`; },                    goodDir: "up" },
                  { lbl: "Fulfillment %",  pw: currentWeekSub.pw_fulfill,         pyp: currentWeekSub.pyp_fulfill,         fmt: v => { const n = parseNum(v); return isNaN(n) ? v : `${n}%`; },                              goodDir: "up" },
                  { lbl: "Items/Order",    pw: currentWeekSub.pw_items_per_order, pyp: currentWeekSub.pyp_items_per_order, fmt: v => v,                                                                                       goodDir: "up" },
                  { lbl: "Top Item",       pw: currentWeekSub.pw_top_1,           pyp: currentWeekSub.pyp_top_1,           fmt: v => v },
                  { lbl: "Email 1 Open %", pw: currentWeekSub.pw_email1_open,     pyp: currentWeekSub.pyp_email1_open,     fmt: v => { const n = parseNum(v); return isNaN(n) ? v : `${n}%`; },                              goodDir: "up" },
                  { lbl: "Email 1 CTR %",  pw: currentWeekSub.pw_email1_ctr,      pyp: currentWeekSub.pyp_email1_ctr,      fmt: v => { const n = parseNum(v); return isNaN(n) ? v : `${n}%`; },                              goodDir: "up" },
                ].filter(r => r.pw != null && r.pw !== "").map(r => {
                  let pctEl = null;
                  if (r.goodDir && r.pyp != null && r.pyp !== "") {
                    const pwN = parseNum(r.pw); const pypN = parseNum(r.pyp);
                    if (!isNaN(pwN) && !isNaN(pypN) && pypN !== 0) {
                      const pct = ((pwN - pypN) / pypN * 100).toFixed(1);
                      const delta = pwN - pypN;
                      const isGood = r.goodDir === "up" ? delta >= 0 : delta <= 0;
                      const pctColor = delta === 0 ? "var(--ink4)" : isGood ? "var(--green)" : "var(--warn)";
                      const pctLabel = delta === 0 ? "→ flat" : delta > 0 ? `+${pct}%` : `${pct}%`;
                      pctEl = <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, fontWeight: 600, color: pctColor, marginTop: 4 }}>{pctLabel} vs PY</div>;
                    }
                  }
                  return (
                  <div key={r.lbl} className="kpi">
                    <div className="kpi-lbl">{r.lbl}</div>
                    <div className="kpi-val">{r.fmt(r.pw)}</div>
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 1 }}>PW</div>
                    {r.pyp != null && r.pyp !== "" && <>
                      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "var(--ink3)", marginTop: 5 }}>{r.fmt(r.pyp)}</div>
                      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)" }}>PY same wk</div>
                    </>}
                    {pctEl}
                  </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Narrative / leadership Q&A — exclude KPI and retrospective fields (shown formatted above) */}
          {(() => {
            const kpiRetroIds = new Set([...(qs?.kpis || []).map(q => q.id), ...(qs?.retrospective || []).map(q => q.id)]);
            return allBriefQs.filter(q => currentWeekSub[q.id] && !kpiRetroIds.has(q.id)).map(q => (
              <div key={q.id} className="r-block">
                <div className="r-q">{q.label}</div>
                <div className="r-text">{currentWeekSub[q.id]}</div>
              </div>
            ));
          })()}

          {currentWeekSub.confidence && (
            <div className="r-block">
              <div className="r-q">Confidence</div>
              <div className="r-text">{currentWeekSub.confidence}/5</div>
            </div>
          )}
        </div>
  );

  if (embedded) return body;

  return (
    <div className="screen"><div className="wrap">
      <div className="oi-screen">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
          <div>
            <div className="oi-screen-title">{mgrLabel}</div>
            <div className="oi-screen-sub">Your Brief</div>
          </div>
          <button className="logout-form" onClick={onBack}>← Menu</button>
        </div>
        {body}
      </div>
    </div></div>
  );
}

// ── PAST MEETINGS & BRIEFS (manager view) ─────────────────────────────────────
// Always accessible from the menu (not gated to the day before/of the meeting like
// AgendaPreviewPanel) — a manager can look back at any week they've submitted a brief for.
function ManagerHistoryView({ id, mgrLabel, onBack }) {
  const [subs, setSubs] = useState([]);
  const [allAgendaItems, setAllAgendaItems] = useState([]);
  const [allOpenItems, setAllOpenItems] = useState([]);
  const [selectedWeekKey, setSelectedWeekKey] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const [subsList, agendaItems, openItemsList] = await Promise.all([
        getAllSubsForManager(id),
        getAllAgendaItemsForMeeting(id),
        getOpenItems(id),
      ]);
      setSubs(subsList);
      setAllAgendaItems(agendaItems);
      setAllOpenItems(openItemsList);
      if (subsList.length > 0) setSelectedWeekKey(subsList[0].week_key);
      setLoading(false);
    })();
  }, [id]);

  if (loading) return <div className="screen screen-center"><div className="wrap"><p style={{ color: "var(--ink4)" }}>Loading...</p></div></div>;

  if (subs.length === 0) {
    return (
      <div className="screen"><div className="wrap">
        <div className="oi-screen">
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}>
            <div><div className="oi-screen-title">{mgrLabel}</div><div className="oi-screen-sub">Past Meetings &amp; Briefs</div></div>
            <button className="logout-form" onClick={onBack}>← Menu</button>
          </div>
          <EmptyNote>No past briefs on file yet.</EmptyNote>
        </div>
      </div></div>
    );
  }

  const weekOf = weekOfDateStrFromWeekKey(selectedWeekKey);
  const selectedSub = subs.find(s => s.week_key === selectedWeekKey)?.data || null;

  const historyTopics = weekOf ? allAgendaItems
    .filter(i => (i.status === "rejected" || (i.status === "approved" && i.resolved)) && dateInWeek(i.resolved_at || i.updated_at, weekOf))
    .map(i => ({ kind: "topic", id: i.id, text: i.item_text, category: i.category, when: i.resolved_at || i.updated_at, closeType: i.status === "rejected" ? "Rejected" : "Discussed" })) : [];
  const historyCompletedOI = weekOf ? allOpenItems
    .filter(i => i.completed && dateInWeek(i.completed_at, weekOf))
    .map(i => ({ kind: "action_item", id: i.id, text: i.item_text, when: i.completed_at, closeType: "Completed" })) : [];
  const historyForWeek = [...historyTopics, ...historyCompletedOI].sort((a, b) => new Date(b.when) - new Date(a.when));

  return (
    <div className="screen"><div className="wrap">
      <div className="oi-screen">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
          <div><div className="oi-screen-title">{mgrLabel}</div><div className="oi-screen-sub">Past Meetings &amp; Briefs</div></div>
          <button className="logout-form" onClick={onBack}>← Menu</button>
        </div>

        <select value={selectedWeekKey} onChange={e => setSelectedWeekKey(e.target.value)} style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, padding: "6px 10px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff", marginBottom: 18, width: "100%" }}>
          {subs.map(s => { const wo = weekOfDateStrFromWeekKey(s.week_key); return <option key={s.week_key} value={s.week_key}>{wo ? weekRangeLabel(wo) : s.week_key}</option>; })}
        </select>

        <div className="r-lbl" style={{ marginBottom: 8 }}>Your brief</div>
        <BriefReadOnlyView managerId={id} mgrLabel={mgrLabel} currentWeekSub={selectedSub} weekLabel={weekOf ? weekRangeLabel(weekOf) : selectedWeekKey} embedded />

        <div className="r-lbl" style={{ margin: "22px 0 8px" }}>What was resolved this week ({historyForWeek.length})</div>
        {historyForWeek.length === 0 ? (
          <EmptyNote>Nothing completed or closed out that week.</EmptyNote>
        ) : (
          historyForWeek.map(item => (
            <div key={`${item.kind}-${item.id}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "6px 0", fontSize: 13, color: "var(--ink3)", gap: 8, borderBottom: "1px solid #f5f5f5" }}>
              <span>
                {item.text}
                {item.category && <CategoryChip category={item.category} />}
                <span style={{ marginLeft: 8, fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)" }}>{new Date(item.when).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
              </span>
              <span className={`badge ${item.closeType === "Rejected" ? "badge-r" : "badge-g"}`} style={{ fontSize: 8, flexShrink: 0 }}>{item.closeType}</span>
            </div>
          ))
        )}
      </div>
    </div></div>
  );
}

// ── LOGIN ─────────────────────────────────────────────────────────────────────
function Login({ onLogin }) {
  const [who, setWho] = useState("");
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const go = () => {
    if (!who) { setErr("Select your name first."); return; }
    if (who === "ceo") { if (pin === CEO_PIN) { onLogin("ceo"); return; } setErr("Incorrect PIN."); return; }
    if (OWNERSHIP_USERS[who]) { if (pin === OWNERSHIP_USERS[who].pin) { onLogin(who); return; } setErr("Incorrect PIN."); return; }
    if (pin === MANAGERS[who].pin) { onLogin(who); return; }
    setErr("Incorrect PIN. Try again.");
  };
  return (
    <div className="screen screen-center"><div className="wrap">
      <div className="login-card">
        <div className="login-eyebrow">Biggers Market</div>
        <div className="login-h1">Weekly Manager Brief</div>
        <div className="login-sub">Select your name and enter your PIN. Fill this out Sunday or Monday using the prior year benchmark dates shown in each field as your reference point.</div>
        {err && <div className="err">{err}</div>}
        <div className="field">
          <label className="field-label">Your Name</label>
          <select value={who} onChange={e => { setWho(e.target.value); setPin(""); setErr(""); }}>
            <option value="">Select your name...</option>
            {Object.entries(MANAGERS).map(([id, m]) => <option key={id} value={id}>{m.label} — {m.role}</option>)}
            <optgroup label="Ownership">
              {Object.entries(OWNERSHIP_USERS).map(([id, u]) => <option key={id} value={id}>{u.label} — {u.role}</option>)}
            </optgroup>
            <option value="ceo">Sven Wallin — CEO Dashboard</option>
          </select>
        </div>
        {who && (
          <div className="field">
            <label className="field-label">PIN</label>
            <input type="password" value={pin} maxLength={4} placeholder="····" onChange={e => setPin(e.target.value)} onKeyDown={e => e.key === "Enter" && go()} />
          </div>
        )}
        <button className="btn" onClick={go}>Continue →</button>
      </div>
    </div></div>
  );
}

// ── MANAGER FORM ──────────────────────────────────────────────────────────────
const DRAFT_KEY = (id) => `biggers_draft_${id}_${WEEK_KEY()}`;

function ManagerForm({ id, onLogout, previewMode = false }) {
  const mgr = MANAGERS[id];
  const qs = QUESTIONS()[id];
  const steps = ["Benchmark", "Performance", "Leadership", "Confidence"];
  const [phase, setPhase] = useState(previewMode ? "brief" : "menu");
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState(() => {
    if (previewMode) return {};
    try { const saved = localStorage.getItem(DRAFT_KEY(id)); return saved ? JSON.parse(saved) : {}; } catch { return {}; }
  });
  const [conf, setConf] = useState(null);
  const [loading, setLoading] = useState(!previewMode);
  const [alreadySubmitted, setAlreadySubmitted] = useState(false);
  const [currentWeekSub, setCurrentWeekSub] = useState(null);
  const [prevSubData, setPrevSubData] = useState(null);
  const showMonthly = !!qs.monthly && isFirstMonday();
  const hospLoc = GM_LOCATION[id];
  const hospWeek = hospLoc ? hospRange(briefMonday()) : null;

  useEffect(() => {
    const needsPrev = (qs.cohorts && qs.cohorts.length > 0) || (qs.kpis && qs.kpis.some(k => k.autoNet)) || qs.kpiPeriod === "prior_week";
    if (previewMode) {
      // only fetch prior week sub for cohort/autoNet delta preview
      if (needsPrev) {
        const pwKey = priorWeekOf(WEEK_KEY());
        if (pwKey) getSub(id, pwKey).then(d => { if (d) setPrevSubData(d); });
      }
      return;
    }
    (async () => {
      const ex = await getSub(id, WEEK_KEY());
      if (ex) { setAlreadySubmitted(true); setCurrentWeekSub(ex); }
      if (needsPrev) {
        const pwKey = priorWeekOf(WEEK_KEY());
        if (pwKey) {
          const pwSub = await getSub(id, pwKey);
          if (pwSub) setPrevSubData(pwSub);
        }
      }
      setLoading(false);
    })();
  }, [id]);

  const set = (k, v) => {
    setAnswers(p => {
      const next = { ...p, [k]: v };
      if (!previewMode) { try { localStorage.setItem(DRAFT_KEY(id), JSON.stringify(next)); } catch {} }
      return next;
    });
  };

  const submit = async () => {
    if (previewMode) return;
    const payload = { ...answers, confidence: conf };
    await saveSub(id, payload);
    try { localStorage.removeItem(DRAFT_KEY(id)); } catch {}
    setAlreadySubmitted(true);
    setCurrentWeekSub(payload);
    setPhase("done");
  };

  if (loading) return <div className="screen screen-center"><div className="wrap"><p style={{ color: "var(--ink4)" }}>Loading...</p></div></div>;

  if (phase === "menu") {
    return (
      <div className="screen screen-center"><div className="wrap">
        <div className="oi-screen" style={{ maxWidth: 480, margin: "0 auto" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 24 }}>
            <div>
              <div className="oi-screen-title">{mgr.label}</div>
              <div className="oi-screen-sub">{mgr.role} · Week of {THIS_WEEK().label}</div>
            </div>
            <button className="logout-form" onClick={onLogout}>Sign out</button>
          </div>

          <button
            onClick={() => setPhase("openitems")}
            style={{ width: "100%", textAlign: "left", background: "#fff", border: "1px solid var(--border)", borderRadius: 6, padding: "16px 18px", marginBottom: 12, cursor: "pointer", fontFamily: "'Source Sans 3', sans-serif" }}
          >
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 700, color: "var(--ink)", marginBottom: 3 }}>📋 View My Agenda</div>
            <div style={{ fontSize: 13, color: "var(--ink4)" }}>Your open action items{shouldShowAgendaPreview(id) ? " and this week's meeting agenda" : ""}.</div>
          </button>

          <button
            onClick={() => setPhase(alreadySubmitted ? "briefview" : "brief")}
            style={{ width: "100%", textAlign: "left", background: "#fff", border: "1px solid var(--border)", borderRadius: 6, padding: "16px 18px", marginBottom: 12, cursor: "pointer", fontFamily: "'Source Sans 3', sans-serif" }}
          >
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 700, color: "var(--ink)", marginBottom: 3 }}>
              {alreadySubmitted ? "📝 View My Brief" : "📝 Submit My Brief"}
            </div>
            <div style={{ fontSize: 13, color: "var(--ink4)" }}>
              {alreadySubmitted ? `Submitted for ${WEEK_LABEL()}.` : "Not yet submitted for this week."}
            </div>
          </button>

          <button
            onClick={() => setPhase("history")}
            style={{ width: "100%", textAlign: "left", background: "#fff", border: "1px solid var(--border)", borderRadius: 6, padding: "16px 18px", cursor: "pointer", fontFamily: "'Source Sans 3', sans-serif" }}
          >
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 17, fontWeight: 700, color: "var(--ink)", marginBottom: 3 }}>🗂 Past Meetings &amp; Briefs</div>
            <div style={{ fontSize: 13, color: "var(--ink4)" }}>Look back at any week you've submitted.</div>
          </button>
        </div>
      </div></div>
    );
  }

  if (phase === "history") {
    return <ManagerHistoryView id={id} mgrLabel={mgr.label} onBack={() => setPhase("menu")} />;
  }

  if (phase === "openitems") {
    return <OpenItemsList managerId={id} mgrLabel={mgr.label} onBack={() => setPhase("menu")} />;
  }

  if (phase === "briefview") {
    return <BriefReadOnlyView managerId={id} mgrLabel={mgr.label} currentWeekSub={currentWeekSub} prevSubData={prevSubData} onBack={() => setPhase("menu")} />;
  }

  if (phase === "done") {
    const hasCohorts = qs.cohorts && qs.cohorts.length > 0 && qs.cohorts.some(q => answers[q.id] != null && answers[q.id] !== "");
    return (
      <div className="screen screen-center"><div className="wrap">
        <div className="done-card">
          <div className="done-icon">✓</div>
          <div className="done-h">Brief Submitted</div>
          <div className="done-p">Your brief for {WEEK_LABEL()} is recorded.<br />Check your Google Calendar for next Monday's reminder.</div>
          {hasCohorts && (
            <div style={{ marginTop: 24, width: "100%" }}>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink3)", marginBottom: 10 }}>Cohort Snapshot — This Week</div>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                <thead>
                  <tr style={{ borderBottom: "2px solid var(--border)" }}>
                    <th style={{ textAlign: "left", padding: "4px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", textTransform: "uppercase", letterSpacing: ".06em" }}>Cohort</th>
                    <th style={{ textAlign: "right", padding: "4px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", textTransform: "uppercase", letterSpacing: ".06em" }}>This Wk</th>
                    <th style={{ textAlign: "right", padding: "4px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", textTransform: "uppercase", letterSpacing: ".06em" }}>Last Wk</th>
                    <th style={{ textAlign: "right", padding: "4px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", textTransform: "uppercase", letterSpacing: ".06em" }}>Δ</th>
                  </tr>
                </thead>
                <tbody>
                  {qs.cohorts.map(q => {
                    const cur  = answers[q.id] != null && answers[q.id] !== "" ? Number(String(answers[q.id]).replace(/[^0-9.-]/g, "")) : null;
                    const prev = prevSubData && prevSubData[q.id] != null && prevSubData[q.id] !== "" ? Number(String(prevSubData[q.id]).replace(/[^0-9.-]/g, "")) : null;
                    const delta = (cur !== null && !isNaN(cur) && prev !== null && !isNaN(prev)) ? cur - prev : null;
                    const gd = q.goodDir || "neutral";
                    let dColor = "var(--ink4)";
                    if (delta !== null && delta !== 0) {
                      if (gd === "up")   dColor = delta > 0 ? "var(--green)" : "var(--warn)";
                      if (gd === "down") dColor = delta < 0 ? "var(--green)" : "var(--warn)";
                      if (gd === "neutral") dColor = "var(--ink3)";
                    }
                    return (
                      <tr key={q.id} style={{ borderBottom: "1px solid var(--border)" }}>
                        <td style={{ padding: "6px 8px", color: "var(--ink2)", fontWeight: 500 }}>{q.label}</td>
                        <td style={{ padding: "6px 8px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, color: "var(--ink)" }}>{cur !== null && !isNaN(cur) ? cur : "—"}</td>
                        <td style={{ padding: "6px 8px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", color: "var(--ink4)" }}>{prev !== null && !isNaN(prev) ? prev : "—"}</td>
                        <td style={{ padding: "6px 8px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, color: dColor }}>
                          {delta !== null ? (delta === 0 ? "—" : delta > 0 ? `+${delta}` : String(delta)) : "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          <div style={{ display: "flex", gap: 10, justifyContent: "center", marginTop: 20 }}>
            <button className="btn btn-ghost btn-sm" onClick={() => setPhase("menu")}>← Menu</button>
            <button className="btn btn-ghost btn-sm" onClick={onLogout}>Done</button>
          </div>
        </div>
      </div></div>
    );
  }

  return (
    <div className="screen"><div className="wrap">
      <div className="form-hdr">
        <div>
          <div className="form-name">{mgr.label}</div>
          <div className="form-role-text">{mgr.role} · Week of {THIS_WEEK().label}</div>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <span className="role-pill" style={{ background: mgr.color }}>{mgr.role.split(",")[0]}</span>
          {!previewMode && <button className="logout-form" onClick={() => setPhase("menu")}>← Menu</button>}
          <button className="logout-form" onClick={onLogout}>Sign out</button>
        </div>
      </div>

      {previewMode ? (
        <div style={{ background: "#f0f4ff", border: "1px solid #7aabe0", borderRadius: 4, padding: "8px 12px", marginBottom: 16, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "var(--blue)", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontWeight: 700 }}>CEO PREVIEW MODE</span> — This is exactly what {mgr.label.split(" ")[0]} sees. Nothing you enter here will be saved.
        </div>
      ) : (
        <div style={{ background: "var(--gold-light)", border: "1px solid var(--gold)", borderRadius: 4, padding: "8px 12px", marginBottom: 16, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "var(--gold)" }}>
          Draft auto-saved — your answers are preserved if you close this tab.
        </div>
      )}

      <div className="step-bar">
        {steps.map((s, i) => (
          <div key={i} className={`step-item ${i === step ? "active" : i < step ? "done" : ""}`} onClick={() => (previewMode || i < step) && setStep(i)} style={previewMode && i !== step ? { cursor: "pointer", opacity: 1 } : {}}>
            {i < step ? "✓ " : ""}{s}
          </div>
        ))}
      </div>

      {step === 0 && (
        <div>
          {hospLoc && <HospWeekPanel location={hospLoc} range={hospWeek} />}
          {qs.retrospective && (
            <div>
              <div className="bench-banner" style={{ borderLeftColor: "var(--blue)" }}>
                <div className="bench-title" style={{ color: "var(--blue)" }}>Last Week — Review Window</div>
                <div className="bench-dates">{qs.retrospective_simple ? PRIOR_WEEK().label : `${PRIOR_WEEK().label} vs ${PRIOR_YEAR_PRIOR_WEEK().label}`}</div>
                <div className="bench-desc">{qs.retrospective_simple ? "Enter last week's actual results. The prior year equivalent is pulled automatically from your previous submission." : "Enter last week's actual results and the same week from prior year. Closes the loop before you plan the week ahead."}</div>
              </div>
              <div className="sec">
                <div className="sec-head"><div className="sec-num" style={{ background: "var(--blue)" }}>↺</div><div><div className="sec-title">Last Week — Actual Results</div><div className="sec-desc">{qs.retrospective_simple ? "Enter last week's actuals below. Prior year same-week benchmark is derived from your previous submission." : "Each row compares last week to the same week last year. Green = this year. Gray = prior year."}</div></div></div>
                {qs.retrospective_simple
                  ? qs.retrospective.map(q => <Field key={q.id} q={q} value={answers[q.id]} onChange={set} />)
                  : <RetroCompare fields={qs.retrospective} values={answers} onChange={set} />
                }
              </div>
            </div>
          )}
          <div className="bench-banner">
            <div className="bench-title">{qs.kpiPeriod === "prior_week" ? "Prior Week" : "Prior Year Benchmark Window"}</div>
            <div className="bench-dates">{qs.kpiPeriod === "prior_week" ? PRIOR_WEEK().label : PRIOR_YEAR_WEEK().label}</div>
            <div className="bench-desc">{qs.kpiPeriod === "prior_week" ? "Enter your numbers for the week that just ended. The week before auto-populates from your previous brief for comparison." : "Pull all numbers below from this exact date range. Every field label shows you where to find it in your system."}</div>
          </div>
          <div className="sec">
            <div className="sec-head"><div className="sec-num">1</div><div><div className="sec-title">{qs.kpiPeriod === "prior_week" ? "Prior Week Numbers" : "Last Year's Benchmark Numbers — Forward Looking"}</div><div className="sec-desc">{qs.kpiPeriod === "prior_week" ? "Enter last week's actuals. Where available, the change vs the week before appears automatically." : "These are last year's numbers for this upcoming week. Use them to set your targets for the week ahead."}</div></div></div>
            {qs.kpis.map(q => {
              const fieldEl = <Field key={q.id} q={q} value={answers[q.id]} onChange={set} />;
              if (!q.autoNet) return fieldEl;
              const cur  = answers[q.id] != null && answers[q.id] !== "" ? Number(String(answers[q.id]).replace(/[^0-9.-]/g, "")) : null;
              const prev = prevSubData && prevSubData[q.id] != null && prevSubData[q.id] !== "" ? Number(String(prevSubData[q.id]).replace(/[^0-9.-]/g, "")) : null;
              const delta = cur !== null && !isNaN(cur) && prev !== null && !isNaN(prev) ? cur - prev : null;
              return (
                <div key={q.id}>
                  {fieldEl}
                  {delta !== null && (
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: delta > 0 ? "var(--green)" : delta < 0 ? "var(--warn)" : "var(--ink4)", marginTop: -8, marginBottom: 12, paddingLeft: 2 }}>
                      {delta === 0 ? "→ no change vs last week" : (() => { const pct = prev !== 0 ? ` (${delta > 0 ? "+" : ""}${((delta / prev) * 100).toFixed(1)}%)` : ""; return `${delta > 0 ? "+" : ""}${delta}${pct} vs last week`; })()}
                    </div>
                  )}
                  {delta === null && prev !== null && (
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "var(--ink4)", marginTop: -8, marginBottom: 12, paddingLeft: 2 }}>
                      Last week: {prev.toLocaleString()}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
          {qs.cohorts && qs.cohorts.length > 0 && (
            <div className="sec">
              <div className="sec-head">
                <div className="sec-num" style={{ background: "var(--blue)" }}>⊕</div>
                <div>
                  <div className="sec-title">Customer Cohorts — This Week</div>
                  <div className="sec-desc">Pull each number from Shopify after your Sunday/Monday check. The delta vs last week auto-populates from the prior brief.</div>
                </div>
              </div>
              {qs.cohorts.map(q => (
                <CohortField
                  key={q.id}
                  q={q}
                  value={answers[q.id] ?? ""}
                  onChange={set}
                  prevValue={prevSubData ? (prevSubData[q.id] ?? null) : null}
                />
              ))}
            </div>
          )}
          <button className="btn" onClick={() => setStep(1)}>Next: Performance & Plan →</button>
        </div>
      )}

      {step === 1 && (
        <div>
          <div className="sec">
            <div className="sec-head"><div className="sec-num">2</div><div><div className="sec-title">Ongoing Issues</div></div></div>
            <Field q={ONGOING_ISSUES_Q} value={answers[ONGOING_ISSUES_Q.id]} onChange={set} />
          </div>
          <div className="sec">
            <div className="sec-head"><div className="sec-num">3</div><div><div className="sec-title">Performance & Plan</div></div></div>
            {qs.narrative.map(q => <Field key={q.id} q={q} value={answers[q.id]} onChange={set} />)}
          </div>
          {hospLoc && (
            <div className="sec">
              <div className="sec-head"><div className="sec-num">H</div><div><div className="sec-title">Hospitality Response</div><div className="sec-desc">Respond to the hospitality summary shown on the first step ({hospWeek.label}).</div></div></div>
              <Field q={HOSP_RESPONSE_Q} value={answers[HOSP_RESPONSE_Q.id]} onChange={set} />
            </div>
          )}
          {showMonthly && qs.monthly && (
            <div className="sec">
              <div className="monthly-banner"><div className="monthly-title">Monthly Cohort Report — Fill on the First Monday of Each Month</div><div className="monthly-desc">Pull these from Shopify once a month. This tracks the health of the delivery customer base over time. Skip this section on all other weeks.</div></div>
              {qs.monthly.map(q => <Field key={q.id} q={q} value={answers[q.id]} onChange={set} />)}
            </div>
          )}
          <div className="btn-row">
            <button className="btn btn-ghost" onClick={() => setStep(0)}>← Back</button>
            <button className="btn" onClick={() => setStep(2)}>Next: Leadership →</button>
          </div>
        </div>
      )}

      {step === 2 && (
        <div>
          <div className="sec">
            <div className="sec-head"><div className="sec-num">4</div><div><div className="sec-title">Leadership & People</div><div className="sec-desc">These questions separate managers from operators. Be specific and honest.</div></div></div>
            {qs.leadership.map(q => <Field key={q.id} q={q} value={answers[q.id]} onChange={set} />)}
          </div>
          <div className="btn-row">
            <button className="btn btn-ghost" onClick={() => setStep(1)}>← Back</button>
            <button className="btn" onClick={() => setStep(3)}>Next: Confidence →</button>
          </div>
        </div>
      )}

      {step === 3 && (
        <div>
          <div className="sec">
            <div className="sec-head"><div className="sec-num">5</div><div><div className="sec-title">Confidence This Week</div><div className="sec-desc">How confident are you in your plan?</div></div></div>
            <div className="conf-grid">{[1,2,3,4,5].map(n => <button key={n} className={`conf-btn${conf === n ? " sel" : ""}`} onClick={() => setConf(n)}>{n}</button>)}</div>
            <div className="conf-labels"><span className="conf-lbl">Not confident</span><span className="conf-lbl">Very confident</span></div>
          </div>
          <div className="submit-area">
            <div className="btn-row">
              <button className="btn btn-ghost" onClick={() => setStep(2)}>← Back</button>
              <button className="btn" onClick={submit} disabled={previewMode} style={previewMode ? { opacity: .4, cursor: "not-allowed" } : {}}>{previewMode ? "Preview Mode — Submit Disabled" : "Submit Brief ✓"}</button>
            </div>
          </div>
        </div>
      )}
    </div></div>
  );
}

// ── ALL QUESTIONS FLAT (for CEO review) ───────────────────────────────────────
const ALL_Q_LABELS = (() => {
  const map = {};
  [ONGOING_ISSUES_Q, MAINTENANCE_Q, ...LEADERSHIP, ...ASHLEY_LEADERSHIP].forEach(q => { map[q.id] = q.label; });
  Object.values(QUESTIONS).forEach(qs => {
    [...(qs.kpis || []), ...(qs.narrative || []), ...(qs.leadership || []), ...(qs.monthly || [])].forEach(q => { map[q.id] = q.label; });
  });
  return map;
})();

// ── SUB MODAL ─────────────────────────────────────────────────────────────────
function SubModal({ sub, mgrLabel, onClose }) {
  if (!sub) return null;
  const d = sub.data || {};
  const qs = QUESTIONS()[sub.manager_id];
  const allQs = qs ? [ONGOING_ISSUES_Q, ...(qs.retrospective || []), ...(qs.kpis || []), ...(qs.narrative || []), ...(qs.leadership || []), ...(qs.monthly || []), HOSP_RESPONSE_Q] : [];
  return (
    <div className="sub-modal-backdrop" onClick={onClose}>
      <div className="sub-modal" onClick={e => e.stopPropagation()}>
        <button className="sub-modal-close" onClick={onClose}>✕</button>
        <div className="sub-modal-title">{mgrLabel}</div>
        <div className="sub-modal-sub">{sub.week_key}</div>
        {allQs.map(q => {
          const val = d[q.id];
          if (!val) return null;
          return (
            <div key={q.id} style={{ marginBottom: 16 }}>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)", marginBottom: 4 }}>{q.label}</div>
              <div style={{ fontSize: 14, color: "var(--ink2)", lineHeight: 1.55 }}>{val}</div>
            </div>
          );
        })}
        {d.confidence && (
          <div style={{ marginTop: 16, paddingTop: 16, borderTop: "1px solid var(--border)" }}>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)", marginBottom: 4 }}>Confidence</div>
            <div style={{ fontSize: 14, color: "var(--ink2)" }}>{d.confidence}/5</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ── CEO OI MANAGER CARD ───────────────────────────────────────────────────────
function OIManagerCard({ id, allOpenItems, newItemText, setNewItemText, newItemDue, setNewItemDue, newItemErr, devFocuses, setDevFocuses, focusSaved, ceoNotes, setCeoNotes, noteSaved, handleToggleOI, handleDeleteOI, handleAddOI, handleSaveDevFocus, handleSaveCEONote, handleUpdateOI, onConvertToThread }) {
  const m = MANAGERS[id];
  const items = allOpenItems[id] || [];
  const [expanded, setExpanded] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editDue, setEditDue] = useState("");
  const today = new Date().toISOString().split("T")[0];

  const active = sortItems(items.filter(i => !i.completed));
  const completed30 = items.filter(i => i.completed && i.completed_at && new Date(i.completed_at) >= THIRTY_DAYS_AGO);
  const overdueCount = active.filter(i => { const d = daysUntil(i.due_date); return d !== null && d < 0; }).length;

  const handleCheckClick = (item) => {
    setConfirm({ item, action: item.completed ? "uncomplete" : "complete" });
  };

  const handleConfirm = async () => {
    const { item, action } = confirm;
    setConfirm(null);
    handleToggleOI(id, item, action);
  };

  const handleOIEditSave = async (itemId) => {
    if (!editText.trim()) return;
    await updateOpenItem(itemId, editText.trim(), editDue || undefined);
    if (handleUpdateOI) handleUpdateOI(id, itemId, { item_text: editText.trim(), ...(editDue ? { due_date: editDue } : {}) });
    setEditingId(null); setEditText(""); setEditDue("");
  };

  return (
    <div className="ceo-oi-card">
      {confirm && (
        <ConfirmModal
          title={confirm.action === "complete" ? "Mark as complete?" : "Mark as incomplete?"}
          body={`"${confirm.item.item_text}"`}
          confirmLabel={confirm.action === "complete" ? "Mark Complete" : "Mark Incomplete"}
          confirmStyle={confirm.action === "complete" ? { background: "var(--accent)" } : { background: "var(--blue)" }}
          onConfirm={handleConfirm}
          onCancel={() => setConfirm(null)}
        />
      )}
      <div className="ceo-oi-head" style={{ background: m.color }} onClick={() => setExpanded(o => !o)}>
        <div>
          <div className="ceo-oi-name">{m.label}</div>
          <div className="ceo-oi-role">{m.role}</div>
        </div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          {overdueCount > 0 && <span className="badge badge-overdue">{overdueCount} Overdue</span>}
          <span className="badge" style={{ background: "rgba(255,255,255,.2)", color: "#fff" }}>{active.length} open</span>
          <span style={{ color: "rgba(255,255,255,.7)", fontSize: 12, marginLeft: 4 }}>{expanded ? "▲" : "▼"}</span>
        </div>
      </div>
      {expanded && (
        <div className="ceo-oi-body">
          {active.length === 0 && <div style={{ color: "var(--ink4)", fontSize: 13, marginBottom: 12 }}>No open items.</div>}
          {active.map(item => {
            const d = daysUntil(item.due_date);
            const isOC = d !== null && d < 0 && item.added_by === "ceo";
            const isOM = d !== null && d < 0 && item.added_by !== "ceo";
            const isEditing = editingId === item.id;
            return (
              <div key={item.id} className={`ceo-oi-row${isOC ? " overdue-ceo" : isOM ? " overdue-mgr" : ""}`}>
                <div className="oi-check" onClick={() => !isEditing && handleCheckClick(item)} style={{ cursor: "pointer" }} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  {isEditing ? (
                    <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                      <input type="text" value={editText} onChange={e => setEditText(e.target.value)} autoFocus style={{ width: "100%", padding: "5px 8px", border: "1px solid var(--accent)", borderRadius: 3, fontFamily: "'Source Sans 3', sans-serif", fontSize: 13, color: "var(--ink)", outline: "none" }} />
                      <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                        <label style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)" }}>Due date</label>
                        <input type="date" value={editDue} onChange={e => setEditDue(e.target.value)} style={{ padding: "4px 7px", border: "1px solid var(--border)", borderRadius: 3, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "var(--ink)", background: "#fff", outline: "none" }} />
                        <button onClick={() => handleOIEditSave(item.id)} style={{ padding: "4px 10px", background: "var(--accent)", color: "#fff", border: "none", borderRadius: 3, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, cursor: "pointer" }}>Save</button>
                        <button onClick={() => { setEditingId(null); setEditText(""); setEditDue(""); }} style={{ padding: "4px 8px", background: "var(--surface)", color: "var(--ink3)", border: "1px solid var(--border)", borderRadius: 3, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, cursor: "pointer" }}>Cancel</button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <div className="ceo-oi-text" style={{ flex: 1 }}>{item.item_text}</div>
                      {item.task_group_id && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, background: "#e0f2fe", color: "#0369a1", borderRadius: 3, padding: "1px 6px", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".05em", flexShrink: 0 }}>Shared</span>}
                      <button onClick={() => { setEditingId(item.id); setEditText(item.item_text); setEditDue(item.due_date || ""); }} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink4)", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", padding: "2px 4px", borderRadius: 2 }} title="Edit">✎</button>
                    </div>
                  )}
                  <div className="oi-meta" style={{ marginTop: 3 }}>
                    <span className="oi-by">{item.added_by === "ceo" ? "You" : m.label.split(" ")[0]}</span>
                    <DaysChip item={item} />
                  </div>
                </div>
                <button className="ceo-oi-del" onClick={() => handleDeleteOI(id, item.id)} title="Remove">✕</button>
                {onConvertToThread && <button className="st-to-thread-btn" onClick={() => onConvertToThread(id, item)} title="Convert to strategic thread">→ Thread</button>}
              </div>
            );
          })}

          {newItemErr[id] && <div style={{ color: "var(--warn)", fontSize: 11, marginBottom: 6 }}>{newItemErr[id]}</div>}
          <div className="oi-add-row" style={{ marginTop: 10 }}>
            <input type="text" placeholder="Enter an action item or task" value={newItemText[id] || ""} onChange={e => setNewItemText(p => ({ ...p, [id]: e.target.value }))} onKeyDown={e => e.key === "Enter" && handleAddOI(id)} style={{ flex: 1, minWidth: 140, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 4, fontFamily: "'Source Sans 3', sans-serif", fontSize: 13, color: "var(--ink)", background: "#fff", outline: "none" }} />
            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <label style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)" }}>Due Date</label>
              <input type="date" value={newItemDue[id] || ""} min={today} onChange={e => setNewItemDue(p => ({ ...p, [id]: e.target.value }))} style={{ padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 4, fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "var(--ink)", background: "#fff", outline: "none" }} />
            </div>
            <button className="oi-add-btn" onClick={() => handleAddOI(id)}>Add</button>
          </div>

          <div className="dev-focus-editor" style={{ marginTop: 14, borderTop: "1px solid var(--border)", paddingTop: 14 }}>
            <div className="r-lbl" style={{ color: "var(--blue)", marginBottom: 6 }}>Development Focus</div>
            <input type="text" className="dev-focus-input" placeholder={`Current development priority for ${m.label.split(" ")[0]}...`} value={devFocuses[id] || ""} onChange={e => setDevFocuses(p => ({ ...p, [id]: e.target.value }))} />
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginTop: 6 }}>
              <button className="dev-focus-save" onClick={() => handleSaveDevFocus(id)}>Save Focus</button>
              {focusSaved[id] && <span style={{ fontFamily: "IBM Plex Mono", fontSize: 9, color: "var(--green)" }}>✓ Saved</span>}
            </div>
          </div>

          <div className="ceo-note-editor">
            <div className="ceo-note-editor-label">Note to {m.label.split(" ")[0]}</div>
            <textarea className="ceo-note-input" placeholder={`Leave a note for ${m.label.split(" ")[0]} after reviewing their brief.`} value={ceoNotes[id] || ""} onChange={e => setCeoNotes(p => ({ ...p, [id]: e.target.value }))} />
            <div style={{ display: "flex", alignItems: "center" }}>
              <button className="ceo-note-save" onClick={() => handleSaveCEONote(id)}>Save Note</button>
              {noteSaved[id] && <span className="ceo-note-saved">✓ Saved</span>}
            </div>
          </div>

          {completed30.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <button className="oi-history-toggle" onClick={() => setHistoryOpen(o => !o)}>
                <span>{historyOpen ? "▲" : "▼"}</span>{historyOpen ? "Hide" : "Show"} completed ({completed30.length} in 30 days)
              </button>
              {historyOpen && completed30.map(item => (
                <div key={item.id} className="oi-history-item" style={{ cursor: "pointer" }} onClick={() => handleCheckClick(item)} title="Click to reopen">
                  <div className="oi-history-text">{item.item_text}</div>
                  <span className="oi-chip chip-blue" style={{ marginRight: 6, flexShrink: 0 }}>Reopen</span>
                  <div className="oi-history-date">{new Date(item.completed_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ── MGR BRIEF CARD (module-level to prevent focus loss on re-render) ──────────
function MgrBriefCard({ id, sub, selectedWeek, ceoNotes, setCeoNotes, noteSaved, handleSaveCEONote, canEdit, onSaveEdit, defaultExpanded = false, showNoteEditor = true }) {
  const m = MANAGERS[id]; const s = sub;
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [prevSub, setPrevSub] = useState(null);
  const [prevSubFetched, setPrevSubFetched] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [edits, setEdits] = useState({});
  const [savingEdit, setSavingEdit] = useState(false);
  const [editSaved, setEditSaved] = useState(false);
  const qs = QUESTIONS()[id];

  const startEditMode = () => { setEdits({}); setEditMode(true); setEditSaved(false); };
  const cancelEditMode = () => { setEdits({}); setEditMode(false); };
  const setFieldEdit = (fid, val) => setEdits(prev => ({ ...prev, [fid]: val }));
  const saveEdits = async () => {
    if (!onSaveEdit) return;
    if (Object.keys(edits).length === 0) { setEditMode(false); return; }
    setSavingEdit(true);
    const merged = { ...s, ...edits, edited_at: new Date().toISOString(), edited_by: "CEO" };
    await onSaveEdit(id, selectedWeek, merged);
    setSavingEdit(false);
    setEditMode(false);
    setEdits({});
    setEditSaved(true);
    setTimeout(() => setEditSaved(false), 3000);
  };
  function EditField({ fid, display }) {
    if (!editMode) return <>{display}</>;
    const val = edits[fid] !== undefined ? edits[fid] : (s[fid] ?? "");
    return <input value={val} onChange={e => setFieldEdit(fid, e.target.value)}
      style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, padding: "4px 6px", border: "1px solid var(--border)", borderRadius: 4, width: 92, background: "#fff", color: "var(--ink)" }} />;
  }

  useEffect(() => {
    if (!expanded || prevSubFetched) return;
    const needsPrev = (qs?.cohorts && qs.cohorts.length > 0) || (qs?.kpis && qs.kpis.some(k => k.autoNet)) || qs?.kpiPeriod === "prior_week";
    if (!needsPrev) { setPrevSubFetched(true); return; }
    const pwKey = priorWeekOf(selectedWeek);
    if (!pwKey) { setPrevSubFetched(true); return; }
    getSub(id, pwKey).then(d => { if (d) setPrevSub(d); setPrevSubFetched(true); });
  }, [expanded, selectedWeek]);
  const kpiIds = new Set((qs?.kpis || []).map(q => q.id));
  const allQs = qs ? [ONGOING_ISSUES_Q, ...(qs.narrative || []), ...(qs.leadership || []), ...(qs.monthly || [])] : [];
  function Pips({ val }) {
    if (!val) return <span style={{ fontFamily: "IBM Plex Mono", fontSize: 10, color: "var(--ink4)" }}>—</span>;
    return <div className="pips">{[1,2,3,4,5].map(n => <div key={n} className={`pip${n <= val ? " on" : ""}`} />)}<span style={{ fontFamily: "IBM Plex Mono", fontSize: 10, color: "var(--ink4)", marginLeft: 6 }}>{val}/5</span></div>;
  }
  return (
    <div className="mgr-collapse" style={{ marginBottom: 12 }}>
      <div className="mgr-collapse-head" style={{ background: m.color, borderRadius: expanded ? "6px 6px 0 0" : 6 }} onClick={() => setExpanded(o => !o)}>
        <div><div style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 700, color: "#fff" }}>{m.label}</div><div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "rgba(255,255,255,.65)", marginTop: 2 }}>{m.role}</div></div>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          {s && <Pips val={s.confidence} />}
          <span className={`badge ${s ? "badge-g" : "badge-r"}`}>{s ? "Submitted" : "Missing"}</span>
          <span style={{ color: "rgba(255,255,255,.7)", fontSize: 12 }}>{expanded ? "▲" : "▼"}</span>
        </div>
      </div>
      {expanded && (
        <div className="mgr-collapse-body" style={{ padding: 22 }}>
          {!s ? <div className="no-sub">No brief submitted for {selectedWeek}.</div> : (
            <div>
              {canEdit && (
                <div style={{ display: "flex", justifyContent: "flex-end", alignItems: "center", gap: 8, marginBottom: 14 }}>
                  {editSaved && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "var(--green)" }}>✓ Saved</span>}
                  {!editMode ? (
                    <button className="btn btn-ghost btn-sm" onClick={startEditMode}>✎ Edit Numbers</button>
                  ) : (
                    <>
                      <button className="btn btn-ghost btn-sm" onClick={cancelEditMode} disabled={savingEdit}>Cancel</button>
                      <button className="btn btn-sm" onClick={saveEdits} disabled={savingEdit}>{savingEdit ? "Saving…" : "Save Changes"}</button>
                    </>
                  )}
                </div>
              )}
              {qs?.kpis?.some(q => s[q.id] != null && s[q.id] !== "") && (
                <div style={{ marginBottom: 18 }}>
                  <div className="r-lbl" style={{ fontSize: 10, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)", marginBottom: 8 }}>{qs?.kpiPeriod === "prior_week" ? "Prior Week" : "Prior Year Same Week — use these to set targets for the coming week"}</div>
                  <div className="kpi-grid">
                    {qs.kpis.filter(q => s[q.id] != null && s[q.id] !== "").map(q => {
                      const shortLbl = q.label.split(" — ")[0];
                      const v = s[q.id];
                      let display;
                      if (/pct|_open|_ctr|fulfill/.test(q.id)) { const n = parseNum(v); display = isNaN(n) ? v : `${n}%`; }
                      else if (/sales|basket|avg_order|avg_basket|revenue|cogs/.test(q.id)) { const n = parseNum(v); display = isNaN(n) ? v : `$${n.toLocaleString()}`; }
                      else { display = String(v); }
                      let deltaEl = null;
                      const hasPrev = prevSub && prevSub[q.id] != null && prevSub[q.id] !== "";
                      if (hasPrev) {
                        const cur = parseNum(v); const prev = parseNum(prevSub[q.id]);
                        if (!isNaN(cur) && !isNaN(prev)) {
                          const delta = cur - prev;
                          const dColor = delta > 0 ? "var(--green)" : delta < 0 ? "var(--warn)" : "var(--ink4)";
                          if (q.autoNet) {
                            const absLabel = delta === 0 ? "→" : delta > 0 ? `+${delta}` : String(delta);
                            const pct = prev !== 0 ? ` (${delta > 0 ? "+" : ""}${((delta / prev) * 100).toFixed(1)}%)` : "";
                            deltaEl = <div style={{ fontFamily: "IBM Plex Mono", fontSize: 10, color: dColor, marginTop: 3 }}>{absLabel}{pct} vs prev wk</div>;
                          } else if (qs?.kpiPeriod === "prior_week" && prev !== 0) {
                            // % change for all other prior_week KPIs
                            const pct = ((delta / prev) * 100).toFixed(1);
                            const pctLabel = delta === 0 ? "→" : delta > 0 ? `+${pct}%` : `${pct}%`;
                            deltaEl = <div style={{ fontFamily: "IBM Plex Mono", fontSize: 10, color: dColor, marginTop: 3 }}>{pctLabel} vs prev wk</div>;
                          }
                        }
                      }
                      return <div key={q.id} className="kpi"><div className="kpi-lbl">{shortLbl}</div><div className="kpi-val"><EditField fid={q.id} display={display} /></div>{deltaEl}</div>;
                    })}
                  </div>
                </div>
              )}
              {["pw_sales","pw_kitchen_sales","pw_bar_sales","pw_labor_pct","pw_avg_basket","pw_txn_count","pw_food_cost_pct","pw_orders","pw_total_sales","pw_fulfill","pw_avg_order","pw_bev_cost_pct","pw_events"].some(k => s[k] != null && s[k] !== "") && (
                <div style={{ background: "var(--blue-light)", border: "1px solid #7aabe0", borderRadius: 4, padding: "14px 16px", marginBottom: 18 }}>
                  <div className="r-lbl" style={{ color: "var(--blue)", marginBottom: 10 }}>Prior Week (PW) vs Prior Year Same Week (PY)</div>
                  <div className="kpi-grid">
                    {[
                      { lbl: "Sales",           pw: s.pw_sales || s.pw_kitchen_sales, pyp: s.pyp_sales || s.pyp_kitchen_sales, pwKey: (s.pw_sales != null && s.pw_sales !== "") ? "pw_sales" : "pw_kitchen_sales", pypKey: (s.pyp_sales != null && s.pyp_sales !== "") ? "pyp_sales" : "pyp_kitchen_sales", fmt: v => `$${parseNum(v).toLocaleString()}`,                    goodDir: "up" },
                      { lbl: "Bar Sales",       pw: s.pw_bar_sales,        pyp: s.pyp_bar_sales,        pwKey: "pw_bar_sales",        pypKey: "pyp_bar_sales",        fmt: v => `$${parseNum(v).toLocaleString()}`,                                           goodDir: "up" },
                      { lbl: "Labor %",         pw: s.pw_labor_pct,        pyp: s.pyp_labor_pct,        pwKey: "pw_labor_pct",        pypKey: "pyp_labor_pct",        fmt: v => `${parseNum(v)}%`,                                                             goodDir: "down" },
                      { lbl: "Beverage Cost %", pw: s.pw_bev_cost_pct,     pyp: s.pyp_bev_cost_pct,     pwKey: "pw_bev_cost_pct",     pypKey: "pyp_bev_cost_pct",     fmt: v => `${parseNum(v)}%`,                                                             goodDir: "down" },
                      { lbl: "Events",          pw: s.pw_events,           pyp: s.pyp_events,           pwKey: "pw_events",           pypKey: "pyp_events",           fmt: v => v,                                                                              goodDir: "up" },
                      { lbl: "Top Seller",      pw: s.pw_top_seller,       pyp: s.pyp_top_seller,       pwKey: "pw_top_seller",       pypKey: "pyp_top_seller",       fmt: v => v },
                      { lbl: "Transactions",    pw: s.pw_txn_count,        pyp: s.pyp_txn_count,        pwKey: "pw_txn_count",        pypKey: "pyp_txn_count",        fmt: v => v,                                                                              goodDir: "up" },
                      { lbl: "Avg Basket",      pw: s.pw_avg_basket,       pyp: s.pyp_avg_basket,       pwKey: "pw_avg_basket",       pypKey: "pyp_avg_basket",       fmt: v => { const n = parseNum(v); return isNaN(n) ? v : `$${n.toFixed(2)}`; },         goodDir: "up" },
                      { lbl: "Avg Items/Sale",  pw: s.pw_avg_items,        pyp: s.pyp_avg_items,        pwKey: "pw_avg_items",        pypKey: "pyp_avg_items",        fmt: v => v,                                                                              goodDir: "up" },
                      { lbl: "Top Category",    pw: s.pw_top_cat,          pyp: s.pyp_top_cat,          pwKey: "pw_top_cat",          pypKey: "pyp_top_cat",          fmt: v => v },
                      { lbl: "Food Cost %",     pw: s.pw_food_cost_pct,    pyp: s.pyp_food_cost_pct,    pwKey: "pw_food_cost_pct",    pypKey: "pyp_food_cost_pct",    fmt: v => `${parseNum(v)}%`,                                                             goodDir: "down" },
                      { lbl: "Delivery Orders", pw: s.pw_orders,           pyp: s.pyp_orders,           pwKey: "pw_orders",           pypKey: "pyp_orders",           fmt: v => v,                                                                              goodDir: "up" },
                      { lbl: "Delivery Sales",  pw: s.pw_total_sales,      pyp: s.pyp_total_sales,      pwKey: "pw_total_sales",      pypKey: "pyp_total_sales",      fmt: v => { const n = parseNum(v); return isNaN(n) ? v : `$${n.toLocaleString()}`; },   goodDir: "up" },
                      { lbl: "Avg Order",       pw: s.pw_avg_order,        pyp: s.pyp_avg_order,        pwKey: "pw_avg_order",        pypKey: "pyp_avg_order",        fmt: v => { const n = parseNum(v); return isNaN(n) ? v : `$${n.toFixed(2)}`; },         goodDir: "up" },
                      { lbl: "Fulfillment %",   pw: s.pw_fulfill,          pyp: s.pyp_fulfill,          pwKey: "pw_fulfill",          pypKey: "pyp_fulfill",          fmt: v => { const n = parseNum(v); return isNaN(n) ? v : `${n}%`; },                    goodDir: "up" },
                      { lbl: "Items/Order",     pw: s.pw_items_per_order,  pyp: s.pyp_items_per_order,  pwKey: "pw_items_per_order",  pypKey: "pyp_items_per_order",  fmt: v => v,                                                                              goodDir: "up" },
                      { lbl: "Top Item",        pw: s.pw_top_1,            pyp: s.pyp_top_1,            pwKey: "pw_top_1",            pypKey: "pyp_top_1",            fmt: v => v },
                      { lbl: "Email 1 Open %",  pw: s.pw_email1_open,      pyp: s.pyp_email1_open,      pwKey: "pw_email1_open",      pypKey: "pyp_email1_open",      fmt: v => { const n = parseNum(v); return isNaN(n) ? v : `${n}%`; },                    goodDir: "up" },
                      { lbl: "Email 1 CTR %",   pw: s.pw_email1_ctr,       pyp: s.pyp_email1_ctr,       pwKey: "pw_email1_ctr",       pypKey: "pyp_email1_ctr",       fmt: v => { const n = parseNum(v); return isNaN(n) ? v : `${n}%`; },                    goodDir: "up" },
                    ].filter(r => r.pw != null && r.pw !== "").map(r => {
                      let pctEl = null;
                      if (r.goodDir && r.pyp != null && r.pyp !== "") {
                        const pwN = parseNum(r.pw); const pypN = parseNum(r.pyp);
                        if (!isNaN(pwN) && !isNaN(pypN) && pypN !== 0) {
                          const pct = ((pwN - pypN) / pypN * 100).toFixed(1);
                          const delta = pwN - pypN;
                          const isGood = r.goodDir === "up" ? delta >= 0 : delta <= 0;
                          const pctColor = delta === 0 ? "var(--ink4)" : isGood ? "var(--green)" : "var(--warn)";
                          const pctLabel = delta === 0 ? "→ flat" : delta > 0 ? `+${pct}%` : `${pct}%`;
                          pctEl = <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, fontWeight: 600, color: pctColor, marginTop: 4 }}>{pctLabel} vs PY</div>;
                        }
                      }
                      return (
                      <div key={r.lbl} className="kpi">
                        <div className="kpi-lbl">{r.lbl}</div>
                        <div className="kpi-val"><EditField fid={r.pwKey} display={r.fmt(r.pw)} /></div>
                        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 1 }}>PW</div>
                        {r.pyp != null && r.pyp !== "" && <>
                          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "var(--ink3)", marginTop: 5 }}><EditField fid={r.pypKey} display={r.fmt(r.pyp)} /></div>
                          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)" }}>PY same wk</div>
                        </>}
                        {pctEl}
                      </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {(s.cohort_loyalists || s.cohort_active || s.cohort_warming || s.cohort_lapsed || s.cohort_f2s_rate) && (
                <div style={{ background: "var(--blue-light)", border: "1px solid #7aabe0", borderRadius: 4, padding: "14px 16px", marginBottom: 18 }}>
                  <div className="r-lbl" style={{ color: "var(--blue)", marginBottom: 10 }}>Monthly Customer Cohort</div>
                  <div className="cohort-grid">
                    {s.cohort_loyalists && <div className="kpi"><div className="kpi-lbl">Loyalists</div><div className="kpi-val">{s.cohort_loyalists}</div><div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 4, lineHeight: 1.4 }}>2+ orders in last 30 days</div></div>}
                    {s.cohort_active && <div className="kpi"><div className="kpi-lbl">Active</div><div className="kpi-val">{s.cohort_active}</div><div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 4, lineHeight: 1.4 }}>2+ orders in last 90 days, most recent within 30 days, fewer than 2 in last 30</div></div>}
                    {s.cohort_warming && <div className="kpi"><div className="kpi-lbl">Warming</div><div className="kpi-val">{s.cohort_warming}</div><div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 4, lineHeight: 1.4 }}>2+ orders in last 90 days, most recent 31–60 days ago</div></div>}
                    {s.cohort_lapsed && <div className="kpi"><div className="kpi-lbl">Lapsed</div><div className="kpi-val" style={{ color: "var(--warn)" }}>{s.cohort_lapsed}</div><div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 4, lineHeight: 1.4 }}>Last order 61–120 days ago</div></div>}
                    {s.cohort_f2s_rate && <div className="kpi"><div className="kpi-lbl">First-to-Second Rate</div><div className="kpi-val">{s.cohort_f2s_rate}%</div><div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 4, lineHeight: 1.4 }}>% of first-time buyers from 30–60 days ago who placed a 2nd order</div></div>}
                  </div>
                  {s.cohort_action && <div style={{ marginTop: 10 }}><div className="r-lbl">Retention Actions</div><div className="r-text">{s.cohort_action}</div></div>}
                  {s.cohort_reengagement && <div style={{ marginTop: 10, borderTop: "1px solid #c8dff5", paddingTop: 10 }}><div className="r-lbl" style={{ color: "var(--blue)" }}>Re-engagement Email</div><div className="r-text">{s.cohort_reengagement}</div></div>}
                  {s.list_growth != null && s.list_growth !== "" && <div style={{ marginTop: 10 }}><div className="r-lbl">Email List Growth (Month)</div><div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 14, fontWeight: 500, color: Number(s.list_growth) >= 0 ? "var(--green)" : "var(--warn)" }}>{Number(s.list_growth) > 0 ? `+${s.list_growth}` : s.list_growth} subscribers</div></div>}
                </div>
              )}
              {qs?.cohorts && qs.cohorts.some(q => s[q.id] != null && s[q.id] !== "") && (() => {
                const cohDefs = qs.cohorts;
                // summary counts
                const healthy = cohDefs.filter(q => ["up","neutral"].includes(q.goodDir)).reduce((a, q) => {
                  const cur = s[q.id] != null && s[q.id] !== "" ? Number(String(s[q.id]).replace(/[^0-9.-]/g,"")) : null;
                  return a + (cur !== null && !isNaN(cur) ? cur : 0);
                }, 0);
                const atRisk = cohDefs.filter(q => q.goodDir === "down").reduce((a, q) => {
                  const cur = s[q.id] != null && s[q.id] !== "" ? Number(String(s[q.id]).replace(/[^0-9.-]/g,"")) : null;
                  return a + (cur !== null && !isNaN(cur) ? cur : 0);
                }, 0);
                const total = healthy + atRisk;
                return (
                  <div style={{ background: "var(--blue-light)", border: "1px solid #7aabe0", borderRadius: 4, padding: "14px 16px", marginBottom: 18 }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
                      <div className="r-lbl" style={{ color: "var(--blue)", marginBottom: 0 }}>Weekly Customer Cohorts</div>
                      <div style={{ display: "flex", gap: 8, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10 }}>
                        <span style={{ background: "var(--green)", color: "#fff", borderRadius: 3, padding: "2px 7px" }}>Active {healthy}</span>
                        <span style={{ background: "var(--warn)", color: "#fff", borderRadius: 3, padding: "2px 7px" }}>Needs Attn {atRisk}</span>
                        <span style={{ background: "var(--ink4)", color: "#fff", borderRadius: 3, padding: "2px 7px" }}>Total {total}</span>
                      </div>
                    </div>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12 }}>
                      <thead>
                        <tr style={{ borderBottom: "2px solid #c8dff5" }}>
                          <th style={{ textAlign: "left", padding: "4px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", textTransform: "uppercase", letterSpacing: ".06em" }}>Cohort</th>
                          <th style={{ textAlign: "right", padding: "4px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", textTransform: "uppercase", letterSpacing: ".06em" }}>This Wk</th>
                          <th style={{ textAlign: "right", padding: "4px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", textTransform: "uppercase", letterSpacing: ".06em" }}>Last Wk</th>
                          <th style={{ textAlign: "right", padding: "4px 8px", fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", textTransform: "uppercase", letterSpacing: ".06em" }}>Δ</th>
                        </tr>
                      </thead>
                      <tbody>
                        {cohDefs.map(q => {
                          const cur  = s[q.id] != null && s[q.id] !== "" ? Number(String(s[q.id]).replace(/[^0-9.-]/g,"")) : null;
                          const prev = prevSub && prevSub[q.id] != null && prevSub[q.id] !== "" ? Number(String(prevSub[q.id]).replace(/[^0-9.-]/g,"")) : null;
                          const delta = (cur !== null && !isNaN(cur) && prev !== null && !isNaN(prev)) ? cur - prev : null;
                          const gd = q.goodDir || "neutral";
                          let dColor = "var(--ink4)";
                          if (delta !== null && delta !== 0) {
                            if (gd === "up")   dColor = delta > 0 ? "var(--green)" : "var(--warn)";
                            if (gd === "down") dColor = delta < 0 ? "var(--green)" : "var(--warn)";
                            if (gd === "neutral") dColor = "var(--ink3)";
                          }
                          if (cur === null || isNaN(cur)) return null;
                          return (
                            <tr key={q.id} style={{ borderBottom: "1px solid #e0edf8" }}>
                              <td style={{ padding: "6px 8px" }}>
                                <div style={{ color: "var(--ink2)", fontWeight: 500 }}>{q.label}</div>
                                {q.definition && <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 2, lineHeight: 1.4 }}>{q.definition.split(".")[0]}.</div>}
                              </td>
                              <td style={{ padding: "6px 8px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, color: "var(--ink)" }}><EditField fid={q.id} display={cur} /></td>
                              <td style={{ padding: "6px 8px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", color: "var(--ink4)" }}>{prev !== null && !isNaN(prev) ? prev : "—"}</td>
                              <td style={{ padding: "6px 8px", textAlign: "right", fontFamily: "'IBM Plex Mono', monospace", fontWeight: 700, color: dColor }}>
                                {delta !== null ? (delta === 0 ? "—" : delta > 0 ? `+${delta}` : String(delta)) : "—"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                    {!prevSubFetched && <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 8 }}>Loading prior week data…</div>}
                    {prevSubFetched && !prevSub && <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 8 }}>No prior week brief — deltas unavailable.</div>}
                  </div>
                );
              })()}
              {allQs.filter(q => s[q.id] && !["cohort_loyalists","cohort_active","cohort_warming","cohort_lapsed","cohort_f2s_rate","cohort_action","cohort_reengagement","list_growth"].includes(q.id)).map(q => (
                <div key={q.id} className="r-block">
                  <div className="r-q">{q.label}</div>
                  {q.type === "select" ? <div className="r-text" style={{ fontWeight: 600 }}>{s[q.id]}</div> : <div className="r-text">{s[q.id]}</div>}
                </div>
              ))}
              {s.obstacle_followup === "Yes, needs CEO input" && s.obstacle && <div className="flag"><div className="flag-lbl">Flagged for CEO Follow-Up</div><div className="flag-text">{s.obstacle}</div></div>}
              {s.escalation && s.escalation.toLowerCase() !== "none" && <div className="flag flag-warn"><div className="flag-lbl">Ownership Decision Required</div><div className="flag-text">{s.escalation}</div></div>}
              {showNoteEditor && (
                <div className="ceo-note-editor">
                  <div className="ceo-note-editor-label">Note to {m.label.split(" ")[0]}</div>
                  <textarea className="ceo-note-input" placeholder={`Leave a note for ${m.label.split(" ")[0]}...`} value={ceoNotes[id] || ""} onChange={e => setCeoNotes(p => ({ ...p, [id]: e.target.value }))} />
                  <div style={{ display: "flex", alignItems: "center" }}>
                    <button className="ceo-note-save" onClick={() => handleSaveCEONote(id)}>Save Note</button>
                    {noteSaved[id] && <span className="ceo-note-saved">✓ Saved</span>}
                  </div>
                </div>
              )}
            </div>
          )}
          {GM_LOCATION[id] && <HospWeekPanel location={GM_LOCATION[id]} range={hospRange(mondayForWeekKey(selectedWeek))} showResponse response={s?.hosp_response} />}
        </div>
      )}
    </div>
  );
}

// ── PENDING THREAD NOTES QUEUE ────────────────────────────────────────────────
function PendingThreadNotesQueue() {
  const [items, setItems] = useState([]);
  const [threadMap, setThreadMap] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([getPendingThreadNotes(), getStrategicThreads()]).then(([notes, threads]) => {
      const map = {};
      threads.forEach(t => { map[t.id] = t; });
      setThreadMap(map);
      setItems(notes);
      setLoading(false);
    });
  }, []);

  const handleApprove = async (item) => {
    setItems(prev => prev.filter(i => i.id !== item.id));
    await approvePendingThreadNote(item.id);
  };

  const handleDecline = async (item) => {
    setItems(prev => prev.filter(i => i.id !== item.id));
    await declinePendingThreadNote(item.id);
  };

  if (loading || items.length === 0) return null;

  const typeLabel = (t) => t === "question" ? "❓ Question" : t === "decision" ? "✅ Decision" : t === "advisor" ? "🧵 Advisor Note" : "📋 Note";
  const typeBg   = (t) => t === "question" ? "#dbeafe" : t === "decision" ? "#dcfce7" : t === "advisor" ? "#f5f0ff" : "#f3f4f6";
  const typeClr  = (t) => t === "question" ? "#1e40af" : t === "decision" ? "#15803d" : t === "advisor" ? "#6b4fbb" : "#374151";

  return (
    <div style={{ border: "2px solid #6b4fbb", borderRadius: 8, padding: "16px 18px", marginBottom: 24, background: "#faf5ff" }}>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".12em", color: "#6b4fbb", marginBottom: 12 }}>
        Pending Thread Notes — {items.length} pending approval
      </div>
      {items.map(item => {
        const thread = threadMap[item.thread_id];
        return (
          <div key={item.id} style={{ padding: "10px 0", borderBottom: "1px solid #e9d5ff" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em", padding: "2px 7px", borderRadius: 3, background: typeBg(item.note_type), color: typeClr(item.note_type) }}>{typeLabel(item.note_type)}</span>
              {thread && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "#6b4fbb", fontStyle: "italic" }}>Thread: {thread.title}</span>}
            </div>
            <div style={{ fontSize: 13, color: "#1c1c1c", lineHeight: 1.5, marginBottom: 8 }}>{item.note_text}</div>
            <div style={{ display: "flex", gap: 8 }}>
              <button onClick={() => handleApprove(item)} style={{ fontSize: 11, padding: "3px 10px", background: "#6b4fbb", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>Approve</button>
              <button onClick={() => handleDecline(item)} style={{ fontSize: 11, padding: "3px 10px", background: "#fff", color: "#6b4fbb", border: "1px solid #6b4fbb", borderRadius: 4, cursor: "pointer" }}>Decline</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── GRANOLA APPROVAL QUEUE ────────────────────────────────────────────────────
function GranolaQueue({ onApprove }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  // per-item overrides: { [itemId]: { managerId, dueDate } }
  const [overrides, setOverrides] = useState({});

  useEffect(() => {
    getGranolaQueue().then(data => {
      setItems(data);
      // seed overrides with existing values
      const seed = {};
      data.forEach(item => { seed[item.id] = { managerId: item.manager_id, dueDate: item.due_date || "", itemText: item.item_text || "", coAssignId: "" }; });
      setOverrides(seed);
      setLoading(false);
    });
  }, []);

  const setOverride = (itemId, field, value) => {
    setOverrides(prev => ({ ...prev, [itemId]: { ...prev[itemId], [field]: value } }));
  };

  const handleApprove = async (item) => {
    const { managerId, dueDate, itemText, coAssignId } = overrides[item.id] || { managerId: item.manager_id, dueDate: item.due_date, itemText: item.item_text, coAssignId: "" };
    setItems(prev => prev.filter(i => i.id !== item.id));
    const finalText = (itemText && itemText.trim()) ? itemText.trim() : item.item_text;
    const groupId = coAssignId ? crypto.randomUUID() : null;
    if (finalText !== item.item_text) { await updateOpenItem(item.id, finalText); }
    if (groupId) { await supabase.from("open_items").update({ task_group_id: groupId }).eq("id", item.id); }
    await approveGranolaItem(item.id, managerId, dueDate);
    if (coAssignId) { await addOpenItem(coAssignId, finalText, dueDate || item.due_date, "ceo", groupId); }
    onApprove?.();
  };

  const handleAllow = async (item) => {
    const { managerId, dueDate, itemText, coAssignId } = overrides[item.id] || { managerId: item.manager_id, dueDate: item.due_date, itemText: item.item_text, coAssignId: "" };
    setItems(prev => prev.filter(i => i.id !== item.id));
    await approveGranolaItemVisible(item.id);
    const finalText = (itemText && itemText.trim()) ? itemText.trim() : item.item_text;
    const groupId = coAssignId ? crypto.randomUUID() : null;
    const updates = {};
    if (managerId !== item.manager_id) updates.manager_id = managerId;
    if (dueDate !== (item.due_date || "")) updates.due_date = dueDate || null;
    if (finalText !== item.item_text) updates.item_text = finalText;
    if (groupId) updates.task_group_id = groupId;
    if (Object.keys(updates).length > 0) { await supabase.from("open_items").update(updates).eq("id", item.id); }
    if (coAssignId) { await addOpenItem(coAssignId, finalText, dueDate || item.due_date, "ceo", groupId); }
    onApprove?.();
  };

  const handleDecline = async (item) => {
    setItems(prev => prev.filter(i => i.id !== item.id));
    await deleteOpenItem(item.id);
  };

  if (loading || items.length === 0) return null;

  const inputStyle = { fontSize: 11, padding: "2px 6px", border: "1px solid #b45309", borderRadius: 4, background: "#fff", color: "#1c1c1c", fontFamily: "'IBM Plex Mono', monospace" };

  return (
    <div style={{ border: "2px solid #b45309", borderRadius: 8, padding: "16px 18px", marginBottom: 24, background: "#fffbeb" }}>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".12em", color: "#92400e", marginBottom: 12 }}>
        Pending Your Review — {items.length} pending approval
      </div>
      {items.map(item => {
        const ov = overrides[item.id] || { managerId: item.manager_id, dueDate: item.due_date || "", itemText: item.item_text || "", coAssignId: "" };
        const mgrLabel = ov.managerId === "ceo" ? "Sven" : (MANAGERS[ov.managerId]?.label?.split(" ")[0] || OWNERSHIP_USERS[ov.managerId]?.label?.split(" ")[0] || ov.managerId);
        const sourceLabel = item.added_by === "telegram" ? "Telegram" : item.added_by === "ownership_proposal" ? "Partner Proposal" : "Granola";
        const sourceBg = item.added_by === "telegram" ? "#dbeafe" : item.added_by === "ownership_proposal" ? "#d1fae5" : "#fde68a";
        const sourceColor = item.added_by === "telegram" ? "#1e40af" : item.added_by === "ownership_proposal" ? "#065f46" : "#92400e";
        return (
          <div key={item.id} style={{ padding: "10px 0", borderBottom: "1px solid #fde68a" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 6 }}>
              <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".08em", padding: "2px 7px", borderRadius: 3, background: sourceBg, color: sourceColor }}>{sourceLabel}</span>
              {item.created_at && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "#b45309", marginLeft: "auto" }}>Created {new Date(item.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
            </div>
            <textarea
              value={ov.itemText}
              onChange={e => setOverride(item.id, "itemText", e.target.value)}
              rows={2}
              style={{ fontSize: 13, color: "#1c1c1c", lineHeight: 1.5, marginBottom: 8, width: "100%", padding: "5px 8px", border: "1px solid #fde68a", borderRadius: 4, fontFamily: "'Source Sans 3', sans-serif", background: "#fff", resize: "vertical", outline: "none", boxSizing: "border-box" }}
            />
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "#92400e", textTransform: "uppercase", letterSpacing: ".08em" }}>Assign to:</span>
              <select value={ov.managerId} onChange={e => setOverride(item.id, "managerId", e.target.value)} style={inputStyle}>
                <option value="ceo">Sven (CEO)</option>
                {Object.entries(MANAGERS).map(([id, m]) => (
                  <option key={id} value={id}>{m.label.split(" ")[0]}</option>
                ))}
                <optgroup label="Ownership">
                  {Object.entries(OWNERSHIP_USERS).map(([id, u]) => (
                    <option key={id} value={id}>{u.label.split(" ")[0]}</option>
                  ))}
                </optgroup>
              </select>
              <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "#92400e", textTransform: "uppercase", letterSpacing: ".08em" }}>Due:</span>
              <input type="date" value={ov.dueDate} onChange={e => setOverride(item.id, "dueDate", e.target.value)} style={{ ...inputStyle, padding: "2px 4px" }} />
              <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "#92400e", textTransform: "uppercase", letterSpacing: ".08em" }}>Also assign to:</span>
              <select value={ov.coAssignId} onChange={e => setOverride(item.id, "coAssignId", e.target.value)} style={inputStyle}>
                <option value="">— none —</option>
                <option value="ceo">Sven (CEO)</option>
                {Object.entries(MANAGERS).map(([id, m]) => (
                  <option key={id} value={id}>{m.label.split(" ")[0]}</option>
                ))}
                <optgroup label="Ownership">
                  {Object.entries(OWNERSHIP_USERS).map(([id, u]) => (
                    <option key={id} value={id}>{u.label.split(" ")[0]}</option>
                  ))}
                </optgroup>
              </select>
              <button onClick={() => handleApprove(item)} style={{ fontSize: 11, padding: "3px 10px", background: "#1c1c1c", color: "#fff", border: "none", borderRadius: 4, cursor: "pointer" }}>Approve</button>
              <button onClick={() => handleAllow(item)} style={{ fontSize: 11, padding: "3px 10px", background: "#fff", color: "#1c1c1c", border: "1px solid #b45309", borderRadius: 4, cursor: "pointer" }}>Allow</button>
              <button onClick={() => handleDecline(item)} style={{ fontSize: 11, padding: "3px 10px", background: "#fff", color: "#b45309", border: "1px solid #b45309", borderRadius: 4, cursor: "pointer" }}>Decline</button>
            </div>
          </div>
        );
      })}
    </div>
  );
}

// ── CEO PERSONAL TASKS ────────────────────────────────────────────────────────
function CEOTaskList({ onConvertToThread, refreshKey }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newText, setNewText] = useState("");
  const [newDue, setNewDue] = useState("");
  const [adding, setAdding] = useState(false);
  const [addErr, setAddErr] = useState("");
  const [expanded, setExpanded] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editDue, setEditDue] = useState("");
  const [newCoAssign, setNewCoAssign] = useState("");
  const today = new Date().toISOString().split("T")[0];

  useEffect(() => { (async () => { setLoading(true); setItems(await getOpenItems("ceo")); setLoading(false); })(); }, [refreshKey]);
  const handleCheckClick = (item) => setConfirm({ item, action: item.completed ? "uncomplete" : "complete" });
  const handleConfirm = async () => {
    const { item, action } = confirm; setConfirm(null);
    if (action === "complete") { await completeOpenItem(item.id); setItems(prev => prev.map(i => i.id === item.id ? { ...i, completed: true, completed_at: new Date().toISOString() } : i)); }
    else { await uncompleteOpenItem(item.id); setItems(prev => prev.map(i => i.id === item.id ? { ...i, completed: false, completed_at: null } : i)); }
  };
  const handleCEOEditSave = async (itemId) => {
    if (!editText.trim()) return;
    await updateOpenItem(itemId, editText.trim(), editDue || undefined);
    setItems(prev => prev.map(i => i.id === itemId ? { ...i, item_text: editText.trim(), ...(editDue ? { due_date: editDue } : {}) } : i));
    setEditingId(null); setEditText(""); setEditDue("");
  };
  const handleAdd = async () => {
    if (!newText.trim()) { setAddErr("Enter a task."); return; }
    if (!newDue) { setAddErr("Set a due date."); return; }
    setAdding(true); setAddErr("");
    const groupId = newCoAssign ? crypto.randomUUID() : null;
    const item = await addOpenItem("ceo", newText.trim(), newDue, "ceo", groupId);
    if (item) {
      setItems(prev => [...prev, item]);
      if (newCoAssign) { await addOpenItem(newCoAssign, newText.trim(), newDue, "ceo", groupId); }
      setNewText(""); setNewDue(""); setNewCoAssign("");
    }
    setAdding(false);
  };
  const handleDelete = async (itemId) => { await deleteOpenItem(itemId); setItems(prev => prev.filter(i => i.id !== itemId)); };

  const active = sortItems(items.filter(i => !i.completed));
  const completed30 = items.filter(i => i.completed && i.completed_at && new Date(i.completed_at) >= THIRTY_DAYS_AGO).sort((a, b) => new Date(b.completed_at) - new Date(a.completed_at));

  if (loading) return null;
  return (
    <div className="ceo-oi-card" style={{ marginBottom: 24 }}>
      {confirm && <ConfirmModal title={confirm.action === "complete" ? "Mark as complete?" : "Mark as incomplete?"} body={`"${confirm.item.item_text}"`} confirmLabel={confirm.action === "complete" ? "Mark Complete" : "Mark Incomplete"} confirmStyle={confirm.action === "complete" ? { background: "var(--accent)" } : { background: "var(--blue)" }} onConfirm={handleConfirm} onCancel={() => setConfirm(null)} />}
      <div className="ceo-oi-head" style={{ background: "#111111", cursor: "pointer" }} onClick={() => setExpanded(o => !o)}>
        <div><div className="ceo-oi-name">My Tasks</div><div className="ceo-oi-role">CEO — Personal Action Items</div></div>
        <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
          <span className="badge" style={{ background: "rgba(255,255,255,.2)", color: "#fff" }}>{active.length} open</span>
          <span style={{ color: "rgba(255,255,255,.7)", fontSize: 12 }}>{expanded ? "▲" : "▼"}</span>
        </div>
      </div>
      {expanded && <div className="ceo-oi-body">
        {active.length === 0 && <div style={{ color: "var(--ink4)", fontSize: 13, marginBottom: 12 }}>No open tasks.</div>}
        {active.map(item => {
          const d = daysUntil(item.due_date);
          const isOD = d !== null && d < 0;
          const isEditing = editingId === item.id;
          return (
            <div key={item.id} className={`ceo-oi-row${isOD ? " overdue-ceo" : ""}`}>
              <div className="oi-check" onClick={() => !isEditing && handleCheckClick(item)} style={{ cursor: "pointer" }} />
              <div style={{ flex: 1, minWidth: 0 }}>
                {isEditing ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
                    <input type="text" value={editText} onChange={e => setEditText(e.target.value)} autoFocus style={{ width: "100%", padding: "5px 8px", border: "1px solid var(--accent)", borderRadius: 3, fontFamily: "'Source Sans 3', sans-serif", fontSize: 13, color: "var(--ink)", outline: "none" }} />
                    <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                      <label style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)" }}>Due date</label>
                      <input type="date" value={editDue} onChange={e => setEditDue(e.target.value)} style={{ padding: "4px 7px", border: "1px solid var(--border)", borderRadius: 3, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "var(--ink)", background: "#fff", outline: "none" }} />
                      <button onClick={() => handleCEOEditSave(item.id)} style={{ padding: "4px 10px", background: "var(--accent)", color: "#fff", border: "none", borderRadius: 3, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, cursor: "pointer" }}>Save</button>
                      <button onClick={() => { setEditingId(null); setEditText(""); setEditDue(""); }} style={{ padding: "4px 8px", background: "var(--surface)", color: "var(--ink3)", border: "1px solid var(--border)", borderRadius: 3, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, cursor: "pointer" }}>Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <div className="ceo-oi-text" style={{ flex: 1 }}>{item.item_text}</div>
                    {item.task_group_id && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, background: "#e0f2fe", color: "#0369a1", borderRadius: 3, padding: "1px 6px", fontWeight: 600, textTransform: "uppercase", letterSpacing: ".05em", flexShrink: 0 }}>Shared</span>}
                    <button onClick={() => { setEditingId(item.id); setEditText(item.item_text); setEditDue(item.due_date || ""); }} style={{ background: "none", border: "none", cursor: "pointer", color: "var(--ink4)", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", padding: "2px 4px", borderRadius: 2 }} title="Edit">✎</button>
                  </div>
                )}
                <div className="oi-meta" style={{ marginTop: 3 }}><DaysChip item={item} />{item.created_at && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginLeft: 8 }}>Created {new Date(item.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}</div>
              </div>
              <button className="ceo-oi-del" onClick={() => handleDelete(item.id)} title="Remove">✕</button>
              {onConvertToThread && <button className="st-to-thread-btn" onClick={async () => { const t = await onConvertToThread(item); if (t) setItems(prev => prev.filter(i => i.id !== item.id)); }} title="Convert to strategic thread">→ Thread</button>}
            </div>
          );
        })}
        {addErr && <div style={{ color: "var(--warn)", fontSize: 11, marginBottom: 6 }}>{addErr}</div>}
        <div className="oi-add-row" style={{ marginTop: 10 }}>
          <input type="text" placeholder="Enter a task" value={newText} onChange={e => { setNewText(e.target.value); setAddErr(""); }} onKeyDown={e => e.key === "Enter" && handleAdd()} style={{ flex: 1, minWidth: 140, padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 4, fontFamily: "'Source Sans 3', sans-serif", fontSize: 13, color: "var(--ink)", background: "#fff", outline: "none" }} />
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <label style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)" }}>Due Date</label>
            <input type="date" value={newDue} min={today} onChange={e => { setNewDue(e.target.value); setAddErr(""); }} style={{ padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 4, fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "var(--ink)", background: "#fff", outline: "none" }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
            <label style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)" }}>Co-assign to</label>
            <select value={newCoAssign} onChange={e => setNewCoAssign(e.target.value)} style={{ padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 4, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "var(--ink)", background: "#fff", outline: "none" }}>
              <option value="">— none —</option>
              {Object.entries(MANAGERS).map(([id, m]) => <option key={id} value={id}>{m.label.split(" ")[0]}</option>)}
              <optgroup label="Ownership">
                {Object.entries(OWNERSHIP_USERS).map(([id, u]) => <option key={id} value={id}>{u.label.split(" ")[0]}</option>)}
              </optgroup>
            </select>
          </div>
          <button className="oi-add-btn" onClick={handleAdd} disabled={adding}>{adding ? "Adding..." : "Add"}</button>
        </div>
        {completed30.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <button className="oi-history-toggle" onClick={() => setHistoryOpen(o => !o)}><span>{historyOpen ? "▲" : "▼"}</span>{historyOpen ? "Hide" : "Show"} completed ({completed30.length} in 30 days)</button>
            {historyOpen && completed30.map(item => (
              <div key={item.id} className="oi-history-item" style={{ cursor: "pointer" }} onClick={() => handleCheckClick(item)}>
                <div className="oi-history-text">{item.item_text}</div>
                <span className="oi-chip chip-blue" style={{ marginRight: 6, flexShrink: 0 }}>Reopen</span>
                <div className="oi-history-date">{new Date(item.completed_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</div>
              </div>
            ))}
          </div>
        )}
      </div>}
    </div>
  );
}
// ── PENDING THREAD CARD ───────────────────────────────────────────────────────
function PendingThreadCard({ thread, onAccept, onDelete }) {
  const [draft, setDraft] = useState({
    title: thread.title,
    description: thread.description || "",
    open_questions: thread.open_questions || "",
    horizon: thread.horizon || "long_term",
  });
  const [saving, setSaving] = useState(false);
  const pendingInputStyle = { border: "1px solid #fbbf24" };
  const handleAccept = async () => {
    if (!draft.title.trim()) return;
    setSaving(true);
    await onAccept(thread.id, draft);
    setSaving(false);
  };
  return (
    <div className="st-pending-card">
      <div className="st-pending-head">
        <span className="st-pending-badge">Pending Approval</span>
        {thread.source && thread.source !== "manual" && (
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "#92400e" }}>via {thread.source}</span>
        )}
      </div>
      <div className="st-pending-body">
        <input className="st-input" style={pendingInputStyle} placeholder="Thread title" value={draft.title} onChange={e => setDraft(p => ({ ...p, title: e.target.value }))} />
        <textarea className="st-textarea" style={pendingInputStyle} placeholder="Description / context (optional)" value={draft.description} onChange={e => setDraft(p => ({ ...p, description: e.target.value }))} />
        <textarea className="st-textarea" style={pendingInputStyle} placeholder="Open questions (optional)" value={draft.open_questions} onChange={e => setDraft(p => ({ ...p, open_questions: e.target.value }))} />
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
          <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "#92400e", textTransform: "uppercase", letterSpacing: ".08em" }}>Horizon</span>
          <select value={draft.horizon} onChange={e => setDraft(p => ({ ...p, horizon: e.target.value }))} style={{ padding: "6px 10px", border: "1px solid #fbbf24", borderRadius: 4, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "var(--ink)", background: "#fff", outline: "none" }}>
            <option value="long_term">Long-term (months to years)</option>
            <option value="near_term">Near-term (weeks to months)</option>
          </select>
        </div>
        <div className="st-actions" style={{ borderTopColor: "#fde68a" }}>
          <button className="st-btn st-btn-accept" onClick={handleAccept} disabled={saving || !draft.title.trim()}>{saving ? "Accepting..." : "Accept"}</button>
          <button className="st-btn st-btn-delete" onClick={() => onDelete(thread.id)}>Delete</button>
        </div>
      </div>
    </div>
  );
}

// ── STRATEGY THREAD CARD ──────────────────────────────────────────────────────
const THREAD_STATUS_OPTIONS = [
  { value: "active",    label: "Active",    color: "#16a34a" },
  { value: "paused",    label: "Paused",    color: "#d97706" },
  { value: "complete",  label: "Complete",  color: "#2563eb" },
  { value: "cancelled", label: "Cancelled", color: "#6b7280" },
];

function StrategyThreadCard({ thread, onStatusChange, onConvert, onThreadUpdated }) {
  // ── Thread-level state ─────────────────────────────────────────────────────────
  const [moving, setMoving]             = useState(false);
  const [snoozeOpen, setSnoozeOpen]     = useState(false);
  const [snoozeUntil, setSnoozeUntil]   = useState(thread.snoozed_until || null);
  const todayStr = new Date().toISOString().split("T")[0];
  const isSnoozed = snoozeUntil && snoozeUntil >= todayStr;

  const handleSnooze = async (days) => {
    const result = await snoozeThread(thread.id, days);
    if (result) { setSnoozeUntil(result); if (onThreadUpdated) onThreadUpdated(thread.id, { snoozed_until: result }); }
    setSnoozeOpen(false);
  };
  const handleClearSnooze = async () => {
    await clearThreadSnooze(thread.id);
    setSnoozeUntil(null);
    if (onThreadUpdated) onThreadUpdated(thread.id, { snoozed_until: null });
  };

  const [advisorOpen, setAdvisorOpen]       = useState(false);
  const [advisorNotes, setAdvisorNotes]     = useState([]);
  const [advisorLoaded, setAdvisorLoaded]   = useState(false);
  const [advisorLoading, setAdvisorLoading] = useState(false);
  const [editField, setEditField]           = useState(null); // 'title' | 'description'
  const [editVal, setEditVal]           = useState("");
  const [saving, setSaving]             = useState(false);

  // ── Knowledge log load state ───────────────────────────────────────────────────
  const [notesOpen, setNotesOpen]       = useState(false);
  const [notes, setNotes]               = useState([]);
  const [notesLoaded, setNotesLoaded]   = useState(false);
  const [notesLoading, setNotesLoading] = useState(false);

  // ── Add new top-level topic ────────────────────────────────────────────────────
  const [addingType, setAddingType]     = useState(null); // 'question'|'decision'|'note'|null
  const [addText, setAddText]           = useState("");
  const [addSaving, setAddSaving]       = useState(false);

  // ── Edit any entry (topic or reply) ───────────────────────────────────────────
  const [editId, setEditId]             = useState(null);
  const [editText, setEditText]         = useState("");

  // ── Answer a question inline ───────────────────────────────────────────────────
  const [answerNoteId, setAnswerNoteId] = useState(null);
  const [answerText, setAnswerText]     = useState("");
  const [answerSaving, setAnswerSaving] = useState(false);

  // ── Reply to a topic ──────────────────────────────────────────────────────────
  const [replyToId, setReplyToId]       = useState(null);
  const [replyText, setReplyText]       = useState("");
  const [replySaving, setReplySaving]   = useState(false);

  const current = THREAD_STATUS_OPTIONS.find(o => o.value === thread.status);
  const others  = THREAD_STATUS_OPTIONS.filter(o => o.value !== thread.status);

  const fmtDate = iso => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const fmtFull = iso => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });

  // Separate flat list into topics (no parent) and a map of replies by parent id
  const topics = notes.filter(n => !n.parent_id);
  const repliesByTopic = notes.reduce((acc, n) => {
    if (n.parent_id) { (acc[n.parent_id] = acc[n.parent_id] || []).push(n); }
    return acc;
  }, {});

  const handleMove = async (newStatus) => {
    setMoving(true);
    await onStatusChange(thread.id, newStatus);
    setMoving(false);
  };

  // ── Load notes ────────────────────────────────────────────────────────────────
  const loadNotes = async () => {
    if (notesLoaded) return;
    setNotesLoading(true);
    const data = await getThreadNotes(thread.id);
    setNotes(data);
    setNotesLoaded(true);
    setNotesLoading(false);
  };

  // ── Load / toggle advisor notes ───────────────────────────────────────────────
  const handleToggleAdvisor = async () => {
    const opening = !advisorOpen;
    setAdvisorOpen(opening);
    if (opening && !advisorLoaded) {
      setAdvisorLoading(true);
      const data = await getAdvisorNotes(thread.id);
      setAdvisorNotes(data);
      setAdvisorLoaded(true);
      setAdvisorLoading(false);
    }
  };
  const handleDeleteAdvisorNote = async (id) => {
    const { error } = await deleteThreadNote(id);
    if (!error) {
      setAdvisorNotes(prev => prev.filter(n => n.id !== id));
    }
  };
  const handleToggleNotes = async () => {
    const opening = !notesOpen;
    setNotesOpen(opening);
    if (opening && !notesLoaded) await loadNotes();
  };

  // ── Inline thread field edit (title, description) ─────────────────────────────
  const startEdit = (field, val) => { setEditField(field); setEditVal(val || ""); };
  const cancelEdit = () => { setEditField(null); setEditVal(""); };
  const saveEdit = async () => {
    if (!editVal.trim() && editField === "title") return;
    setSaving(true);
    const patch = { [editField]: editVal.trim() || null };
    await updateStrategicThread(thread.id, patch);
    if (onThreadUpdated) onThreadUpdated(thread.id, patch);
    setSaving(false);
    setEditField(null);
    setEditVal("");
  };

  // ── Add top-level topic ───────────────────────────────────────────────────────
  const handleAddEntry = async () => {
    if (!addText.trim()) return;
    setAddSaving(true);
    const result = await addThreadNote(thread.id, addText.trim(), addingType, null);
    if (result) setNotes(prev => [...prev, result]);
    setAddText(""); setAddingType(null); setAddSaving(false);
  };

  // ── Edit any entry ────────────────────────────────────────────────────────────
  const startEditEntry = (note) => {
    setEditId(note.id); setEditText(note.note_text);
    setAnswerNoteId(null); setReplyToId(null);
  };
  const saveEditEntry = async () => {
    if (!editText.trim()) return;
    await updateThreadNote(editId, { note_text: editText.trim() });
    setNotes(prev => prev.map(n => n.id === editId ? { ...n, note_text: editText.trim(), updated_at: new Date().toISOString() } : n));
    setEditId(null); setEditText("");
  };

  // ── Delete (CASCADE removes replies automatically via DB) ──────────────────────
  const handleDelete = async (id) => {
    const { error } = await deleteThreadNote(id);
    if (!error) {
      // Remove the entry and any local replies (DB handles cascade, this keeps UI in sync)
      setNotes(prev => prev.filter(n => n.id !== id && n.parent_id !== id));
    } else {
      alert("Could not delete. Check browser console for details.");
    }
  };

  // ── Answer a question ─────────────────────────────────────────────────────────
  const startAnswer = (noteId) => { setAnswerNoteId(noteId); setAnswerText(""); setReplyToId(null); setEditId(null); };
  const saveAnswer = async () => {
    if (!answerText.trim()) return;
    setAnswerSaving(true);
    await resolveThreadNote(answerNoteId, answerText.trim());
    setNotes(prev => prev.map(n => n.id === answerNoteId
      ? { ...n, resolved: true, resolved_at: new Date().toISOString(), resolved_answer: answerText.trim() }
      : n
    ));
    setAnswerNoteId(null); setAnswerText(""); setAnswerSaving(false);
  };

  // ── Reply to a topic ──────────────────────────────────────────────────────────
  const startReply = (topicId) => { setReplyToId(topicId); setReplyText(""); setEditId(null); setAnswerNoteId(null); };
  const saveReply = async () => {
    if (!replyText.trim()) return;
    setReplySaving(true);
    const result = await addThreadNote(thread.id, replyText.trim(), "note", replyToId);
    if (result) setNotes(prev => [...prev, result]);
    setReplyText(""); setReplyToId(null); setReplySaving(false);
  };

  const TYPE_ICON  = { question: "❓", decision: "✅", note: "📋" };
  const TYPE_COLOR = { question: "#7c3aed", decision: "#15803d", note: "#374151" };

  return (
    <div className="st-card">
      {/* ── Head ── */}
      <div className="st-head">
        {/* Left: title + move buttons + updated */}
        <div style={{ flex: 1, minWidth: 0 }}>
          {editField === "title" ? (
            <div>
              <input className="st-inline-input" value={editVal} autoFocus
                onChange={e => setEditVal(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter") saveEdit(); if (e.key === "Escape") cancelEdit(); }} />
              <div className="st-inline-actions">
                <button className="st-inline-save" onClick={saveEdit} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
                <button className="st-inline-cancel" onClick={cancelEdit}>Cancel</button>
              </div>
            </div>
          ) : (
            <div className="st-inline-edit-wrap">
              <div className="st-title">{thread.title}</div>
              <button className="st-edit-icon" title="Edit title" onClick={() => startEdit("title", thread.title)}>✎</button>
            </div>
          )}
          {/* Status move buttons — inline under title */}
          <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 8, marginBottom: 4 }}>
            {others.map(opt => (
              <button key={opt.value} className="st-btn" disabled={moving}
                style={{ background: opt.color, color: "#fff", border: "none", fontSize: 9, padding: "3px 10px", opacity: moving ? 0.6 : 1 }}
                onClick={() => handleMove(opt.value)}>
                → {opt.label}
              </button>
            ))}
            <button className="st-btn st-btn-convert" style={{ fontSize: 9, padding: "3px 10px" }}
              onClick={() => onConvert(thread.id, thread.title)}>→ Task</button>
            {/* Snooze button */}
            <div style={{ position: "relative", display: "inline-block" }}>
              {isSnoozed ? (
                <button className="st-btn" style={{ fontSize: 9, padding: "3px 10px", background: "#f3f4f6", color: "#6b7280", border: "1px solid #d1d5db" }} onClick={handleClearSnooze} title="Clear snooze — thread will reappear in briefs">
                  💤 Snoozed · Clear
                </button>
              ) : (
                <button className="st-btn" style={{ fontSize: 9, padding: "3px 10px", background: "#f9fafb", color: "#6b7280", border: "1px solid #d1d5db" }} onClick={() => setSnoozeOpen(o => !o)}>
                  💤 Snooze
                </button>
              )}
              {snoozeOpen && (
                <div style={{ position: "absolute", top: "100%", left: 0, zIndex: 50, background: "#fff", border: "1px solid #d1d5db", borderRadius: 4, padding: 4, boxShadow: "0 4px 12px rgba(0,0,0,.1)", minWidth: 120, marginTop: 2 }}>
                  {[7, 14, 30].map(d => (
                    <button key={d} onClick={() => handleSnooze(d)} style={{ display: "block", width: "100%", textAlign: "left", padding: "5px 10px", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", background: "none", border: "none", cursor: "pointer", color: "#374151" }}
                      onMouseOver={e => e.target.style.background = "#f3f4f6"} onMouseOut={e => e.target.style.background = "none"}>
                      {d} days
                    </button>
                  ))}
                  <button onClick={() => setSnoozeOpen(false)} style={{ display: "block", width: "100%", textAlign: "left", padding: "4px 10px", fontSize: 10, fontFamily: "'IBM Plex Mono', monospace", background: "none", border: "none", borderTop: "1px solid #e5e7eb", cursor: "pointer", color: "#9ca3af", marginTop: 2 }}>Cancel</button>
                </div>
              )}
            </div>
          </div>
          <div className="st-updated">Updated {fmtDate(thread.updated_at)}{thread.source && thread.source !== "manual" ? ` · via ${thread.source}` : ""}</div>
        </div>
        {/* Right: badges only */}
        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6, flexShrink: 0 }}>
          <div className="st-badges">
            <span className={`st-badge ${thread.status === "active" ? "st-badge-active" : thread.status === "paused" ? "st-badge-paused" : ""}`}
              style={thread.status === "complete" ? { background: "#dbeafe", color: "#1d4ed8" } : thread.status === "cancelled" ? { background: "#f3f4f6", color: "#6b7280" } : {}}>
              {current?.label || thread.status}
            </span>
            <span className={`st-badge ${thread.horizon === "near_term" ? "st-badge-near" : "st-badge-long"}`}>{thread.horizon === "near_term" ? "Near-term" : "Long-term"}</span>
            {isSnoozed && (
              <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, padding: "2px 7px", borderRadius: 3, background: "#f3f4f6", color: "#6b7280", letterSpacing: ".05em" }}>
                💤 Until {new Date(snoozeUntil + "T00:00:00").toLocaleDateString("en-US", { month: "short", day: "numeric" })}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* ── Body ── */}
      <div className="st-body">
        {/* Context */}
        <div className="st-section">
          <div className="st-section-lbl">Context</div>
          {editField === "description" ? (
            <div>
              <textarea className="st-inline-textarea" value={editVal} autoFocus rows={4} onChange={e => setEditVal(e.target.value)} />
              <div className="st-inline-actions">
                <button className="st-inline-save" onClick={saveEdit} disabled={saving}>{saving ? "Saving…" : "Save"}</button>
                <button className="st-inline-cancel" onClick={cancelEdit}>Cancel</button>
              </div>
            </div>
          ) : (
            <div className="st-inline-edit-wrap">
              <div className="st-section-text" style={{ flex: 1 }}>
                {thread.description || <span style={{ color: "#b0a3d4", fontStyle: "italic" }}>No context set.</span>}
              </div>
              <button className="st-edit-icon" title="Edit context" onClick={() => startEdit("description", thread.description)}>✎</button>
            </div>
          )}
        </div>

        {/* ── Advisor Notes — full history, newest first ── */}
        <div className="st-section">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", cursor: "pointer" }} onClick={handleToggleAdvisor}>
            <div className="st-section-lbl" style={{ marginBottom: 0 }}>
              Advisor Notes{advisorLoaded ? ` (${advisorNotes.length})` : ""}
            </div>
            <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, color: "#8a7ab0" }}>{advisorOpen ? "▾ hide" : "▸ show"}</span>
          </div>
          {advisorOpen && (
            <div style={{ marginTop: 8 }}>
              {advisorLoading && <div style={{ fontSize: 12, color: "#b0a3d4" }}>Loading…</div>}
              {!advisorLoading && advisorNotes.length === 0 && (
                <div style={{ fontSize: 12, color: "#b0a3d4", fontStyle: "italic" }}>No advisor notes yet.</div>
              )}
              {!advisorLoading && advisorNotes.map(note => (
                <div key={note.id} style={{ position: "relative", background: "#f5f0ff", borderRadius: 4, padding: "10px 14px", marginBottom: 8 }}>
                  <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, color: "#8a7ab0", marginBottom: 5 }}>
                    {new Date(note.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" })}
                  </div>
                  <div style={{ fontSize: 13, color: "#2d1a6e", lineHeight: 1.6, fontStyle: "italic", paddingRight: 20 }}>{note.note_text}</div>
                  <button onClick={() => handleDeleteAdvisorNote(note.id)}
                    style={{ position: "absolute", top: 8, right: 10, background: "none", border: "none", cursor: "pointer", color: "#c4b5f0", fontSize: 12, lineHeight: 1 }}
                    title="Delete this advisor note">✕</button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Knowledge Log ── */}
        <div className="tn-section">
          <div className="tn-header">
            <span className="tn-title" style={{ cursor: "pointer" }} onClick={handleToggleNotes}>
              {notesOpen ? "▾" : "▸"} Knowledge Log{notesLoaded ? ` (${topics.length})` : ""}
            </span>
          </div>

          {notesOpen && (
            <div style={{ marginTop: 10 }}>
              {notesLoading && <div style={{ fontSize: 12, color: "#b0a3d4", padding: "4px 0" }}>Loading…</div>}

              {/* ── Topics ── */}
              {!notesLoading && topics.map(topic => {
                const replies    = repliesByTopic[topic.id] || [];
                const isEditing  = editId === topic.id;
                const isAnswering= answerNoteId === topic.id;
                const isReplying = replyToId === topic.id;
                const typeLabel  = topic.note_type === "question"
                  ? (topic.resolved ? "Question — answered" : "Question — open")
                  : topic.note_type === "decision" ? "Decision" : "Note";
                return (
                  <div key={topic.id} style={{ marginBottom: 14, background: "#fafafa", border: "1px solid #e5e0f5", borderRadius: 6, overflow: "hidden" }}>
                    {/* Topic header row */}
                    <div style={{ padding: "10px 14px" }}>
                      <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 8, marginBottom: 5 }}>
                        <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, textTransform: "uppercase", letterSpacing: ".08em", color: TYPE_COLOR[topic.note_type] || "#6b7280", fontWeight: 600 }}>
                          {TYPE_ICON[topic.note_type]} {typeLabel}
                        </span>
                        <span style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, color: "#b0a3d4", flexShrink: 0 }}>{fmtFull(topic.created_at)}</span>
                      </div>

                      {/* Topic text or edit form */}
                      {isEditing ? (
                        <div>
                          <textarea className="st-inline-textarea" value={editText} rows={3} autoFocus onChange={e => setEditText(e.target.value)} />
                          <div className="st-inline-actions">
                            <button className="st-inline-save" onClick={saveEditEntry}>Save</button>
                            <button className="st-inline-cancel" onClick={() => setEditId(null)}>Cancel</button>
                          </div>
                        </div>
                      ) : (
                        <div style={{ fontSize: 13, color: "#1a0a4a", lineHeight: 1.6, marginBottom: 6 }}>{topic.note_text}</div>
                      )}

                      {/* Answer display — appears permanently once recorded */}
                      {topic.note_type === "question" && topic.resolved && topic.resolved_answer && (
                        <div style={{ background: "#ecfdf5", border: "1px solid #6ee7b7", borderRadius: 4, padding: "7px 10px", marginBottom: 8 }}>
                          <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, color: "#065f46", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 3 }}>✓ Answer</div>
                          <div style={{ fontSize: 12, color: "#065f46", lineHeight: 1.5 }}>{topic.resolved_answer}</div>
                        </div>
                      )}
                      {topic.note_type === "question" && topic.resolved && !topic.resolved_answer && (
                        <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, color: "#6ee7b7", marginBottom: 6 }}>✓ Marked answered</div>
                      )}

                      {/* Updated stamp */}
                      {!isEditing && topic.updated_at && topic.updated_at !== topic.created_at && (
                        <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, color: "#b0a3d4", marginBottom: 4 }}>edited {fmtFull(topic.updated_at)}</div>
                      )}

                      {/* Actions */}
                      {!isEditing && !isAnswering && (
                        <div style={{ display: "flex", gap: 5, flexWrap: "wrap", marginTop: 4 }}>
                          <button className="tn-action-btn" onClick={() => startEditEntry(topic)}>Edit</button>
                          {topic.note_type === "question" && !topic.resolved && (
                            <button className="tn-action-btn tn-resolve-btn" onClick={() => startAnswer(topic.id)}>Mark Answered</button>
                          )}
                          <button className="tn-action-btn" style={{ borderColor: "#c4b5e8", color: "#6b4fbb" }} onClick={() => startReply(topic.id)}>+ Reply</button>
                          <button className="tn-action-btn tn-delete-btn" onClick={() => handleDelete(topic.id)}>Delete</button>
                        </div>
                      )}

                      {/* Answer form */}
                      {isAnswering && (
                        <div style={{ marginTop: 8, background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 4, padding: "10px 12px" }}>
                          <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, color: "#166534", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 6 }}>Record the answer</div>
                          <textarea className="st-inline-textarea" placeholder="What was the answer or resolution?" value={answerText} rows={2} autoFocus onChange={e => setAnswerText(e.target.value)} />
                          <div className="st-inline-actions">
                            <button className="st-inline-save" disabled={answerSaving || !answerText.trim()} onClick={saveAnswer}>{answerSaving ? "Saving…" : "Save Answer"}</button>
                            <button className="st-inline-cancel" onClick={() => setAnswerNoteId(null)}>Cancel</button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* ── Replies ── */}
                    {replies.length > 0 && (
                      <div style={{ borderTop: "1px solid #ede8fb" }}>
                        {replies.map(reply => (
                          <div key={reply.id} style={{ padding: "7px 14px 7px 26px", borderBottom: "1px solid #f3effe", display: "flex", alignItems: "flex-start", gap: 8 }}>
                            <span style={{ color: "#c4b5e8", fontSize: 11, flexShrink: 0, marginTop: 2 }}>↳</span>
                            <div style={{ flex: 1 }}>
                              {editId === reply.id ? (
                                <div>
                                  <textarea className="st-inline-textarea" value={editText} rows={2} autoFocus onChange={e => setEditText(e.target.value)} />
                                  <div className="st-inline-actions">
                                    <button className="st-inline-save" onClick={saveEditEntry}>Save</button>
                                    <button className="st-inline-cancel" onClick={() => setEditId(null)}>Cancel</button>
                                  </div>
                                </div>
                              ) : (
                                <div style={{ fontSize: 12, color: "#2d1a6e", lineHeight: 1.55 }}>{reply.note_text}</div>
                              )}
                              <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, color: "#b0a3d4", marginTop: 3 }}>{fmtFull(reply.created_at)}</div>
                            </div>
                            {editId !== reply.id && (
                              <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
                                <button className="tn-action-btn" onClick={() => startEditEntry(reply)}>Edit</button>
                                <button className="tn-action-btn tn-delete-btn" onClick={() => handleDelete(reply.id)}>Delete</button>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Reply form */}
                    {isReplying && (
                      <div style={{ padding: "10px 14px", background: "#faf8ff", borderTop: "1px solid #ede8fb" }}>
                        <textarea className="st-inline-textarea" placeholder="Add a reply or follow-up note…" value={replyText} rows={2} autoFocus onChange={e => setReplyText(e.target.value)} />
                        <div className="st-inline-actions">
                          <button className="st-inline-save" disabled={replySaving || !replyText.trim()} onClick={saveReply}>{replySaving ? "Saving…" : "Add Reply"}</button>
                          <button className="st-inline-cancel" onClick={() => setReplyToId(null)}>Cancel</button>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Empty state */}
              {!notesLoading && topics.length === 0 && !addingType && (
                <div style={{ fontSize: 12, color: "#b0a3d4", fontStyle: "italic", padding: "4px 0 12px" }}>
                  No entries yet. Use the buttons below to start documenting questions, decisions, or notes for this thread.
                </div>
              )}

              {/* ── Add topic form ── */}
              {addingType ? (
                <div style={{ marginTop: 8, background: "#f5f0ff", border: "1px solid #c4b5e8", borderRadius: 5, padding: "12px 14px" }}>
                  <div style={{ fontFamily: "'IBM Plex Mono',monospace", fontSize: 9, textTransform: "uppercase", letterSpacing: ".1em", color: "#6b4fbb", marginBottom: 8, fontWeight: 600 }}>
                    New {TYPE_ICON[addingType]} {addingType === "question" ? "Question" : addingType === "decision" ? "Decision" : "Note"}
                  </div>
                  <textarea className="st-inline-textarea"
                    placeholder={
                      addingType === "question" ? "What does ownership need to answer or decide?" :
                      addingType === "decision" ? "What was decided, and by whom?" :
                      "What context or information is worth capturing?"
                    }
                    value={addText} rows={3} autoFocus onChange={e => setAddText(e.target.value)} />
                  <div className="st-inline-actions">
                    <button className="st-inline-save" disabled={!addText.trim() || addSaving} onClick={handleAddEntry}>{addSaving ? "Saving…" : "Save"}</button>
                    <button className="st-inline-cancel" onClick={() => { setAddingType(null); setAddText(""); }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <div style={{ display: "flex", gap: 6, marginTop: 10, flexWrap: "wrap" }}>
                  <button className="tn-add-btn" onClick={() => setAddingType("question")}>❓ Question</button>
                  <button className="tn-add-btn" onClick={() => setAddingType("decision")}>✅ Decision</button>
                  <button className="tn-add-btn" onClick={() => setAddingType("note")}>📋 Note</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SectionLabel({ n, children }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 8, margin: "20px 0 8px" }}>
      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "var(--ink4)", fontWeight: 700 }}>{n}.</span>
      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".1em", color: "var(--ink4)" }}>{children}</span>
    </div>
  );
}

function AgendaCard({ meetingType, highlighted }) {
  const managerIdForItems = meetingType === "ownership" ? "ownership" : meetingType;
  const isOwnership = meetingType === "ownership";
  const label = MEETING_LABEL(meetingType);
  const [weekOf, setWeekOf] = useState(CURRENT_AGENDA_WEEK());
  const [openItems, setOpenItems] = useState([]);
  const [completedOI, setCompletedOI] = useState([]);
  const [allAgendaItems, setAllAgendaItems] = useState([]);
  const [pastWeeks, setPastWeeks] = useState([CURRENT_AGENDA_WEEK()]);
  const [loading, setLoading] = useState(true);
  const [sub, setSub] = useState(null);
  const [subLoading, setSubLoading] = useState(true);
  const [newText, setNewText] = useState("");
  const [newCategory, setNewCategory] = useState("");
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [newOIText, setNewOIText] = useState("");
  const [newOIDue, setNewOIDue] = useState("");
  // Collapsed by default — the Manage tab renders all 7 of these stacked, and a fully expanded card
  // per meeting (even an empty one) made it feel like scrolling through blank templates. A deep link
  // from the brief (highlighted=true on mount) still opens straight to the full card.
  const [expanded, setExpanded] = useState(!!highlighted);

  const load = async () => {
    setLoading(true);
    const [oi, all, weeksList] = await Promise.all([
      getOpenItems(managerIdForItems),
      getAllAgendaItemsForMeeting(meetingType),
      getAgendaWeeks(meetingType),
    ]);
    setOpenItems(oi.filter(i => !i.completed));
    setCompletedOI(oi.filter(i => i.completed));
    setAllAgendaItems(all);
    const cw = CURRENT_AGENDA_WEEK();
    const wks = weeksList.includes(cw) ? weeksList : [cw, ...weeksList];
    setPastWeeks([...wks].sort((a, b) => b.localeCompare(a)));
    setLoading(false);
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [meetingType]);

  useEffect(() => {
    if (isOwnership) { setSub(null); setSubLoading(false); return; }
    setSubLoading(true);
    getSub(meetingType, weekKeyFromDateStr(weekOf)).then(d => { setSub(d); setSubLoading(false); });
    /* eslint-disable-next-line */
  }, [weekOf, meetingType]);

  const handleAddDiscussion = async () => {
    if (!newText.trim()) return;
    const item = await addAgendaItem(meetingType, newText.trim(), "manual", "approved", weekOf, newCategory || null);
    if (item) setAllAgendaItems(prev => [...prev, item]);
    setNewText(""); setNewCategory(""); setAdding(false);
  };
  const handleSaveEdit = async (id) => {
    await updateAgendaItem(id, editText.trim(), editCategory || null);
    setAllAgendaItems(prev => prev.map(i => i.id === id ? { ...i, item_text: editText.trim(), category: editCategory || null } : i));
    setEditingId(null);
  };
  // Reassigning off this meeting removes the item from local state immediately — getAllAgendaItemsForMeeting
  // is scoped to a single meeting_type, so once it's moved it no longer belongs on this card.
  const handleReassign = async (id, newMeetingType) => {
    if (newMeetingType === meetingType) return;
    await updateAgendaItemMeeting(id, newMeetingType);
    setAllAgendaItems(prev => prev.filter(i => i.id !== id));
    setEditingId(null);
  };
  const startEdit = (item) => { setEditingId(item.id); setEditText(item.item_text); setEditCategory(item.category || ""); };
  const handleApprove = async (id) => { await setAgendaItemStatus(id, "approved"); setAllAgendaItems(prev => prev.map(i => i.id === id ? { ...i, status: "approved" } : i)); };
  const handleReject = async (id) => { await setAgendaItemStatus(id, "rejected"); setAllAgendaItems(prev => prev.map(i => i.id === id ? { ...i, status: "rejected", resolved: false } : i)); };
  const handleResolve = async (id) => { await resolveAgendaItem(id); setAllAgendaItems(prev => prev.map(i => i.id === id ? { ...i, resolved: true, resolved_at: new Date().toISOString() } : i)); };
  const handleReopen = async (id) => { await reopenAgendaItem(id); setAllAgendaItems(prev => prev.map(i => i.id === id ? { ...i, status: "approved", resolved: false, resolved_at: null } : i)); };
  const handleDeleteAgendaItem = async (id) => { await deleteAgendaItem(id); setAllAgendaItems(prev => prev.filter(i => i.id !== id)); };
  const handleToggleVis = async (id, current) => { await toggleAgendaVisibility(id, !current); setAllAgendaItems(prev => prev.map(i => i.id === id ? { ...i, manager_visible: !current } : i)); };
  const handleToggleOIVis = async (id, current) => { await toggleOpenItemVisibility(id, !current); setOpenItems(prev => prev.map(i => i.id === id ? { ...i, manager_visible: !current } : i)); };
  const handleAddOI = async () => {
    if (!newOIText.trim()) return;
    const item = await addOpenItem(managerIdForItems, newOIText.trim(), newOIDue || null, "ceo");
    if (item) setOpenItems(prev => [...prev, item]);
    setNewOIText(""); setNewOIDue("");
  };
  const handleCompleteOI = async (id) => {
    await completeOpenItem(id);
    setOpenItems(prev => {
      const item = prev.find(i => i.id === id);
      if (item) setCompletedOI(c => [...c, { ...item, completed: true, completed_at: new Date().toISOString() }]);
      return prev.filter(i => i.id !== id);
    });
  };
  const handleDeleteOI = async (id) => { await deleteOpenItem(id); setOpenItems(prev => prev.filter(i => i.id !== id)); };
  const handleUncompleteOI = async (id) => {
    await uncompleteOpenItem(id);
    setCompletedOI(prev => {
      const item = prev.find(i => i.id === id);
      if (item) setOpenItems(o => [...o, { ...item, completed: false, completed_at: null }]);
      return prev.filter(i => i.id !== id);
    });
  };

  // Living buckets — independent of the week selector, same philosophy as open_items:
  // a topic keeps appearing until it's explicitly approved/rejected (proposed) or marked
  // discussed/rejected (approved). The week selector only controls which week a *new* manual
  // topic gets stamped with, and which week's brief submission the review section below shows.
  const cw = CURRENT_AGENDA_WEEK();
  const pending = allAgendaItems.filter(i => i.status === "proposed").sort((a, b) => a.week_of.localeCompare(b.week_of));
  const activeAll = allAgendaItems.filter(i => i.status === "approved" && !i.resolved).sort((a, b) => a.week_of.localeCompare(b.week_of));
  const carried = activeAll.filter(i => weeksBetween(i.week_of, cw) >= 1);
  const newThisWeek = activeAll.filter(i => weeksBetween(i.week_of, cw) < 1);

  // History — this IS scoped to the selected week (unlike the living buckets above), since this is
  // what answers "what happened at this meeting": completed action items + discussion topics closed
  // out (discussed or rejected) during that specific week. Flip the week selector to look back.
  const historyTopics = allAgendaItems
    .filter(i => (i.status === "rejected" || (i.status === "approved" && i.resolved)) && dateInWeek(i.resolved_at || i.updated_at, weekOf))
    .map(i => ({ kind: "topic", id: i.id, text: i.item_text, category: i.category, when: i.resolved_at || i.updated_at, closeType: i.status === "rejected" ? "Rejected" : "Discussed" }));
  const historyCompletedOI = completedOI
    .filter(i => dateInWeek(i.completed_at, weekOf))
    .map(i => ({ kind: "action_item", id: i.id, text: i.item_text, when: i.completed_at, closeType: "Completed" }));
  const historyForWeek = [...historyTopics, ...historyCompletedOI].sort((a, b) => new Date(b.when) - new Date(a.when));

  // Problems & Escalations — pulled from the selected week's brief submission (managers only)
  // plus any currently-overdue open action items (always "now", like the Open Action Items section).
  const overdueItems = openItems.filter(i => i.due_date && daysUntil(i.due_date) < 0);
  const s = sub || {};
  const flagObstacle = !isOwnership && s.obstacle_followup === "Yes, needs CEO input" && s.obstacle;
  const flagEscalation = !isOwnership && s.escalation && s.escalation.toLowerCase() !== "none";
  const flagMaintenance = !isOwnership && s.maintenance && s.maintenance.toLowerCase() !== "none";
  const flagOperational = !isOwnership && s.operational_issues && s.operational_issues.toLowerCase() !== "none";
  const problemCount = overdueItems.length + [flagObstacle, flagEscalation, flagMaintenance, flagOperational].filter(Boolean).length;

  const weekLabel = (wk) => { const d = new Date(wk + "T00:00:00"); const end = new Date(d); end.setDate(d.getDate() + 6); return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })} – ${end.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}`; };

  const DiscussionRow = ({ item, carriedWeeks }) => (
    <div style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "6px 0", borderBottom: "1px solid #f0f0f0" }}>
      {editingId === item.id ? (
        <div style={{ flex: 1 }}>
          <textarea value={editText} onChange={e => setEditText(e.target.value)} rows={2} style={{ width: "100%", fontSize: 13, padding: 6, border: "1px solid var(--border)", borderRadius: 4, marginBottom: 6 }} />
          <div style={{ display: "flex", gap: 6 }}>
            <CategorySelect value={editCategory} onChange={setEditCategory} />
            <button onClick={() => handleSaveEdit(item.id)} style={{ fontSize: 11, padding: "4px 10px", border: "none", borderRadius: 4, background: "#333", color: "#fff", cursor: "pointer" }}>Save</button>
            <button onClick={() => setEditingId(null)} style={{ fontSize: 11, padding: "4px 10px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff", cursor: "pointer" }}>Cancel</button>
          </div>
        </div>
      ) : (
        <>
          <div style={{ flex: 1, fontSize: 13, color: "var(--ink3)" }}>
            {item.item_text}
            <span style={{ marginLeft: 8, fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", textTransform: "uppercase" }}>{item.source}</span>
            <CategoryChip category={item.category} />
            {carriedWeeks > 0 && <span style={{ marginLeft: 8, fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "#92400e", background: "#fef3c7", padding: "1px 6px", borderRadius: 3 }}>↩ carried {carriedWeeks} wk{carriedWeeks > 1 ? "s" : ""}</span>}
          </div>
          <button title="Mark discussed — moves to closed log" onClick={() => handleResolve(item.id)} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 13, color: "#1a4a2e" }}>✓</button>
          <button onClick={() => startEdit(item)} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 12, color: "#999" }}>✎</button>
          <button title={item.manager_visible ? "Visible to manager preview — click to hide" : "Hidden from manager preview — click to show"} onClick={() => handleToggleVis(item.id, item.manager_visible)} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 13 }}>{item.manager_visible ? "👁" : "🔒"}</button>
          <button onClick={() => handleReject(item.id)} style={{ border: "none", background: "none", cursor: "pointer", color: "#c0392b", fontSize: 12 }}>✕</button>
        </>
      )}
    </div>
  );

  const summaryText = loading ? "Loading…" : (
    `${openItems.length} open item${openItems.length === 1 ? "" : "s"} · ${activeAll.length} topic${activeAll.length === 1 ? "" : "s"}${pending.length ? `, ${pending.length} pending` : ""}${problemCount ? ` · ${problemCount} problem${problemCount === 1 ? "" : "s"} flagged` : ""}`
  );

  return (
    <div id={`agenda-${meetingType}`} className="mgr-collapse" style={{ marginBottom: 10, boxShadow: highlighted ? "0 0 0 3px #1a4a2e" : "none", transition: "box-shadow .4s ease" }}>
      <div onClick={() => setExpanded(e => !e)} style={{ padding: "12px 16px", borderBottom: expanded ? "1px solid var(--border)" : "none", cursor: "pointer", userSelect: "none" }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <div style={{ display: "flex", alignItems: "baseline", gap: 10, minWidth: 0 }}>
            <span style={{ fontSize: 11, color: "var(--ink4)" }}>{expanded ? "▾" : "▸"}</span>
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 700, color: "var(--ink)" }}>{label}</div>
            {!expanded && <div style={{ fontSize: 12, color: "var(--ink4)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{summaryText}</div>}
          </div>
          {expanded && (
            <select value={weekOf} onClick={e => e.stopPropagation()} onChange={e => setWeekOf(e.target.value)} style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, padding: "4px 8px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff" }}>
              {pastWeeks.map(wk => <option key={wk} value={wk}>{weekLabel(wk)}{wk === CURRENT_AGENDA_WEEK() ? " (This Week)" : ""}</option>)}
            </select>
          )}
        </div>
      </div>

      {expanded && (loading ? <div style={{ padding: 16, color: "var(--ink4)", fontSize: 13 }}>Loading…</div> : (
        <div style={{ padding: "14px 16px" }}>

          <SectionLabel n={1}>Review of Prior Action Items ({openItems.length})</SectionLabel>
          {openItems.length === 0 && <EmptyNote>No open action items.</EmptyNote>}
          {openItems.map(item => (
            <div key={item.id} style={{ display: "flex", alignItems: "flex-start", gap: 8, padding: "6px 0", borderBottom: "1px solid #f0f0f0" }}>
              <input type="checkbox" onChange={() => handleCompleteOI(item.id)} style={{ marginTop: 3 }} />
              <div style={{ flex: 1, fontSize: 13, color: "var(--ink3)" }}>
                {item.item_text}
                {item.due_date && <span style={{ marginLeft: 8, fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: daysUntil(item.due_date) < 0 ? "#c0392b" : "var(--ink4)" }}>Due {item.due_date}</span>}
              </div>
              <button title={item.manager_visible ? "Visible to manager preview — click to hide" : "Hidden from manager preview — click to show"} onClick={() => handleToggleOIVis(item.id, item.manager_visible)} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 13 }}>{item.manager_visible ? "👁" : "🔒"}</button>
              <button onClick={() => handleDeleteOI(item.id)} style={{ border: "none", background: "none", cursor: "pointer", color: "#999", fontSize: 12 }}>✕</button>
            </div>
          ))}
          <div style={{ display: "flex", gap: 6, marginTop: 8 }}>
            <input value={newOIText} onChange={e => setNewOIText(e.target.value)} placeholder="Add action item…" style={{ flex: 1, fontSize: 13, padding: "6px 8px", border: "1px solid var(--border)", borderRadius: 4 }} onKeyDown={e => e.key === "Enter" && handleAddOI()} />
            <input type="date" value={newOIDue} onChange={e => setNewOIDue(e.target.value)} style={{ fontSize: 12, padding: "6px 8px", border: "1px solid var(--border)", borderRadius: 4 }} />
            <button onClick={handleAddOI} style={{ padding: "6px 12px", border: "none", borderRadius: 4, background: "#1a4a2e", color: "#fff", fontSize: 12, cursor: "pointer" }}>Add</button>
          </div>

          {!isOwnership && (
            <>
              <SectionLabel n={2}>Brief Submission Review — {weekLabel(weekOf)}</SectionLabel>
              {subLoading ? (
                <EmptyNote>Loading submission…</EmptyNote>
              ) : !sub ? (
                <div style={{ display: "flex", alignItems: "center", gap: 8, padding: "4px 0 8px" }}><span className="badge badge-r">Not Submitted</span><span style={{ color: "var(--ink4)", fontSize: 13 }}>No brief on file for this week.</span></div>
              ) : (
                <div>
                  <div style={{ marginBottom: 8 }}><span className="badge badge-g">Submitted</span></div>
                  {sub.week_outlook && <div className="r-block" style={{ marginBottom: 8 }}><div className="r-q">Week Outlook</div><div className="r-text">{sub.week_outlook}</div></div>}
                  {sub.priorities && <div className="r-block"><div className="r-q">Top 3 Priorities</div><div className="r-text" style={{ whiteSpace: "pre-line" }}>{sub.priorities}</div></div>}
                </div>
              )}
            </>
          )}

          <SectionLabel n={isOwnership ? 2 : 3}>Problems &amp; Escalations This Week ({problemCount})</SectionLabel>
          {problemCount === 0 && <EmptyNote>No flagged problems this week.</EmptyNote>}
          {overdueItems.map(item => (
            <div key={item.id} className="flag flag-warn" style={{ marginBottom: 8 }}>
              <div className="flag-lbl">Overdue Action Item</div>
              <div className="flag-text">{item.item_text} <span style={{ fontWeight: 400, fontSize: 12 }}>— was due {item.due_date}</span></div>
            </div>
          ))}
          {flagObstacle && <div className="flag" style={{ marginBottom: 8 }}><div className="flag-lbl">Flagged for CEO Follow-Up</div><div className="flag-text">{s.obstacle}</div></div>}
          {flagEscalation && <div className="flag flag-warn" style={{ marginBottom: 8 }}><div className="flag-lbl">Ownership Decision Required</div><div className="flag-text">{s.escalation}</div></div>}
          {flagMaintenance && <div className="flag flag-warn" style={{ marginBottom: 8 }}><div className="flag-lbl">Maintenance / Facility Issue</div><div className="flag-text">{s.maintenance}</div></div>}
          {flagOperational && <div className="flag flag-warn" style={{ marginBottom: 8 }}><div className="flag-lbl">Operational Issue</div><div className="flag-text">{s.operational_issues}</div></div>}

          <SectionLabel n={isOwnership ? 3 : 4}>Discussion Topics ({activeAll.length}{pending.length ? `, ${pending.length} pending` : ""})</SectionLabel>

          {pending.map(item => (
            <div key={item.id} style={{ background: "#fef9e7", border: "1px solid #f0e0a0", borderRadius: 5, padding: "8px 10px", marginBottom: 6 }}>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, textTransform: "uppercase", color: "#92400e", fontWeight: 600, marginBottom: 4 }}>Proposed — {item.source}<CategoryChip category={item.category} /></div>
              {editingId === item.id ? (
                <div>
                  <textarea value={editText} onChange={e => setEditText(e.target.value)} rows={2} style={{ width: "100%", fontSize: 13, padding: 6, border: "1px solid var(--border)", borderRadius: 4, marginBottom: 6 }} />
                  <div style={{ display: "flex", gap: 6 }}>
                    <CategorySelect value={editCategory} onChange={setEditCategory} />
                    <button onClick={() => handleSaveEdit(item.id)} style={{ fontSize: 11, padding: "4px 10px", border: "none", borderRadius: 4, background: "#333", color: "#fff", cursor: "pointer" }}>Save</button>
                    <button onClick={() => setEditingId(null)} style={{ fontSize: 11, padding: "4px 10px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff", cursor: "pointer" }}>Cancel</button>
                  </div>
                </div>
              ) : (
                <>
                  <div style={{ fontSize: 13, color: "var(--ink3)", marginBottom: 6 }}>{item.item_text}</div>
                  <div style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" }}>
                    <button onClick={() => handleApprove(item.id)} style={{ fontSize: 11, padding: "4px 10px", border: "none", borderRadius: 4, background: "#1a4a2e", color: "#fff", cursor: "pointer" }}>Approve</button>
                    <button onClick={() => startEdit(item)} style={{ fontSize: 11, padding: "4px 10px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff", cursor: "pointer" }}>Edit</button>
                    <button onClick={() => handleReject(item.id)} style={{ fontSize: 11, padding: "4px 10px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff", color: "#c0392b", cursor: "pointer" }}>Reject</button>
                    <MeetingSelect value={meetingType} onChange={mt => handleReassign(item.id, mt)} />
                  </div>
                </>
              )}
            </div>
          ))}

          {carried.length > 0 && (
            <div style={{ marginBottom: 4 }}>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, textTransform: "uppercase", letterSpacing: ".08em", color: "#92400e", marginBottom: 4 }}>Carried Over — Still Open</div>
              {carried.map(item => <DiscussionRow key={item.id} item={item} carriedWeeks={weeksBetween(item.week_of, cw)} />)}
            </div>
          )}

          {newThisWeek.length > 0 && (
            <div style={{ marginTop: carried.length ? 12 : 0, marginBottom: 4 }}>
              {carried.length > 0 && <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)", marginBottom: 4 }}>New This Week</div>}
              {newThisWeek.map(item => <DiscussionRow key={item.id} item={item} carriedWeeks={0} />)}
            </div>
          )}

          {activeAll.length === 0 && pending.length === 0 && <EmptyNote>No discussion topics yet.</EmptyNote>}

          {adding ? (
            <div style={{ display: "flex", gap: 6, marginTop: 8, flexWrap: "wrap" }}>
              <input value={newText} onChange={e => setNewText(e.target.value)} placeholder="Add discussion topic…" autoFocus style={{ flex: 1, minWidth: 180, fontSize: 13, padding: "6px 8px", border: "1px solid var(--border)", borderRadius: 4 }} onKeyDown={e => e.key === "Enter" && handleAddDiscussion()} />
              <CategorySelect value={newCategory} onChange={setNewCategory} />
              <button onClick={handleAddDiscussion} style={{ padding: "6px 12px", border: "none", borderRadius: 4, background: "#1a4a2e", color: "#fff", fontSize: 12, cursor: "pointer" }}>Add</button>
              <button onClick={() => { setAdding(false); setNewText(""); setNewCategory(""); }} style={{ padding: "6px 12px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff", fontSize: 12, cursor: "pointer" }}>Cancel</button>
            </div>
          ) : (
            <button onClick={() => setAdding(true)} style={{ marginTop: 8, fontSize: 12, padding: "5px 12px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff", cursor: "pointer" }}>+ Add Discussion Topic</button>
          )}

          <SectionLabel n={isOwnership ? 4 : 5}>Meeting History — {weekLabel(weekOf)} ({historyForWeek.length})</SectionLabel>
          {historyForWeek.length === 0 ? (
            <EmptyNote>Nothing completed or closed out during this week. Pick a different week above to look further back.</EmptyNote>
          ) : (
            <div>
              {historyForWeek.map(item => (
                <div key={`${item.kind}-${item.id}`} style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", padding: "6px 0", fontSize: 12, color: "#999", gap: 8, borderBottom: "1px solid #f5f5f5" }}>
                  <span style={{ textDecoration: item.kind === "action_item" ? "none" : "line-through" }}>
                    {item.text}
                    {item.category && <CategoryChip category={item.category} />}
                    <span style={{ marginLeft: 8, fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)" }}>{new Date(item.when).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>
                  </span>
                  <span style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
                    <span className={`badge ${item.closeType === "Rejected" ? "badge-r" : "badge-g"}`} style={{ fontSize: 8 }}>{item.closeType}</span>
                    {item.kind === "topic" ? (
                      item.closeType === "Rejected" ? (
                        <button onClick={() => handleApprove(item.id)} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 11, color: "#1a4a2e" }}>Restore</button>
                      ) : (
                        <button onClick={() => handleReopen(item.id)} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 11, color: "#1a4a2e" }}>Reopen</button>
                      )
                    ) : (
                      <button onClick={() => handleUncompleteOI(item.id)} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 11, color: "#1a4a2e" }}>Reopen</button>
                    )}
                    {item.kind === "topic" && <button onClick={() => handleDeleteAgendaItem(item.id)} style={{ border: "none", background: "none", cursor: "pointer", fontSize: 11, color: "#c0392b" }}>Delete</button>}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

function Dashboard({ onLogout }) {
  const WEEK_OPTIONS = getPastWeekKeys(52);
  // Deep-link support: #manage or #manage-[meetingType] (e.g. #manage-tamara, #manage-ownership),
  // used by the daily brief email's per-meeting synopsis lines.
  const deepLink = (() => {
    const h = window.location.hash.replace("#", "");
    if (!h.startsWith("manage")) return { tab: null, meeting: null };
    const parts = h.split("-");
    return { tab: "manage", meeting: parts.length > 1 ? parts.slice(1).join("-") : null };
  })();
  const [tab, setTab] = useState(deepLink.tab || "overview");
  const [highlightMeeting, setHighlightMeeting] = useState(deepLink.meeting);
  // Manage tab: three sections, collapsed on load. A #manage-[meeting] deep link opens Meeting Agendas.
  const [manageOpen, setManageOpen] = useState({ agendas: !!deepLink.meeting, history: false, hosp: false });
  const manageBar = (k, label) => (
    <div className="mgr-collapse" style={{ marginBottom: 10, borderWidth: 2 }}>
      <div className="mgr-collapse-head" onClick={() => setManageOpen(o => ({ ...o, [k]: !o[k] }))}>
        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, fontWeight: 600, textTransform: "uppercase", letterSpacing: ".1em", color: "var(--ink2)" }}>{label}</div>
        <span style={{ fontFamily: "IBM Plex Mono", fontSize: 12, color: "var(--ink4)" }}>{manageOpen[k] ? "▲" : "▼"}</span>
      </div>
    </div>
  );
  useEffect(() => {
    if (!deepLink.meeting) return;
    const el = document.getElementById(`agenda-${deepLink.meeting}`);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
    const t = setTimeout(() => setHighlightMeeting(null), 3000);
    return () => clearTimeout(t);
    /* eslint-disable-next-line */
  }, []);
  const [subs, setSubs] = useState({});
  const [loading, setLoading] = useState(true);
  const [selectedWeek, setSelectedWeek] = useState(WEEK_OPTIONS[0].key);
  const [selectedWeekLabel, setSelectedWeekLabel] = useState(WEEK_OPTIONS[0].label);
  const [allOpenItems, setAllOpenItems] = useState({});
  const [granolaRefreshKey, setGranolaRefreshKey] = useState(0);
  const handleGranolaApprove = () => { loadOpenItems(); setGranolaRefreshKey(k => k + 1); };
  const [oiLoading, setOILoading] = useState(true);
  const [newItemText, setNewItemText] = useState({});
  const [newItemDue, setNewItemDue] = useState({});
  const [newItemErr, setNewItemErr] = useState({});
  const [ceoNotes, setCeoNotes] = useState({});
  const [noteSaved, setNoteSaved] = useState({});
  const [devFocuses, setDevFocuses] = useState({});
  const [focusSaved, setFocusSaved] = useState({});
  const [dismissedEsc, setDismissedEsc] = useState(new Set()); // keys: "managerId|weekKey"
  const [managerSubs, setManagerSubs] = useState({});
  const [expandedMgr, setExpandedMgr] = useState(null);
  const [expandedSubMgr, setExpandedSubMgr] = useState(null); // for submissions tab
  const [viewSub, setViewSub] = useState(null);
  const [manageDelTarget, setManageDelTarget] = useState(null);
  const [manageDeleting, setManageDeleting] = useState(false);
  const [previewMgr, setPreviewMgr] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [dismissConfirm, setDismissConfirm] = useState(null);
  const [threads, setThreads] = useState([]);
  const [threadsLoading, setThreadsLoading] = useState(true);
  const [addThreadOpen, setAddThreadOpen] = useState(false);
  const [newThread, setNewThread] = useState({ title: "", description: "", openQuestions: "", horizon: "long_term" });
  const [addingThread, setAddingThread] = useState(false);
  const [addThreadErr, setAddThreadErr] = useState("");
  const [pausedOpen, setPausedOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [convertModal, setConvertModal] = useState(null);

  const loadSubs = async (weekKey) => { setLoading(true); const data = await getAllForWeek(weekKey); setSubs(data); setLoading(false); };
  const loadOpenItems = async () => {
    setOILoading(true);
    const result = {};
    for (const id of Object.keys(MANAGERS)) result[id] = await getOpenItems(id);
    for (const id of Object.keys(OWNERSHIP_USERS)) result[id] = await getOpenItems(id);
    setAllOpenItems(result);
    setOILoading(false);
  };
  const loadCEONotes = async () => {
    const result = {};
    for (const id of Object.keys(MANAGERS)) { const n = await getCEONote(id); result[id] = n ? (n.note_text || "") : ""; }
    setCeoNotes(result);
  };
  const loadDevFocuses = async () => {
    const result = {};
    for (const id of Object.keys(MANAGERS)) { const f = await getDevFocus(id); result[id] = f ? (f.focus_text || "") : ""; }
    setDevFocuses(result);
  };
  const loadManagerSubs = async () => {
    const result = {};
    for (const id of Object.keys(MANAGERS)) result[id] = await getAllSubsForManager(id);
    setManagerSubs(result);
  };
  const loadDismissed = async () => {
    const rows = await getDismissedEscalations();
    setDismissedEsc(new Set(rows.map(r => `${r.manager_id}|${r.week_key}`)));
  };

  const loadThreads = async () => { setThreadsLoading(true); setThreads(await getStrategicThreads()); setThreadsLoading(false); };
  const handleAddThread = async () => {
    if (!newThread.title.trim()) { setAddThreadErr("Title is required."); return; }
    setAddingThread(true); setAddThreadErr("");
    const t = await addStrategicThread(newThread.title.trim(), newThread.description.trim(), newThread.openQuestions.trim(), newThread.horizon);
    if (t) { setThreads(prev => [t, ...prev]); setNewThread({ title: "", description: "", openQuestions: "", horizon: "long_term" }); setAddThreadOpen(false); }
    setAddingThread(false);
  };
  const handleThreadStatus = async (id, status) => {
    await updateStrategicThread(id, { status });
    setThreads(prev => prev.map(t => t.id === id ? { ...t, status, updated_at: new Date().toISOString() } : t));
  };
  const handleThreadUpdated = (id, patch) => {
    setThreads(prev => prev.map(t => t.id === id ? { ...t, ...patch, updated_at: new Date().toISOString() } : t));
  };
  const handleExportThreadsMD = async () => {
    const allNotesByThread = await Promise.all(threads.map(t => getThreadNotes(t.id).then(ns => ({ threadId: t.id, notes: ns }))));
    const noteMap = Object.fromEntries(allNotesByThread.map(x => [x.threadId, x.notes]));
    const fmtD = iso => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const fmtDT = iso => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
    const TYPE_ICON = { question: "❓", decision: "✅", note: "📋" };
    let md = `# Biggers Market — Ownership Strategy Threads\n*Exported ${fmtD(new Date().toISOString())}*\n\n`;
    for (const t of threads) {
      md += `---\n\n## ${t.title}\n`;
      md += `**Status:** ${t.status.charAt(0).toUpperCase() + t.status.slice(1)}  ·  **Horizon:** ${t.horizon === "near_term" ? "Near-term" : "Long-term"}\n\n`;
      if (t.description) md += `**Context:** ${t.description}\n\n`;
      const allNotes = noteMap[t.id] || [];
      const topics = allNotes.filter(n => !n.parent_id);
      const repliesByTopic = allNotes.reduce((acc, n) => { if (n.parent_id) { (acc[n.parent_id] = acc[n.parent_id] || []).push(n); } return acc; }, {});
      if (topics.length > 0) {
        md += `### Knowledge Log\n\n`;
        for (const n of topics) {
          const icon = TYPE_ICON[n.note_type] || "•";
          const typeLabel = n.note_type === "question" ? (n.resolved ? "Question — answered" : "Question — open") : n.note_type === "decision" ? "Decision" : "Note";
          md += `**${icon} ${typeLabel}** — ${fmtDT(n.created_at)}\n`;
          md += `${n.note_text}\n`;
          if (n.resolved && n.resolved_answer) md += `> ✓ **Answer:** ${n.resolved_answer}\n`;
          else if (n.resolved && n.resolved_at) md += `> ✓ Marked answered ${fmtDT(n.resolved_at)}\n`;
          if (n.updated_at && n.updated_at !== n.created_at) md += `*Edited ${fmtDT(n.updated_at)}*\n`;
          const replies = repliesByTopic[n.id] || [];
          for (const r of replies) md += `  > ↳ ${fmtDT(r.created_at)}: ${r.note_text}\n`;
          md += "\n";
        }
      }
      if (t.last_advisor_note) md += `### Advisor Note\n${t.last_advisor_note}\n\n`;
    }
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `biggers-strategy-${new Date().toISOString().slice(0,10)}.md`; a.click();
    URL.revokeObjectURL(url);
  };
  const handleDeleteThread = async (id) => {
    await deleteStrategicThread(id);
    setThreads(prev => prev.filter(t => t.id !== id));
  };
  const handleAcceptThread = async (id, draft) => {
    await updateStrategicThread(id, { title: draft.title, description: draft.description || null, open_questions: draft.open_questions || null, horizon: draft.horizon, status: "active" });
    setThreads(prev => prev.map(t => t.id === id ? { ...t, title: draft.title, description: draft.description, open_questions: draft.open_questions, horizon: draft.horizon, status: "active", updated_at: new Date().toISOString() } : t));
  };
  const handleConvertThreadToTask = async () => {
    if (!convertModal) return;
    const { threadId, taskText, assigneeId, dueDate } = convertModal;
    if (!taskText.trim()) return;
    const item = await addOpenItem(assigneeId, taskText.trim(), dueDate || null, "ceo");
    if (item) {
      setAllOpenItems(prev => ({ ...prev, [assigneeId]: [...(prev[assigneeId] || []), item] }));
      await updateStrategicThread(threadId, { status: "closed" });
      setThreads(prev => prev.map(t => t.id === threadId ? { ...t, status: "closed", updated_at: new Date().toISOString() } : t));
    }
    setConvertModal(null);
  };
  const handleConvertTaskToThread = async (managerId, item) => {
    const t = await addPendingThread(item.item_text, "", "", "long_term", "task_conversion");
    if (t) {
      setThreads(prev => [t, ...prev]);
      await deleteOpenItem(item.id);
      if (managerId === "ceo") return t;
      setAllOpenItems(prev => ({ ...prev, [managerId]: (prev[managerId] || []).filter(i => i.id !== item.id) }));
    }
    return t;
  };

  useEffect(() => { loadSubs(selectedWeek); }, [selectedWeek]);
  useEffect(() => { loadOpenItems(); loadCEONotes(); loadDevFocuses(); loadManagerSubs(); loadDismissed(); loadThreads(); }, []);

  const handleWeekChange = (e) => { const opt = WEEK_OPTIONS.find(w => w.key === e.target.value); setSelectedWeek(opt.key); setSelectedWeekLabel(opt.label); };

  const handleDelete = async (id) => {
    setDeleting(true);
    await supabase.from("submissions").delete().eq("manager_id", id).eq("week_key", selectedWeek);
    setSubs(prev => { const next = { ...prev }; delete next[id]; return next; });
    setDeleteTarget(null); setDeleting(false);
  };

  const handleUpdateSub = async (id, weekKey, newData) => {
    await updateSub(id, weekKey, newData);
    setSubs(prev => ({ ...prev, [id]: newData }));
  };

  // Same edit action as Brief Submissions, but scoped to managerSubs/viewSub (Manager
  // Submission History) so editing a past week never overwrites the current week's
  // cache in `subs`.
  const handleUpdateHistorySub = async (id, weekKey, newData) => {
    await updateSub(id, weekKey, newData);
    setManagerSubs(prev => ({
      ...prev,
      [id]: (prev[id] || []).map(row => row.week_key === weekKey ? { ...row, data: newData } : row),
    }));
    setViewSub(prev => (prev ? { ...prev, data: newData } : prev));
  };

  const handleAddOI = async (managerId) => {
    const text = (newItemText[managerId] || "").trim();
    const due = newItemDue[managerId] || "";
    if (!text) { setNewItemErr(p => ({ ...p, [managerId]: "Enter a task." })); return; }
    if (!due) { setNewItemErr(p => ({ ...p, [managerId]: "Set a due date." })); return; }
    const item = await addOpenItem(managerId, text, due, "ceo");
    if (item) {
      setAllOpenItems(prev => ({ ...prev, [managerId]: [...(prev[managerId] || []), item] }));
      setNewItemText(p => ({ ...p, [managerId]: "" }));
      setNewItemDue(p => ({ ...p, [managerId]: "" }));
      setNewItemErr(p => ({ ...p, [managerId]: "" }));
    }
  };

  const handleDeleteOI = async (managerId, itemId) => {
    await deleteOpenItem(itemId);
    setAllOpenItems(prev => ({ ...prev, [managerId]: prev[managerId].filter(i => i.id !== itemId) }));
  };

  const handleToggleOI = async (managerId, item, action) => {
    if (action === "complete" || !item.completed) {
      await completeOpenItem(item.id);
      setAllOpenItems(prev => ({ ...prev, [managerId]: prev[managerId].map(i => i.id === item.id ? { ...i, completed: true, completed_at: new Date().toISOString() } : i) }));
    } else {
      await uncompleteOpenItem(item.id);
      setAllOpenItems(prev => ({ ...prev, [managerId]: prev[managerId].map(i => i.id === item.id ? { ...i, completed: false, completed_at: null } : i) }));
    }
  };

  const handleSaveCEONote = async (managerId) => {
    const text = ceoNotes[managerId] || "";
    await supabase.from("ceo_notes").upsert({ manager_id: managerId, note_text: text, dismissed: false, updated_at: new Date().toISOString() }, { onConflict: "manager_id" });
    setNoteSaved(p => ({ ...p, [managerId]: true }));
    setTimeout(() => setNoteSaved(p => ({ ...p, [managerId]: false })), 2000);
  };

  const handleSaveDevFocus = async (managerId) => {
    await saveDevFocus(managerId, devFocuses[managerId] || "");
    setFocusSaved(p => ({ ...p, [managerId]: true }));
    setTimeout(() => setFocusSaved(p => ({ ...p, [managerId]: false })), 2000);
  };

  const handleDismissEsc = async () => {
    const { id, weekKey } = dismissConfirm;
    await dismissEscalation(id, weekKey);
    setDismissedEsc(prev => new Set([...prev, `${id}|${weekKey}`]));
    setDismissConfirm(null);
  };

  const handleUpdateOI = (managerId, itemId, fields) => {
    setAllOpenItems(prev => ({ ...prev, [managerId]: prev[managerId].map(i => i.id === itemId ? { ...i, ...fields } : i) }));
  };

  const handleManageDelete = async (managerId, weekKey) => {
    setManageDeleting(true);
    await supabase.from("submissions").delete().eq("manager_id", managerId).eq("week_key", weekKey);
    setManagerSubs(prev => ({ ...prev, [managerId]: (prev[managerId] || []).filter(s => s.week_key !== weekKey) }));
    setManageDelTarget(null); setManageDeleting(false);
  };

  const submitted = Object.keys(MANAGERS).filter(id => subs[id]);
  const missing = Object.keys(MANAGERS).filter(id => !subs[id]);

  const allEsc = Object.entries(subs)
    .filter(([id, s]) => s?.escalation && s.escalation.toLowerCase() !== "none" && !dismissedEsc.has(`${id}|${selectedWeek}`))
    .map(([id, s]) => ({ id, mgr: MANAGERS[id].label, text: s.escalation, weekKey: selectedWeek }));

  function Pips({ val }) {
    if (!val) return <span style={{ fontFamily: "IBM Plex Mono", fontSize: 10, color: "var(--ink4)" }}>—</span>;
    return <div className="pips">{[1,2,3,4,5].map(n => <div key={n} className={`pip${n <= val ? " on" : ""}`} />)}<span style={{ fontFamily: "IBM Plex Mono", fontSize: 10, color: "var(--ink4)", marginLeft: 6 }}>{val}/5</span></div>;
  }

  // Brief review card inline (submissions tab — collapsible)
  if (loading && oiLoading) return <div className="screen screen-center"><div className="wrap"><p style={{ color: "var(--ink4)" }}>Loading...</p></div></div>;

  return (
    <div className="screen"><div className="wrap-wide">

      {dismissConfirm && (
        <ConfirmModal
          title="Dismiss this escalation?"
          body={`"${dismissConfirm.text?.slice(0, 100)}..." — This will be permanently dismissed and will not return.`}
          confirmLabel="Dismiss Permanently"
          confirmStyle={{ background: "var(--warn)" }}
          onConfirm={handleDismissEsc}
          onCancel={() => setDismissConfirm(null)}
        />
      )}

      {deleteTarget && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,0.5)", zIndex: 1000, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: "#fff", borderRadius: 6, padding: 32, maxWidth: 400, width: "100%", boxShadow: "0 8px 32px rgba(0,0,0,.2)" }}>
            <div style={{ fontFamily: "IBM Plex Mono, monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".1em", color: "var(--warn)", marginBottom: 10 }}>Confirm Deletion</div>
            <div style={{ fontSize: 16, fontWeight: 700, color: "var(--ink)", marginBottom: 8 }}>Delete {MANAGERS[deleteTarget].label}'s submission?</div>
            <div style={{ fontSize: 13, color: "var(--ink4)", marginBottom: 24 }}>This cannot be undone. The manager will be able to resubmit for {selectedWeekLabel}.</div>
            <div style={{ display: "flex", gap: 10 }}>
              <button className="btn" style={{ background: "var(--warn)", flex: 1 }} onClick={() => handleDelete(deleteTarget)} disabled={deleting}>{deleting ? "Deleting..." : "Yes, Delete"}</button>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setDeleteTarget(null)} disabled={deleting}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      <div className="dash-top">
        <div>
          <div className="dash-h">Weekly Brief</div>
          <div className="dash-sub">{submitted.length} of {Object.keys(MANAGERS).length} submitted · CEO Dashboard</div>
        </div>
        <button className="logout-hdr" onClick={onLogout}>Sign out</button>
      </div>
      <HospAlerts />

      <div className="week-selector">
        <span className="week-selector-label">Viewing week of</span>
        <select value={selectedWeek} onChange={handleWeekChange}>
          {WEEK_OPTIONS.map((w, i) => <option key={w.key} value={w.key}>{w.label}{i === 0 ? " (current)" : ""}</option>)}
        </select>
      </div>

      <div className="dash-tabs">
        {[["overview","Overview"],["openitems","Action Items"],["submissions","Brief Submissions"],["strategy","Ownership Strategy"],["manage","Manage"]].map(([k, l]) => (
          <button key={k} className={`tab${tab === k ? " on" : ""}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {tab === "overview" && (
        <div>
          <div className="sec">
            <div className="sec-head"><div className="sec-num" style={{ background: "var(--accent)" }}>✓</div><div><div className="sec-title">Submission Status — {selectedWeekLabel}</div></div></div>
            <div className="status-grid">
              {Object.entries(MANAGERS).map(([id, m]) => (
                <div key={id} className={`status-card ${subs[id] ? "ok" : "missing"}`}>
                  <div className="status-name">{m.label.split(" ")[0]}</div>
                  <div className="status-role">{m.role}</div>
                  <span className={`badge ${subs[id] ? "badge-g" : "badge-r"}`}>{subs[id] ? "Submitted" : "Missing"}</span>
                </div>
              ))}
            </div>
            {missing.length > 0 && <div className="err" style={{ marginTop: 0 }}>Missing: {missing.map(id => MANAGERS[id].label).join(", ")}</div>}
          </div>

          {allEsc.length > 0 && (
            <div className="sec">
              <div className="sec-head"><div className="sec-num" style={{ background: "var(--warn)" }}>↑</div><div><div className="sec-title">Ownership Decisions Required</div></div></div>
              {allEsc.map((e, i) => (
                <div key={i} className="sum-row">
                  <div className="sum-mgr">{e.mgr.split(" ")[0]}</div>
                  <div className="sum-issue">{e.text.slice(0, 140)}{e.text.length > 140 ? "..." : ""}</div>
                  <span className="badge badge-r">Decision</span>
                  <button onClick={() => setDismissConfirm({ id: e.id, weekKey: e.weekKey, text: e.text })} style={{ marginLeft: "auto", padding: "3px 10px", fontSize: 11, fontFamily: "'IBM Plex Mono', monospace", background: "none", border: "1px solid var(--border)", borderRadius: 3, cursor: "pointer", color: "var(--ink4)", whiteSpace: "nowrap" }}>Dismiss</button>
                </div>
              ))}
            </div>
          )}

          {allEsc.length === 0 && <div className="empty">No escalations this week.</div>}
        </div>
      )}

      {tab === "openitems" && (
        <div>
          <GranolaQueue onApprove={handleGranolaApprove} />
          <CEOTaskList onConvertToThread={(item) => handleConvertTaskToThread("ceo", item)} refreshKey={granolaRefreshKey} />
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".1em", color: "var(--ink4)", marginBottom: 12 }}>Manager Action Items</div>
          {oiLoading ? <div className="empty">Loading open items...</div> : (
            Object.keys(MANAGERS).map(id => (
              <OIManagerCard
                key={id} id={id} allOpenItems={allOpenItems}
                newItemText={newItemText} setNewItemText={setNewItemText}
                newItemDue={newItemDue} setNewItemDue={setNewItemDue}
                newItemErr={newItemErr}
                devFocuses={devFocuses} setDevFocuses={setDevFocuses} focusSaved={focusSaved}
                ceoNotes={ceoNotes} setCeoNotes={setCeoNotes} noteSaved={noteSaved}
                handleToggleOI={handleToggleOI} handleDeleteOI={handleDeleteOI} handleAddOI={handleAddOI}
                handleSaveDevFocus={handleSaveDevFocus} handleSaveCEONote={handleSaveCEONote} handleUpdateOI={handleUpdateOI}
                onConvertToThread={(managerId, item) => handleConvertTaskToThread(managerId, item)}
              />
            ))
          )}
          {/* Ownership Partner Action Items */}
          {!oiLoading && (
            <div style={{ marginTop: 24 }}>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".1em", color: "var(--ink4)", marginBottom: 12 }}>Ownership Action Items</div>
              {Object.entries(OWNERSHIP_USERS).map(([uid, udata]) => {
                const items = (allOpenItems[uid] || []).filter(i => !i.completed);
                return (
                  <div key={uid} style={{ border: "1px solid var(--border)", borderRadius: 6, marginBottom: 12, overflow: "hidden" }}>
                    <div style={{ padding: "10px 16px", background: "var(--surface)", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <div>
                        <div style={{ fontWeight: 700, fontSize: 14, color: "var(--ink)" }}>{udata.label}</div>
                        <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "var(--ink4)", marginTop: 1 }}>{udata.role}</div>
                      </div>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "var(--ink4)" }}>{items.length} open</span>
                    </div>
                    <div style={{ padding: "8px 16px" }}>
                      {items.length === 0 && <div style={{ fontSize: 13, color: "var(--ink4)", fontStyle: "italic", padding: "4px 0" }}>No open tasks.</div>}
                      {items.map(item => {
                        const today = new Date().toISOString().split("T")[0];
                        const overdue = item.due_date && item.due_date < today;
                        return (
                          <div key={item.id} style={{ padding: "6px 0", borderBottom: "1px solid var(--border)", display: "flex", alignItems: "flex-start", gap: 8 }}>
                            <input type="checkbox" checked={false} onChange={async () => { await handleToggleOI(uid, item, "complete"); }} style={{ marginTop: 3, cursor: "pointer" }} />
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: 13, color: "var(--ink)" }}>{item.item_text}</div>
                              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                                {item.due_date && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: overdue ? "var(--warn)" : "var(--ink4)", marginTop: 1, fontWeight: overdue ? 700 : 400 }}>{overdue ? "⚠ Overdue: " : "Due: "}{item.due_date}</span>}
                                {item.created_at && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 1 }}>Created {new Date(item.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {/* Add task to this ownership user */}
                      <div style={{ marginTop: 10, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
                        <input style={{ flex: 1, minWidth: 140, fontSize: 12, padding: "4px 7px", border: "1px solid var(--border)", borderRadius: 4 }} placeholder={`Add task for ${udata.label.split(" ")[0]}...`} value={newItemText[uid] || ""} onChange={e => setNewItemText(p => ({ ...p, [uid]: e.target.value }))} onKeyDown={e => e.key === "Enter" && handleAddOI(uid)} />
                        <input type="date" style={{ fontSize: 11, padding: "4px 5px", border: "1px solid var(--border)", borderRadius: 4 }} value={newItemDue[uid] || ""} onChange={e => setNewItemDue(p => ({ ...p, [uid]: e.target.value }))} />
                        <button className="btn" style={{ padding: "5px 12px", fontSize: 11 }} onClick={() => handleAddOI(uid)}>Add</button>
                      </div>
                      {newItemErr[uid] && <div className="err" style={{ marginTop: 4 }}>{newItemErr[uid]}</div>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {tab === "submissions" && (
        <div>{Object.keys(MANAGERS).map(id => <MgrBriefCard key={id} id={id} sub={subs[id]} selectedWeek={selectedWeek} ceoNotes={ceoNotes} setCeoNotes={setCeoNotes} noteSaved={noteSaved} handleSaveCEONote={handleSaveCEONote} canEdit={true} onSaveEdit={handleUpdateSub} />)}</div>
      )}

      {tab === "strategy" && (
        <div>
          {convertModal && (
            <div className="convert-modal-backdrop">
              <div className="convert-modal">
                <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, color: "var(--ink)", marginBottom: 4 }}>Convert to Task</div>
                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "var(--ink4)", marginBottom: 18, textTransform: "uppercase", letterSpacing: ".08em" }}>From: {convertModal.threadTitle}</div>
                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: "block", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)", marginBottom: 5 }}>Task text</label>
                  <input type="text" value={convertModal.taskText} onChange={e => setConvertModal(p => ({ ...p, taskText: e.target.value }))} style={{ width: "100%", padding: "9px 11px", border: "1px solid var(--border)", borderRadius: 4, fontFamily: "'Source Sans 3', sans-serif", fontSize: 13, color: "var(--ink)", background: "#fff", outline: "none" }} />
                </div>
                <div style={{ marginBottom: 12 }}>
                  <label style={{ display: "block", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)", marginBottom: 5 }}>Assign to</label>
                  <select value={convertModal.assigneeId} onChange={e => setConvertModal(p => ({ ...p, assigneeId: e.target.value }))} style={{ width: "100%", padding: "9px 11px", border: "1px solid var(--border)", borderRadius: 4, fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "var(--ink)", background: "#fff", outline: "none" }}>
                    <option value="ceo">Sven (CEO)</option>
                    {Object.entries(MANAGERS).map(([id, m]) => <option key={id} value={id}>{m.label} — {m.role}</option>)}
                  </select>
                </div>
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: "block", fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink4)", marginBottom: 5 }}>Due date (optional)</label>
                  <input type="date" value={convertModal.dueDate || ""} onChange={e => setConvertModal(p => ({ ...p, dueDate: e.target.value }))} style={{ padding: "8px 10px", border: "1px solid var(--border)", borderRadius: 4, fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "var(--ink)", background: "#fff", outline: "none" }} />
                </div>
                <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
                  <button onClick={() => setConvertModal(null)} style={{ padding: "8px 16px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff", fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, cursor: "pointer", color: "var(--ink3)" }}>Cancel</button>
                  <button onClick={handleConvertThreadToTask} disabled={!convertModal.taskText.trim()} style={{ padding: "8px 16px", border: "none", borderRadius: 4, background: "var(--blue)", color: "#fff", fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, cursor: "pointer" }}>Create Task &amp; Archive Thread</button>
                </div>
              </div>
            </div>
          )}

          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
            <div>
              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, color: "var(--ink)" }}>Ownership Strategy</div>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "#8a7ab0", marginTop: 3 }}>Strategic threads — feed the Wednesday ownership agenda. Keep under ~10 active.</div>
            </div>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              <button className="tn-csv-btn" onClick={handleExportThreadsMD} title="Export all threads and notes as a readable Markdown file">↓ Export</button>
              <button className="st-add-btn" onClick={() => { setAddThreadOpen(o => !o); setAddThreadErr(""); }}>{addThreadOpen ? "Cancel" : "+ Add Thread"}</button>
            </div>
          </div>

          <PendingThreadNotesQueue />

          {addThreadOpen && (
            <div className="st-add-panel">
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".1em", color: "#6b4fbb", marginBottom: 14, fontWeight: 500 }}>New Strategic Thread</div>
              {addThreadErr && <div style={{ color: "var(--warn)", fontSize: 12, marginBottom: 8 }}>{addThreadErr}</div>}
              <input className="st-input" placeholder="Thread title (e.g. New Location — Site Evaluation)" value={newThread.title} onChange={e => { setNewThread(p => ({ ...p, title: e.target.value })); setAddThreadErr(""); }} />
              <textarea className="st-textarea" placeholder="Description / current context (optional)" value={newThread.description} onChange={e => setNewThread(p => ({ ...p, description: e.target.value }))} />
              <textarea className="st-textarea" placeholder="Open questions ownership needs to answer (optional)" value={newThread.openQuestions} onChange={e => setNewThread(p => ({ ...p, openQuestions: e.target.value }))} />
              <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "#8a7ab0", textTransform: "uppercase", letterSpacing: ".08em" }}>Horizon</span>
                  <select value={newThread.horizon} onChange={e => setNewThread(p => ({ ...p, horizon: e.target.value }))} style={{ padding: "6px 10px", border: "1px solid #c4b5e8", borderRadius: 4, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "var(--ink)", background: "#fff", outline: "none" }}>
                    <option value="long_term">Long-term (months to years)</option>
                    <option value="near_term">Near-term (weeks to months)</option>
                  </select>
                </div>
                <button className="st-add-btn" onClick={handleAddThread} disabled={addingThread}>{addingThread ? "Adding..." : "Add Thread"}</button>
              </div>
            </div>
          )}

          {threadsLoading ? <div className="st-empty">Loading threads...</div> : (() => {
            const pendingThreads  = threads.filter(t => t.status === "pending");
            const activeThreads   = threads.filter(t => t.status === "active");
            const pausedThreads   = threads.filter(t => t.status === "paused");
            const archivedThreads = threads.filter(t => ["complete","cancelled","closed"].includes(t.status));
            const statusLabel = { complete: "Complete", cancelled: "Cancelled", closed: "Closed" };
            return (
              <div>
                {/* ── PENDING ── */}
                {pendingThreads.length > 0 && (
                  <div style={{ marginBottom: 28 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".12em", color: "#92400e", fontWeight: 600 }}>Pending Approval</span>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, padding: "2px 8px", background: "#fef3c7", color: "#92400e", borderRadius: 3 }}>{pendingThreads.length}</span>
                    </div>
                    {pendingThreads.map(t => (
                      <PendingThreadCard
                        key={t.id}
                        thread={t}
                        onAccept={handleAcceptThread}
                        onDelete={(id) => { if (window.confirm(`Delete "${t.title}"? This cannot be undone.`)) handleDeleteThread(id); }}
                      />
                    ))}
                  </div>
                )}

                {/* ── ACTIVE ── */}
                <div style={{ marginBottom: 28 }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                    <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".12em", color: "#1a4a0e", fontWeight: 600 }}>Active</span>
                    <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, padding: "2px 8px", background: "#ceebc3", color: "#1a4a0e", borderRadius: 3 }}>{activeThreads.length}</span>
                  </div>
                  {activeThreads.length === 0 ? (
                    <div className="st-empty" style={{ padding: "24px 20px" }}>
                      <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 16, fontWeight: 700, color: "#6b4fbb", marginBottom: 6 }}>No active threads</div>
                      <div style={{ fontSize: 13, lineHeight: 1.6 }}>Add one above or approve a pending thread.</div>
                    </div>
                  ) : activeThreads.map(t => (
                    <StrategyThreadCard key={t.id} thread={t}
                      onStatusChange={handleThreadStatus}
                      onThreadUpdated={handleThreadUpdated}
                      onConvert={(id, title) => setConvertModal({ threadId: id, threadTitle: title, taskText: title, assigneeId: "ceo", dueDate: "" })}
                    />
                  ))}
                </div>

                {/* ── PAUSED ── */}
                {pausedThreads.length > 0 && (
                  <div style={{ marginBottom: 28 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".12em", color: "#92400e", fontWeight: 600 }}>Paused</span>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, padding: "2px 8px", background: "#fef3c7", color: "#92400e", borderRadius: 3 }}>{pausedThreads.length}</span>
                    </div>
                    {pausedThreads.map(t => (
                      <StrategyThreadCard key={t.id} thread={t}
                        onStatusChange={handleThreadStatus}
                        onThreadUpdated={handleThreadUpdated}
                        onConvert={(id, title) => setConvertModal({ threadId: id, threadTitle: title, taskText: title, assigneeId: "ceo", dueDate: "" })}
                      />
                    ))}
                  </div>
                )}

                {/* ── ARCHIVE (complete / cancelled / closed) ── */}
                {archivedThreads.length > 0 && (
                  <div>
                    <div className="st-group-header" onClick={() => setArchiveOpen(o => !o)}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="st-group-label">Archive</span>
                        <span className="st-group-count">{archivedThreads.length} thread{archivedThreads.length !== 1 ? "s" : ""}</span>
                      </div>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "var(--ink4)" }}>{archiveOpen ? "▲" : "▼"}</span>
                    </div>
                    {archiveOpen && archivedThreads.map(t => (
                      <div key={t.id} className="st-archived-card">
                        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, fontWeight: 700, color: "var(--ink3)" }}>{t.title}</div>
                              <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, padding: "2px 7px", borderRadius: 3, background: t.status === "complete" ? "#dbeafe" : "#f3f4f6", color: t.status === "complete" ? "#1d4ed8" : "#6b7280", textTransform: "uppercase", letterSpacing: ".06em" }}>{statusLabel[t.status] || t.status}</span>
                            </div>
                            <div className="st-updated">{new Date(t.updated_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</div>
                            {t.description && <div style={{ fontSize: 13, color: "var(--ink3)", marginTop: 6, lineHeight: 1.5 }}>{t.description}</div>}
                          </div>
                          <button className="st-btn st-btn-open" style={{ flexShrink: 0 }} onClick={() => handleThreadStatus(t.id, "active")}>Reactivate</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })()}
        </div>
      )}

      {tab === "manage" && (
        <div>
          {manageBar("agendas", "Meeting Agendas")}
          {manageOpen.agendas && (
            <div style={{ marginBottom: 18 }}>
              <AgendaCard meetingType="ownership" highlighted={highlightMeeting === "ownership"} />
              {Object.keys(MANAGERS).map(id => <AgendaCard key={id} meetingType={id} highlighted={highlightMeeting === id} />)}
            </div>
          )}

          {manageBar("history", "Manager Submission History")}
          {manageOpen.history && Object.keys(MANAGERS).map(id => {
            const msubs = managerSubs[id] || [];
            const isOpen = expandedMgr === id;
            return (
              <div key={id} className="mgr-collapse">
                <div className="mgr-collapse-head" onClick={() => setExpandedMgr(isOpen ? null : id)}>
                  <div>
                    <div className="mgr-collapse-name">{MANAGERS[id].label}</div>
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "var(--ink4)", marginTop: 2 }}>{MANAGERS[id].role}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <button
                      onClick={e => { e.stopPropagation(); setPreviewMgr(id); }}
                      style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, padding: "4px 10px", border: "1px solid var(--blue)", borderRadius: 3, background: "#f0f4ff", color: "var(--blue)", cursor: "pointer", fontWeight: 600, letterSpacing: ".04em", textTransform: "uppercase" }}
                    >Preview Form</button>
                    <span className="mgr-collapse-count">{msubs.length} submission{msubs.length !== 1 ? "s" : ""}</span>
                    <span style={{ fontFamily: "IBM Plex Mono", fontSize: 12, color: "var(--ink4)" }}>{isOpen ? "▲" : "▼"}</span>
                  </div>
                </div>
                {isOpen && (
                  <div className="mgr-collapse-body">
                    {msubs.length === 0 && <div className="empty" style={{ padding: "12px 16px" }}>No submissions found.</div>}
                    {msubs.map(s => (
                      <div key={s.id} className="sub-row">
                        <div className="sub-week">{s.week_key}</div>
                        <button className="sub-row-btn" onClick={() => setViewSub({ managerId: id, weekKey: s.week_key, data: s.data })}>View</button>
                        <button className="sub-row-btn sub-row-del" onClick={() => setManageDelTarget({ managerId: id, weekKey: s.week_key })}>Delete</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
          {manageBar("hosp", "Hospitality Logs")}
          {manageOpen.hosp && <HospLogsManage />}
        </div>
      )}

      {viewSub && (
        <div className="sub-modal-backdrop" onClick={() => setViewSub(null)}>
          <div style={{ width: "100%", maxWidth: 680, position: "relative" }} onClick={e => e.stopPropagation()}>
            <button className="sub-modal-close" onClick={() => setViewSub(null)} style={{ top: -6, right: -6, background: "#fff", borderRadius: "50%", width: 28, height: 28, boxShadow: "0 1px 4px rgba(0,0,0,.25)" }}>✕</button>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "#fff", textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>Viewing submission — {viewSub.weekKey}</div>
            {/* Same MgrBriefCard used on the Brief Submissions tab — identical KPI grid, PW/PY
                comparisons, and cohort tables, so a past week looks exactly like the current one.
                Note editor is hidden here since CEO notes aren't week-scoped. */}
            <MgrBriefCard
              id={viewSub.managerId}
              sub={viewSub.data}
              selectedWeek={viewSub.weekKey}
              ceoNotes={ceoNotes}
              setCeoNotes={setCeoNotes}
              noteSaved={noteSaved}
              handleSaveCEONote={handleSaveCEONote}
              canEdit={true}
              onSaveEdit={handleUpdateHistorySub}
              defaultExpanded={true}
              showNoteEditor={false}
            />
          </div>
        </div>
      )}

      {previewMgr && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 200, display: "flex", flexDirection: "column" }}>
          <div style={{ background: "var(--blue)", padding: "10px 20px", display: "flex", alignItems: "center", justifyContent: "space-between", flexShrink: 0 }}>
            <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "#fff", fontWeight: 700, textTransform: "uppercase", letterSpacing: ".08em" }}>
              CEO Preview — {MANAGERS[previewMgr].label}'s Form
            </div>
            <button onClick={() => setPreviewMgr(null)} style={{ background: "rgba(255,255,255,.15)", border: "1px solid rgba(255,255,255,.3)", borderRadius: 4, color: "#fff", fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, padding: "5px 14px", cursor: "pointer", fontWeight: 600 }}>✕ Close Preview</button>
          </div>
          <div style={{ flex: 1, overflowY: "auto", background: "var(--surface)" }}>
            <ManagerForm key={previewMgr} id={previewMgr} onLogout={() => setPreviewMgr(null)} previewMode />
          </div>
        </div>
      )}

      {manageDelTarget && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.4)", zIndex: 100, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
          <div style={{ background: "#fff", borderRadius: 8, padding: 28, maxWidth: 400, width: "100%" }}>
            <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 18, fontWeight: 700, marginBottom: 10, color: "var(--ink)" }}>Delete Submission?</div>
            <div style={{ fontSize: 14, color: "var(--ink3)", marginBottom: 20, lineHeight: 1.5 }}>Delete {MANAGERS[manageDelTarget.managerId]?.label}'s brief for {manageDelTarget.weekKey}? This cannot be undone.</div>
            <div style={{ display: "flex", gap: 10, justifyContent: "flex-end" }}>
              <button onClick={() => setManageDelTarget(null)} style={{ padding: "8px 16px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff", fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, cursor: "pointer" }}>Cancel</button>
              <button onClick={() => handleManageDelete(manageDelTarget.managerId, manageDelTarget.weekKey)} disabled={manageDeleting} style={{ padding: "8px 16px", border: "none", borderRadius: 4, background: "var(--warn)", color: "#fff", fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, cursor: "pointer" }}>
                {manageDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

    </div></div>
  );
}

// ── OWNERSHIP DASHBOARD ───────────────────────────────────────────────────────
function OwnershipDashboard({ userId, onLogout }) {
  const user = OWNERSHIP_USERS[userId];
  const otherPartnerId = Object.keys(OWNERSHIP_USERS).find(id => id !== userId);
  const otherPartner = OWNERSHIP_USERS[otherPartnerId];
  const WEEK_OPTIONS = getPastWeekKeys(52);

  // ── Tab state ────────────────────────────────────────────────────────────────
  const [tab, setTab] = useState("openitems");

  // ── Action Items state ───────────────────────────────────────────────────────
  const [myItems, setMyItems] = useState([]);
  const [allMgrItems, setAllMgrItems] = useState({});
  const [oiLoading, setOiLoading] = useState(true);
  const [mgrExpanded, setMgrExpanded] = useState(null);
  const [myNewText, setMyNewText] = useState("");
  const [myNewDue, setMyNewDue] = useState("");
  const [myNewErr, setMyNewErr] = useState("");
  const [mgrNewText, setMgrNewText] = useState({});
  const [mgrNewDue, setMgrNewDue] = useState({});
  const [mgrNewErr, setMgrNewErr] = useState({});
  const [proposeText, setProposeText] = useState("");
  const [proposeDue, setProposeDue] = useState("");
  const [proposeOpen, setProposeOpen] = useState(false);
  const [proposeErr, setProposeErr] = useState("");

  // ── Brief Submissions state ──────────────────────────────────────────────────
  const [selectedWeek, setSelectedWeek] = useState(WEEK_OPTIONS[0].key);
  const [selectedWeekLabel, setSelectedWeekLabel] = useState(WEEK_OPTIONS[0].label);
  const [subs, setSubs] = useState({});
  const [subsLoading, setSubsLoading] = useState(false);
  const [ceoNotes, setCeoNotes] = useState({});
  const [noteSaved, setNoteSaved] = useState({});

  // ── Ownership Strategy state ─────────────────────────────────────────────────
  const [threads, setThreads] = useState([]);
  const [threadsLoading, setThreadsLoading] = useState(true);
  const [addThreadOpen, setAddThreadOpen] = useState(false);
  const [newThread, setNewThread] = useState({ title: "", description: "", openQuestions: "", horizon: "long_term" });
  const [addingThread, setAddingThread] = useState(false);
  const [addThreadErr, setAddThreadErr] = useState("");
  const [pausedOpen, setPausedOpen] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [convertModal, setConvertModal] = useState(null);

  const today = new Date().toISOString().split("T")[0];

  // ── Load data ────────────────────────────────────────────────────────────────
  useEffect(() => {
    logDashboardAccess(userId);
    (async () => {
      const mine = await getOpenItems(userId);
      setMyItems(mine);
      const mgrResult = {};
      for (const id of Object.keys(MANAGERS)) mgrResult[id] = await getOpenItems(id);
      setAllMgrItems(mgrResult);
      setOiLoading(false);
    })();
    // load ceo notes for brief submissions
    (async () => {
      const result = {};
      for (const id of Object.keys(MANAGERS)) { const n = await getCEONote(id); result[id] = n ? (n.note_text || "") : ""; }
      setCeoNotes(result);
    })();
    // load threads
    (async () => { setThreadsLoading(true); setThreads(await getStrategicThreads()); setThreadsLoading(false); })();
  }, [userId]);

  useEffect(() => {
    (async () => {
      setSubsLoading(true);
      const data = await getAllForWeek(selectedWeek);
      setSubs(data);
      setSubsLoading(false);
    })();
  }, [selectedWeek]);

  // ── Action Items handlers ────────────────────────────────────────────────────
  const handleAddMyTask = async () => {
    if (!myNewText.trim()) { setMyNewErr("Enter a task."); return; }
    if (!myNewDue) { setMyNewErr("Set a due date."); return; }
    const item = await addOpenItem(userId, myNewText.trim(), myNewDue, "ceo");
    if (item) { setMyItems(prev => [...prev, item]); setMyNewText(""); setMyNewDue(""); setMyNewErr(""); }
  };
  const handleCompleteMyTask = async (item) => {
    await completeOpenItem(item.id);
    setMyItems(prev => prev.map(i => i.id === item.id ? { ...i, completed: true, completed_at: new Date().toISOString() } : i));
  };
  const handleAddMgrTask = async (managerId) => {
    const text = (mgrNewText[managerId] || "").trim();
    const due = mgrNewDue[managerId] || "";
    if (!text) { setMgrNewErr(p => ({ ...p, [managerId]: "Enter a task." })); return; }
    if (!due) { setMgrNewErr(p => ({ ...p, [managerId]: "Set a due date." })); return; }
    const item = await addOpenItem(managerId, text, due, "ceo");
    if (item) {
      setAllMgrItems(prev => ({ ...prev, [managerId]: [...(prev[managerId] || []), item] }));
      setMgrNewText(p => ({ ...p, [managerId]: "" }));
      setMgrNewDue(p => ({ ...p, [managerId]: "" }));
      setMgrNewErr(p => ({ ...p, [managerId]: "" }));
    }
  };
  const handleProposeForPartner = async () => {
    if (!proposeText.trim()) { setProposeErr("Enter a task."); return; }
    if (!proposeDue) { setProposeErr("Set a due date."); return; }
    const item = await addOpenItem(otherPartnerId, proposeText.trim(), proposeDue, "ownership_proposal");
    if (item) { setProposeText(""); setProposeDue(""); setProposeOpen(false); setProposeErr(""); }
  };

  // ── Brief Submissions handlers ───────────────────────────────────────────────
  const handleWeekChange = (e) => {
    const opt = WEEK_OPTIONS.find(w => w.key === e.target.value);
    setSelectedWeek(opt.key); setSelectedWeekLabel(opt.label);
  };
  const handleSaveCEONote = async (managerId) => {
    const text = ceoNotes[managerId] || "";
    await supabase.from("ceo_notes").upsert({ manager_id: managerId, note_text: text, dismissed: false, updated_at: new Date().toISOString() }, { onConflict: "manager_id" });
    setNoteSaved(p => ({ ...p, [managerId]: true }));
    setTimeout(() => setNoteSaved(p => ({ ...p, [managerId]: false })), 2000);
  };

  // ── Ownership Strategy handlers ──────────────────────────────────────────────
  const handleThreadStatus = async (id, status) => {
    await updateStrategicThread(id, { status });
    setThreads(prev => prev.map(t => t.id === id ? { ...t, status, updated_at: new Date().toISOString() } : t));
  };
  const handleThreadUpdated = (id, patch) => {
    setThreads(prev => prev.map(t => t.id === id ? { ...t, ...patch, updated_at: new Date().toISOString() } : t));
  };
  const handleAddThread = async () => {
    if (!newThread.title.trim()) { setAddThreadErr("Title is required."); return; }
    setAddingThread(true); setAddThreadErr("");
    const t = await addStrategicThread(newThread.title.trim(), newThread.description.trim(), newThread.openQuestions.trim(), newThread.horizon);
    if (t) { setThreads(prev => [t, ...prev]); setNewThread({ title: "", description: "", openQuestions: "", horizon: "long_term" }); setAddThreadOpen(false); }
    setAddingThread(false);
  };
  const handleDeleteThread = async (id) => {
    await deleteStrategicThread(id);
    setThreads(prev => prev.filter(t => t.id !== id));
  };
  const handleAcceptThread = async (id, draft) => {
    await updateStrategicThread(id, { title: draft.title, description: draft.description || null, open_questions: draft.open_questions || null, horizon: draft.horizon, status: "active" });
    setThreads(prev => prev.map(t => t.id === id ? { ...t, ...draft, status: "active", updated_at: new Date().toISOString() } : t));
  };
  const handleConvertThreadToTask = async () => {
    if (!convertModal) return;
    const { threadId, taskText, assigneeId, dueDate } = convertModal;
    if (!taskText.trim()) return;
    const item = await addOpenItem(assigneeId, taskText.trim(), dueDate || null, "ceo");
    if (item) {
      await updateStrategicThread(threadId, { status: "closed" });
      setThreads(prev => prev.map(t => t.id === threadId ? { ...t, status: "closed", updated_at: new Date().toISOString() } : t));
    }
    setConvertModal(null);
  };
  const handleExportThreadsMD = async () => {
    const allNotesByThread = await Promise.all(threads.map(t => getThreadNotes(t.id).then(ns => ({ threadId: t.id, notes: ns }))));
    const noteMap = Object.fromEntries(allNotesByThread.map(x => [x.threadId, x.notes]));
    const fmtD = iso => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    const fmtDT = iso => new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit" });
    const TYPE_ICON = { question: "❓", decision: "✅", note: "📋" };
    let md = `# Biggers Market — Ownership Strategy Threads\n*Exported ${fmtD(new Date().toISOString())}*\n\n`;
    for (const t of threads) {
      md += `---\n\n## ${t.title}\n`;
      md += `**Status:** ${t.status.charAt(0).toUpperCase() + t.status.slice(1)}  ·  **Horizon:** ${t.horizon === "near_term" ? "Near-term" : "Long-term"}\n\n`;
      if (t.description) md += `**Context:** ${t.description}\n\n`;
      const allNotes = noteMap[t.id] || [];
      const topics = allNotes.filter(n => !n.parent_id);
      const repliesByTopic = allNotes.reduce((acc, n) => { if (n.parent_id) { (acc[n.parent_id] = acc[n.parent_id] || []).push(n); } return acc; }, {});
      if (topics.length > 0) {
        md += `### Knowledge Log\n\n`;
        for (const n of topics) {
          const icon = TYPE_ICON[n.note_type] || "•";
          const typeLabel = n.note_type === "question" ? (n.resolved ? "Question — answered" : "Question — open") : n.note_type === "decision" ? "Decision" : "Note";
          md += `**${icon} ${typeLabel}** — ${fmtDT(n.created_at)}\n${n.note_text}\n`;
          if (n.resolved && n.resolved_answer) md += `> ✓ **Answer:** ${n.resolved_answer}\n`;
          const replies = repliesByTopic[n.id] || [];
          for (const r of replies) md += `  > ↳ ${fmtDT(r.created_at)}: ${r.note_text}\n`;
          md += "\n";
        }
      }
      if (t.last_advisor_note) md += `### Advisor Note\n${t.last_advisor_note}\n\n`;
    }
    const blob = new Blob([md], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = `biggers-strategy-${new Date().toISOString().slice(0,10)}.md`; a.click();
    URL.revokeObjectURL(url);
  };

  const activeMyItems = myItems.filter(i => !i.completed);
  const statusLabel = { active: "Active", paused: "Paused", complete: "Complete", cancelled: "Cancelled", closed: "Closed", pending: "Pending" };
  const pendingThreads  = threads.filter(t => t.status === "pending");
  const activeThreads   = threads.filter(t => t.status === "active");
  const pausedThreads   = threads.filter(t => t.status === "paused");
  const archivedThreads = threads.filter(t => ["complete","cancelled","closed"].includes(t.status));

  return (
    <div className="screen"><div className="wrap-wide">
      <div className="dash-top">
        <div>
          <div className="dash-h">{user.label}</div>
          <div className="dash-sub">Ownership Partner · Biggers Market</div>
        </div>
        <button className="logout-hdr" onClick={onLogout}>Sign out</button>
      </div>

      <div className="dash-tabs">
        {[["openitems","Action Items"],["submissions","Brief Submissions"],["strategy","Ownership Strategy"]].map(([k, l]) => (
          <button key={k} className={`tab${tab === k ? " on" : ""}`} onClick={() => setTab(k)}>{l}</button>
        ))}
      </div>

      {/* ══ ACTION ITEMS TAB ══ */}
      {tab === "openitems" && (
        <div>
          {/* My Tasks */}
          <div className="sec">
            <div className="sec-head">
              <div className="sec-num" style={{ background: "var(--accent)" }}>✓</div>
              <div><div className="sec-title">Your Action Items</div></div>
            </div>
            {activeMyItems.length === 0 && <div className="empty">No open tasks.</div>}
            {activeMyItems.map(item => {
              const overdue = item.due_date && item.due_date < today;
              return (
                <div key={item.id} style={{ display: "flex", alignItems: "flex-start", gap: 10, padding: "8px 0", borderBottom: "1px solid var(--border)" }}>
                  <input type="checkbox" checked={false} onChange={() => handleCompleteMyTask(item)} style={{ marginTop: 3, cursor: "pointer" }} />
                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 14, color: "var(--ink)", lineHeight: 1.4 }}>{item.item_text}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                      {item.due_date && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: overdue ? "var(--warn)" : "var(--ink4)", marginTop: 2, fontWeight: overdue ? 700 : 400 }}>{overdue ? "⚠ Overdue: " : "Due: "}{item.due_date}</span>}
                      {item.created_at && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 2 }}>Created {new Date(item.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
                    </div>
                  </div>
                </div>
              );
            })}
            <div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
              <input style={{ flex: 1, minWidth: 160, fontSize: 13, padding: "6px 8px", border: "1px solid var(--border)", borderRadius: 4 }} placeholder="Add a task for yourself..." value={myNewText} onChange={e => setMyNewText(e.target.value)} onKeyDown={e => e.key === "Enter" && handleAddMyTask()} />
              <input type="date" style={{ fontSize: 12, padding: "6px 6px", border: "1px solid var(--border)", borderRadius: 4 }} value={myNewDue} onChange={e => setMyNewDue(e.target.value)} />
              <button className="btn" style={{ padding: "6px 14px" }} onClick={handleAddMyTask}>Add</button>
            </div>
            {myNewErr && <div className="err" style={{ marginTop: 4 }}>{myNewErr}</div>}
            {/* Propose for other partner */}
            <div style={{ marginTop: 16, borderTop: "1px dashed var(--border)", paddingTop: 14 }}>
              <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".1em", color: "var(--ink4)", marginBottom: 8 }}>
                Propose a task for {otherPartner.label.split(" ")[0]} — goes to Sven for approval
              </div>
              {!proposeOpen ? (
                <button onClick={() => setProposeOpen(true)} style={{ fontSize: 12, padding: "5px 12px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff", color: "var(--ink3)", cursor: "pointer" }}>
                  + Propose task for {otherPartner.label.split(" ")[0]}
                </button>
              ) : (
                <div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
                    <input style={{ flex: 1, minWidth: 160, fontSize: 13, padding: "6px 8px", border: "1px solid var(--border)", borderRadius: 4 }} placeholder={`Task for ${otherPartner.label.split(" ")[0]}...`} value={proposeText} onChange={e => setProposeText(e.target.value)} />
                    <input type="date" style={{ fontSize: 12, padding: "6px 6px", border: "1px solid var(--border)", borderRadius: 4 }} value={proposeDue} onChange={e => setProposeDue(e.target.value)} />
                    <button className="btn" style={{ padding: "6px 14px" }} onClick={handleProposeForPartner}>Submit</button>
                    <button onClick={() => { setProposeOpen(false); setProposeErr(""); }} style={{ fontSize: 12, padding: "5px 10px", border: "1px solid var(--border)", borderRadius: 4, background: "#fff", color: "var(--ink3)", cursor: "pointer" }}>Cancel</button>
                  </div>
                  {proposeErr && <div className="err" style={{ marginTop: 4 }}>{proposeErr}</div>}
                </div>
              )}
            </div>
          </div>

          {/* Manager Action Items */}
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".1em", color: "var(--ink4)", marginBottom: 12 }}>Manager Action Items</div>
          {oiLoading ? <div className="empty">Loading...</div> : Object.keys(MANAGERS).map(id => {
            const mgr = MANAGERS[id];
            const items = allMgrItems[id] || [];
            const active = items.filter(i => !i.completed);
            const isOpen = mgrExpanded === id;
            return (
              <div key={id} className="mgr-collapse">
                <div className="mgr-collapse-head" onClick={() => setMgrExpanded(isOpen ? null : id)}>
                  <div>
                    <div className="mgr-collapse-name">{mgr.label}</div>
                    <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "var(--ink4)", marginTop: 2 }}>{mgr.role}</div>
                  </div>
                  <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    <span className="mgr-collapse-count">{active.length} open</span>
                    <span style={{ fontFamily: "IBM Plex Mono", fontSize: 12, color: "var(--ink4)" }}>{isOpen ? "▲" : "▼"}</span>
                  </div>
                </div>
                {isOpen && (
                  <div className="mgr-collapse-body">
                    {active.length === 0 && <div className="empty" style={{ padding: "10px 16px" }}>No open tasks.</div>}
                    {active.map(item => {
                      const overdue = item.due_date && item.due_date < today;
                      return (
                        <div key={item.id} style={{ padding: "8px 16px", borderBottom: "1px solid var(--border)" }}>
                          <div style={{ fontSize: 13, color: "var(--ink)", lineHeight: 1.4 }}>{item.item_text}</div>
                          <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                            {item.due_date && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: overdue ? "var(--warn)" : "var(--ink4)", marginTop: 2, fontWeight: overdue ? 700 : 400 }}>{overdue ? "⚠ Overdue: " : "Due: "}{item.due_date}</span>}
                            {item.created_at && <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, color: "var(--ink4)", marginTop: 2 }}>Created {new Date(item.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric" })}</span>}
                          </div>
                        </div>
                      );
                    })}
                    <div style={{ padding: "10px 16px", borderTop: "1px solid var(--border)", display: "flex", gap: 8, flexWrap: "wrap", alignItems: "flex-end" }}>
                      <input style={{ flex: 1, minWidth: 140, fontSize: 12, padding: "4px 7px", border: "1px solid var(--border)", borderRadius: 4 }} placeholder="Add task..." value={mgrNewText[id] || ""} onChange={e => setMgrNewText(p => ({ ...p, [id]: e.target.value }))} onKeyDown={e => e.key === "Enter" && handleAddMgrTask(id)} />
                      <input type="date" style={{ fontSize: 11, padding: "4px 5px", border: "1px solid var(--border)", borderRadius: 4 }} value={mgrNewDue[id] || ""} onChange={e => setMgrNewDue(p => ({ ...p, [id]: e.target.value }))} />
                      <button className="btn" style={{ padding: "5px 12px", fontSize: 11 }} onClick={() => handleAddMgrTask(id)}>Add</button>
                    </div>
                    {mgrNewErr[id] && <div className="err" style={{ padding: "0 16px 8px" }}>{mgrNewErr[id]}</div>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* ══ BRIEF SUBMISSIONS TAB ══ */}
      {tab === "submissions" && (
        <div>
          <div className="week-selector">
            <span className="week-selector-label">Viewing week of</span>
            <select value={selectedWeek} onChange={handleWeekChange}>
              {WEEK_OPTIONS.map((w, i) => <option key={w.key} value={w.key}>{w.label}{i === 0 ? " (current)" : ""}</option>)}
            </select>
          </div>
          {subsLoading ? <div className="empty">Loading submissions...</div> : (
            <div>{Object.keys(MANAGERS).map(id => (
              <MgrBriefCard key={id} id={id} sub={subs[id]} selectedWeek={selectedWeek}
                ceoNotes={ceoNotes} setCeoNotes={setCeoNotes}
                noteSaved={noteSaved} handleSaveCEONote={handleSaveCEONote} />
            ))}</div>
          )}
        </div>
      )}

      {/* ══ OWNERSHIP STRATEGY TAB ══ */}
      {tab === "strategy" && (() => {
        return (
          <div>
            <PendingThreadNotesQueue />

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 20 }}>
              <div>
                <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 20, fontWeight: 700, color: "var(--ink)" }}>Ownership Strategy</div>
                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "#8a7ab0", marginTop: 3 }}>Strategic threads — feed the Wednesday ownership agenda. Keep under ~10 active.</div>
              </div>
              <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                <button className="tn-csv-btn" onClick={handleExportThreadsMD} title="Export all threads as Markdown">↓ Export</button>
                <button className="st-add-btn" onClick={() => { setAddThreadOpen(o => !o); setAddThreadErr(""); }}>{addThreadOpen ? "Cancel" : "+ Add Thread"}</button>
              </div>
            </div>

            {addThreadOpen && (
              <div className="st-add-panel">
                <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".1em", color: "#6b4fbb", marginBottom: 14, fontWeight: 500 }}>New Strategic Thread</div>
                {addThreadErr && <div style={{ color: "var(--warn)", fontSize: 12, marginBottom: 8 }}>{addThreadErr}</div>}
                <input className="st-input" placeholder="Thread title" value={newThread.title} onChange={e => { setNewThread(p => ({ ...p, title: e.target.value })); setAddThreadErr(""); }} />
                <textarea className="st-textarea" placeholder="Description / context (optional)" value={newThread.description} onChange={e => setNewThread(p => ({ ...p, description: e.target.value }))} />
                <div style={{ display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, color: "#8a7ab0", textTransform: "uppercase", letterSpacing: ".08em" }}>Horizon</span>
                    <select value={newThread.horizon} onChange={e => setNewThread(p => ({ ...p, horizon: e.target.value }))} style={{ padding: "6px 10px", border: "1px solid #c4b5e8", borderRadius: 4, fontFamily: "'IBM Plex Mono', monospace", fontSize: 11, color: "var(--ink)", background: "#fff" }}>
                      <option value="long_term">Long-term (months to years)</option>
                      <option value="near_term">Near-term (weeks to months)</option>
                    </select>
                  </div>
                  <button className="btn" style={{ background: "#6b4fbb" }} onClick={handleAddThread} disabled={addingThread}>{addingThread ? "Adding…" : "Add Thread"}</button>
                </div>
              </div>
            )}

            {threadsLoading ? <div className="empty">Loading threads...</div> : (
              <div>
                {/* Pending */}
                {pendingThreads.length > 0 && (
                  <div style={{ marginBottom: 24 }}>
                    <div className="st-group-header" style={{ background: "#fffbeb", borderColor: "#fde68a" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="st-group-label" style={{ color: "#92400e" }}>Pending Review</span>
                        <span className="st-group-count">{pendingThreads.length}</span>
                      </div>
                    </div>
                    {pendingThreads.map(t => (
                      <PendingThreadCard key={t.id} thread={t}
                        onAccept={(draft) => handleAcceptThread(t.id, draft)}
                        onDelete={() => handleDeleteThread(t.id)} />
                    ))}
                  </div>
                )}

                {/* Active */}
                {activeThreads.length > 0 && (
                  <div style={{ marginBottom: 24 }}>
                    <div className="st-group-header">
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="st-group-label">Active</span>
                        <span className="st-group-count">{activeThreads.length} thread{activeThreads.length !== 1 ? "s" : ""}</span>
                      </div>
                    </div>
                    {activeThreads.map(t => (
                      <StrategyThreadCard key={t.id} thread={t}
                        onStatusChange={handleThreadStatus}
                        onThreadUpdated={handleThreadUpdated}
                        onConvert={(id, title) => setConvertModal({ threadId: id, threadTitle: title, taskText: title, assigneeId: "ceo", dueDate: "" })}
                      />
                    ))}
                  </div>
                )}

                {/* Paused */}
                {pausedThreads.length > 0 && (
                  <div style={{ marginBottom: 24 }}>
                    <div className="st-group-header" onClick={() => setPausedOpen(o => !o)} style={{ cursor: "pointer" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="st-group-label">Paused</span>
                        <span className="st-group-count">{pausedThreads.length}</span>
                      </div>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "var(--ink4)" }}>{pausedOpen ? "▲" : "▼"}</span>
                    </div>
                    {pausedOpen && pausedThreads.map(t => (
                      <StrategyThreadCard key={t.id} thread={t}
                        onStatusChange={handleThreadStatus}
                        onThreadUpdated={handleThreadUpdated}
                        onConvert={(id, title) => setConvertModal({ threadId: id, threadTitle: title, taskText: title, assigneeId: "ceo", dueDate: "" })}
                      />
                    ))}
                  </div>
                )}

                {/* Archive */}
                {archivedThreads.length > 0 && (
                  <div>
                    <div className="st-group-header" onClick={() => setArchiveOpen(o => !o)} style={{ cursor: "pointer" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <span className="st-group-label">Archive</span>
                        <span className="st-group-count">{archivedThreads.length}</span>
                      </div>
                      <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 12, color: "var(--ink4)" }}>{archiveOpen ? "▲" : "▼"}</span>
                    </div>
                    {archiveOpen && archivedThreads.map(t => (
                      <div key={t.id} className="st-archived-card">
                        <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 12 }}>
                          <div style={{ flex: 1 }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 3 }}>
                              <div style={{ fontFamily: "'Playfair Display', serif", fontSize: 15, fontWeight: 700, color: "var(--ink3)" }}>{t.title}</div>
                              <span style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, padding: "2px 7px", borderRadius: 3, background: t.status === "complete" ? "#dbeafe" : "#f3f4f6", color: t.status === "complete" ? "#1d4ed8" : "#6b7280", textTransform: "uppercase", letterSpacing: ".06em" }}>{statusLabel[t.status] || t.status}</span>
                            </div>
                            {t.description && <div style={{ fontSize: 13, color: "var(--ink3)", marginTop: 6, lineHeight: 1.5 }}>{t.description}</div>}
                          </div>
                          <button className="st-btn st-btn-open" style={{ flexShrink: 0 }} onClick={() => handleThreadStatus(t.id, "active")}>Reactivate</button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeThreads.length === 0 && pendingThreads.length === 0 && pausedThreads.length === 0 && (
                  <div className="empty">No active threads. Add one above.</div>
                )}
              </div>
            )}

            {/* Convert thread → task modal */}
            {convertModal && (
              <div style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", zIndex: 200, display: "flex", alignItems: "center", justifyContent: "center", padding: 20 }}>
                <div style={{ background: "#fff", borderRadius: 8, padding: 28, maxWidth: 440, width: "100%", boxShadow: "0 8px 32px rgba(0,0,0,.2)" }}>
                  <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".1em", color: "#6b4fbb", marginBottom: 14 }}>Convert Thread to Task</div>
                  <div style={{ fontSize: 13, color: "var(--ink3)", marginBottom: 12 }}>Thread: <strong>{convertModal.threadTitle}</strong></div>
                  <input style={{ width: "100%", fontSize: 13, padding: "7px 9px", border: "1px solid var(--border)", borderRadius: 4, marginBottom: 10, boxSizing: "border-box" }} placeholder="Task description" value={convertModal.taskText} onChange={e => setConvertModal(p => ({ ...p, taskText: e.target.value }))} />
                  <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
                    <select value={convertModal.assigneeId} onChange={e => setConvertModal(p => ({ ...p, assigneeId: e.target.value }))} style={{ fontSize: 12, padding: "5px 8px", border: "1px solid var(--border)", borderRadius: 4 }}>
                      <option value="ceo">Sven (CEO)</option>
                      {Object.entries(MANAGERS).map(([id, m]) => <option key={id} value={id}>{m.label.split(" ")[0]}</option>)}
                    </select>
                    <input type="date" style={{ fontSize: 12, padding: "5px 6px", border: "1px solid var(--border)", borderRadius: 4 }} value={convertModal.dueDate} onChange={e => setConvertModal(p => ({ ...p, dueDate: e.target.value }))} />
                  </div>
                  <div style={{ display: "flex", gap: 10 }}>
                    <button className="btn" style={{ flex: 1, background: "#6b4fbb" }} onClick={handleConvertThreadToTask}>Create Task</button>
                    <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setConvertModal(null)}>Cancel</button>
                  </div>
                </div>
              </div>
            )}
          </div>
        );
      })()}

    </div></div>
  );
}

// ── HOSPITALITY LOGS ──────────────────────────────────────────────────────────
// Location PINs gate the QR upload screen.
const HOSP_LOCATIONS = {
  ms: { label: "Market Street",       pin: "4101" },
  cb: { label: "Carolina Beach Road", pin: "4102" },
};
const GM_LOCATION = { tamara: "ms", quinn: "cb" };
const HOSP_BUCKET = "hospitality-logs";
const HOSP_RESPONSE_Q = { id: "hosp_response", label: "What is your response to last week's hospitality summary? Who are you coaching, what are you changing, or why does nothing need to change?", type: "textarea", placeholder: "Be specific. Name the person, the miss, and what you will do this week." };

const pad2 = (n) => String(n).padStart(2, "0");
const ymd = (d) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
const fmtShortDay = (s) => new Date(s + "T00:00:00").toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
const fmtTime = (t) => { if (!t) return ""; const [h, m] = t.split(":").map(Number); return `${h % 12 || 12}:${pad2(m)} ${h < 12 ? "AM" : "PM"}`; };
const briefMonday = () => { const now = new Date(); const base = now.getDay() === 0 ? new Date(now.getTime() + 86400000) : now; return getWeekBounds(base).monday; };
const mondayForWeekKey = (key) => { const now = new Date(); for (let i = -1; i < 110; i++) { const d = new Date(now); d.setDate(d.getDate() - i * 7); const m = getWeekBounds(d).monday; if (weekKeyFromMonday(m) === key) return m; } return getWeekBounds(now).monday; };
// Hospitality week runs Sunday to Saturday and is reviewed in the brief for the following Monday.
const hospRange = (monday) => { const s = new Date(monday); s.setDate(s.getDate() - 8); const e = new Date(monday); e.setDate(e.getDate() - 2); return { start: ymd(s), end: ymd(e), label: `${fmtShortDay(ymd(s))} – ${fmtShortDay(ymd(e))}` }; };
const cleanName = (n) => n.trim().replace(/\s+/g, " ").split(" ").map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(" ");

async function getHospLogs(location, start, end) {
  try {
    const { data, error } = await supabase.from("hospitality_logs").select("*").eq("location", location).gte("shift_date", start).lte("shift_date", end).order("shift_date", { ascending: true });
    if (error) throw error; return data || [];
  } catch (e) { console.error(e); return []; }
}
async function hospSignedUrl(path) {
  try { const { data } = await supabase.storage.from(HOSP_BUCKET).createSignedUrl(path, 3600); return data?.signedUrl || null; } catch { return null; }
}

// ── image handling: any photo, HEIC (where the phone supports it), PNG, or PDF → compressed JPEG pages
const MAX_EDGE = 1800;
const canvasToJpeg = (c) => new Promise(r => c.toBlob(r, "image/jpeg", 0.72));
async function decodeImage(file) {
  try { return await createImageBitmap(file); } catch {}
  return await new Promise((res, rej) => { const img = new Image(); img.onload = () => res(img); img.onerror = () => rej(new Error("unreadable")); img.src = URL.createObjectURL(file); });
}
function scanEnhance(ctx, w, h) {
  const im = ctx.getImageData(0, 0, w, h); const p = im.data;
  for (let i = 0; i < p.length; i += 4) { let g = 0.299 * p[i] + 0.587 * p[i + 1] + 0.114 * p[i + 2]; g = (g - 128) * 1.35 + 140; g = g < 0 ? 0 : g > 255 ? 255 : g; p[i] = p[i + 1] = p[i + 2] = g; }
  ctx.putImageData(im, 0, 0);
}
let _pdfjs = null;
async function loadPdfJs() {
  if (_pdfjs) return _pdfjs;
  const v = "4.4.168";
  const lib = await import(/* @vite-ignore */ `https://cdn.jsdelivr.net/npm/pdfjs-dist@${v}/build/pdf.min.mjs`);
  lib.GlobalWorkerOptions.workerSrc = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${v}/build/pdf.worker.min.mjs`;
  _pdfjs = lib; return lib;
}
async function fileToJpegs(file) {
  const out = [];
  if (file.type === "application/pdf" || /\.pdf$/i.test(file.name)) {
    const pdfjs = await loadPdfJs();
    const pdf = await pdfjs.getDocument({ data: await file.arrayBuffer() }).promise;
    for (let n = 1; n <= Math.min(pdf.numPages, 8); n++) {
      const page = await pdf.getPage(n);
      const v1 = page.getViewport({ scale: 1 });
      const vp = page.getViewport({ scale: MAX_EDGE / Math.max(v1.width, v1.height) });
      const c = document.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height);
      const ctx = c.getContext("2d"); ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      out.push(await canvasToJpeg(c));
    }
    return out;
  }
  const src = await decodeImage(file);
  const w0 = src.naturalWidth || src.width, h0 = src.naturalHeight || src.height;
  const k = Math.min(1, MAX_EDGE / Math.max(w0, h0));
  const c = document.createElement("canvas"); c.width = Math.round(w0 * k); c.height = Math.round(h0 * k);
  const ctx = c.getContext("2d"); ctx.drawImage(src, 0, 0, c.width, c.height);
  scanEnhance(ctx, c.width, c.height);
  out.push(await canvasToJpeg(c));
  return out;
}

// ── QR UPLOAD SCREEN (locked: the only screen reachable from ?upload=log, ?upload=ms or ?upload=cb)
// ?upload=log is the single shared link: the PIN decides the location.
function HospUpload({ location: urlLocation }) {
  const anyLoc = urlLocation === "log";
  const [location, setLocation] = useState(anyLoc ? null : urlLocation);
  const loc = location ? HOSP_LOCATIONS[location] : null;
  const today = new Date(); const minD = new Date(); minD.setDate(minD.getDate() - 7);
  const [pinOk, setPinOk] = useState(false);
  const [pin, setPin] = useState("");
  const [date, setDate] = useState(ymd(today));
  const [name, setName] = useState("");
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [pages, setPages] = useState([]);
  const [busy, setBusy] = useState("");
  const [err, setErr] = useState("");
  const [done, setDone] = useState(null);

  const addFiles = async (files) => {
    setErr(""); setBusy("Processing...");
    const added = [];
    for (const f of Array.from(files || [])) {
      try { for (const b of await fileToJpegs(f)) added.push({ blob: b, url: URL.createObjectURL(b) }); }
      catch (e) { console.error(e); setErr(`Could not read "${f.name}". Use Take Photo instead.`); }
    }
    setPages(p => [...p, ...added].slice(0, 8)); setBusy("");
  };
  const reset = () => { setName(""); setStart(""); setEnd(""); setPages([]); setDate(ymd(new Date())); setDone(null); setErr(""); };

  const submit = async () => {
    setErr("");
    if (!name.trim()) return setErr("Type your name.");
    if (!date) return setErr("Enter the shift date.");
    if (!pages.length) return setErr("Add at least one page.");
    setBusy("Uploading...");
    try {
      const paths = [];
      for (let i = 0; i < pages.length; i++) {
        const path = `${location}/${date}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-p${i + 1}.jpg`;
        const { error } = await supabase.storage.from(HOSP_BUCKET).upload(path, pages[i].blob, { contentType: "image/jpeg" });
        if (error) throw error;
        paths.push(path);
      }
      const { error } = await supabase.from("hospitality_logs").insert({ location, shift_date: date, shift_start: start || null, shift_end: end || null, lead_name: cleanName(name), image_paths: paths, page_count: paths.length });
      if (error) throw error;
      setDone({ name: cleanName(name), date, count: paths.length });
    } catch (e) { console.error(e); setErr("Upload failed. Check your signal and tap Submit again. Your pages are still here."); }
    setBusy("");
  };

  const checkPin = () => {
    const match = anyLoc ? Object.keys(HOSP_LOCATIONS).find(k => HOSP_LOCATIONS[k].pin === pin) : (pin === loc.pin ? location : null);
    if (match) { setLocation(match); setPinOk(true); setErr(""); } else setErr("Incorrect PIN.");
  };

  if (!anyLoc && !loc) return <div className="screen screen-center"><div className="wrap"><div className="err">Unknown location. Rescan the QR code.</div></div></div>;

  if (!pinOk) return (
    <div className="screen screen-center"><div className="wrap"><div className="login-card">
      <div className="login-eyebrow">Hospitality Log{loc ? ` · ${loc.label}` : ""}</div>
      <div className="login-h1">Enter Location PIN</div>
      {err && <div className="err">{err}</div>}
      <div className="field"><input type="password" inputMode="numeric" maxLength={4} value={pin} placeholder="····" onChange={e => setPin(e.target.value)} onKeyDown={e => e.key === "Enter" && checkPin()} /></div>
      <button className="btn" onClick={checkPin}>Continue →</button>
    </div></div></div>
  );

  if (done) return (
    <div className="screen screen-center"><div className="wrap"><div className="done-card">
      <div className="done-icon">✓</div>
      <div className="done-h">Sheet Uploaded</div>
      <div className="done-p">{loc.label} · {fmtShortDay(done.date)}<br />Submitted as: {done.name} · {done.count} page{done.count !== 1 ? "s" : ""}</div>
      <button className="btn btn-ghost btn-sm" onClick={reset}>Upload another</button>
    </div></div></div>
  );

  return (
    <div className="screen"><div className="wrap"><div className="login-card">
      <div className="login-eyebrow">Hospitality Log · {loc.label}</div>
      <div className="login-h1">Upload Shift Sheet</div>
      {err && <div className="err">{err}</div>}
      <div className="field"><label className="field-label">Shift Date</label><input type="date" value={date} min={ymd(minD)} max={ymd(today)} onChange={e => setDate(e.target.value)} /></div>
      <div className="field"><label className="field-label">Your Name</label><input type="text" value={name} placeholder="First and last name" onChange={e => setName(e.target.value)} /></div>
      <div className="hosp-time-row">
        <div className="field"><label className="field-label">Shift Start</label><input type="time" value={start} onChange={e => setStart(e.target.value)} /></div>
        <div className="field"><label className="field-label">Shift End</label><input type="time" value={end} onChange={e => setEnd(e.target.value)} /></div>
      </div>
      <div className="field">
        <label className="field-label">Sheet Pages ({pages.length}/8)</label>
        <div className="hosp-btn-row">
          <label className="btn btn-ghost hosp-file-btn">Take Photo<input type="file" accept="image/*" capture="environment" hidden onChange={e => { addFiles(e.target.files); e.target.value = ""; }} /></label>
          <label className="btn btn-ghost hosp-file-btn">Scan or Choose File<input type="file" accept="image/*,.heic,.heif,application/pdf,.pdf" multiple hidden onChange={e => { addFiles(e.target.files); e.target.value = ""; }} /></label>
        </div>
        {pages.length > 0 && (
          <div className="hosp-thumbs">
            {pages.map((p, i) => (
              <div key={p.url} className="hosp-thumb"><img src={p.url} alt={`Page ${i + 1}`} /><button onClick={() => setPages(ps => ps.filter((_, j) => j !== i))}>✕</button></div>
            ))}
          </div>
        )}
      </div>
      {name.trim() && <div className="hosp-muted" style={{ marginBottom: 10 }}>Submitting as: {cleanName(name)} at {loc.label}</div>}
      <button className="btn" disabled={!!busy} onClick={submit}>{busy || "Submit Sheet ✓"}</button>
    </div></div></div>
  );
}

// Days of a Sunday to Saturday week that have a sheet, and days that do not.
function hospDays(range, logs) {
  const have = new Set(logs.map(l => l.shift_date));
  const names = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const yes = [], no = [];
  const d = new Date(range.start + "T12:00:00");
  for (let i = 0; i < 7; i++) { (have.has(ymd(d)) ? yes : no).push(names[d.getDay()]); d.setDate(d.getDate() + 1); }
  return { yes, no };
}

// Loads the saved weekly analysis, or asks hosp-weekly to write it when the week is closed
// and the saved one is missing or out of date (new sheets analyzed since).
async function hospLoadWeekly(location, range, logs, force, onWriting) {
  if (range.end >= ymd(new Date())) return { status: "open" };
  const ids = logs.filter(l => l.extraction_status === "done").map(l => l.id).sort((a, b) => a - b);
  if (!ids.length) return { status: "none" };
  try {
    const { data } = await supabase.from("hospitality_weekly").select("*").eq("location", location).eq("week_start", range.start).maybeSingle();
    const same = data && JSON.stringify([...(data.sheet_ids || [])].sort((a, b) => a - b)) === JSON.stringify(ids);
    if (data && same && !force && (data.status === "done" || data.status === "failed")) return data;
    if (onWriting) onWriting();
    const { data: res, error } = await supabase.functions.invoke("hosp-weekly", { body: { location, week_start: range.start, week_end: range.end } });
    if (error) { console.error(error); return { status: "failed", error: "Could not reach the weekly analysis.", summary: data?.summary }; }
    return res;
  } catch (e) { console.error(e); return { status: "failed", error: "Could not load the weekly analysis." }; }
}

function HospWeekPanel({ location, range, showResponse, response, sheetsOpen = false }) {
  const [logs, setLogs] = useState(null);
  const [view, setView] = useState(null);
  const [reload, setReload] = useState(0);
  const [retrying, setRetrying] = useState({});
  const [weekly, setWeekly] = useState(null);
  const [showSheets, setShowSheets] = useState(sheetsOpen);
  useEffect(() => { let on = true; setLogs(null); getHospLogs(location, range.start, range.end).then(d => { if (on) setLogs(d); }); return () => { on = false; }; }, [location, range.start, range.end, reload]);
  useEffect(() => {
    if (!logs) return; let on = true; setWeekly(null);
    hospLoadWeekly(location, range, logs, false, () => { if (on) setWeekly({ status: "writing" }); }).then(w => { if (on) setWeekly(w); });
    return () => { on = false; };
  }, [logs]);
  const retry = async (e, l) => { e.stopPropagation(); setRetrying(r => ({ ...r, [l.id]: true })); await hospRetry(l.id); await hospWaitDone(l.id, l.extracted?.failed_at); setRetrying(r => ({ ...r, [l.id]: false })); setReload(n => n + 1); };
  const retryWeekly = async () => { setWeekly({ status: "writing" }); setWeekly(await hospLoadWeekly(location, range, logs, true)); };
  const loc = HOSP_LOCATIONS[location];
  if (!logs) return <div className="hosp-panel"><div className="hosp-muted">Loading hospitality...</div></div>;

  const days = hospDays(range, logs);
  const late = logs.filter(l => new Date(l.created_at) - new Date(l.shift_date + "T23:59:59") > 86400000).length;
  const pending = logs.filter(l => l.extraction_status === "pending").length;
  const failed = logs.filter(l => l.extraction_status === "failed").length;
  const s = weekly?.summary;
  const box = { background: "var(--accent-light)", borderLeft: "4px solid var(--accent)", borderRadius: 4, padding: "12px 14px", marginBottom: 12 };
  const lbl = { fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--accent)", fontWeight: 600 };
  const line = (k, v) => v ? <div style={{ fontSize: 14, color: "var(--ink)", marginTop: 6, lineHeight: 1.5 }}><strong style={{ color: "var(--accent)" }}>{k}:</strong> {v}</div> : null;
  const qBadge = (x) => x?.form_quality && x.form_quality !== "complete" ? <span className="badge" style={{ background: "var(--gold-light)", color: "var(--gold)" }}>{x.form_quality === "thin" ? "Thin" : "Incomplete"}</span> : null;

  return (
    <div className="hosp-panel">
      <div style={box}>
        <div style={lbl}>Weekly Hospitality Analysis · {loc.label} · {range.label}</div>
        <div style={{ fontSize: 13, color: "var(--ink3)", marginTop: 4 }}>
          {logs.length ? <>Submitted: {days.yes.join(", ")} · No sheet: {days.no.join(", ") || "none"}</> : "No sheets uploaded for this week."}
        </div>
        {(late > 0 || pending > 0 || failed > 0) && (
          <div className="hosp-stats" style={{ margin: "4px 0 0" }}>
            {late > 0 && <span className="hosp-warn">{late} uploaded late</span>}
            {pending > 0 && <span>{pending} pending analysis</span>}
            {failed > 0 && <span className="hosp-warn">{failed} failed analysis</span>}
          </div>
        )}
        {weekly?.status === "open" && logs.length > 0 && <div className="hosp-muted" style={{ marginTop: 6 }}>Week in progress. The weekly analysis is written once the week closes Saturday night.</div>}
        {weekly?.status === "none" && logs.length > 0 && <div className="hosp-muted" style={{ marginTop: 6 }}>The weekly analysis appears once the sheets are analyzed.</div>}
        {weekly?.status === "writing" && <div className="hosp-muted" style={{ marginTop: 6 }}>Writing weekly analysis, about 30 seconds...</div>}
        {s && weekly?.status !== "writing" && (
          <>
            {line("Strong", s.strong)}
            {line("Weak", s.weak)}
            {line("Lead coaching", s.lead_coaching)}
            {line("Guests asked", s.guests)}
            {line("Focus this week", s.focus)}
            {s.updated && <div className="hosp-muted" style={{ marginTop: 6 }}>Updated with late sheets.</div>}
          </>
        )}
        {weekly?.status === "failed" && <div className="hosp-warn" style={{ marginTop: 6 }}>Weekly analysis failed: {weekly.error} <button className="sub-row-btn" onClick={retryWeekly}>Retry</button></div>}
      </div>
      {showResponse && (<div><div className="hosp-sub">GM Response</div><div className="r-text">{response || "No response submitted."}</div></div>)}
      {logs.length > 0 && (
        <div>
          <div className="hosp-sub" style={{ cursor: "pointer" }} onClick={() => setShowSheets(v => !v)}>{showSheets ? "▾ Sheets" : "▸ See sheets"} ({logs.length})</div>
          {showSheets && logs.map(l => (
            <div key={l.id} className="sub-row hosp-row" onClick={() => setView(l)}>
              <div className="sub-week">{fmtShortDay(l.shift_date)} · {l.lead_name}{l.shift_start ? ` · ${fmtTime(l.shift_start)}${l.shift_end ? `–${fmtTime(l.shift_end)}` : ""}` : ""}</div>
              <span className={`badge ${l.extraction_status === "done" ? "badge-g" : l.extraction_status === "failed" ? "badge-r" : ""}`}>{l.extraction_status === "done" ? "Analyzed" : l.extraction_status === "failed" ? "Failed" : "Pending"}</span>
              {l.extraction_status === "done" && qBadge(l.extracted)}
              {l.extraction_status === "failed" && <button className="sub-row-btn" disabled={!!retrying[l.id]} onClick={e => retry(e, l)}>{retrying[l.id] ? "Retrying..." : "Retry"}</button>}
              <button className="sub-row-btn">View</button>
            </div>
          ))}
        </div>
      )}
      {view && <HospSheetModal log={view} onClose={() => setView(null)} />}
    </div>
  );
}

// Manage tab: every hospitality sheet, by location, then by Sunday to Saturday week.
function HospLogsManage() {
  const [all, setAll] = useState(null);
  const [openLoc, setOpenLoc] = useState(null);
  const [openWeek, setOpenWeek] = useState(null);
  useEffect(() => {
    (async () => {
      try { const { data } = await supabase.from("hospitality_logs").select("id, location, shift_date").order("shift_date", { ascending: false }).limit(5000); setAll(data || []); }
      catch (e) { console.error(e); setAll([]); }
    })();
  }, []);
  const today = ymd(new Date());
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const weeksFor = (loc) => {
    const map = {};
    (all || []).filter(r => r.location === loc).forEach(r => {
      const d = new Date(r.shift_date + "T12:00:00"); const dow = d.getDay(); d.setDate(d.getDate() - dow);
      const start = ymd(d); const e = new Date(d); e.setDate(e.getDate() + 6); const end = ymd(e);
      map[start] = map[start] || { start, end, label: `${fmtShortDay(start)} – ${fmtShortDay(end)}`, count: 0, dows: new Set() };
      map[start].count++; map[start].dows.add(dow);
    });
    return Object.values(map).sort((a, b) => (a.start < b.start ? 1 : -1));
  };
  return (
    <div>
      {!all && <div className="hosp-muted">Loading...</div>}
      {all && Object.keys(HOSP_LOCATIONS).map(loc => {
        const weeks = weeksFor(loc); const n = weeks.reduce((t, w) => t + w.count, 0); const isOpen = openLoc === loc;
        return (
          <div key={loc} className="mgr-collapse">
            <div className="mgr-collapse-head" onClick={() => { setOpenLoc(isOpen ? null : loc); setOpenWeek(null); }}>
              <div className="mgr-collapse-name">{HOSP_LOCATIONS[loc].label}</div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span className="mgr-collapse-count">{n} sheet{n !== 1 ? "s" : ""}</span>
                <span style={{ fontFamily: "IBM Plex Mono", fontSize: 12, color: "var(--ink4)" }}>{isOpen ? "▲" : "▼"}</span>
              </div>
            </div>
            {isOpen && (
              <div className="mgr-collapse-body">
                {weeks.length === 0 && <div className="empty" style={{ padding: "12px 16px" }}>No sheets uploaded yet.</div>}
                {weeks.map(w => {
                  const key = `${loc}|${w.start}`; const wOpen = openWeek === key;
                  return (
                    <div key={key}>
                      <div className="sub-row" style={{ cursor: "pointer" }} onClick={() => setOpenWeek(wOpen ? null : key)}>
                        <div className="sub-week">{w.label}{w.end >= today ? " · In progress" : ""} · {w.count} sheet{w.count !== 1 ? "s" : ""} · {[...w.dows].sort().map(i => dayNames[i]).join(", ")}</div>
                        <span style={{ fontFamily: "IBM Plex Mono", fontSize: 12, color: "var(--ink4)" }}>{wOpen ? "▲" : "▼"}</span>
                      </div>
                      {wOpen && <div style={{ padding: "10px 12px" }}><HospWeekPanel location={loc} range={{ start: w.start, end: w.end, label: w.label }} sheetsOpen /></div>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function HospSheetModal({ log, onClose }) {
  const t = log.extracted?.transcription;
  const [mode, setMode] = useState(t ? "typed" : "original");
  const [urls, setUrls] = useState(null);
  useEffect(() => { if (mode === "original" && !urls) Promise.all((log.image_paths || []).map(hospSignedUrl)).then(setUrls); }, [mode, urls, log]);
  return (
    <div className="sub-modal-backdrop" onClick={onClose}>
      <div className="sub-modal" onClick={e => e.stopPropagation()}>
        <button className="sub-modal-close" onClick={onClose}>✕</button>
        <div className="sub-modal-title">{log.lead_name}</div>
        <div className="sub-modal-sub">{HOSP_LOCATIONS[log.location]?.label} · {fmtShortDay(log.shift_date)}{log.shift_start ? ` · ${fmtTime(log.shift_start)}${log.shift_end ? `–${fmtTime(log.shift_end)}` : ""}` : ""}</div>
        <div className="dash-tabs">
          <button className={`tab${mode === "typed" ? " on" : ""}`} onClick={() => setMode("typed")}>Typed</button>
          <button className={`tab${mode === "original" ? " on" : ""}`} onClick={() => setMode("original")}>Original</button>
        </div>
        {mode === "typed" && (log.extracted?.card_version === 2 ? <HospCardTyped x={log.extracted} />
          : t ? <div className="r-text" style={{ whiteSpace: "pre-wrap" }}>{t}</div>
          : log.extraction_status === "failed" ? <div className="err">Analysis failed: {log.extracted?.error || "unknown error"}. Use Retry on the sheet list, or tap Original to view the sheet.</div>
          : <div className="hosp-muted">Typed version appears once the sheet is analyzed, usually within a minute. Tap Original to view the sheet.</div>)}
        {mode === "original" && (!urls ? <div className="hosp-muted">Loading...</div> : urls.map((u, i) => u ? <img key={i} src={u} alt={`Page ${i + 1}`} className="hosp-full" /> : <div key={i} className="err">Page {i + 1} could not load.</div>))}
      </div>
    </div>
  );
}

// ── HOSPITALITY ANALYSIS HELPERS (Phase 2: hosp-extract Edge Function)
async function hospRetry(id) {
  try { const { error } = await supabase.functions.invoke("hosp-extract", { body: { id } }); if (error) console.error(error); return !error; }
  catch (e) { console.error(e); return false; }
}
// Waits until a retried sheet finishes: done, or failed with a new failure time.
async function hospWaitDone(id, prevFailedAt, maxMs = 120000) {
  const t0 = Date.now();
  while (Date.now() - t0 < maxMs) {
    await new Promise(r => setTimeout(r, 5000));
    const { data } = await supabase.from("hospitality_logs").select("extraction_status, extracted").eq("id", id).single();
    if (data && (data.extraction_status === "done" || (data.extraction_status === "failed" && data.extracted?.failed_at !== prevFailedAt))) return data.extraction_status;
  }
  return "pending";
}

// CEO warning: failed sheets, and sheets still pending 15+ minutes after upload (trigger not running).
function HospAlerts() {
  const [rows, setRows] = useState([]);
  const [busy, setBusy] = useState({});
  const load = async () => {
    try {
      const cutoff = new Date(Date.now() - 15 * 60000).toISOString();
      const { data } = await supabase.from("hospitality_logs").select("id, location, shift_date, lead_name, extraction_status, extracted, created_at")
        .or(`extraction_status.eq.failed,and(extraction_status.eq.pending,created_at.lt.${cutoff})`).order("created_at", { ascending: false }).limit(20);
      setRows(data || []);
    } catch (e) { console.error(e); }
  };
  useEffect(() => { load(); }, []);
  const retry = async (r) => { setBusy(b => ({ ...b, [r.id]: true })); await hospRetry(r.id); await hospWaitDone(r.id, r.extracted?.failed_at); setBusy(b => ({ ...b, [r.id]: false })); load(); };
  if (!rows.length) return null;
  return (
    <div style={{ border: "1px solid var(--warn)", background: "#fdf1ef", borderRadius: 6, padding: "12px 14px", marginBottom: 16 }}>
      <div style={{ fontWeight: 700, color: "var(--warn)", marginBottom: 6 }}>⚠ {rows.length} hospitality sheet{rows.length !== 1 ? "s" : ""} not analyzed</div>
      {rows.map(r => (
        <div key={r.id} style={{ display: "flex", gap: 10, alignItems: "center", fontSize: 13, padding: "4px 0", flexWrap: "wrap" }}>
          <span style={{ flex: 1, minWidth: 200 }}>{HOSP_LOCATIONS[r.location]?.label} · {fmtShortDay(r.shift_date)} · {r.lead_name}<br />
            <span style={{ color: "var(--ink4)" }}>{r.extraction_status === "failed" ? (r.extracted?.error || "Analysis failed.") : "Still pending 15+ minutes after upload. The upload trigger may not be running."}</span></span>
          <button className="btn btn-ghost btn-sm" disabled={!!busy[r.id]} onClick={() => retry(r)}>{busy[r.id] ? "Retrying..." : "Retry"}</button>
        </div>
      ))}
    </div>
  );
}

// Typed copy of the Hospitality Shift Card, laid out like the paper card.
function HospCardTyped({ x }) {
  const codes = ["Greet", "Present", "Proactive", "Knows & Sells", "Space", "Team Comms"];
  const keys = ["greet", "present", "proactive", "knows_sells", "space", "team_comms"];
  const muted = { color: "var(--ink4)" };
  const nm = p => p.employee
    ? <>{p.employee}{p.name_guessed && <span style={muted} title={`Seen as: ${p.name_as_seen}`}>?</span>}</>
    : <span style={muted}>{p.name_as_seen || "[illegible]"}</span>;
  const cell = { border: "1px solid var(--border)", padding: "5px 6px", fontSize: 12, verticalAlign: "top" };
  const head = { ...cell, fontFamily: "'IBM Plex Mono', monospace", fontSize: 9, textTransform: "uppercase", letterSpacing: ".04em", background: "#f6f4ef", textAlign: "left" };
  const sec = { fontFamily: "'IBM Plex Mono', monospace", fontSize: 10, textTransform: "uppercase", letterSpacing: ".08em", color: "var(--ink3)", margin: "16px 0 6px" };
  const box = b => (b ? "☑" : "☐");
  const sc = x.store_check || {};
  const tally = x.tally || [], coaching = x.coaching || [], qs = x.customer_questions || [];
  const qLabel = { complete: "Complete", thin: "Thin", incomplete: "Incomplete" };
  return (
    <div style={{ fontSize: 13 }}>
      {(x.form_quality !== "complete" || x.form_quality_note) && (
        <div className={x.form_quality === "complete" ? "hosp-muted" : "hosp-warn"} style={{ marginBottom: 10 }}>
          <strong>{qLabel[x.form_quality] || ""}</strong>{x.form_quality_note ? `: ${x.form_quality_note}` : ""}
        </div>
      )}
      <div><strong>Lead:</strong> {x.lead_on_sheet || <span style={muted}>blank</span>} &nbsp; <strong>Date:</strong> {x.date_on_sheet || <span style={muted}>blank</span>} &nbsp; <strong>Shift:</strong> {x.shift_on_sheet}</div>

      <div style={sec}>Floor Tally</div>
      {tally.length ? (
        <div style={{ overflowX: "auto" }}><table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead><tr><th style={head}>Employee</th>{codes.map((c, i) => <th key={c} style={{ ...head, textAlign: "center" }}>{i + 1} {c}</th>)}</tr></thead>
          <tbody>{tally.map((t, r) => (
            <tr key={r}><td style={cell}>{nm(t)}</td>{keys.map(k => <td key={k} style={{ ...cell, textAlign: "center", fontWeight: 700 }}>{t.marks?.[k] || ""}</td>)}</tr>
          ))}</tbody>
        </table></div>
      ) : <div style={muted}>Blank</div>}

      <div style={sec}>Who Did You Coach Today?</div>
      {coaching.length ? (
        <div style={{ overflowX: "auto" }}><table style={{ borderCollapse: "collapse", width: "100%" }}>
          <thead><tr><th style={head}>Name</th><th style={head}>Code</th><th style={head}>What you saw</th><th style={head}>What you told them</th></tr></thead>
          <tbody>{coaching.map((c, r) => (
            <tr key={r}><td style={cell}>{nm(c)}</td><td style={cell}>{c.code}{!c.code_written && <span style={muted}>?</span>}</td><td style={cell}>{c.saw}</td><td style={cell}>{c.told}</td></tr>
          ))}</tbody>
        </table></div>
      ) : <div style={muted}>Blank</div>}

      <div style={sec}>Store Check</div>
      <div>{box(sc.produce_full)} Produce full and fresh &nbsp; {box(sc.displays_tidy)} Displays tidy &nbsp; {box(sc.floors_clean)} Floors clean &nbsp; {box(sc.carts_returned)} Carts and baskets returned</div>

      <div style={sec}>Wrap-Up</div>
      <div style={{ marginBottom: 6 }}><strong>Guest experience:</strong>{" "}
        {[1, 2, 3, 4, 5].map(n => <span key={n} style={{ display: "inline-block", width: 22, height: 22, lineHeight: "20px", textAlign: "center", borderRadius: "50%", marginRight: 4, border: x.guest_experience_score === n ? "2px solid var(--ink)" : "1px solid transparent", fontWeight: x.guest_experience_score === n ? 700 : 400 }}>{n}</span>)}
      </div>
      <div style={{ marginBottom: 4 }}><strong>Biggest win:</strong> {x.biggest_win || <span style={muted}>blank</span>}</div>
      <div style={{ marginBottom: 4 }}><strong>Biggest gap:</strong> {x.biggest_gap || <span style={muted}>blank</span>}</div>
      <div><strong>Common customer questions:</strong></div>
      {qs.length ? <ul className="hosp-list">{qs.map((q, i) => <li key={i}>{typeof q === "string" ? q : q.question}</li>)}</ul> : <div style={muted}>Blank</div>}
      {x.other_writing && <div style={{ marginTop: 10 }}><strong>Other notes:</strong> {x.other_writing}</div>}
    </div>
  );
}

// ── APP ───────────────────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState(null);
  const uploadLoc = new URLSearchParams(window.location.search).get("upload");
  return (
    <div className="page">
      <style>{S}</style>
      <div className="hdr">
        <div className="hdr-brand">
          <div className="hdr-mark"><span>B</span></div>
          <div>
            <div className="hdr-title">Biggers Market</div>
            <div className="hdr-sub">Weekly Manager Brief</div>
          </div>
        </div>
        <div className="hdr-r"><div className="hdr-week">{THIS_WEEK().label}</div></div>
      </div>
      {uploadLoc ? <HospUpload location={uploadLoc} /> : (<>
      {!user && <Login onLogin={setUser} />}
      {user === "ceo" && <Dashboard onLogout={() => setUser(null)} />}
      {user && OWNERSHIP_USERS[user] && <OwnershipDashboard userId={user} onLogout={() => setUser(null)} />}
      {user && user !== "ceo" && !OWNERSHIP_USERS[user] && <ManagerForm id={user} onLogout={() => setUser(null)} />}
      </>)}
    </div>
  );
}
