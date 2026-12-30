<template>
  <Dialog v-model:open="isOpen" size="3xl">
    <template #title>
      <div v-if="ticket" class="min-w-0">
        <div class="text-sm tabular-nums text-ink-gray-5">
          #{{ ticket.id }} · {{ __("Raised by {0}", [ticket.raisedBy]) }} ·
          {{ relativeTime(ticket.created) }}
        </div>
        <div class="mt-1 text-xl-semibold text-ink-gray-9">
          {{ ticket.subject }}
        </div>
        <div class="mt-2 flex flex-wrap gap-1.5">
          <Badge :label="ticket.main" :theme="mainTheme(ticket.main)" />
          <Badge
            v-if="ticket.sub !== 'Not categorized'"
            :label="ticket.sub"
            theme="gray"
          />
          <Badge
            :label="ticket.priority"
            :theme="priorityTheme(ticket.priority)"
          />
          <Badge v-if="ticket.overdue" :label="__('Overdue')" theme="red" />
        </div>
      </div>
    </template>
    <div v-if="ticket" class="flex flex-col gap-6">
      <TicketDetailsSection :key="`details-${ticket.id}`" :ticket="ticket" />
      <TicketTimelineSection
        :key="`timeline-${ticket.id}`"
        :ticket-id="ticket.id"
      />
    </div>
    <template #actions>
      <div class="flex items-center justify-between gap-3">
        <div class="flex items-center gap-2">
          <Button
            icon="lucide-chevron-left"
            :aria-label="__('Previous ticket')"
            :disabled="index <= 0"
            @click="emit('step', -1)"
          />
          <span class="text-sm tabular-nums text-ink-gray-5">{{
            __("{0} of {1}", [index + 1, total])
          }}</span>
          <Button
            icon="lucide-chevron-right"
            :aria-label="__('Next ticket')"
            :disabled="index >= total - 1"
            @click="emit('step', 1)"
          />
        </div>
        <Button
          variant="solid"
          icon-right="lucide-arrow-up-right"
          :label="__('Open ticket')"
          @click="openInDesk"
        />
      </div>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { useRouter } from "vue-router";
import { Badge, Button, Dialog } from "frappe-ui";
import { __ } from "@/translation";
import { mainTheme, priorityTheme } from "../data/badges";
import { relativeTime, type Ticket } from "../data/tickets";
import TicketDetailsSection from "./ticket-detail/TicketDetailsSection.vue";
import TicketTimelineSection from "./ticket-detail/TicketTimelineSection.vue";

const props = defineProps<{
  ticket: Ticket | null;
  index: number;
  total: number;
}>();
const emit = defineEmits<{ close: []; step: [offset: number] }>();
const router = useRouter();

const isOpen = computed({
  get: () => !!props.ticket,
  set: (open) => !open && emit("close"),
});

function openInDesk() {
  if (!props.ticket) return;
  const route = router.resolve({
    name: "TicketAgent",
    params: { ticketId: props.ticket.id },
  });
  window.open(route.href, "_blank");
}
</script>
