<template>
  <Dropdown :options="options" align="end">
    <Button
      variant="subtle"
      icon-left="lucide-download"
      icon-right="lucide-chevron-down"
      :label="label"
      :disabled="disabled"
      :loading="busy"
    />
  </Dropdown>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { Button, Dropdown, toast } from "frappe-ui";
import { __ } from "@/translation";
import {
  exportTable,
  type ExportFormat,
  type ExportTable,
} from "../data/exportTable";

const props = defineProps<{
  label: string;
  basename: string;
  table: () => ExportTable;
  disabled?: boolean;
}>();

const busy = ref(false);
const FORMATS: { format: ExportFormat; label: string; icon: string }[] = [
  { format: "xlsx", label: "Excel (.xlsx)", icon: "lucide-sheet" },
  { format: "pdf", label: "PDF", icon: "lucide-file-text" },
  { format: "csv", label: "CSV", icon: "lucide-file" },
];
const options = FORMATS.map(({ format, label, icon }) => ({
  label: __(label),
  icon,
  onClick: () => run(format),
}));

async function run(format: ExportFormat) {
  busy.value = true;
  try {
    const table = props.table();
    await exportTable(format, table, props.basename);
    toast.success(__("Downloaded {0} rows", [table.rows.length]));
  } catch (error) {
    toast.error(__("Export failed: {0}", [String(error)]));
    throw error;
  } finally {
    busy.value = false;
  }
}
</script>
