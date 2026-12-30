<template>
  <div class="px-3">
    <Row :label="__('To')" items-center>
      <span
        v-for="agent in agents"
        :key="agent.full_name"
        class="flex min-w-0 items-center gap-1 rounded-2 border border-outline-gray-2 py-0.5 pl-1 pr-1.5"
      >
        <Avatar size="xs" :image="agent.image" :label="agent.full_name" />
        <span class="truncate text-xs leading-4 text-ink-gray-8">
          {{ agent.full_name }}
        </span>
      </span>
      <Tooltip v-if="!agents?.length" :text="hint">
        <span
          class="flex min-w-0 cursor-default items-center gap-1 rounded-2 bg-surface-gray-2 py-0.5 pl-1 pr-1.5"
        >
          <span
            class="grid size-4 shrink-0 place-items-center rounded-full bg-surface-gray-4 text-ink-gray-6"
            aria-hidden="true"
          >
            <span class="lucide-headset size-2.5" />
          </span>
          <span class="truncate text-xs leading-4 text-ink-gray-8">
            {{ __("Support team") }}
          </span>
        </span>
      </Tooltip>
      <div class="ms-auto flex shrink-0 items-center gap-1">
        <Button
          v-for="row in ROWS"
          :key="row.key"
          variant="ghost"
          size="xs"
          :label="row.label"
          :class="open[row.key] ? '!bg-surface-gray-4' : '!text-ink-gray-5'"
          @click="toggle(row.key)"
        />
      </div>
    </Row>
    <Transition
      v-for="row in ROWS"
      :key="row.key"
      enter-active-class="overflow-hidden transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none"
      leave-active-class="overflow-hidden transition-[grid-template-rows,opacity] duration-100 ease-in motion-reduce:transition-none"
      enter-from-class="!grid-rows-[0fr] opacity-0"
      leave-to-class="!grid-rows-[0fr] opacity-0"
    >
      <div v-if="open[row.key]" class="grid grid-rows-[1fr]">
        <div class="min-h-0">
          <Row :label="row.label">
            <RecipientSelect
              v-model="recipients[row.key].value"
              class="flex-1"
            />
          </Row>
        </div>
      </div>
    </Transition>
    <div class="-mx-3 mt-2 border-b border-outline-gray-1" />
  </div>
</template>

<script setup lang="ts">
// The desk composer's To, CC and BCC rows. To is the assigned agent, or the
// support team until the assignment rule picks one.
import { computed, reactive, watch } from "vue";
import { Avatar, Button, Tooltip } from "frappe-ui";
import Row from "@framework/ui/components/Composer/EmailComposer/HeaderRow.vue";
import RecipientSelect from "@framework/ui/components/Composer/EmailComposer/RecipientSelect.vue";
import type { Recipient } from "@framework/ui/components/Composer";
import { __ } from "@helpdesk/shared/translation";

type RowKey = "cc" | "bcc";

defineProps<{
  hint: string;
  agents?: { full_name: string; image?: string }[];
}>();
const cc = defineModel<string[]>("cc", { default: () => [] });
const bcc = defineModel<string[]>("bcc", { default: () => [] });

const ROWS: { key: RowKey; label: string }[] = [
  { key: "cc", label: "CC" },
  { key: "bcc", label: "BCC" },
];
const emails = { cc, bcc };
const recipients = {
  cc: asRecipients("cc"),
  bcc: asRecipients("bcc"),
};
const open = reactive({ cc: false, bcc: false });

// Prefilled addresses, like a reply all's, open their row.
watch(
  [() => cc.value.length, () => bcc.value.length],
  ([ccCount, bccCount]) => {
    if (ccCount) open.cc = true;
    if (bccCount) open.bcc = true;
  },
  { immediate: true }
);

function asRecipients(key: RowKey) {
  return computed<Recipient[]>({
    get: () => emails[key].value.map((email) => ({ email })),
    set: (value) =>
      (emails[key].value = value.map((recipient) => recipient.email)),
  });
}

// Closing a row drops its addresses, so none are sent unseen.
function toggle(key: RowKey) {
  open[key] = !open[key];
  if (!open[key]) emails[key].value = [];
}

function reset() {
  cc.value = [];
  bcc.value = [];
  open.cc = open.bcc = false;
}
defineExpose({ reset });
</script>
