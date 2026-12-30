import { computed, reactive, ref, watch } from "vue";
import { useRoute, useRouter } from "vue-router";
import { FILTER_DEFS, FILTER_FIELD, type FilterKey } from "../data/columns";
import { istEndOfDay, istMidnight, type Ticket } from "../data/tickets";

export type FilterValues = Record<FilterKey, string[]>;
const DEFAULT_AGING_DAYS = 10;

function queryText(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Filter state, read from and written back to the URL so a view can be shared. */
export function useDashboardFilters() {
  const route = useRoute();
  const router = useRouter();
  const query = route.query;

  const values = reactive(
    Object.fromEntries(
      FILTER_DEFS.map((def) => [def.key, queryText(query[def.urlKey]).split(",").filter(Boolean)])
    ) as FilterValues
  );
  const startDate = ref(queryText(query.from));
  const endDate = ref(queryText(query.to));
  const search = ref(queryText(query.q));
  const agingDays = ref(Number(query.agedays) > 0 ? Number(query.agedays) : DEFAULT_AGING_DAYS);
  const closedWithinDays = ref(1);

  const range = computed(() => ({
    from: startDate.value ? istMidnight(startDate.value) : null,
    to: endDate.value ? istEndOfDay(endDate.value) : null,
  }));

  /** Whether a ticket passes every filter, optionally ignoring one of them. */
  function matches(ticket: Ticket, skip?: FilterKey): boolean {
    for (const def of FILTER_DEFS) {
      const selected = values[def.key];
      if (def.key === skip || !selected.length) continue;
      if (def.key === "agent") {
        if (!ticket.agentsList.some((agent) => selected.includes(agent))) return false;
      } else if (!selected.includes(String(ticket[FILTER_FIELD[def.key]]))) return false;
    }
    const { from, to } = range.value;
    if (from && ticket.created && ticket.created < from) return false;
    if (to && ticket.created && ticket.created > to) return false;
    const text = search.value.trim().toLowerCase();
    return !text || ticket.subject.toLowerCase().includes(text) || ticket.id.toLowerCase().includes(text);
  }

  const isFiltered = computed(
    () => FILTER_DEFS.some((def) => values[def.key].length) || !!startDate.value || !!endDate.value || !!search.value.trim()
  );

  function clearAll() {
    FILTER_DEFS.forEach((def) => (values[def.key] = []));
    search.value = "";
    startDate.value = "";
    endDate.value = "";
  }

  function toQuery() {
    const next: Record<string, string> = {};
    FILTER_DEFS.forEach((def) => {
      if (values[def.key].length) next[def.urlKey] = values[def.key].join(",");
    });
    if (startDate.value) next.from = startDate.value;
    if (endDate.value) next.to = endDate.value;
    if (search.value.trim()) next.q = search.value.trim();
    if (agingDays.value !== DEFAULT_AGING_DAYS) next.agedays = String(agingDays.value);
    return next;
  }

  watch([values, startDate, endDate, search, agingDays], () => router.replace({ query: toQuery() }), { deep: true });

  return { values, startDate, endDate, search, agingDays, closedWithinDays, isFiltered, matches, clearAll };
}

export type DashboardFilters = ReturnType<typeof useDashboardFilters>;
