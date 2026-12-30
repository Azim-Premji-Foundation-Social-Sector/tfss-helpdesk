import { display, istDate, istDateTime, type Ticket } from "./tickets";

export type FilterKey =
  | "main"
  | "sub"
  | "type"
  | "project"
  | "programArea"
  | "managedBy"
  | "team"
  | "agent"
  | "prio";

export interface FilterDef {
  key: FilterKey;
  label: string;
  placeholder: string;
  urlKey: string;
}

export const FILTER_DEFS: FilterDef[] = [
  { key: "main", label: "Main Category", placeholder: "Open & Closed", urlKey: "m" },
  { key: "sub", label: "Sub Category", placeholder: "All sub categories", urlKey: "sc" },
  { key: "type", label: "Ticket Type", placeholder: "All ticket types", urlKey: "ty" },
  { key: "team", label: "Team", placeholder: "All teams", urlKey: "tm" },
  { key: "project", label: "Project", placeholder: "All projects", urlKey: "pj" },
  { key: "programArea", label: "Program Area", placeholder: "All program areas", urlKey: "pa" },
  { key: "managedBy", label: "Project owners", placeholder: "All project owners", urlKey: "mb" },
  { key: "agent", label: "Ticket Assigned to", placeholder: "Anyone", urlKey: "ag" },
  { key: "prio", label: "Priority", placeholder: "All priorities", urlKey: "pr" },
];

/** The Ticket value each filter matches against. */
export const FILTER_FIELD: Record<Exclude<FilterKey, "agent">, keyof Ticket> = {
  main: "main",
  sub: "sub",
  type: "ticketType",
  project: "project",
  programArea: "programArea",
  managedBy: "managedBy",
  team: "team",
  prio: "priority",
};

export type ColumnKey = keyof Ticket;

export const REGISTER_COLUMNS: ColumnKey[] = [
  "id",
  "subject",
  "main",
  "ticketType",
  "priority",
  "team",
  "agent",
  "created",
  "age",
  "resolutionDate",
];
export const PAGE_SIZE = 12;

export const EXPLORE_DIMS: { key: ColumnKey; label: string }[] = [
  { key: "raisedBy", label: "Created By" },
  { key: "agent", label: "Agent" },
  { key: "team", label: "Team" },
  { key: "priority", label: "Priority" },
  { key: "ticketType", label: "Ticket Type" },
  { key: "project", label: "Project" },
  { key: "programArea", label: "Program Area" },
  { key: "managedBy", label: "Managed By" },
  { key: "sub", label: "Sub Category" },
  { key: "main", label: "Main Category" },
  { key: "status", label: "Status" },
];

export const COLUMN_LABELS: Partial<Record<ColumnKey, string>> = {
  id: "ID",
  subject: "Subject",
  main: "Main Cat.",
  sub: "Sub Category",
  priority: "Priority",
  team: "Team",
  agent: "Agent",
  ticketType: "Ticket Type",
  project: "Project",
  programArea: "Program Area",
  managedBy: "Managed By",
  raisedBy: "Created By",
  status: "Status",
  created: "Created On",
  modified: "Last Modified",
  resolutionDate: "Resolution Date",
  age: "Age (d)",
};
export const BASE_COLUMNS: ColumnKey[] = [
  "id",
  "subject",
  "created",
  "main",
  "ticketType",
  "priority",
  "team",
  "agent",
];

export function cellText(ticket: Ticket, column: ColumnKey): string {
  const value = ticket[column];
  if (column === "id") return `#${display(value)}`;
  if (column === "modified") return ticket.modified ? istDateTime(ticket.modified) : "—";
  if (value instanceof Date) return istDate(value);
  if (column === "created" || column === "resolutionDate") return "—";
  return display(value);
}

export function sortValue(ticket: Ticket, column: string): string | number {
  const value = ticket[column as ColumnKey];
  if (value instanceof Date) return value.getTime();
  if (typeof value === "number") return value;
  if (value === null || value === undefined) return column === "created" ? 0 : "";
  return String(value);
}

export function compareBy(column: string, direction: "asc" | "desc") {
  const sign = direction === "asc" ? 1 : -1;
  return (a: Ticket, b: Ticket) => {
    const left = sortValue(a, column);
    const right = sortValue(b, column);
    if (typeof left === "number" && typeof right === "number") return (left - right) * sign;
    return String(left).localeCompare(String(right)) * sign;
  };
}
