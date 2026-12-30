type BadgeTheme = "gray" | "blue" | "green" | "amber" | "red";

export function priorityTheme(priority: string): BadgeTheme {
  return ({ Urgent: "red", High: "amber", Medium: "blue" } as Record<string, BadgeTheme>)[priority] ?? "gray";
}

export function mainTheme(main: string): BadgeTheme {
  return main === "Open" ? "blue" : "gray";
}

export function clockTheme(clock: string): BadgeTheme {
  return ({ Running: "green", Paused: "amber" } as Record<string, BadgeTheme>)[clock] ?? "gray";
}

/** Series colours for priorities, from the frappe-ui chart palette (charts draw on canvas, so no CSS vars). */
export const PRIORITY_SERIES = {
  Urgent: { color: "#c54b58" },
  High: { color: "#c98c28" },
  Medium: { color: "#2283c3" },
  Low: { color: "#289e60" },
};

