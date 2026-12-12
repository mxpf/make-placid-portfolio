import { motionPreferences } from "@make-placid/core/motion";

export const MOTION_PREFERENCE_KEY = "make-placid-motion";
export const { createMotionPreferenceStore, motionPreferenceStore, MOTION_PREFERENCE_BOOTSTRAP } =
  motionPreferences(MOTION_PREFERENCE_KEY);
