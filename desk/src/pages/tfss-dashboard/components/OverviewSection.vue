<template>
  <section>
    <h2 class="mb-3 text-base font-semibold text-ink-gray-9">
      {{ __("Operational overview") }}
    </h2>
    <MetricStrip
      :metrics="operational"
      :loading="!loaded"
      @select="emit('drill', $event)"
    />
  </section>

  <section>
    <div class="mb-3 flex flex-wrap items-center justify-between gap-3">
      <h2 class="text-base font-semibold text-ink-gray-9">
        {{ __("SLA overview") }}
      </h2>
      <div class="flex flex-wrap items-center gap-4">
        <label
          class="flex items-center gap-2 text-xs font-medium text-ink-gray-5"
        >
          {{ __("Aging threshold") }}
          <TextInput
            type="number"
            size="sm"
            class="w-16"
            :model-value="filters.agingDays.value"
            @update:model-value="setAging"
          />
          {{ __("days") }}
        </label>
        <Tooltip
          :text="
            __(
              '0 is today, 1 is yesterday (calendar day), 2 or more is a rolling window ending now.'
            )
          "
        >
          <label
            class="flex items-center gap-2 text-xs font-medium text-ink-gray-5"
          >
            {{ __("Closed within") }}
            <TextInput
              type="number"
              size="sm"
              class="w-16"
              :model-value="filters.closedWithinDays.value"
              @update:model-value="setClosedWithin"
            />
            {{ __("days") }}
          </label>
        </Tooltip>
      </div>
    </div>
    <MetricStrip
      :metrics="sla"
      :loading="!loaded"
      @select="emit('drill', $event)"
    />
  </section>

  <section>
    <div class="mb-3 flex items-center justify-between gap-3">
      <h2 class="text-base font-semibold text-ink-gray-9">
        {{ __("Overdue tickets") }}
      </h2>
      <Badge
        v-if="loaded && overdue.length"
        theme="red"
        :label="
          overdue.length > 8
            ? __('Top 8 of {0}', [overdue.length])
            : __('{0} overdue', [overdue.length])
        "
      />
    </div>
    <div class="rounded-6 border border-outline-gray-1 bg-surface-base p-3">
      <div v-if="!loaded" class="space-y-2">
        <Skeleton v-for="n in 3" :key="n" class="h-6 w-full" />
      </div>
      <p v-else-if="!overdue.length" class="py-3 text-sm text-ink-gray-5">
        {{ __("No overdue tickets in the current filter.") }}
      </p>
      <TicketList
        v-else
        v-model:sort-key="sortKey"
        v-model:sort-dir="sortDir"
        :rows="topOverdue"
        :columns="OVERDUE_COLUMNS"
        @open="emit('open', $event)"
      />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Badge, Skeleton, TextInput, Tooltip } from "frappe-ui";
import { __ } from "@/translation";
import MetricStrip from "./MetricStrip.vue";
import TicketList from "./TicketList.vue";
import { compareBy, type ColumnKey } from "../data/columns";
import type { Ticket } from "../data/tickets";
import type { DashboardFilters } from "../composables/useDashboardFilters";
import type { Metric } from "../composables/useTicketDashboard";

const props = defineProps<{
  filters: DashboardFilters;
  operational: Metric[];
  sla: Metric[];
  overdue: Ticket[];
  loaded: boolean;
}>();
const emit = defineEmits<{ drill: [metric: Metric]; open: [id: string] }>();

const OVERDUE_COLUMNS: ColumnKey[] = [
  "id",
  "subject",
  "priority",
  "created",
  "age",
  "agent",
];
const sortKey = ref<ColumnKey | null>("age");
const sortDir = ref<"asc" | "desc">("desc");
const topOverdue = computed(() => {
  const rows = sortKey.value
    ? [...props.overdue].sort(compareBy(sortKey.value, sortDir.value))
    : props.overdue;
  return rows.slice(0, 8);
});

function setAging(value: string | number) {
  const days = Number(value);
  props.filters.agingDays.value = days > 0 ? days : 10;
}
function setClosedWithin(value: string | number) {
  const days = Number(value);
  props.filters.closedWithinDays.value = days >= 0 ? days : 1;
}
</script>
