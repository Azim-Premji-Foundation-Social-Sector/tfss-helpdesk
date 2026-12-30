<template>
  <div v-if="analytics.data" class="flex flex-col gap-4">
    <TicketTimeline
      :timeline="analytics.data.timeline"
      :events="analytics.data.events"
    />
    <div class="grid items-start gap-4 lg:grid-cols-2">
      <ConversationSummary :summary="analytics.data.summary" />
      <AnalyticsMetricCards :metrics="analytics.data.metrics" />
    </div>
  </div>
  <div
    v-else-if="analytics.error"
    class="flex flex-col items-center gap-3 py-16"
  >
    <p class="text-p-base text-ink-gray-6">
      {{ __("Failed to load the timeline") }}
    </p>
    <Button :label="__('Retry')" @click="analytics.reload()" />
  </div>
  <div v-else class="flex justify-center py-16">
    <LoadingIndicator class="size-8" />
  </div>
</template>

<script setup lang="ts">
import { Button, LoadingIndicator, createResource } from "frappe-ui";
import AnalyticsMetricCards from "@/components/ticket-agent/analytics/AnalyticsMetricCards.vue";
import ConversationSummary from "@/components/ticket-agent/analytics/ConversationSummary.vue";
import TicketTimeline from "@/components/ticket-agent/analytics/TicketTimeline.vue";
import type { TicketAnalytics } from "@/components/ticket-agent/analytics/types";
import { __ } from "@/translation";

const props = defineProps<{ ticketId: string }>();

// Same endpoint as the ticket page's analytics tab; own cache key, so neither resource steers the other.
const analytics = createResource<TicketAnalytics>({
  url: "helpdesk.api.ticket_analytics.get_ticket_analytics",
  params: { ticket: props.ticketId },
  cache: ["tfss-dashboard", "analytics", props.ticketId],
  auto: true,
});
</script>
