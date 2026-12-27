import { computed, ref } from "vue";
import { defineStore } from "pinia";
import { useStorage } from "@vueuse/core";

export const SIDEBAR_MIN_WIDTH = 240;
export const SIDEBAR_MAX_WIDTH = 400;
export const SIDEBAR_DEFAULT_WIDTH = 272;
const COLLAPSED_WIDTH = "3rem";

const clampWidth = (width: number) =>
  Math.min(SIDEBAR_MAX_WIDTH, Math.max(SIDEBAR_MIN_WIDTH, Math.round(width)));

/**
 * Desktop sidebar state, as in Creche Reports: `isExpanded` is the pinned state,
 * `isHovered` opens the collapsed rail while the mouse rests on it, and
 * `isCollapsed` is what is drawn. The open width is dragged from the edge.
 */
export const useSidebarStore = defineStore("sidebar", () => {
  const isOpen = ref(true);
  const isExpanded = useStorage("sidebar_is_expanded", true);
  const isHovered = ref(false);
  const savedWidth = useStorage("sidebar_width", SIDEBAR_DEFAULT_WIDTH);
  const expandedPixels = ref(clampWidth(savedWidth.value));

  const isCollapsed = computed(() => !isExpanded.value && !isHovered.value);
  const expandedWidth = computed(() => `${expandedPixels.value}px`);
  // The notifications panel anchors against the drawn width.
  const width = computed(() =>
    isCollapsed.value ? COLLAPSED_WIDTH : expandedWidth.value
  );

  function toggle(state?: boolean) {
    isOpen.value = state ?? !isOpen.value;
  }

  function toggleExpanded(state?: boolean) {
    isExpanded.value = state ?? !isExpanded.value;
    if (!isExpanded.value) isHovered.value = false;
  }

  function setHovered(state: boolean) {
    isHovered.value = state && !isExpanded.value;
  }

  /** Resize the open sidebar; `save` is false while dragging, true on release. */
  function setWidth(pixels: number, save = true) {
    expandedPixels.value = clampWidth(pixels);
    if (save) savedWidth.value = expandedPixels.value;
  }

  return {
    COLLAPSED_WIDTH,
    expandedPixels,
    expandedWidth,
    isCollapsed,
    isExpanded,
    isHovered,
    isOpen,
    setHovered,
    setWidth,
    toggle,
    toggleExpanded,
    width,
  };
});
