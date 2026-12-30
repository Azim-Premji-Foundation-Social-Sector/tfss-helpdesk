<template>
  <section class="space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 class="text-base font-semibold text-ink-gray-9">
          {{ __("Ticket register") }}
        </h2>
        <p class="mt-1 text-p-sm text-ink-gray-5">
          {{
            loaded
              ? __("{0} tickets in current view", [sorted.length])
              : __("Loading tickets…")
          }}
        </p>
      </div>
      <ExportButton
        :label="__('Export view')"
        :basename="`helpdesk_tickets_${istDate(new Date())}`"
        :table="exportView"
        :disabled="!loaded || !sorted.length"
      />
    </div>
    <div class="rounded-6 border border-outline-gray-1 bg-surface-base">
      <p v-if="error" class="px-4 py-6 text-p-sm text-ink-red-6">
        {{ __("Could not load: {0}", [error]) }}
      </p>
      <div v-else-if="!loaded" class="space-y-2 p-4">
        <Skeleton v-for="n in 6" :key="n" class="h-6 w-full" />
      </div>
      <p
        v-else-if="!pageRows.length"
        class="px-4 py-6 text-p-sm text-ink-gray-5"
      >
        {{ __("No tickets match the current filters.") }}
      </p>
      <TicketList
        v-else
        v-model:sort-key="sortKey"
        v-model:sort-dir="sortDir"
        :rows="pageRows"
        :columns="REGISTER_COLUMNS"
        class="px-1 pt-1"
        @open="emit('open', $event)"
      />
      <div
        class="flex items-center justify-between gap-3 border-t border-outline-gray-1 px-4 py-2"
      >
        <span class="text-sm tabular-nums text-ink-gray-5">{{
          __("Page {0} of {1}", [currentPage + 1, pageCount])
        }}</span>
        <div class="flex gap-2">
          <Button
            icon-left="lucide-chevron-left"
            :label="__('Previous')"
            :disabled="currentPage <= 0"
            @click="page = currentPage - 1"
          />
          <Button
            icon-right="lucide-chevron-right"
            :label="__('Next')"
            :disabled="currentPage >= pageCount - 1"
            @click="page = currentPage + 1"
          />
        </div>
      </div>
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Button, Skeleton } from "frappe-ui";
import { __ } from "@/translation";
import ExportButton from "./ExportButton.vue";
import TicketList from "./TicketList.vue";
import {
  PAGE_SIZE,
  REGISTER_COLUMNS,
  compareBy,
  type ColumnKey,
} from "../data/columns";
import type { ExportTable } from "../data/exportTable";
import { istDate, type Ticket } from "../data/tickets";

const props = defineProps<{
  tickets: Ticket[];
  loaded: boolean;
  error: string;
}>();
const emit = defineEmits<{ open: [id: string] }>();

const sortKey = ref<ColumnKey | null>("age");
const sortDir = ref<"asc" | "desc">("desc");
const page = ref(0);

const sorted = computed(() =>
  sortKey.value
    ? [...props.tickets].sort(compareBy(sortKey.value, sortDir.value))
    : props.tickets
);
const pageCount = computed(
  () => Math.ceil(sorted.value.length / PAGE_SIZE) || 1
);
const currentPage = computed(() =>
  Math.max(0, Math.min(page.value, pageCount.value - 1))
);
const pageRows = computed(() =>
  sorted.value.slice(
    currentPage.value * PAGE_SIZE,
    (currentPage.value + 1) * PAGE_SIZE
  )
);
watch(
  () => props.tickets,
  () => (page.value = 0)
);

function exportView(): ExportTable {
  const header = [
    "ID",
    "Subject",
    "Main Category",
    "Ticket Type",
    "Priority",
    "Team",
    "Agent",
    "Created",
    "Age (days)",
    "Resolution Date",
  ];
  const rows = sorted.value.map((t) => [
    t.id,
    t.subject,
    t.main,
    t.ticketType,
    t.priority,
    t.team,
    t.agent,
    t.created ? istDate(t.created) : "",
    Number(t.age.toFixed(1)),
    t.resolutionDate ? istDate(t.resolutionDate) : "",
  ]);
  return { title: __("Ticket register"), header, rows };
}
</script>
