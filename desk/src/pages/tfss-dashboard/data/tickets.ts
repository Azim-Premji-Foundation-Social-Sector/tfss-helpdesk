export interface Project {
  name: string;
  partner_name?: string;
  program_area?: string;
  managed_by?: string;
  functional_status?: string;
  prod_site_link?: string;
  uat_site_link?: string;
  user_guide_link?: string;
}

export interface TicketRow {
  name: string;
  subject?: string;
  status?: string;
  priority?: string;
  agent_group?: string;
  _assign?: string;
  creation?: string;
  modified?: string;
  raised_by?: string;
  response_by?: string;
  resolution_by?: string;
  first_responded_on?: string;
  resolution_date?: string;
  ticket_type?: string;
  custom_main_category?: string;
  custom_sub_category?: string;
  project?: string;
}

export interface Ticket {
  id: string;
  subject: string;
  status: string;
  priority: string;
  main: string;
  sub: string;
  team: string;
  agent: string;
  agentsList: string[];
  raisedBy: string;
  ticketType: string;
  project: string;
  programArea: string;
  managedBy: string;
  projectDetails: Project | null;
  created: Date | null;
  modified: Date | null;
  resolutionDate: Date | null;
  resBy: Date | null;
  respBy: Date | null;
  firstResp: Date | null;
  age: number;
  overdue: boolean;
  isClosed: boolean;
}

export const OPEN_SUBS = [
  "Responded by Agent",
  "Responded by Requestor",
  "Pending with Agent",
  "Pending with Requestor",
];
export const CLOSED_SUBS = [
  "Resolved - Fulfilled",
  "Resolved - Failed",
  "Closed - No Response",
  "Duplicate",
];
export const ALL_SUBS = [...OPEN_SUBS, ...CLOSED_SUBS, "Not categorized"];
export const PRIORITIES = ["Urgent", "High", "Medium", "Low"];
export const IMPLEMENTATION_TYPE = "Implementation request";

// Everything is shown, grouped and filtered in IST, whatever the browser's timezone.
export const TZ = "Asia/Kolkata";
const ymdFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});
const hmFormat = new Intl.DateTimeFormat("en-GB", {
  timeZone: TZ,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
const DAY_MS = 24 * 60 * 60 * 1000;

export function istDate(date: Date): string {
  return ymdFormat.format(date);
}
export function istDateTime(date: Date): string {
  return `${istDate(date)} ${hmFormat.format(date)}`;
}
export function istLong(date: Date | null): string {
  if (!date) return "—";
  const text = date.toLocaleString("en-IN", {
    timeZone: TZ,
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `${text} IST`;
}
export function istMidnight(ymd: string): Date {
  return new Date(`${ymd}T00:00:00+05:30`);
}
export function istEndOfDay(ymd: string): Date {
  return new Date(`${ymd}T23:59:59+05:30`);
}
export function fmtDate(date: Date | null): string {
  return date ? istDate(date) : "—";
}

/** Frappe sends site-time (IST) datetimes without an offset; read them as IST. */
export function parseFrappe(value?: string | null): Date | null {
  if (!value) return null;
  let text = String(value).trim();
  if (/[zZ]$|[+-]\d\d:?\d\d$/.test(text)) return new Date(text);
  text = text.replace(" ", "T").replace(/(\.\d{3})\d+/, "$1");
  if (/^\d{4}-\d{2}-\d{2}$/.test(text)) text += "T00:00:00";
  return new Date(`${text}+05:30`);
}

export function isBlank(value: unknown): boolean {
  return value === null || value === undefined || value === "";
}
export function display(value: unknown): string {
  return isBlank(value) ? "—" : String(value);
}
export function initials(name: string): string {
  const parts = String(name || "?").split(/[._\-\s]+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  return (first + (parts[1]?.[0] ?? "")).toUpperCase();
}
export function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].filter(Boolean).sort();
}

function parseAssignees(assign?: string): string[] {
  try {
    const list = assign ? JSON.parse(assign) : [];
    return list.map((email: string) => email.split("@")[0]);
  } catch {
    return [];
  }
}

function mainCategory(row: TicketRow): string {
  if (row.custom_main_category) return row.custom_main_category;
  return row.status === "Closed" || row.status === "Resolved" ? "Closed" : "Open";
}

export function normalize(rows: TicketRow[], projects: Record<string, Project>): Ticket[] {
  const now = new Date();
  return rows.map((row) => {
    const created = parseFrappe(row.creation);
    const resBy = parseFrappe(row.resolution_by);
    const main = mainCategory(row);
    const isClosed = main === "Closed";
    const assignees = parseAssignees(row._assign);
    const projectDetails = (row.project && projects[row.project]) || null;
    return {
      id: row.name,
      subject: row.subject || "",
      status: row.status || "Unknown",
      priority: row.priority || "Unknown",
      main,
      sub: row.custom_sub_category || "Not categorized",
      team: row.agent_group || "Unassigned",
      agent: assignees[0] ?? "Unassigned",
      agentsList: assignees.length ? assignees : ["Unassigned"],
      raisedBy: row.raised_by ? row.raised_by.split("@")[0] ?? "Unknown" : "Unknown",
      ticketType: row.ticket_type || "Not set",
      project: row.project || "Not set",
      programArea: projectDetails?.program_area || "Not set",
      managedBy: projectDetails?.managed_by || "Not set",
      projectDetails,
      created,
      modified: parseFrappe(row.modified),
      resolutionDate: parseFrappe(row.resolution_date),
      resBy,
      respBy: parseFrappe(row.response_by),
      firstResp: parseFrappe(row.first_responded_on),
      age: created ? (now.getTime() - created.getTime()) / DAY_MS : 0,
      overdue: !isClosed && !!resBy && resBy < now,
      isClosed,
    };
  });
}

export function closedPeriodRange(days: number): { from: Date; to: Date } {
  const now = new Date();
  const startOfToday = istMidnight(istDate(now));
  if (days === 0) return { from: startOfToday, to: now };
  if (days === 1) return { from: new Date(startOfToday.getTime() - DAY_MS), to: startOfToday };
  return { from: new Date(now.getTime() - days * DAY_MS), to: now };
}

const relativeFormat = new Intl.RelativeTimeFormat("en", { numeric: "auto" });

/** "in 3 days", "5 hours ago": the nearest whole unit from now. */
export function relativeTime(date: Date | null): string {
  if (!date) return "—";
  const minutes = (date.getTime() - Date.now()) / 60000;
  if (Math.abs(minutes) < 60) return relativeFormat.format(Math.round(minutes), "minute");
  if (Math.abs(minutes) < 1440) return relativeFormat.format(Math.round(minutes / 60), "hour");
  return relativeFormat.format(Math.round(minutes / 1440), "day");
}
