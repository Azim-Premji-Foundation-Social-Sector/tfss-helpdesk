<template>
  <div class="overflow-x-auto">
    <List
      :columns="columns.map((c) => WIDTHS[c] ?? '9rem')"
      :row-height="40"
      :style="{ minWidth }"
    >
      <ListHeader>
        <ListHeaderCellSort
          v-for="column in columns"
          :key="column"
          :direction="sortKey === column ? sortDir : null"
          @click="sortBy(column)"
        >
          {{ COLUMN_LABELS[column] || column }}
        </ListHeaderCellSort>
      </ListHeader>
      <ListRows :items="rows" row-key="id" v-slot="{ item }">
        <ListRow @click="emit('open', item.id)">
          <ListCell v-for="column in columns" :key="column">
            <Badge
              v-if="column === 'main'"
              :label="item.main"
              :theme="mainTheme(item.main)"
            />
            <Badge
              v-else-if="column === 'priority'"
              :label="item.priority"
              :theme="priorityTheme(item.priority)"
            />
            <span
              v-else-if="column === 'age'"
              class="text-sm tabular-nums"
              :class="item.overdue ? 'text-ink-red-6' : 'text-ink-gray-7'"
            >
              {{ item.age.toFixed(1) }}
            </span>
            <span
              v-else-if="column === 'subject'"
              class="truncate text-base text-ink-gray-8"
              :title="item.subject"
              >{{ cellText(item, column) }}</span
            >
            <span
              v-else
              class="truncate text-sm text-ink-gray-7"
              :class="{ 'tabular-nums': NUMERIC.has(column) }"
              >{{ cellText(item, column) }}</span
            >
          </ListCell>
        </ListRow>
      </ListRows>
    </List>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Badge } from "frappe-ui";
import {
  List,
  ListCell,
  ListHeader,
  ListHeaderCellSort,
  ListRow,
  ListRows,
} from "frappe-ui/list";
import { mainTheme, priorityTheme } from "../data/badges";
import { COLUMN_LABELS, cellText, type ColumnKey } from "../data/columns";
import type { Ticket } from "../data/tickets";

const props = defineProps<{ rows: Ticket[]; columns: ColumnKey[] }>();
const sortKey = defineModel<ColumnKey | null>("sortKey", { default: null });
const sortDir = defineModel<"asc" | "desc">("sortDir", { default: "asc" });
const emit = defineEmits<{ open: [id: string] }>();

const WIDTHS: Partial<Record<ColumnKey, string>> = {
  id: "5.5rem",
  subject: "minmax(16rem,1fr)",
  main: "6.5rem",
  priority: "6.5rem",
  age: "5rem",
  created: "7rem",
  resolutionDate: "8rem",
  modified: "10rem",
};
const NUMERIC = new Set<ColumnKey>([
  "id",
  "created",
  "modified",
  "resolutionDate",
]);
const minWidth = computed(
  () => `${Math.max(640, props.columns.length * 120)}px`
);

function sortBy(column: ColumnKey) {
  if (sortKey.value === column)
    sortDir.value = sortDir.value === "asc" ? "desc" : "asc";
  else {
    sortKey.value = column;
    sortDir.value = "desc";
  }
}
</script>
