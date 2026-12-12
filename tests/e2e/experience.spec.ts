import { readFileSync as readSite } from "node:fs";
import { parse as parseSite } from "yaml";
const settings = parseSite(readSite("content/site.yml", "utf8"));
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

test("core pages have no automatically detectable accessibility violations", async ({ page }) => {
  test.setTimeout(60_000);
  for (const path of ["/", "/about/", "/projects/project-03/", "/missing/"]) {
    await page.goto(path);
    await expect(page.locator("body")).toBeVisible();
    const results = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(results.violations, `${path}: ${results.violations.map((item) => item.id).join(", ")}`).toEqual([]);
  }
});

test("theme toggle switches palettes and persists across navigation", async ({ page }) => {
  await page.goto("/");
  const toggle = page.locator(".theme-toggle");
  await expect(toggle).toHaveAccessibleName("Switch to dark theme");
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
  await toggle.click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(toggle).toHaveAccessibleName("Switch to light theme");
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: settings.aboutLabel }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("content links use underlined body copy color in both themes", async ({ page }) => {
  await page.goto("/projects/project-03/");
  const link = page.getByRole("link", { name: "Visit the example project link" });

  for (const theme of ["light", "dark"] as const) {
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect.poll(() => link.evaluate((element) => ({
      linkColor: getComputedStyle(element).color,
      paragraphColor: getComputedStyle(element.parentElement!).color,
    }))).toEqual(expect.objectContaining({
      linkColor: theme === "light" ? "rgb(47, 47, 45)" : "rgb(216, 216, 212)",
      paragraphColor: theme === "light" ? "rgb(47, 47, 45)" : "rgb(216, 216, 212)",
    }));
    const decoration = await link.evaluate((element) => getComputedStyle(element).textDecorationLine);
    expect(decoration).toContain("underline");

    if (theme === "light") {
      await page.getByRole("button", { name: "Switch to dark theme" }).click();
    }
  }
});

test("nested lists preserve parent, sibling, and following-item hierarchy", async ({ page }) => {
  await page.goto("/projects/project-03/");
  const summary = page.locator(".project-summary-body");
  await summary.evaluate((element) => {
    element.insertAdjacentHTML(
      "beforeend",
      '<ul data-spacing-fixture><li><span>Parent item</span><ul><li>Nested one</li><li>Nested two</li></ul></li><li>Following item</li></ul>',
    );
  });

  const spacing = await summary.locator("[data-spacing-fixture]").evaluate((list) => {
    const parent = list.children[0] as HTMLLIElement;
    const nested = parent.querySelector(":scope > ul")!;
    const nestedSibling = nested.children[1];
    const following = list.children[1];
    return {
      parentToNested: getComputedStyle(nested).marginTop,
      nestedSibling: getComputedStyle(nestedSibling).marginTop,
      nestedToFollowing: getComputedStyle(following).marginTop,
    };
  });

  expect(spacing).toEqual({
    parentToNested: "4px",
    nestedSibling: "6px",
    nestedToFollowing: "18px",
  });
});

test("desktop project summaries expose and clear their overflow cue", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name.includes("mobile"), "Desktop fixed-summary assertion");
  await page.setViewportSize({ width: 1280, height: 500 });
  await page.goto("/projects/project-03/");
  const summary = page.locator(".project-summary");
  await expect(summary).toHaveAttribute("data-scrollable", "true");
  await expect(summary).toHaveAttribute("data-scroll-end", "false");
  await summary.evaluate((element) => element.scrollTo(0, element.scrollHeight));
  await expect(summary).toHaveAttribute("data-scroll-end", "true");
});

test("image detail traps focus, exposes navigation, and restores its trigger", async ({ page }) => {
  await page.goto("/projects/project-03/");
  const trigger = page.getByRole("button", { name: /Open detail view:/ }).first();
  await trigger.click();

  const dialog = page.getByRole("dialog", { name: "Image detail" });
  await expect(dialog).toBeVisible();
  await expect(page.getByRole("button", { name: "Close", exact: true })).toBeFocused();
  await expect(page.getByText(/1 of \d+/)).toBeVisible();
  const next = page.getByRole("button", { name: "Next image" });
  await expect(next).toBeEnabled();
  await next.click();
  await expect(page.getByText(/2 of \d+/)).toBeVisible();
  await expect(dialog.locator("img")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(trigger).toBeFocused();
});

test("visible project navigation changes routes", async ({ page }) => {
  await page.goto("/projects/project-02/");
  await page.getByRole("link", { name: /Next —/ }).click();
  await expect(page).toHaveURL(/\/projects\/project-03\/?$/);
  await page.getByRole("link", { name: /Previous —/ }).click();
  await expect(page).toHaveURL(/\/projects\/project-02\/?$/);
});

test("About closes back to the previous homepage position", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, Math.min(900, Math.floor((document.documentElement.scrollHeight - window.innerHeight) / 2))));
  const before = await page.evaluate(() => window.scrollY);
  await page.getByRole("link", { name: settings.aboutLabel }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await page.getByRole("button", { name: settings.closeLabel }).click();
  await expect(page).toHaveURL("/");
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThanOrEqual(Math.max(0, before - 2));
});

test("About remembers the position before app scripts load", async ({ page }) => {
  let loadScripts = false;
  await page.route("**/_next/static/**/*.js", (route) => loadScripts ? route.continue() : route.abort());
  await page.goto("/");
  const before = await page.evaluate(() => {
    // Stay clear of the bottom edge, where late layout changes would clamp the position.
    window.scrollTo(0, Math.min(900, Math.floor((document.documentElement.scrollHeight - window.innerHeight) / 2)));
    return window.scrollY;
  });
  expect(before).toBeGreaterThan(0);

  loadScripts = true;
  await page.getByRole("link", { name: settings.aboutLabel }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await page.getByRole("button", { name: settings.closeLabel }).click();
  await expect(page).toHaveURL("/");
  await expect.poll(() => scrollDistance(page, before)).toBeLessThanOrEqual(2);
});

test("About can close before its own app scripts load", async ({ page }) => {
  let loadScripts = false;
  await page.route("**/_next/static/**/*.js", (route) => loadScripts ? route.continue() : route.abort());
  await page.goto("/");
  const before = await page.evaluate(() => {
    // Stay clear of the bottom edge, where late layout changes would clamp the position.
    window.scrollTo(0, Math.min(900, Math.floor((document.documentElement.scrollHeight - window.innerHeight) / 2)));
    return window.scrollY;
  });
  expect(before).toBeGreaterThan(0);
  await page.getByRole("link", { name: settings.aboutLabel }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  await page.waitForLoadState("load");

  loadScripts = true;
  await page.getByRole("button", { name: settings.closeLabel }).click();
  await expect(page).toHaveURL("/");
  await expect.poll(() => scrollDistance(page, before)).toBeLessThanOrEqual(2);
});

test("About restores the position when the return page grows", async ({ page }) => {
  await page.goto("/");
  const before = await page.evaluate(() => {
    // Stay clear of the bottom edge, where late layout changes would clamp the position.
    window.scrollTo(0, Math.min(900, Math.floor((document.documentElement.scrollHeight - window.innerHeight) / 2)));
    return window.scrollY;
  });
  expect(before).toBeGreaterThan(0);
  await page.getByRole("link", { name: settings.aboutLabel }).click();
  await expect(page).toHaveURL(/\/about\/$/);
  // Close must use the hydrated handler (a client navigation that keeps the injected
  // style), not the pre-hydration fallback, which reloads the page.
  await waitForHydration(page, "site-about-close");

  const stylesheet = await page.addStyleTag({ content: ".home-grid { height: 100vh; overflow: clip; }" });
  await page.getByRole("button", { name: settings.closeLabel }).click();
  await expect(page).toHaveURL("/");
  await expect(page.locator(".home-grid")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollHeight - window.innerHeight)).toBeLessThan(before);
  await page.evaluate(async () => {
    for (let frame = 0; frame < 4; frame++) await new Promise(requestAnimationFrame);
  });
  expect(await page.evaluate(() => window.scrollY)).toBeLessThan(before);

  await stylesheet.evaluate((style) => { style.parentNode?.removeChild(style); });
  await expect.poll(() => scrollDistance(page, before)).toBeLessThanOrEqual(2);
});

test("video embeds load only after an explicit action", async ({ page }) => {
  await page.goto("/projects/project-03/");
  await expect(page.locator("iframe.youtube-frame")).toHaveCount(0);
  await page.getByRole("button", { name: /Play Sintel/ }).click();
  await expect(page.locator("iframe.youtube-frame")).toHaveAttribute("src", /youtube-nocookie\.com/);
  await expect(page.locator("iframe.youtube-frame")).toHaveAttribute("src", /autoplay=1/);
});

test("autoplay videos share keyboard playback and configured speed", async ({ page }) => {
  await page.addInitScript(() => {
    const playing = new WeakSet<HTMLMediaElement>();
    Object.defineProperty(HTMLMediaElement.prototype, "paused", {
      configurable: true,
      get() {
        return !playing.has(this);
      },
    });
    HTMLMediaElement.prototype.play = function play() {
      playing.add(this);
      this.dispatchEvent(new Event("play"));
      return Promise.resolve();
    };
    HTMLMediaElement.prototype.pause = function pause() {
      playing.delete(this);
      this.dispatchEvent(new Event("pause"));
    };
  });

  for (const [path, title, playbackRate] of [
    ["/projects/project-03/", "Mixed row motion study", 0.75],
  ] as const) {
    await page.goto(path);
    const video = page.locator(`video[role="button"][aria-label$="${title}"]`);
    await expect(video).toHaveAccessibleName(`Play ${title}`);
    await expect(video).toHaveAttribute("tabindex", "0");
    await expect.poll(() => video.evaluate((element) => (element as HTMLVideoElement).playbackRate)).toBe(playbackRate);
    await video.focus();
    await page.keyboard.press("Enter");
    await expect(video).toHaveAccessibleName(`Pause ${title}`);
    await page.keyboard.press("Space");
    await expect(video).toHaveAccessibleName(`Play ${title}`);
  }
});

test("the motion control turns automatic motion off and remembers it", async ({ browser }) => {
  const context = await browser.newContext({ reducedMotion: "no-preference" });
  const page = await context.newPage();
  await page.goto("http://127.0.0.1:4317/");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "on");
  await page.getByRole("button", { name: "Turn motion off" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await expect(page.getByRole("button", { name: "Turn motion on" })).toBeVisible();
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await expect(page.getByRole("button", { name: "Turn motion on" })).toBeVisible();
  await context.close();
});

test("device reduced motion disables the motion control", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-motion", "off");
  await expect(page.locator(".motion-preference-toggle")).toBeDisabled();
});

test("hosted video downloads nothing until played and offers a link if it fails", async ({ page }) => {
  await page.route("**/*.mp4", (route) => route.abort());
  await page.goto("/projects/project-03/");
  const video = page.locator('video[aria-label="Hosted motion study"]');
  await expect(video).toHaveAttribute("preload", "none");
  await expect(video).not.toHaveAttribute("src", /.+/);
  await page.getByRole("button", { name: "Play Hosted motion study" }).click();
  await expect(video).toHaveAttribute("src", /flower\.mp4$/);
  await expect(page.getByRole("link", { name: "Open Hosted motion study" })).toBeVisible();
});

test("mixed-media row images honor detail opt-in", async ({ page }) => {
  await page.goto("/projects/project-03/");
  const trigger = page.getByRole("button", { name: "Open detail view: Elevated train crossing a steel bridge" });
  await trigger.click();
  await expect(page.getByRole("dialog", { name: "Image detail" })).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await expect(trigger).toBeFocused();
});

test("tap feedback follows the theme without replacing keyboard focus", async ({ page }) => {
  await page.goto("/");
  const tapColor = () => page.locator("html").evaluate((element) => getComputedStyle(element).getPropertyValue("-webkit-tap-highlight-color"));
  const lightTapColor = await tapColor();
  expect(lightTapColor).not.toBe("rgba(0, 0, 0, 0)");

  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await expect.poll(tapColor).not.toBe(lightTapColor);

  await page.keyboard.press("Tab");
  const focusedOutline = await page.evaluate(() => {
    const focused = document.activeElement;
    return focused instanceof HTMLElement ? getComputedStyle(focused).outlineStyle : "none";
  });
  expect(focusedOutline).toBe("solid");
});

test("mobile swipe galleries bleed only their media track to the right edge", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes("mobile"), "Mobile-only swipe-gallery assertion");
  await page.goto("/projects/project-03/");

  const gallery = page.getByRole("region", { name: "Selected detail views" });
  const track = gallery.locator(".image-row-track");
  const heading = gallery.locator(".mobile-gallery-heading");
  const controls = gallery.locator(".mobile-gallery-controls");
  await expect(heading).toBeVisible();
  await expect(controls).toBeVisible();

  const edges = await gallery.evaluate((element) => {
    const trackRect = element.querySelector(".image-row-track")!.getBoundingClientRect();
    const headingRect = element.querySelector(".mobile-gallery-heading")!.getBoundingClientRect();
    const controlsRect = element.querySelector(".mobile-gallery-controls")!.getBoundingClientRect();
    return {
      viewport: document.documentElement.clientWidth,
      trackRight: trackRect.right,
      headingRight: headingRect.right,
      controlsRight: controlsRect.right,
    };
  });
  expect(Math.abs(edges.trackRight - edges.viewport)).toBeLessThanOrEqual(1);
  expect(edges.headingRight).toBeLessThanOrEqual(edges.viewport - 23);
  expect(edges.controlsRight).toBeLessThanOrEqual(edges.viewport - 23);
  await expect.poll(() => track.evaluate((element) => element.scrollWidth > element.clientWidth)).toBe(true);

  await gallery.getByRole("button", { name: "Next Selected detail views image" }).click();
  await expect(heading).toContainText("2 / 2");
  await track.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(heading).toContainText("1 / 2");
});

test("mobile layouts do not overflow horizontally", async ({ page }, testInfo) => {
  test.skip(!testInfo.project.name.includes("mobile"), "Mobile-only reflow assertion");
  for (const path of ["/", "/about/", "/projects/project-03/"]) {
    await page.goto(path);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, `${path} has horizontal overflow`).toBeLessThanOrEqual(1);
  }
});

test("project arrows do not override focused media controls", async ({ page }) => {
  await page.goto("/projects/project-03/");
  const control = page.getByRole("button", { name: "Play Hosted motion study" });
  await control.focus();
  await page.keyboard.press("ArrowRight");
  await expect(page).toHaveURL(/\/projects\/project-03\/$/);
});

test("homepage eagerly loads only its lead thumbnail", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("img[fetchpriority='high']")).toHaveCount(1);
});

test("homepage thumbnails stay fully visible while scrolling", async ({ page }) => {
  await page.goto("/");
  const thumbnail = page.locator(".home-project-media img").nth(1);
  await expect(thumbnail).toHaveCSS("opacity", "1");
  await page.evaluate(() => window.scrollTo(0, Math.min(600, document.body.scrollHeight)));
  await expect(thumbnail).toHaveCSS("opacity", "1");
});

test("About publishes route-specific social metadata", async ({ page }) => {
  await page.goto("/about/");
  await expect(page.locator("meta[property='og:url']")).toHaveAttribute("content", /\/about\/$/);
  await expect(page.locator("meta[property='og:title']")).toHaveAttribute("content", `${settings.aboutLabel} — ${settings.name}`);
});

// React attaches its props to an element when it hydrates.
async function waitForHydration(page: Page, id: string) {
  await page.waitForFunction((elementId) => {
    const element = document.getElementById(elementId);
    return !!element && Object.keys(element).some((key) => key.startsWith("__reactProps"));
  }, id);
}

// Close may finish with a client navigation or, before hydration, a full page load.
// A poll that lands mid-navigation retries instead of failing.
async function scrollDistance(page: Page, position: number) {
  try {
    return await page.evaluate((target) => Math.abs(window.scrollY - target), position);
  } catch {
    return Number.POSITIVE_INFINITY;
  }
}
