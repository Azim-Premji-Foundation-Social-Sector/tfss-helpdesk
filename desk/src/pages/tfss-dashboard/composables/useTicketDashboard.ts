import { createResource, toast } from "frappe-ui";
import { computed, ref, shallowRef, watch } from "vue";
import { ALL_SUBS, IMPLEMENTATION_TYPE, PRIORITIES, closedPeriodRange, normalize, uniqueSorted, type Project, type Ticket, type TicketRow } from "../data/tickets";
import { FILTER_FIELD, type ColumnKey, type FilterKey } from "../data/columns";
import { useDashboardFilters } from "./useDashboardFilters";

/** One cell of a metric strip; `key` names the ticket slice it opens. */
export interface Metric {
  key: string;
  label: string;
  value: string | number;
  sub: string;
  delta?: string;
  alert?: boolean;
  deltaAlert?: boolean;
}

function percent(count: number, total: number): string {
  return total ? `${Math.round((count / total) * 100)}%` : "";
}
/** Ink class for an on-track rate: green from 80%, amber from 60%, red below. */
export function rateInk(rate: number): string {
  return rate >= 80 ? "text-ink-green-6" : rate >= 60 ? "text-ink-amber-6" : "text-ink-red-6";
}

export function useTicketDashboard() {
  const filters = useDashboardFilters();
  const all = shallowRef<Ticket[]>([]);
  const loaded = ref(false);
  const hasCategories = ref(true);

  const resource = createResource({
    url: "helpdesk.api.tfss_dashboard.get_tickets",
    auto: true,
    onSuccess(data: { tickets: TicketRow[]; projects: Record<string, Project>; has_categories: boolean }) {
      all.value = normalize(data.tickets, data.projects);
      hasCategories.value = data.has_categories;
      loaded.value = true;
    },
  });
  function refresh() {
    resource.reload().then(() => toast.success(`Dashboard refreshed — ${all.value.length} tickets`));
  }

  const tickets = computed(() => all.value.filter((t) => filters.matches(t)));

  // Project is the one cascading filter: its options follow every other filter.
  function optionsFor(key: FilterKey): string[] {
    if (key === "main") return ["Open", "Closed"];
    if (key === "sub") return ALL_SUBS;
    if (key === "prio") return PRIORITIES;
    if (key === "agent") return uniqueSorted(all.value.flatMap((t) => t.agentsList));
    const source = key === "project" ? all.value.filter((t) => filters.matches(t, "project")) : all.value;
    return uniqueSorted(source.map((t) => String(t[FILTER_FIELD[key]])));
  }
  watch(
    () => optionsFor("project"),
    (available) => {
      const kept = filters.values.project.filter((p) => available.includes(p));
      if (kept.length !== filters.values.project.length) filters.values.project = kept;
    }
  );

  function rowsFor(key: string): Ticket[] {
    const rows = tickets.value;
    if (key === "all") return rows;
    if (key === "overdue") return rows.filter((t) => t.overdue);
    if (key === "overdueother") return rows.filter((t) => t.overdue && t.ticketType !== IMPLEMENTATION_TYPE);
    if (key === "highurgent") return rows.filter((t) => t.priority === "High" || t.priority === "Urgent");
    if (key === "unassigned") return rows.filter((t) => t.agent === "Unassigned");
    if (key === "aging") return rows.filter((t) => t.main === "Open" && t.age > filters.agingDays.value);
    if (key === "noresponse") return rows.filter((t) => t.main === "Open" && !t.firstResp);
    if (key === "closedrecent") return closedRecently(rows);
    return rows.filter((t) => t.main === key);
  }
  /** Closed in the window, by the actual resolution date rather than `modified`. */
  function closedRecently(rows: Ticket[]): Ticket[] {
    const { from, to } = closedPeriodRange(filters.closedWithinDays.value);
    return rows.filter((t) => t.main === "Closed" && t.resolutionDate && t.resolutionDate >= from && t.resolutionDate <= to);
  }

  const count = (key: string) => rowsFor(key).length;

  const health = computed(() => {
    const counted = all.value.filter((t) => t.ticketType !== IMPLEMENTATION_TYPE);
    const late = counted.filter((t) => t.overdue).length;
    return { rate: counted.length ? ((counted.length - late) / counted.length) * 100 : 100, late, counted: counted.length };
  });

  const operationalMetrics = computed<Metric[]>(() => {
    const total = tickets.value.length;
    const days = filters.closedWithinDays.value;
    return [
      { key: "all", label: "Total tickets", value: total, sub: "In current filter" },
      { key: "Open", label: "Open", value: count("Open"), delta: percent(count("Open"), total), sub: "Not yet closed" },
      { key: "Closed", label: "Closed", value: count("Closed"), delta: percent(count("Closed"), total), sub: "Resolved or closed" },
      { key: "closedrecent", label: days === 0 ? "Closed today" : `Closed, last ${days}d`, value: count("closedrecent"), sub: "By actual resolution date" },
      { key: "highurgent", label: "High + urgent", value: count("highurgent"), delta: percent(count("highurgent"), total), sub: "Highest priorities" },
      { key: "unassigned", label: "Unassigned", value: count("unassigned"), alert: count("unassigned") > 0, sub: "No agent set" },
    ];
  });
  /** Problem counts turn red while any are left. */
  const slaMetrics = computed<Metric[]>(() => {
    const open = rowsFor("Open");
    const { rate, late, counted } = health.value;
    const averageAge = open.length ? open.reduce((sum, t) => sum + t.age, 0) / open.length : 0;
    return [
      { key: "overdueother", label: "SLA health", value: `${rate.toFixed(0)}%`, alert: rate < 80, sub: `${late} of ${counted} past SLA` },
      { key: "overdue", label: "Overdue", value: count("overdue"), alert: count("overdue") > 0, sub: "Past resolution target" },
      { key: "overdueother", label: "Overdue, other", value: count("overdueother"), alert: count("overdueother") > 0, sub: "Excluding implementation" },
      { key: "aging", label: `Open > ${filters.agingDays.value} days`, value: count("aging"), alert: count("aging") > 0, delta: percent(count("aging"), open.length), deltaAlert: true, sub: "Of open tickets" },
      { key: "noresponse", label: "No first response", value: count("noresponse"), alert: count("noresponse") > 0, delta: percent(count("noresponse"), open.length), deltaAlert: true, sub: "Of open tickets" },
      { key: "Open", label: "Average open age", value: `${averageAge.toFixed(1)}d`, sub: "Days since creation" },
    ];
  });

  const overdue = computed(() => rowsFor("overdue").sort((a, b) => b.age - a.age));

  const agentWorkload = computed(() => {
    const byAgent: Record<string, { open: number; overdue: number }> = {};
    rowsFor("Open").forEach((t) =>
      t.agentsList.forEach((agent) => {
        const counts = (byAgent[agent] ??= { open: 0, overdue: 0 });
        counts.open++;
        if (t.overdue) counts.overdue++;
      })
    );
    return Object.entries(byAgent)
      .sort(([, a], [, b]) => b.overdue - a.overdue)
      .map(([name, counts]) => {
        const pct = counts.open ? Math.round(((counts.open - counts.overdue) / counts.open) * 100) : 100;
        return { name, ...counts, pct, ink: rateInk(pct) };
      });
  });

  function groupBy(groupKey: ColumnKey, thenKey: ColumnKey | "none") {
    const groups: Record<string, { rows: Ticket[]; sub: Record<string, number> }> = {};
    tickets.value.forEach((t) => {
      const group = (groups[String(t[groupKey] || "Not set")] ??= { rows: [], sub: {} });
      group.rows.push(t);
      if (thenKey === "none") return;
      const value = String(t[thenKey] || "Not set");
      group.sub[value] = (group.sub[value] ?? 0) + 1;
    });
    const sorted = Object.entries(groups).sort(([, a], [, b]) => b.rows.length - a.rows.length);
    const max = sorted[0]?.[1].rows.length ?? 1;
    return sorted.map(([value, group]) => ({
      value,
      rows: group.rows,
      count: group.rows.length,
      share: Math.max(2, (group.rows.length / max) * 100),
      subs: Object.entries(group.sub).sort(([, a], [, b]) => b - a),
    }));
  }

  return {
    filters, all, tickets, loaded, hasCategories, resource, refresh,
    optionsFor, rowsFor, operationalMetrics, slaMetrics, overdue, agentWorkload, groupBy,
  };
}

export type TicketDashboard = ReturnType<typeof useTicketDashboard>;
