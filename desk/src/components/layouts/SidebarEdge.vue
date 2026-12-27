<!-- The seam on the sidebar's edge, as in Creche Reports: drag it to resize the open sidebar (arrow keys too, double-click resets), or click it on the collapsed rail to expand. The round button shown on hover expands, pins a hover-opened rail, or collapses. Goes right after the `peer/sidebar` Sidebar, in a wrapper as wide as it. -->
<template>
  <div
    class="peer/edge group/edge absolute inset-y-0 start-full z-10 w-2 -translate-x-1/2 touch-none rtl:translate-x-1/2"
    :class="
      sidebarStore.isCollapsed
        ? 'cursor-e-resize rtl:cursor-w-resize'
        : 'cursor-col-resize'
    "
    :role="sidebarStore.isCollapsed ? undefined : 'separator'"
    aria-orientation="vertical"
    :aria-label="__('Resize sidebar')"
    :aria-valuemin="SIDEBAR_MIN_WIDTH"
    :aria-valuemax="SIDEBAR_MAX_WIDTH"
    :aria-valuenow="sidebarStore.expandedPixels"
    :tabindex="sidebarStore.isCollapsed ? -1 : 0"
    @pointerdown="startDrag"
    @dblclick="sidebarStore.setWidth(SIDEBAR_DEFAULT_WIDTH)"
    @keydown.left.prevent="resizeBy(-16)"
    @keydown.right.prevent="resizeBy(16)"
  >
    <span
      class="absolute inset-y-0 start-1/2 w-0.5 -translate-x-1/2 bg-transparent transition-colors group-hover/edge:bg-outline-gray-3"
      :class="{ '!bg-outline-gray-4': dragging }"
    />
  </div>

  <Button
    variant="outline"
    size="xs"
    class="absolute bottom-1/3 start-full z-20 -translate-x-1/2 translate-y-1/2 !rounded-full !text-ink-gray-5 opacity-0 shadow-sm !transition-opacity hover:opacity-100 focus-visible:opacity-100 peer-hover/edge:opacity-100 peer-hover/sidebar:opacity-100 rtl:translate-x-1/2"
    :label="label"
    :aria-expanded="!sidebarStore.isCollapsed"
    @click="toggle"
  >
    <template #icon>
      <span v-if="isHoverOpen" class="lucide-pin size-3.5" aria-hidden="true" />
      <span
        v-else
        class="lucide-chevron-left size-4 transition-transform"
        :class="
          sidebarStore.isCollapsed
            ? 'rotate-180 rtl:rotate-0'
            : 'rtl:rotate-180'
        "
        aria-hidden="true"
      />
    </template>
  </Button>
</template>

<script setup lang="ts">
import {
  SIDEBAR_DEFAULT_WIDTH,
  SIDEBAR_MAX_WIDTH,
  SIDEBAR_MIN_WIDTH,
  useSidebarStore,
} from "@/stores/sidebar";
import { __ } from "@/translation";
import { Button } from "frappe-ui";
import { computed, ref } from "vue";

const emit = defineEmits<{ dragging: [value: boolean] }>();

const sidebarStore = useSidebarStore();
const dragging = ref(false);
// Open only because the mouse rests on the rail, not pinned.
const isHoverOpen = computed(
  () => !sidebarStore.isExpanded && !sidebarStore.isCollapsed
);

const label = computed(() => {
  if (sidebarStore.isCollapsed) return __("Expand sidebar");
  if (isHoverOpen.value) return __("Keep sidebar open");
  return __("Collapse sidebar");
});

function toggle() {
  sidebarStore.toggleExpanded(isHoverOpen.value || sidebarStore.isCollapsed);
}

function resizeBy(pixels: number) {
  sidebarStore.setWidth(sidebarStore.expandedPixels + pixels);
}

const CLICK_SLOP = 3;

/** Drag the open sidebar's edge to resize it; on the collapsed rail a click expands it. */
function startDrag(event: PointerEvent) {
  if (event.button !== 0) return;
  event.preventDefault();
  const startX = event.clientX;
  const startWidth = sidebarStore.expandedPixels;
  const direction = document.dir === "rtl" ? -1 : 1;
  const canResize = !sidebarStore.isCollapsed;
  const previous = [document.body.style.cursor, document.body.style.userSelect];
  let moved = false;

  function move(moveEvent: PointerEvent) {
    const delta = (moveEvent.clientX - startX) * direction;
    if (!moved && Math.abs(delta) < CLICK_SLOP) return;
    if (!canResize) return;
    if (!moved) {
      moved = true;
      dragging.value = true;
      emit("dragging", true);
      document.body.style.cursor = "col-resize";
      document.body.style.userSelect = "none";
    }
    sidebarStore.setWidth(startWidth + delta, false);
  }

  function release() {
    window.removeEventListener("pointermove", move);
    window.removeEventListener("pointerup", release);
    // An open edge only resizes, so its double-click reset never collapses.
    if (!moved) return canResize ? undefined : toggle();
    [document.body.style.cursor, document.body.style.userSelect] = previous;
    dragging.value = false;
    emit("dragging", false);
    sidebarStore.setWidth(sidebarStore.expandedPixels);
  }

  window.addEventListener("pointermove", move);
  window.addEventListener("pointerup", release);
}
</script>
