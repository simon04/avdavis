import { useIntervalFn, useNow, useUrlSearchParams } from "@vueuse/core";

/** Shared, URL-backed view state (one instance, so that components don't overwrite each other's parameters). */
export const params = useUrlSearchParams<{
  date?: string;
  sort?: string;
  group?: string;
  q?: string;
  hints?: string;
  outdated?: string;
}>("history", { removeFalsyValues: true });

/** Shared clock for relative times ("5 minutes ago"), ticking once a minute. */
export const now = useNow({ scheduler: (cb) => useIntervalFn(cb, 60_000) });
