<template>
  <div class="flex shrink-0 items-center border-b pe-5 rtl:pe-6">
    <!-- As in the Budget app: the brand stays visible whether the sidebar is
    open or a rail, and matches the pinned sidebar's width. -->
    <div
      class="flex shrink-0 items-center px-2"
      :style="
        sidebarStore.isExpanded ? { width: sidebarStore.expandedWidth } : {}
      "
    >
      <BrandMenu :options="profileSettings" :is-collapsed="false" />
    </div>
    <div id="app-header" class="min-w-0 flex-1"></div>
    <div class="flex items-start justify-center">
      <CallUI :userEmail="user" />
    </div>
  </div>
</template>

<script setup lang="ts">
import BrandMenu from "@/components/BrandMenu.vue";
import { FrappeCloudIcon } from "@/components/icons";
import CallUI from "@/components/telephony/CallUI.vue";
import {
  confirmLoginToFrappeCloud,
  isCloudSettingsAvailable,
} from "@/composables/fc";
import { useApps } from "@/composables/useApps";
import { useScreenSize } from "@/composables/screen";
import { useAuthStore } from "@/stores/auth";
import { useSidebarStore } from "@/stores/sidebar";
import { useTelephonyStore } from "@/stores/telephony";
import { __ } from "@/translation";
import { CUSTOMER_PORTAL_ROOT } from "@/utils";
import { HelpIcon } from "frappe-ui/icons";
import { computed, h, onMounted } from "vue";
import LucideKeyboard from "~icons/lucide/keyboard";
import {
  openBillingSettings,
  showSettingsModal,
} from "../Settings/settingsModal";
import { showShortcutsModal } from "./layoutSettings";

const { user } = useAuthStore();
const sidebarStore = useSidebarStore();
const telephonyStore = useTelephonyStore();
const { isMobileView } = useScreenSize();
const { appsMenuOption } = useApps();

const helpMenuOption = computed(() => ({
  label: __("Help"),
  icon: HelpIcon,
  submenu: [
    {
      label: __("Docs"),
      icon: "lucide-book-open",
      onClick: () => window.open("https://docs.frappe.io/helpdesk"),
    },
    {
      label: __("Support"),
      icon: "lucide-life-buoy",
      onClick: () => window.open("https://t.me/frappedesk"),
    },
  ],
}));

const profileSettings = computed(() => [
  {
    group: __("App"),
    hideLabel: true,
    options: [
      appsMenuOption.value,
      {
        label: __("Customer portal"),
        icon: "lucide-users",
        onClick: () => window.open(CUSTOMER_PORTAL_ROOT),
      },
      isCloudSettingsAvailable()
        ? {
            label: __("Manage billing"),
            icon: "lucide-credit-card",
            onClick: openBillingSettings,
          }
        : {
            label: __("Login to Frappe Cloud"),
            icon: FrappeCloudIcon,
            onClick: () => confirmLoginToFrappeCloud(),
            condition: () => !isMobileView.value && window.is_fc_site,
          },
      {
        label: __("Shortcuts"),
        icon: h(LucideKeyboard),
        onClick: () => (showShortcutsModal.value = true),
      },
      {
        label: __("Settings"),
        icon: "lucide-settings",
        onClick: () => (showSettingsModal.value = true),
      },
    ],
  },
  { group: __("Help"), hideLabel: true, options: [helpMenuOption.value] },
]);

onMounted(() => {
  telephonyStore.fetchCallIntegrationStatus();
});
</script>
