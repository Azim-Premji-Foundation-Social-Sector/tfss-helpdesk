<template>
  <div class="flex h-screen w-screen flex-col">
    <TopNavbar />
    <div class="flex min-h-0 flex-1">
      <Sidebar />
      <div class="flex-1 flex flex-col h-full overflow-auto relative">
        <slot />
      </div>
    </div>
    <Notifications />
  </div>
</template>
<script setup>
import { Notifications } from "@/components";
import Sidebar from "./Sidebar.vue";
import TopNavbar from "./TopNavbar.vue";
</script>
