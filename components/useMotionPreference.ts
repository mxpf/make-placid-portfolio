"use client";

import { useSyncExternalStore } from "react";
import { motionPreferenceStore } from "@/lib/motion-preference.mjs";

export function useMotionPreference() {
  const state = useSyncExternalStore(
    motionPreferenceStore.subscribe,
    motionPreferenceStore.getSnapshot,
    motionPreferenceStore.getServerSnapshot,
  );
  return { state, enabled: state === "on", reduced: state === "reduced" };
}
