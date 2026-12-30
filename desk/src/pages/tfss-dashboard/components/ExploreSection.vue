<template>
  <section class="space-y-3">
    <div>
      <h2 class="text-base font-semibold text-ink-gray-9">
        {{ __("Explore") }}
      </h2>
      <p class="mt-1 text-p-sm text-ink-gray-5">
        {{
          __(
            "Group tickets, then break each group down. For example, who raised the most tickets and of which type: group by Created by, then by Ticket type. Click a row to see its tickets."
          )
        }}
      </p>
    </div>
    <div class="flex flex-wrap gap-3">
      <Select
        v-model="groupKey"
        :options="dimensionOptions"
        :label="__('Group by')"
        class="w-52"
      />
      <Select
        v-model="thenKey"
        :options="[{ label: __('None'), value: 'none' }, ...dimensionOptions]"
        :label="__('Then by')"
        class="w-52"
      />
    </div>
    <div
      class="max-h-96 overflow-y-auto rounded-6 border border-outline-gray-1 bg-surface-base p-1"
    >
      <p
        v-if="loaded && !groups.length"
        class="px-4 py-6 text-p-sm text-ink-gray-5"
      >
        {{ __("No tickets match the current filters.") }}
      </p>
      <div
        v-else
        :class="[
          EXPLORE_GRID,
          'sticky top-0 z-10 border-b border-outline-gray-1 bg-surface-base px-4 py-1',
        ]"
      >
        <ListHeaderCellSort
          :direction="groupSort.directionOf('value')"
          @click="groupSort.toggle('value')"
          >{{ groupLabel }}</ListHeaderCellSort
        >
        <ListHeaderCellSort
          class="col-start-3"
          align="end"
          :direction="groupSort.directionOf('count')"
          @click="groupSort.toggle('count')"
          >{{ __("Tickets") }}</ListHeaderCellSort
        >
      </div>
      <button
        v-for="group in sortedGroups"
        :key="group.value"
        type="button"
        :class="[
          EXPLORE_GRID,
          'relative w-full border-b border-outline-gray-1 px-4 py-2.5 text-start last:border-b-0 hover:bg-surface-gray-1',
        ]"
        @click="drill(group)"
      >
        <span
          class="absolute inset-y-1 start-0 rounded-e-4 bg-surface-gray-2"
          :style="{ width: `${group.share}%` }"
          aria-hidden="true"
        />
        <span class="relative truncate text-base-medium text-ink-gray-8">{{
          group.value
        }}</span>
        <span class="relative flex flex-wrap justify-end gap-1">
          <Badge
            v-for="[value, count] in group.subs"
            v-show="thenKey !== 'none'"
            :key="value"
            :label="`${value}: ${count}`"
          />
        </span>
        <span
          class="relative text-end text-base-semibold tabular-nums text-ink-gray-9"
          >{{ group.count }}</span
        >
      </button>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Badge, Select } from "frappe-ui";
import { ListHeaderCellSort } from "frappe-ui/list";
import { __ } from "@/translation";
import { BASE_COLUMNS, EXPLORE_DIMS, type ColumnKey } from "../data/columns";
import type { Ticket } from "../data/tickets";
import type { TicketDashboard } from "../composables/useTicketDashboard";
import { useSort } from "../composables/useSort";

const props = defineProps<{
  groupBy: TicketDashboard["groupBy"];
  loaded: boolean;
}>();
const emit = defineEmits<{
  drill: [rows: Ticket[], columns: ColumnKey[], title: string];
}>();

const dimensionOptions = EXPLORE_DIMS.map((dim) => ({
  label: dim.label,
  value: dim.key,
}));
const groupKey = ref<ColumnKey>("raisedBy");
const thenKey = ref<ColumnKey | "none">("ticketType");
const groups = computed(() => props.groupBy(groupKey.value, thenKey.value));
const groupLabel = computed(
  () =>
    EXPLORE_DIMS.find((d) => d.key === groupKey.value)?.label ?? groupKey.value
);

const EXPLORE_GRID =
  "grid grid-cols-[minmax(8rem,14rem)_minmax(0,1fr)_5rem] items-center gap-3";
const groupSort = useSort<"value" | "count">("count");
const sortedGroups = computed(() =>
  groupSort.sort(groups.value, (group, column) => group[column])
);

function drill(group: { value: string; rows: Ticket[] }) {
  const columns = [...BASE_COLUMNS];
  if (thenKey.value !== "none" && !columns.includes(thenKey.value))
    columns.push(thenKey.value);
  emit("drill", group.rows, columns, `${groupLabel.value}: ${group.value}`);
}
</script>
