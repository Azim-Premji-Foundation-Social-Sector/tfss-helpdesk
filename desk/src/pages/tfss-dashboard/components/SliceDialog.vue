<template>
  <Dialog v-model:open="isOpen" size="7xl" :title="slice?.title">
    <template v-if="slice">
      <div class="mb-3 flex flex-wrap items-center gap-3">
        <TextInput
          v-model="search"
          type="search"
          :placeholder="__('Search within this slice')"
          class="w-72"
        >
          <template #prefix
            ><span
              class="lucide-search size-4 text-ink-gray-5"
              aria-hidden="true"
          /></template>
        </TextInput>
        <span class="text-sm tabular-nums text-ink-gray-5">
          {{
            search
              ? __("{0} of {1} shown", [visible.length, slice.rows.length])
              : recordCount(slice.rows.length)
          }}
        </span>
        <span class="ms-auto text-sm text-ink-gray-5">{{
          __("Click a column to sort, a row for full detail.")
        }}</span>
      </div>
      <p v-if="!slice.rows.length" class="py-6 text-p-sm text-ink-gray-5">
        {{ __("No records") }}
      </p>
      <TicketList
        v-else
        v-model:sort-key="sortKey"
        v-model:sort-dir="sortDir"
        :rows="visible"
        :columns="slice.columns"
        class="max-h-[60vh] overflow-y-auto"
        @open="emit('open', $event)"
      />
    </template>
    <template #actions>
      <div class="flex justify-end">
        <ExportButton
          :label="__('Export slice')"
          :basename="`helpdesk_slice_${istDate(new Date())}`"
          :table="exportSlice"
          :disabled="!visible.length"
        />
      </div>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Dialog, TextInput } from "frappe-ui";
import { __ } from "@/translation";
import ExportButton from "./ExportButton.vue";
import TicketList from "./TicketList.vue";
import {
  COLUMN_LABELS,
  cellText,
  compareBy,
  type ColumnKey,
} from "../data/columns";
import type { ExportTable } from "../data/exportTable";
import { istDate, type Ticket } from "../data/tickets";

export interface Slice {
  title: string;
  rows: Ticket[];
  columns: ColumnKey[];
}

const props = defineProps<{ slice: Slice | null }>();
const emit = defineEmits<{ close: []; open: [id: string] }>();

const isOpen = computed({
  get: () => !!props.slice,
  set: (open) => !open && emit("close"),
});
const search = ref("");
const sortKey = ref<ColumnKey | null>("created");
const sortDir = ref<"asc" | "desc">("desc");

watch(
  () => props.slice,
  () => {
    search.value = "";
    sortKey.value = "created";
    sortDir.value = "desc";
  }
);

const visible = computed(() => {
  if (!props.slice) return [];
  const { rows, columns } = props.slice;
  const sorted = sortKey.value
    ? [...rows].sort(compareBy(sortKey.value, sortDir.value))
    : rows;
  const text = search.value.toLowerCase();
  if (!text) return sorted;
  return sorted.filter((t) =>
    columns
      .map((c) => cellText(t, c))
      .join(" ")
      .toLowerCase()
      .includes(text)
  );
});

function recordCount(count: number): string {
  return count === 1 ? __("1 record") : __("{0} records", [count]);
}
function exportSlice(): ExportTable {
  const columns = props.slice?.columns ?? [];
  const header = columns.map((c) => COLUMN_LABELS[c] || c);
  const rows = visible.value.map((t) =>
    columns.map((c) =>
      c === "id"
        ? t.id
        : c === "age"
        ? Number(t.age.toFixed(1))
        : cellText(t, c).replace(/^—$/, "")
    )
  );
  return { title: props.slice?.title ?? "", header, rows };
}
</script>
