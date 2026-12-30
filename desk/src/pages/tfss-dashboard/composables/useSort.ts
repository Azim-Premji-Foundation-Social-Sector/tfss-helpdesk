import { ref, type Ref } from "vue";

export type SortDirection = "asc" | "desc";

/** Click-to-sort state for a list; a new column starts descending, a second click flips it. */
export function useSort<Key extends string>(initialKey: Key, initialDirection: SortDirection = "desc") {
  const key = ref(initialKey) as Ref<Key>;
  const direction = ref<SortDirection>(initialDirection);

  function toggle(column: Key) {
    if (key.value === column) direction.value = direction.value === "asc" ? "desc" : "asc";
    else {
      key.value = column;
      direction.value = "desc";
    }
  }
  function directionOf(column: Key): SortDirection | null {
    return key.value === column ? direction.value : null;
  }
  function sort<Row>(rows: Row[], valueOf: (row: Row, column: Key) => string | number): Row[] {
    const sign = direction.value === "asc" ? 1 : -1;
    return [...rows].sort((a, b) => {
      const left = valueOf(a, key.value);
      const right = valueOf(b, key.value);
      if (typeof left === "number" && typeof right === "number") return (left - right) * sign;
      return String(left).localeCompare(String(right)) * sign;
    });
  }

  return { key, direction, toggle, directionOf, sort };
}
