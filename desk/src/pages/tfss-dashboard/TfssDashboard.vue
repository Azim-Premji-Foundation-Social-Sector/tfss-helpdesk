<template>
  <div class="flex h-full flex-col">
    <LayoutHeader>
      <template #left-header>
        <div class="text-lg-medium text-ink-gray-9">
          {{ __("TFSS Dashboard") }}
        </div>
      </template>
      <template #right-header>
        <Button
          variant="outline"
          icon-left="lucide-rotate-ccw"
          :label="__('Clear all')"
          :disabled="!dashboard.filters.isFiltered.value"
          @click="dashboard.filters.clearAll"
        />
        <Button
          variant="outline"
          icon-left="lucide-life-buoy"
          :label="__('Support Hub')"
          @click="hubOpen = true"
        />
        <Button
          variant="outline"
          icon-left="lucide-refresh-cw"
          :label="__('Refresh')"
          :loading="dashboard.loaded.value && dashboard.resource.loading"
          @click="dashboard.refresh"
        />
      </template>
    </LayoutHeader>
    <div class="flex-1 overflow-y-auto">
      <div class="w-full space-y-6 px-5 pb-10 pt-5">
        <FilterBar
          :filters="dashboard.filters"
          :options="dashboard.optionsFor"
        />
        <OverviewSection
          :filters="dashboard.filters"
          :operational="dashboard.operationalMetrics.value"
          :sla="dashboard.slaMetrics.value"
          :overdue="dashboard.overdue.value"
          :loaded="dashboard.loaded.value"
          @drill="drillCard"
          @open="openTicket"
        />
        <ChartsSection
          :tickets="dashboard.tickets.value"
          :agents="dashboard.agentWorkload.value"
          :loaded="dashboard.loaded.value"
          @drill="drill"
        />
        <ExploreSection
          :group-by="dashboard.groupBy"
          :loaded="dashboard.loaded.value"
          @drill="drill"
        />
        <TicketRegister
          :tickets="dashboard.tickets.value"
          :loaded="dashboard.loaded.value"
          :error="loadError"
          @open="openTicket"
        />
      </div>
    </div>

    <SliceDialog :slice="slice" @close="slice = null" @open="openFromSlice" />
    <TicketDetailDialog
      :ticket="
        detailIndex >= 0 ? dashboard.tickets.value[detailIndex] ?? null : null
      "
      :index="detailIndex"
      :total="dashboard.tickets.value.length"
      @close="detailIndex = -1"
      @step="detailIndex += $event"
    />
    <SupportHubDialog :open="hubOpen" @close="hubOpen = false" />
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from "vue";
import { Button } from "frappe-ui";
import LayoutHeader from "@/components/LayoutHeader.vue";
import { __ } from "@/translation";
import FilterBar from "./components/FilterBar.vue";
import OverviewSection from "./components/OverviewSection.vue";
import ChartsSection from "./components/ChartsSection.vue";
import ExploreSection from "./components/ExploreSection.vue";
import TicketRegister from "./components/TicketRegister.vue";
import SliceDialog, { type Slice } from "./components/SliceDialog.vue";
import TicketDetailDialog from "./components/TicketDetailDialog.vue";
import SupportHubDialog from "./components/SupportHubDialog.vue";
import {
  useTicketDashboard,
  type Metric,
} from "./composables/useTicketDashboard";
import { BASE_COLUMNS, type ColumnKey } from "./data/columns";
import type { Ticket } from "./data/tickets";

const dashboard = useTicketDashboard();
const slice = ref<Slice | null>(null);
const detailIndex = ref(-1);
const hubOpen = ref(false);

const loadError = computed(() => {
  const error = dashboard.resource.error as {
    messages?: string[];
    message?: string;
  } | null;
  return error
    ? error.messages?.join(", ") ||
        error.message ||
        __("Could not load tickets")
    : "";
});

function drill(rows: Ticket[], columns: ColumnKey[], title: string) {
  slice.value = { rows, columns, title };
}
function drillCard(card: Metric) {
  const columns: ColumnKey[] =
    card.key === "closedrecent"
      ? [...BASE_COLUMNS, "resolutionDate"]
      : BASE_COLUMNS;
  drill(dashboard.rowsFor(card.key), columns, card.label);
}
function openTicket(id: string) {
  detailIndex.value = dashboard.tickets.value.findIndex((t) => t.id === id);
}
function openFromSlice(id: string) {
  slice.value = null;
  openTicket(id);
}
</script>
