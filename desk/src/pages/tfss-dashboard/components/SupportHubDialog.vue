<template>
  <Dialog
    v-model:open="isOpen"
    size="7xl"
    :title="__('Support process, SLA matrix and escalation matrix')"
  >
    <Tabs v-model="tab" :tabs="HUB_TABS">
      <template #tab-panel="{ tab: current }">
        <div class="space-y-5 pt-5 text-p-base text-ink-gray-7">
          <template v-if="current.value === 'process'">
            <h3 class="text-lg-semibold text-ink-gray-9">
              {{ __("Ticket handling process in Helpdesk") }}
            </h3>
            <p>{{ hub.process.purpose }}</p>
            <div class="rounded-6 bg-surface-red-2 px-4 py-3 text-ink-red-7">
              <span class="font-semibold">{{ __("Core rule:") }}</span>
              {{ hub.process.coreRule }}
            </div>
            <p class="text-ink-gray-5">
              {{
                __(
                  "Response and resolution targets are in the SLA matrix; who to escalate to and when is in the escalation matrix."
                )
              }}
            </p>

            <h4 class="text-base-semibold text-ink-gray-8">
              {{ __("Statuses and request types") }}
            </h4>
            <p>{{ hub.process.statusIntro }}</p>
            <table class="w-full text-start text-base">
              <thead class="text-sm text-ink-gray-5">
                <tr class="border-b border-outline-gray-1">
                  <th class="py-2 pe-3 text-start font-medium">
                    {{ __("Status (agents see)") }}
                  </th>
                  <th class="py-2 pe-3 text-start font-medium">
                    {{ __("Requestor sees") }}
                  </th>
                  <th class="py-2 pe-3 text-start font-medium">
                    {{ __("SLA clock") }}
                  </th>
                  <th class="py-2 text-start font-medium">{{ __("When") }}</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in hub.process.statuses"
                  :key="row[0]"
                  class="border-b border-outline-gray-1 last:border-b-0"
                >
                  <td class="py-2 pe-3 font-medium text-ink-gray-8">
                    {{ row[0] }}
                  </td>
                  <td class="py-2 pe-3">{{ row[1] }}</td>
                  <td class="py-2 pe-3">
                    <Badge :label="row[2]" :theme="clockTheme(row[2])" />
                  </td>
                  <td class="py-2">{{ row[3] }}</td>
                </tr>
              </tbody>
            </table>
            <p>{{ hub.process.statusNote }}</p>
            <div class="flex flex-wrap items-center gap-1.5">
              <span>{{ __("Each ticket also gets one request type:") }}</span>
              <Badge
                v-for="type in hub.process.requestTypes"
                :key="type"
                :label="type"
              />
            </div>

            <h4 class="text-base-semibold text-ink-gray-8">
              {{ __("Roles") }}
            </h4>
            <div class="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div
                v-for="role in hub.process.roles"
                :key="role.name"
                class="rounded-6 border border-outline-gray-1 p-4"
              >
                <h5 class="text-base-semibold text-ink-gray-8">
                  {{ role.name }}
                </h5>
                <ul class="mt-2 list-disc space-y-1 ps-4">
                  <li v-for="item in role.items" :key="item">{{ item }}</li>
                </ul>
              </div>
            </div>

            <h4 class="text-base-semibold text-ink-gray-8">
              {{ __("Resolving a ticket") }}
            </h4>
            <p>{{ hub.process.resolveIntro }}</p>
            <ol class="list-decimal space-y-1 ps-5">
              <li v-for="step in hub.process.resolveSteps" :key="step">
                {{ step }}
              </li>
            </ol>

            <h4 class="text-base-semibold text-ink-gray-8">
              {{ __("After resolution") }}
            </h4>
            <p>{{ hub.process.afterIntro }}</p>
            <table class="w-full text-base">
              <tbody>
                <tr
                  v-for="row in hub.process.after"
                  :key="row[0]"
                  class="border-b border-outline-gray-1 last:border-b-0"
                >
                  <td
                    class="w-2/5 py-2 pe-3 align-top font-medium text-ink-gray-8"
                  >
                    {{ row[0] }}
                  </td>
                  <td class="py-2">{{ row[1] }}</td>
                </tr>
              </tbody>
            </table>
          </template>

          <template v-else-if="current.value === 'sla'">
            <h3 class="text-lg-semibold text-ink-gray-9">
              {{ __("TFSS SLA matrix") }}
            </h3>
            <p>{{ hub.sla.intro }}</p>
            <table class="w-full text-base">
              <thead class="text-sm text-ink-gray-5">
                <tr class="border-b border-outline-gray-1">
                  <th class="py-2 pe-3 text-start font-medium">
                    {{ __("Priority") }}
                  </th>
                  <th class="py-2 pe-3 text-start font-medium">
                    {{ __("First response") }}
                  </th>
                  <th class="py-2 pe-3 text-start font-medium">
                    {{ __("Resolution") }}
                  </th>
                  <th class="py-2 text-start font-medium">
                    {{ __("In working days") }}
                  </th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="row in hub.sla.rows"
                  :key="row[0]"
                  class="border-b border-outline-gray-1 last:border-b-0"
                >
                  <td class="py-2 pe-3">
                    <Badge
                      :label="row[0]"
                      :theme="priorityTheme(row[0].split(' ')[0])"
                    />
                  </td>
                  <td class="py-2 pe-3 tabular-nums">{{ row[1] }}</td>
                  <td class="py-2 pe-3 tabular-nums">{{ row[2] }}</td>
                  <td class="py-2">{{ row[3] }}</td>
                </tr>
              </tbody>
            </table>
            <ul class="list-disc space-y-1 ps-5 text-ink-gray-5">
              <li v-for="note in hub.sla.notes" :key="note">{{ note }}</li>
            </ul>
          </template>

          <template v-else>
            <h3 class="text-lg-semibold text-ink-gray-9">
              {{ __("Support escalation matrix") }}
            </h3>
            <div
              class="rounded-6 bg-surface-amber-2 px-4 py-3 text-ink-amber-7"
            >
              {{ hub.esc.intro }}
            </div>
            <h4 class="text-base-semibold text-ink-gray-8">
              {{ __("Escalation trigger times") }}
            </h4>
            <p class="text-ink-gray-5">{{ hub.esc.daysNote }}</p>
            <div class="overflow-x-auto">
              <table class="w-full min-w-[720px] text-base">
                <thead class="text-sm text-ink-gray-5">
                  <tr class="border-b border-outline-gray-1">
                    <th
                      v-for="heading in ESCALATION_HEADINGS"
                      :key="heading"
                      class="py-2 pe-3 text-start font-medium"
                    >
                      {{ __(heading) }}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  <tr
                    v-for="row in hub.esc.rows"
                    :key="row[0]"
                    class="border-b border-outline-gray-1 last:border-b-0"
                  >
                    <td class="py-2 pe-3">
                      <Badge
                        :label="row[0]"
                        :theme="priorityTheme(row[0].split(' ')[0])"
                      />
                    </td>
                    <td
                      v-for="(cell, column) in row.slice(1)"
                      :key="column"
                      class="py-2 pe-3"
                    >
                      {{ cell }}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <div class="grid grid-cols-1 gap-3 md:grid-cols-2">
              <div
                v-for="flow in hub.esc.flows"
                :key="flow.title"
                class="rounded-6 border border-outline-gray-1 p-4"
              >
                <h5 class="text-base-semibold text-ink-gray-8">
                  {{ flow.title }}
                </h5>
                <ol class="mt-2 list-decimal space-y-1 ps-5">
                  <li v-for="step in flow.steps" :key="step">{{ step }}</li>
                </ol>
              </div>
            </div>
            <div class="rounded-6 bg-surface-gray-2 px-4 py-3">
              <span class="font-semibold text-ink-gray-8">{{
                __("Remember")
              }}</span>
              <ul class="mt-1 list-disc space-y-1 ps-5">
                <li v-for="item in hub.esc.remember" :key="item">{{ item }}</li>
              </ul>
            </div>
          </template>
        </div>
      </template>
    </Tabs>
    <template #actions>
      <div class="flex items-center justify-between gap-3">
        <span class="text-sm text-ink-gray-5">{{
          __("Source: TFSS Support Process, SLA Matrix and Escalation Matrix")
        }}</span>
        <Button variant="solid" :label="__('Close')" @click="isOpen = false" />
      </div>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { computed, ref, watch } from "vue";
import { Badge, Button, Dialog, Tabs } from "frappe-ui";
import { __ } from "@/translation";
import { clockTheme, priorityTheme } from "../data/badges";
import { HUB_TABS, SUPPORT_HUB as hub, type HubTab } from "../data/supportHub";

const ESCALATION_HEADINGS = [
  "Priority",
  "Resolution SLA",
  "Follow-up with team (Support Individual)",
  "1st escalation: Supervisor / Manager",
  "2nd escalation: Skip-level Manager",
];

const props = defineProps<{ open: boolean }>();
const emit = defineEmits<{ close: [] }>();

const isOpen = computed({
  get: () => props.open,
  set: (open) => !open && emit("close"),
});
const tab = ref<HubTab>("process");
watch(
  () => props.open,
  (open) => open && (tab.value = "process")
);
</script>
