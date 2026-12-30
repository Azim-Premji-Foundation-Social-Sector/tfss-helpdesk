<template>
  <div class="flex flex-col gap-5">
    <dl class="grid grid-cols-1 gap-x-8 gap-y-2.5 sm:grid-cols-2">
      <div
        v-for="fact in facts"
        :key="fact.label"
        class="flex items-baseline gap-3"
      >
        <dt class="w-28 shrink-0 text-sm text-ink-gray-5">{{ fact.label }}</dt>
        <dd
          class="min-w-0 truncate text-base"
          :class="fact.late ? 'text-ink-red-3' : 'text-ink-gray-8'"
          :title="fact.title"
        >
          {{ fact.value }}
        </dd>
      </div>
    </dl>

    <section class="border-t border-outline-gray-1 pt-4">
      <h3 class="mb-1.5 text-sm text-ink-gray-5">{{ __("Description") }}</h3>
      <p v-if="preview.loading" class="text-p-base text-ink-gray-4">
        {{ __("Loading…") }}
      </p>
      <p
        v-else-if="preview.data?.description"
        class="max-h-60 overflow-y-auto whitespace-pre-line break-words text-p-base text-ink-gray-8"
      >
        {{ preview.data.description }}
      </p>
      <p v-else class="text-p-base text-ink-gray-4">
        {{ __("No description") }}
      </p>
    </section>

    <section
      v-if="project"
      class="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-surface-gray-1 px-3 py-2.5"
    >
      <div class="min-w-0">
        <div class="truncate text-base-medium text-ink-gray-8">
          {{ ticket.project }}
        </div>
        <div class="mt-0.5 truncate text-sm text-ink-gray-5">
          {{ projectLine }}
        </div>
      </div>
      <div v-if="links.length" class="flex flex-wrap gap-1.5">
        <Button
          v-for="link in links"
          :key="link.label"
          size="sm"
          variant="outline"
          icon-right="lucide-arrow-up-right"
          :label="link.label"
          :link="link.url"
        />
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { computed } from "vue";
import { Button, createResource } from "frappe-ui";
import { __ } from "@/translation";
import {
  istLong,
  isBlank,
  relativeTime,
  type Ticket,
} from "../../data/tickets";

const props = defineProps<{ ticket: Ticket }>();

const preview = createResource<{ description: string }>({
  url: "helpdesk.api.tfss_dashboard.get_ticket_preview",
  params: { ticket: props.ticket.id },
  cache: ["tfss-dashboard", "preview", props.ticket.id],
  auto: true,
});

function deadline(done: Date | null, due: Date | null) {
  if (done)
    return {
      value: relativeTime(done),
      title: istLong(done),
      late: !!due && done > due,
    };
  return {
    value: due ? __("Due {0}", [relativeTime(due)]) : "—",
    title: istLong(due),
    late: !!due && due < new Date(),
  };
}

const facts = computed(() => {
  const t = props.ticket;
  const resolved = t.isClosed ? t.resolutionDate ?? t.modified : null;
  return [
    { label: __("Assigned to"), value: t.agentsList.join(", ") },
    { label: __("Team"), value: t.team },
    { label: __("First response"), ...deadline(t.firstResp, t.respBy) },
    { label: __("Resolution"), ...deadline(resolved, t.resBy) },
    { label: __("Status"), value: t.status },
    { label: __("Ticket type"), value: t.ticketType },
  ];
});

const project = computed(() => props.ticket.projectDetails);
const projectLine = computed(() =>
  [
    project.value?.program_area,
    project.value?.managed_by,
    project.value?.functional_status,
  ]
    .filter((part) => !isBlank(part))
    .join(" · ")
);
const links = computed(() => {
  if (!project.value) return [];
  return [
    { label: __("Production"), url: project.value.prod_site_link },
    { label: __("UAT"), url: project.value.uat_site_link },
    { label: __("User guide"), url: project.value.user_guide_link },
  ].filter(
    (link): link is { label: string; url: string } =>
      !!link.url && /^https?:\/\//.test(link.url)
  );
});
</script>
