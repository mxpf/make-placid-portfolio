export function motionPreferences(key) {
  // Execute in the document head so saved/reduced motion is applied before CSS
  // entrance animations can paint, even while Next's client scripts are loading.
  const MOTION_PREFERENCE_BOOTSTRAP = `(()=>{let off=window.matchMedia("(prefers-reduced-motion: reduce)").matches;try{off=off||window.localStorage.getItem(${JSON.stringify(key)})==="off"}catch{}document.documentElement.dataset.motion=off?"off":"on"})()`;

  /** @typedef {"on" | "off" | "reduced"} MotionState */

  /**
   * A small browser store shared by automatic media and the site control.
   * Device reduced motion always takes precedence; explicit video playback is
   * handled by each player and does not change this automatic-motion preference.
   * @param {() => Window | null} [getBrowser]
   */
  function createMotionPreferenceStore(getBrowser = () => typeof window === "undefined" ? null : window) {
    /** @type {Window | null} */
    let browser = null;
    /** @type {MediaQueryList | null} */
    let query = null;
    /** @type {"on" | "off" | null} */
    let preference = null;
    /** @type {Set<() => void>} */
    const listeners = new Set();

    function readStoredPreference() {
      if (!browser) return;
      try {
        const stored = browser.localStorage.getItem(key);
        preference = stored === "on" || stored === "off" ? stored : null;
      } catch {
        // Keep the current session choice when storage is unavailable.
      }
    }

    function initialize() {
      if (browser) return;
      browser = getBrowser();
      if (!browser) return;
      query = browser.matchMedia("(prefers-reduced-motion: reduce)");
      readStoredPreference();
    }

    /** @returns {MotionState} */
    function getSnapshot() {
      initialize();
      if (!browser || !query) return "off";
      if (query.matches) return "reduced";
      return preference === "off" ? "off" : "on";
    }

    function notify() {
      listeners.forEach(listener => listener());
    }

    /** @param {StorageEvent} event */
    function onStorage(event) {
      if (event.key !== null && event.key !== key) return;
      readStoredPreference();
      notify();
    }

    /** @param {() => void} listener */
    function subscribe(listener) {
      initialize();
      if (listeners.size === 0 && browser && query) {
        readStoredPreference();
        query.addEventListener("change", notify);
        browser.addEventListener("storage", onStorage);
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          query?.removeEventListener("change", notify);
          browser?.removeEventListener("storage", onStorage);
        }
      };
    }

    /** @param {boolean} enabled */
    function setEnabled(enabled) {
      initialize();
      if (!browser || getSnapshot() === "reduced") return false;
      preference = enabled ? "on" : "off";
      try {
        browser.localStorage.setItem(key, preference);
      } catch {
        // The control still works for this visit in private/restricted storage.
      }
      notify();
      return true;
    }

    return { getSnapshot, getServerSnapshot: () => /** @type {MotionState} */ ("off"), subscribe, setEnabled };
  }

  const motionPreferenceStore = createMotionPreferenceStore();
  return { createMotionPreferenceStore, motionPreferenceStore, MOTION_PREFERENCE_BOOTSTRAP };
}
