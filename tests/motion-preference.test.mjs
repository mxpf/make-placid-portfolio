import assert from "node:assert/strict";
import test from "node:test";
import { runInNewContext } from "node:vm";
import { createMotionPreferenceStore, MOTION_PREFERENCE_BOOTSTRAP, MOTION_PREFERENCE_KEY } from "../lib/motion-preference.mjs";

function browserFixture({ stored = null, reduced = false, storageBlocked = false } = {}) {
  const events = new EventTarget();
  const media = Object.assign(new EventTarget(), { matches: reduced });
  const values = new Map(stored === null ? [] : [[MOTION_PREFERENCE_KEY, stored]]);
  const browser = {
    matchMedia: () => media,
    localStorage: {
      getItem(key) { if (storageBlocked) throw new Error("Storage unavailable"); return values.get(key) ?? null; },
      setItem(key, value) { if (storageBlocked) throw new Error("Storage unavailable"); values.set(key, value); },
    },
    addEventListener: events.addEventListener.bind(events),
    removeEventListener: events.removeEventListener.bind(events),
  };
  return {
    browser, values,
    reduce(value) { media.matches = value; media.dispatchEvent(new Event("change")); },
    externalPreference(value) {
      if (value === null) values.delete(MOTION_PREFERENCE_KEY); else values.set(MOTION_PREFERENCE_KEY, value);
      const event = new Event("storage"); Object.defineProperty(event, "key", { value: MOTION_PREFERENCE_KEY }); events.dispatchEvent(event);
    },
  };
}

test("automatic motion defaults to the device preference; server rendering is inert", () => {
  const normal = createMotionPreferenceStore(() => browserFixture().browser);
  assert.equal(normal.getServerSnapshot(), "off");
  assert.equal(normal.getSnapshot(), "on");
  assert.equal(createMotionPreferenceStore(() => null).getSnapshot(), "off");
  assert.equal(createMotionPreferenceStore(() => browserFixture({ reduced: true }).browser).getSnapshot(), "reduced");
});

test("a chosen off preference persists across store instances", () => {
  const fixture = browserFixture();
  const store = createMotionPreferenceStore(() => fixture.browser);
  assert.equal(store.setEnabled(false), true);
  assert.equal(store.getSnapshot(), "off");
  assert.equal(fixture.values.get(MOTION_PREFERENCE_KEY), "off");
  assert.equal(createMotionPreferenceStore(() => fixture.browser).getSnapshot(), "off");
  store.setEnabled(true);
  assert.equal(store.getSnapshot(), "on");
});

test("device reduced motion wins over a saved on preference and cannot be overridden", () => {
  const fixture = browserFixture({ stored: "on", reduced: true });
  const store = createMotionPreferenceStore(() => fixture.browser);
  assert.equal(store.getSnapshot(), "reduced");
  assert.equal(store.setEnabled(true), false);
  assert.equal(store.getSnapshot(), "reduced");
  fixture.reduce(false);
  assert.equal(store.getSnapshot(), "on");
});

test("OS changes and preferences from another tab update every subscriber", () => {
  const fixture = browserFixture();
  const store = createMotionPreferenceStore(() => fixture.browser);
  const seen = [];
  const unsubscribe = store.subscribe(() => seen.push(store.getSnapshot()));
  fixture.externalPreference("off");
  fixture.externalPreference("on");
  fixture.reduce(true);
  fixture.reduce(false);
  fixture.externalPreference(null);
  assert.deepEqual(seen, ["off", "on", "reduced", "on", "on"]);
  unsubscribe();
  fixture.externalPreference("off");
  assert.equal(seen.length, 5);
});

test("storage restrictions preserve a usable preference for this visit", () => {
  const fixture = browserFixture({ storageBlocked: true });
  const store = createMotionPreferenceStore(() => fixture.browser);
  assert.equal(store.getSnapshot(), "on");
  store.setEnabled(false);
  assert.equal(store.getSnapshot(), "off");
  const unsubscribe = store.subscribe(() => {});
  assert.equal(store.getSnapshot(), "off");
  unsubscribe();
});

test("prepaint bootstrap agrees with the store before hydration, including blocked storage", () => {
  for (const options of [
    {}, { stored: "off" }, { stored: "on" }, { reduced: true },
    { stored: "on", reduced: true }, { storageBlocked: true },
    { storageBlocked: true, reduced: true },
  ]) {
    const fixture = browserFixture(options);
    const document = { documentElement: { dataset: {} } };
    runInNewContext(MOTION_PREFERENCE_BOOTSTRAP, { window: fixture.browser, document });
    const store = createMotionPreferenceStore(() => fixture.browser);
    assert.equal(document.documentElement.dataset.motion, store.getSnapshot() === "on" ? "on" : "off", JSON.stringify(options));
  }
});
