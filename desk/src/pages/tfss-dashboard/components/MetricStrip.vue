<template>
  <div
    class="grid gap-px overflow-hidden rounded-6 border border-outline-gray-1 bg-outline-gray-1"
    :class="COLUMNS[metrics.length] ?? COLUMNS[6]"
  >
    <button
      v-for="metric in metrics"
      :key="metric.label"
      type="button"
      class="group flex min-w-0 flex-col bg-surface-base px-3 py-2.5 text-start transition-colors hover:bg-surface-gray-1 focus-visible:z-10"
      @click="emit('select', metric)"
    >
      <span class="flex items-center justify-between gap-2">
        <span
          class="truncate text-xs font-medium uppercase tracking-wide text-ink-gray-5"
          >{{ __(metric.label) }}</span
        >
        <span
          class="lucide-chevron-right size-3.5 shrink-0 text-ink-gray-4 transition-transform group-hover:translate-x-0.5"
          aria-hidden="true"
        />
      </span>
      <Skeleton v-if="loading" class="mt-1.5 h-6 w-12" />
      <span v-else class="mt-1 flex items-baseline gap-1.5">
        <span
          class="text-xl font-semibold tabular-nums"
          :class="metric.alert ? 'text-ink-red-6' : 'text-ink-gray-9'"
          >{{ metric.value }}</span
        >
        <span
          v-if="metric.delta"
          class="text-xs font-medium tabular-nums"
          :class="
            metric.deltaAlert && metric.alert
              ? 'text-ink-red-6'
              : 'text-ink-gray-5'
          "
        >
          {{ metric.delta }}
        </span>
      </span>
      <span class="mt-0.5 truncate text-sm text-ink-gray-6">{{
        __(metric.sub)
      }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { Skeleton } from "frappe-ui";
import { __ } from "@/translation";
import type { Metric } from "../composables/useTicketDashboard";

defineProps<{ metrics: Metric[]; loading?: boolean }>();
const emit = defineEmits<{ select: [metric: Metric] }>();

// Column counts that divide the strip evenly, so no empty grey cell shows at the end of a row.
const COLUMNS: Record<number, string> = {
  6: "grid-cols-1 min-[380px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-6",
  5: "grid-cols-1 sm:grid-cols-5",
};
</script>
