<template>
  <div
    class="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6"
  >
    <div v-for="def in FILTER_DEFS" :key="def.key">
      <label class="mb-1 block text-xs font-medium text-ink-gray-5">{{
        __(def.label)
      }}</label>
      <MultiSelect
        v-model="filters.values[def.key]"
        :options="options(def.key).map((value) => ({ label: value, value }))"
        :placeholder="__(def.placeholder)"
        class="w-full"
      />
    </div>
    <div>
      <label class="mb-1 block text-xs font-medium text-ink-gray-5">{{
        __("Start Date")
      }}</label>
      <DatePicker
        v-model="filters.startDate.value"
        :placeholder="__('Select date')"
        class="w-full"
      />
    </div>
    <div>
      <label class="mb-1 block text-xs font-medium text-ink-gray-5">{{
        __("End Date")
      }}</label>
      <DatePicker
        v-model="filters.endDate.value"
        :placeholder="__('Select date')"
        class="w-full"
      />
    </div>
    <div class="sm:col-span-2 lg:col-span-2 xl:col-span-1">
      <label class="mb-1 block text-xs font-medium text-ink-gray-5">{{
        __("Search")
      }}</label>
      <TextInput
        v-model="filters.search.value"
        type="search"
        :placeholder="__('Subject or ID')"
        :debounce="200"
        class="w-full"
      >
        <template #prefix>
          <span
            class="lucide-search size-4 text-ink-gray-5"
            aria-hidden="true"
          />
        </template>
      </TextInput>
    </div>
  </div>
</template>

<script setup lang="ts">
import { DatePicker, MultiSelect, TextInput } from "frappe-ui";
import { __ } from "@/translation";
import { FILTER_DEFS, type FilterKey } from "../data/columns";
import type { DashboardFilters } from "../composables/useDashboardFilters";

defineProps<{
  filters: DashboardFilters;
  options: (key: FilterKey) => string[];
}>();
</script>
