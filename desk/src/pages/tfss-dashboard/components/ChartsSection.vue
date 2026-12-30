<template>
  <section>
    <h2 class="mb-3 text-base font-semibold text-ink-gray-9">
      {{ __("Breakdown and workload") }}
    </h2>
    <div class="grid grid-cols-1 gap-3 lg:grid-cols-2">
      <ChartCard
        :card="false"
        class="h-80 rounded-6 border border-outline-gray-1 bg-surface-base p-3"
      >
        <BarChart
          :title="__('Ticket type')"
          :subtitle="__('All filters apply. Click a bar to see its tickets.')"
          :data="typeRows"
          x="label"
          y="tickets"
          horizontal
          :loading="!loaded"
          @select="drillBy('ticketType', $event.row.label, __('Ticket type'))"
        />
      </ChartCard>
      <ChartCard
        :card="false"
        class="h-80 rounded-6 border border-outline-gray-1 bg-surface-base p-3"
      >
        <BarChart
          :title="__('Age of open tickets')"
          :subtitle="__('Days since creation. Click a bar to see its tickets.')"
          :data="ageRows"
          x="label"
          y="tickets"
          :loading="!loaded"
          @select="drillAge($event.row.label)"
        />
      </ChartCard>
      <ChartCard
        :card="false"
        class="h-80 rounded-6 border border-outline-gray-1 bg-surface-base p-3"
      >
        <LineChart
          :title="__('Tickets created')"
          :subtitle="__('Per day, current filter')"
          :data="trendRows"
          x="date"
          y="tickets"
          :loading="!loaded"
        />
      </ChartCard>
      <ChartCard
        :card="false"
        class="h-80 rounded-6 border border-outline-gray-1 bg-surface-base p-3"
      >
        <BarChart
          :title="__('Tickets by team')"
          :subtitle="__('Click a bar to see its tickets.')"
          :data="teamRows"
          x="label"
          y="tickets"
          horizontal
          :loading="!loaded"
          @select="drillBy('team', $event.row.label, __('Team'))"
        />
      </ChartCard>
      <ChartCard
        :card="false"
        class="h-80 rounded-6 border border-outline-gray-1 bg-surface-base p-3"
      >
        <BarChart
          :title="__('Priority by main category')"
          :subtitle="__('Where each priority sits, open or closed')"
          :data="priorityRows"
          x="main"
          :y="PRIORITIES"
          stacked
          :series-config="PRIORITY_SERIES"
          :loading="!loaded"
        />
      </ChartCard>
      <div
        class="flex h-80 flex-col rounded-6 border border-outline-gray-1 bg-surface-base p-3"
      >
        <h3 class="text-base-semibold text-ink-gray-8">
          {{ __("Agent workload") }}
        </h3>
        <p class="mt-1 text-p-sm text-ink-gray-5">
          {{
            __(
              "Open and overdue tickets per agent, all ticket types. Click a row to see the tickets."
            )
          }}
        </p>
        <div class="-mx-2 mt-3 min-h-0 flex-1 overflow-y-auto">
          <p
            v-if="loaded && !agents.length"
            class="px-2 py-6 text-p-sm text-ink-gray-5"
          >
            {{ __("No open tickets in the current filter.") }}
          </p>
          <template v-else>
            <div
              :class="[AGENT_GRID, 'sticky top-0 z-10 bg-surface-base px-2']"
            >
              <ListHeaderCellSort
                class="col-span-2"
                :direction="agentSort.directionOf('name')"
                @click="agentSort.toggle('name')"
                >{{ __("Agent") }}</ListHeaderCellSort
              >
              <ListHeaderCellSort
                :direction="agentSort.directionOf('open')"
                @click="agentSort.toggle('open')"
                >{{ __("Open") }}</ListHeaderCellSort
              >
              <ListHeaderCellSort
                :direction="agentSort.directionOf('overdue')"
                @click="agentSort.toggle('overdue')"
                >{{ __("Overdue") }}</ListHeaderCellSort
              >
              <ListHeaderCellSort
                class="col-span-2"
                align="end"
                :direction="agentSort.directionOf('pct')"
                @click="agentSort.toggle('pct')"
                >{{ __("On time") }}</ListHeaderCellSort
              >
            </div>
            <button
              v-for="agent in sortedAgents"
              :key="agent.name"
              type="button"
              :class="[
                AGENT_GRID,
                'w-full rounded-4 px-2 py-1.5 text-start hover:bg-surface-gray-2',
              ]"
              @click="drillAgent(agent.name)"
            >
              <Avatar :label="agent.name" size="sm" />
              <span class="truncate text-base text-ink-gray-8">{{
                agent.name
              }}</span>
              <span class="text-sm tabular-nums text-ink-gray-5">{{
                __("{0} open", [agent.open])
              }}</span>
              <span
                class="text-sm tabular-nums"
                :class="agent.overdue ? 'text-ink-red-6' : 'text-ink-gray-5'"
                >{{ __("{0} overdue", [agent.overdue]) }}</span
              >
              <Progress :value="agent.pct" size="sm" />
              <span
                class="text-end text-sm-medium tabular-nums"
                :class="agent.ink"
                >{{ agent.pct }}%</span
              >
            </button>
          </template>
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Avatar, Progress } from "frappe-ui";
import { BarChart, ChartCard, LineChart } from "frappe-ui/charts";
import { ListHeaderCellSort } from "frappe-ui/list";
import { __ } from "@/translation";
import { PRIORITY_SERIES } from "../data/badges";
import { BASE_COLUMNS, type ColumnKey } from "../data/columns";
import { PRIORITIES, istDate, type Ticket } from "../data/tickets";
import { useSort } from "../composables/useSort";

type AgentLoad = {
  name: string;
  open: number;
  overdue: number;
  pct: number;
  ink: string;
};
const props = defineProps<{
  tickets: Ticket[];
  agents: AgentLoad[];
  loaded: boolean;
}>();
const emit = defineEmits<{
  drill: [rows: Ticket[], columns: ColumnKey[], title: string];
}>();

const AGENT_GRID =
  "grid grid-cols-[1.75rem_minmax(0,1fr)_5rem_5.5rem_4rem_2.75rem] items-center gap-3";
const agentSort = useSort<"name" | "open" | "overdue" | "pct">("overdue");
const sortedAgents = computed(() =>
  agentSort.sort(props.agents, (agent, column) => agent[column])
);

const AGE_BUCKETS = ["0-3d", "4-7d", "8-14d", "15d+"];
// One bucket rule for the bars and the drill-down, so each ticket lands in exactly one bar.
function ageBucket(ticket: Ticket): string {
  return ticket.age <= 3
    ? "0-3d"
    : ticket.age <= 7
    ? "4-7d"
    : ticket.age <= 14
    ? "8-14d"
    : "15d+";
}
function countBy(
  rows: Ticket[],
  key: (t: Ticket) => string | null
): Record<string, number> {
  const counts: Record<string, number> = {};
  rows.forEach((t) => {
    const value = key(t);
    if (value !== null) counts[value] = (counts[value] ?? 0) + 1;
  });
  return counts;
}
function descendingRows(counts: Record<string, number>) {
  return Object.entries(counts)
    .sort(([, a], [, b]) => b - a)
    .map(([label, tickets]) => ({ label, tickets }));
}

const openTickets = computed(() =>
  props.tickets.filter((t) => t.main === "Open")
);
const typeRows = computed(() =>
  descendingRows(countBy(props.tickets, (t) => t.ticketType))
);
const teamRows = computed(() =>
  descendingRows(countBy(props.tickets, (t) => t.team))
);
const ageRows = computed(() => {
  const counts = countBy(openTickets.value, ageBucket);
  return AGE_BUCKETS.map((label) => ({ label, tickets: counts[label] ?? 0 }));
});
const trendRows = computed(() => {
  const counts = countBy(props.tickets, (t) =>
    t.created ? istDate(t.created) : null
  );
  return Object.keys(counts)
    .sort()
    .map((date) => ({ date, tickets: counts[date] }));
});
const priorityRows = computed(() =>
  ["Open", "Closed"].map((main) => ({
    main,
    ...Object.fromEntries(
      PRIORITIES.map((p) => [
        p,
        props.tickets.filter((t) => t.main === main && t.priority === p).length,
      ])
    ),
  }))
);

function drillBy(key: "ticketType" | "team", value: string, label: string) {
  const columns =
    key === "team" ? BASE_COLUMNS.filter((c) => c !== "team") : BASE_COLUMNS;
  emit(
    "drill",
    props.tickets.filter((t) => t[key] === value),
    columns,
    `${label}: ${value}`
  );
}
function drillAge(bucket: string) {
  emit(
    "drill",
    openTickets.value.filter((t) => ageBucket(t) === bucket),
    BASE_COLUMNS,
    `${__("Age")}: ${bucket}`
  );
}
function drillAgent(name: string) {
  emit(
    "drill",
    openTickets.value.filter((t) => t.agentsList.includes(name)),
    BASE_COLUMNS,
    __("Open tickets of {0}", [name])
  );
}
</script>
