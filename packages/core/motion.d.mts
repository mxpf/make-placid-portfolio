type MotionState = "on" | "off" | "reduced";
interface MotionStore {
  getSnapshot(): MotionState;
  getServerSnapshot(): MotionState;
  subscribe(listener: () => void): () => void;
  setEnabled(value: boolean): boolean;
}
export function motionPreferences(key: string): {
  createMotionPreferenceStore(getBrowser?: () => Window | null): MotionStore;
  motionPreferenceStore: MotionStore;
  MOTION_PREFERENCE_BOOTSTRAP: string;
};
