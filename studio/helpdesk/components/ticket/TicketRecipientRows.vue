<template>
  <div :class="ROW">
    <span :class="LABEL">{{ __("To") }}</span>
    <Tooltip :text="hint">
      <span class="flex h-7 min-w-0 flex-1 cursor-default items-center gap-2">
        <span
          class="grid size-5 shrink-0 place-items-center rounded-full bg-surface-gray-2 text-ink-gray-6"
          aria-hidden="true"
        >
          <span class="lucide-headset size-3" />
        </span>
        <span class="truncate text-base text-ink-gray-8">{{
          __("Support team")
        }}</span>
        <span class="truncate text-p-sm text-ink-gray-5 max-sm:hidden">
          {{ note }}
        </span>
      </span>
    </Tooltip>
    <div class="ms-auto flex shrink-0 items-center">
      <Button
        v-for="row in closedRows"
        :key="row.key"
        variant="ghost"
        size="sm"
        :label="row.label"
        :aria-label="__('Add {0}', [row.label])"
        class="!px-2 !text-ink-gray-5 hover:!text-ink-gray-8"
        @click="openRow(row.key)"
      />
    </div>
  </div>

  <Transition
    v-for="row in ROWS"
    :key="row.key"
    enter-active-class="transition-[grid-template-rows,opacity] duration-200 ease-out motion-reduce:transition-none"
    leave-active-class="transition-[grid-template-rows,opacity] duration-100 ease-in motion-reduce:transition-none"
    enter-from-class="!grid-rows-[0fr] opacity-0"
    leave-to-class="!grid-rows-[0fr] opacity-0"
  >
    <div v-if="open[row.key]" class="grid grid-rows-[1fr]">
      <div class="min-h-0 overflow-hidden">
        <div :class="ROW" @click.self="inputs[row.key]?.focus()">
          <span :class="LABEL" @click="inputs[row.key]?.focus()">{{
            row.label
          }}</span>
          <!-- MultiEmailInput styles its inner box with `class`, so the wrapper takes flex-1 -->
          <div class="min-w-0 flex-1">
            <MultiEmailInput
              :ref="(input) => (inputs[row.key] = input as Focusable)"
              v-model="emails[row.key].value"
              :options="[]"
              :placeholder="row.placeholder"
              class="min-h-7 !gap-1 !bg-transparent !p-0"
            />
          </div>
          <Tooltip :text="__('Remove {0}', [row.label])">
            <Button
              variant="ghost"
              size="sm"
              icon="lucide-x"
              :aria-label="__('Remove {0}', [row.label])"
              class="shrink-0 !text-ink-gray-5 hover:!text-ink-gray-8"
              @click="closeRow(row.key)"
            />
          </Tooltip>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script lang="ts">
// Row classes, shared with the new-ticket form's Subject row. In a .vue file so
// the desk's Tailwind scan, which reads only .vue here, picks them up.
export const ROW = "flex min-h-10 items-center gap-3 px-2 py-1";
export const LABEL =
  "flex w-16 shrink-0 cursor-default select-none items-center text-p-sm text-ink-gray-5";
</script>

<script setup lang="ts">
// To (the support team) plus Cc and Bcc rows that open on demand. Renders rows
// only, for a parent that draws the dividers.
import { computed, nextTick, reactive, watch } from "vue";
import { Button, Tooltip } from "frappe-ui";
import { MultiEmailInput } from "frappe-ui/experimental";
import { __ } from "@helpdesk/shared/translation";

type RowKey = "cc" | "bcc";
type Focusable = { focus: () => void } | null;

defineProps<{ hint: string; note: string }>();
const cc = defineModel<string[]>("cc", { default: () => [] });
const bcc = defineModel<string[]>("bcc", { default: () => [] });

const emails = { cc, bcc };
const inputs: Partial<Record<RowKey, Focusable>> = {};
const ROWS: { key: RowKey; label: string; placeholder: string }[] = [
  {
    key: "cc",
    label: __("Cc"),
    placeholder: __("Add an email, then press Enter"),
  },
  {
    key: "bcc",
    label: __("Bcc"),
    placeholder: __("Hidden from the other recipients"),
  },
];
const open = reactive<Record<RowKey, boolean>>({
  cc: cc.value.length > 0,
  bcc: bcc.value.length > 0,
});
const closedRows = computed(() => ROWS.filter((row) => !open[row.key]));
// Addresses set from outside, like a reply's prefilled Cc, open their row.
watch(
  [() => cc.value.length, () => bcc.value.length],
  ([ccCount, bccCount]) => {
    if (ccCount) open.cc = true;
    if (bccCount) open.bcc = true;
  }
);

async function openRow(key: RowKey) {
  open[key] = true;
  await nextTick();
  inputs[key]?.focus();
}

// Clear the addresses, let that paint for one frame, then fold the row away;
// a closed row never sends addresses unseen.
async function closeRow(key: RowKey) {
  if (emails[key].value.length) {
    emails[key].value = [];
    await new Promise(requestAnimationFrame);
  }
  open[key] = false;
}

// Close all rows, as after a reply is sent.
function reset() {
  cc.value = [];
  bcc.value = [];
  open.cc = open.bcc = false;
}
defineExpose({ reset });
</script>

<style scoped>
/* Same as the desk composer: no focus ring, so the row reads as a typeable line. */
:deep([data-slot="control"]:focus-within) {
  box-shadow: none;
  outline: none;
}

/* Chips stand out on the transparent row; hover and press show they react. */
:deep([data-slot="tag"]) {
  @apply border-outline-gray-2 transition hover:bg-surface-gray-2 active:scale-[0.98] active:bg-surface-gray-3;
}

/* Backspace selects the last chip; frappe-ui/experimental's own ring classes may not compile. */
:deep([data-slot="tag"][aria-current="true"]) {
  @apply ring-2 ring-outline-gray-3;
}
</style>
