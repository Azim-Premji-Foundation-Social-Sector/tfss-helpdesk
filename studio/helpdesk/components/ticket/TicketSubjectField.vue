<template>
  <div
    class="divide-y divide-outline-elevation-2 overflow-hidden rounded-6 border border-outline-elevation-2"
  >
    <div :class="ROW">
      <label :for="subjectId" :class="LABEL">
        {{ __("Subject") }}
        <span class="ms-0.5 text-ink-red-6" aria-hidden="true">*</span>
      </label>
      <input
        :id="subjectId"
        v-model="subject"
        type="text"
        maxlength="140"
        required
        :placeholder="__('A short description')"
        class="h-7 min-w-0 flex-1 border-0 bg-transparent p-0 text-base text-ink-gray-8 placeholder:text-ink-gray-4 focus:ring-0 focus-visible:outline-none"
      />
    </div>

    <TicketRecipientRows
      v-model:cc="cc"
      v-model:bcc="bcc"
      :hint="
        __('An agent from the support team picks this up once it is created.')
      "
      :note="__('Assigned automatically')"
    />
  </div>
</template>

<script setup lang="ts">
// New-ticket header: Subject, then the recipient rows.
import { useId } from "vue";
import { __ } from "@helpdesk/shared/translation";
import TicketRecipientRows, { LABEL, ROW } from "./TicketRecipientRows.vue";

const subject = defineModel<string>("subject", { default: "" });
const cc = defineModel<string[]>("cc", { default: () => [] });
const bcc = defineModel<string[]>("bcc", { default: () => [] });

const subjectId = useId();
</script>
