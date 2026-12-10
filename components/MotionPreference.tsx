"use client";

import { useLayoutEffect } from "react";
import { motionPreferenceStore } from "@/lib/motion-preference.mjs";
import { useMotionPreference } from "@/components/useMotionPreference";

// Ported from maxpfennig.haus. Keeps <html data-motion> in step with the
// shared store after hydration; the inline bootstrap in app/layout.tsx sets
// it before the first paint.
export function MotionPreferenceSync() {
  const { state } = useMotionPreference();

  useLayoutEffect(() => {
    document.documentElement.dataset.motion = state === "on" ? "on" : "off";
  }, [state]);

  return null;
}

// Turns automatic motion (entry animations, autoplay loops) on or off for this
// browser. A device that asks for reduced motion always wins, so the control
// is disabled there and says why.
export function MotionPreferenceToggle() {
  const { enabled, reduced } = useMotionPreference();

  return (
    <button
      className="motion-preference-toggle"
      type="button"
      disabled={reduced}
      aria-label={reduced ? "Motion on unavailable: your device requests reduced motion" : undefined}
      title={reduced ? "Automatic motion follows your device’s reduced-motion setting" : `Turn automatic motion ${enabled ? "off" : "on"}`}
      onClick={() => motionPreferenceStore.setEnabled(!enabled)}
    >
      Motion {enabled ? "off" : "on"}
    </button>
  );
}
