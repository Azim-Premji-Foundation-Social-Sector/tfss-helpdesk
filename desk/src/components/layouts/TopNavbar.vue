<!-- Full-width bar above the sidebar and page, as in Creche Reports: the brand menu (teleported in by AppSidebar, which owns its options) sits in a cell as wide as the open sidebar, and the page's own header (breadcrumbs, actions) fills the rest. -->
<template>
  <header
    class="relative z-20 flex h-12 shrink-0 items-center border-b border-outline-gray-2 bg-surface-base"
  >
    <div
      id="navbar-brand"
      class="flex h-full shrink-0 items-center px-2"
      :class="!sidebarStore.isCollapsed && 'border-e border-outline-gray-1'"
      :style="{
        width: sidebarStore.isCollapsed
          ? undefined
          : sidebarStore.expandedWidth,
      }"
    />
    <AppHeader />
  </header>
</template>

<script setup lang="ts">
import { useSidebarStore } from "@/stores/sidebar";
import AppHeader from "./AppHeader.vue";

const sidebarStore = useSidebarStore();
</script>
