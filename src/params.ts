import { useUrlSearchParams } from "@vueuse/core";

/** Shared, URL-backed view state (one instance, so that components don't overwrite each other's parameters). */
export const params = useUrlSearchParams<{
  date?: string;
  sort?: string;
  group?: string;
  q?: string;
  hints?: string;
  outdated?: string;
}>("history", { removeFalsyValues: true });
