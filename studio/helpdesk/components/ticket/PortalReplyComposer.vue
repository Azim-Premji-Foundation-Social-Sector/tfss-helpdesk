<template>
  <div
    ref="root"
    class="bg-surface-base px-3 pb-3 before:pointer-events-none before:absolute before:inset-x-0 before:-top-4 before:h-4 before:bg-gradient-to-t before:from-[color:var(--surface-base)] before:to-transparent sm:px-5 sm:pb-5"
    :class="{ 'cursor-ns-resize': isResizing }"
  >
    <div
      v-show="!open"
      ref="bar"
      role="button"
      tabindex="0"
      class="flex cursor-pointer items-center gap-3 rounded-6 bg-surface-elevation-2 py-1 pl-2 pr-1 shadow-md hover:bg-surface-elevation-3 focus:outline-none focus-visible:ring-2 focus-visible:ring-outline-gray-3"
      @click="emit('update:open', true)"
      @keydown.enter.prevent="emit('update:open', true)"
      @keydown.space.prevent="emit('update:open', true)"
    >
      <Avatar :image="avatar?.image" :label="avatar?.label" size="md" />
      <span
        class="min-w-0 truncate py-1 text-base"
        :class="draft ? 'text-ink-gray-8' : 'text-ink-gray-5'"
      >
        {{ draft || placeholder }}
      </span>
    </div>
    <!-- v-show: a drag that closes it can reopen it mid-gesture. -->
    <div v-show="open">
      <!-- The agent composer's window: docked here, or popped out to float. -->
      <FloatingWindow
        v-model:mode="windowMode"
        :storage-key="WINDOW_STORAGE_KEY"
        :minimizable="false"
        class="portal-reply-composer group/composer"
        :class="{ 'is-resized': height > 0 }"
        :style="bodyStyle"
      >
        <template #header="{ mode, dock, float }">
          <div class="flex items-center gap-2 px-2.5 py-2">
            <div
              v-if="mode === 'docked'"
              role="separator"
              aria-orientation="horizontal"
              tabindex="0"
              class="absolute -top-0.5 left-1/2 z-10 hidden h-6 w-24 -translate-x-1/2 cursor-ns-resize touch-none items-center justify-center rounded-full opacity-60 transition-opacity hover:opacity-100 focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-outline-gray-3 group-hover/composer:opacity-100 sm:flex"
              :aria-label="__('Resize composer')"
              @pointerdown.stop.prevent="startResize"
              @keydown.up.prevent="resizeBy(KEY_STEP)"
              @keydown.down.prevent="resizeBy(-KEY_STEP)"
            >
              <span class="h-1 w-10 rounded-full bg-surface-gray-4" />
            </div>
            <Avatar :image="avatar?.image" :label="avatar?.label" size="sm" />
            <span
              class="min-w-0 flex-1 truncate text-base font-medium text-ink-gray-8"
            >
              {{ avatar?.label }}
            </span>
            <div class="mr-px flex shrink-0 items-center">
              <Button
                variant="ghost"
                class="max-sm:hidden"
                :label="mode === 'floating' ? __('Dock') : __('Pop out')"
                :tooltip="mode === 'floating' ? __('Dock') : __('Pop out')"
                @click="mode === 'floating' ? dock() : float()"
              >
                <template #icon>
                  <PopOutIcon :dock="mode === 'floating'" class="size-4" />
                </template>
              </Button>
              <Button
                variant="ghost"
                :label="__('Close')"
                :tooltip="__('Close')"
                @click="emit('update:open', false)"
              >
                <template #icon><LucideX class="size-4" /></template>
              </Button>
            </div>
          </div>
        </template>
        <div
          class="flex min-h-0 flex-col"
          :class="windowMode === 'floating' ? 'h-full' : ''"
        >
          <EmailComposer
            ref="composer"
            class="min-h-0 flex-1"
            :model-value="modelValue"
            :placeholder="placeholder"
            :submit-label="submitLabel"
            :submitting="submitting"
            :upload-function="uploadFunction"
            :toolbar="compactToolbar"
            @update:model-value="emit('update:modelValue', $event)"
            @submit="emit('submit', { ...$event, cc, bcc, reset })"
          >
            <template #header>
              <PortalReplyRecipients
                ref="recipients"
                v-model:cc="cc"
                v-model:bcc="bcc"
                :agents="agents"
                :hint="__('The agent working on this ticket gets your reply.')"
              />
            </template>
          </EmailComposer>
        </div>
      </FloatingWindow>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, watch, watchPostEffect } from "vue";
import {
  useElementSize,
  useEventListener,
  useStorage,
  useWindowSize,
} from "@vueuse/core";
import { Avatar, Button } from "frappe-ui";
import { FloatingWindow, type WindowMode } from "frappe-ui/experimental";
import {
  compactToolbar,
  EmailComposer,
} from "@framework/ui/components/Composer";
import { __ } from "@helpdesk/shared/translation";
import PopOutIcon from "@helpdesk/shared/composer/PopOutIcon.vue";
import { useModeTransition } from "@helpdesk/shared/composer/useModeTransition";
import LucideX from "~icons/lucide/x";
import PortalReplyRecipients from "./PortalReplyRecipients.vue";

// Releasing below this closes the editor.
const MIN_BODY_HEIGHT = 80;
const MAX_VIEWPORT_SHARE = 0.7;
// Drag stops this far below the thread top, keeping some in view.
const THREAD_PEEK = 64;
const KEY_STEP = 16;
const WINDOW_STORAGE_KEY = "kb:composer-window";

const props = defineProps<{
  open: boolean;
  modelValue?: string;
  placeholder?: string;
  submitLabel?: string;
  submitting?: boolean;
  uploadFunction?: (file: File) => Promise<unknown>;
  accept?: string;
  avatar?: { image?: string; label?: string };
  // Assigned agents, shown as To.
  agents?: { full_name: string; image?: string }[];
  reserve?: number;
}>();

const emit = defineEmits<{
  "update:open": [open: boolean];
  "update:modelValue": [value: string];
  "update:reserve": [height: number];
  submit: [payload: unknown];
}>();

const root = ref<HTMLElement | null>(null);
const bar = ref<HTMLElement | null>(null);
const windowMode = ref<WindowMode>("docked");

// A floating window teleports out of the v-show, so a closed one docks; the
// saved mode must not restore it floating either.
const savedWindow = localStorage.getItem(WINDOW_STORAGE_KEY);
if (savedWindow && !props.open) {
  localStorage.setItem(
    WINDOW_STORAGE_KEY,
    JSON.stringify({ ...JSON.parse(savedWindow), mode: "docked" })
  );
}
watch(
  () => props.open,
  (open) => !open && (windowMode.value = "docked")
);
useModeTransition(
  windowMode,
  () => document.querySelector<HTMLElement>(".portal-reply-composer"),
  () => bar.value,
  () => {}
);

// The closed bar shows the draft on one line; blocks and breaks become spaces.
const draft = computed(() => {
  const html = (props.modelValue || "").replace(
    /<br\s*\/?>|<\/(p|div|li|h\d)>/gi,
    " "
  );
  const text = new DOMParser().parseFromString(html, "text/html").body
    .textContent;
  return (text || "").replace(/\s+/g, " ").trim();
});
const composer = ref<InstanceType<typeof EmailComposer> | null>(null);
const recipients = ref<InstanceType<typeof PortalReplyRecipients> | null>(null);
// The page fills Cc, as for a reply all.
const cc = defineModel<string[]>("cc", { default: () => [] });
const bcc = ref<string[]>([]);

// After a send: empty the editor and the Cc and Bcc rows.
function reset() {
  composer.value?.reset();
  recipients.value?.reset();
}

// Keyed on the editor too: it can mount open before the editor exists.
watch(
  () => props.open && composer.value?.editor,
  (editor) => editor && composer.value?.focus(),
  { immediate: true, flush: "post" }
);

// EmailComposer has no `accept` prop; set it on the file input.
watchPostEffect(() => {
  // Rerun once the editor mounts. Queried by class: the window teleports out
  // of root while floating.
  if (!composer.value) return;
  const input = document.querySelector<HTMLInputElement>(
    '.portal-reply-composer [aria-label="Attach file"] + input[type="file"]'
  );
  if (props.accept) input?.setAttribute("accept", props.accept);
  else input?.removeAttribute("accept");
});
// 0 = natural height.
const height = useStorage("kb:composer-height", 0);
const { height: viewportHeight } = useWindowSize();

const resizing = ref<{
  startY: number;
  startHeight: number;
  minY: number;
  closed: boolean;
} | null>(null);
const isResizing = computed(() => resizing.value !== null);

// A resized composer overlays the thread: the reserve stays at the last
// unresized height (the closed bar or the natural editor), or less. The saved
// height sizes only the open editor, so the closed bar always counts in full.
const { height: composerHeight } = useElementSize(root, undefined, {
  box: "border-box",
});
let baseReserve = 0;
watch(
  [composerHeight, () => props.open && height.value > 0],
  ([value, resized]) => {
    if (!resized) baseReserve = value;
    emit(
      "update:reserve",
      Math.round(resized ? Math.min(value, baseReserve) : value)
    );
  },
  { immediate: true }
);

// Clamped on read: a saved height may not fit this window.
const bodyStyle = computed(() =>
  height.value > 0
    ? { "--composer-body-height": `${clamp(height.value)}px` }
    : undefined
);

function clamp(value: number) {
  const floor = isResizing.value ? 0 : MIN_BODY_HEIGHT;
  return Math.min(
    Math.max(value, floor),
    Math.round(viewportHeight.value * MAX_VIEWPORT_SHARE)
  );
}

function startResize(event: PointerEvent) {
  const handle = event.currentTarget as HTMLElement;
  resizing.value = {
    startY: event.clientY,
    startHeight: currentHeight(),
    minY: threadTop() + (event.clientY - handle.getBoundingClientRect().top),
    closed: false,
  };
  // Capture on root so the drag keeps its cursor and events.
  try {
    (root.value ?? handle).setPointerCapture(event.pointerId);
  } catch {}
}

function threadTop() {
  const thread = document.querySelector(".activity-timeline");
  return thread ? thread.getBoundingClientRect().top + THREAD_PEEK : 0;
}

function currentHeight() {
  if (height.value) return clamp(height.value);
  return (
    root.value?.querySelector<HTMLElement>(".composer-body")?.offsetHeight ?? 0
  );
}

function resizeBy(delta: number) {
  height.value = clamp(currentHeight() + delta);
}

useEventListener(window, "pointermove", (event: PointerEvent) => {
  if (!resizing.value) return;
  const { startY, startHeight, minY, closed } = resizing.value;
  const next = startHeight + (startY - Math.max(event.clientY, minY));
  if (next <= 0) {
    if (!closed) {
      resizing.value.closed = true;
      height.value = clamp(startHeight);
      emit("update:open", false);
    }
    return;
  }
  if (closed) {
    resizing.value.closed = false;
    emit("update:open", true);
  }
  height.value = clamp(next);
});
useEventListener(window, "pointerup", stopResize);
useEventListener(window, "pointercancel", stopResize);

function stopResize() {
  if (!resizing.value) return;
  const { startHeight, closed } = resizing.value;
  const squeezed = !closed && height.value < MIN_BODY_HEIGHT;
  resizing.value = null;
  if (!squeezed) return;
  height.value = clamp(startHeight);
  emit("update:open", false);
}
</script>

<style>
/* As the agent composer (desk CommunicationArea). */
.portal-reply-composer[data-state="docked"] {
  border: 1px solid var(--outline-gray-2);
}

.portal-reply-composer[data-state="floating"] .composer-body {
  max-height: none;
}

.portal-reply-composer.is-resized[data-state="docked"] .composer-body {
  max-height: none;
  flex: 1 1 auto;
  height: var(--composer-body-height);
}
</style>
