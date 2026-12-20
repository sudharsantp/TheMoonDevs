import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
const browser = await chromium.launch({
  headless: true,
  executablePath: process.env.AUDIT_BROWSER_PATH || undefined,
});
const context = await browser.newContext({
  permissions: ["clipboard-read", "clipboard-write"],
  viewport: { width: 1440, height: 1000 },
});
const page = await context.newPage();
const checks = [];
const pass = (name) => {
  checks.push(name);
  console.log("PASS " + name);
};
try {
  await page.goto(process.env.AUDIT_BASE_URL || "http://localhost:3000");
  await page
    .getByRole("button", { name: "Try an example", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Generate release kit", exact: true })
    .click();
  assert(
    await page
      .getByRole("button", { name: "Crafting your release…" })
      .isDisabled(),
  );
  await page.getByLabel("Title 1", { exact: true }).waitFor({ timeout: 60000 });
  pass("Real English film generation and disabled loading state");
  const realTitles = await page
    .locator(".titleInput")
    .evaluateAll((es) => es.map((e) => e.value));
  for (let i = 1; i <= 5; i++) {
    const input = page.getByLabel("Title " + i, { exact: true });
    assert(await input.isVisible());
    await input.fill("Audit title " + i);
    await page.getByLabel("Select title " + i, { exact: true }).check();
    assert.equal(
      await page.locator(".release-title").textContent(),
      "Audit title " + i,
    );
    await page
      .getByRole("button", { name: "Copy title " + i, exact: true })
      .click();
    assert.equal(
      await page.evaluate(() =>
        navigator.clipboard
          .readText()
          .then((text) => text.replace(/\r\n/g, "\n")),
      ),
      "Audit title " + i,
    );
  }
  pass(
    "Five visible editable selectable titles, preview and actual title clipboard",
  );
  const description = await page
    .getByLabel("Description", { exact: true })
    .inputValue();
  const tags = await page.getByLabel("Hashtags", { exact: true }).inputValue();
  const hooks = await page
    .locator('input[aria-label^="Thumbnail text"]')
    .evaluateAll((es) => es.map((e) => e.value));
  assert(tags.split(" ").length >= 8);
  assert.equal(hooks.length, 3);
  for (const [i, expected] of [description, tags, hooks.join("\n")].entries()) {
    await page
      .getByRole("button", { name: "Copy", exact: true })
      .nth(i)
      .click();
    assert.equal(
      await page.evaluate(() =>
        navigator.clipboard
          .readText()
          .then((text) => text.replace(/\r\n/g, "\n")),
      ),
      expected,
    );
  }
  pass("Description, hashtags, hooks and actual section clipboard");
  await page.getByRole("button", { name: "Copy all", exact: true }).click();
  const all = await page.evaluate(() =>
    navigator.clipboard.readText().then((text) => text.replace(/\r\n/g, "\n")),
  );
  assert(all.startsWith("Audit title 5\n\n" + description));
  assert(all.includes(tags));
  assert(all.includes(hooks.join("\n")));
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Export TXT", exact: true }).click();
  const download = await pending;
  assert.equal(await fs.readFile(await download.path(), "utf8"), all);
  pass("Copy All and downloaded UTF-8 TXT contents match");
  await page.setViewportSize({ width: 375, height: 1000 });
  await page
    .getByLabel("Title 1", { exact: true })
    .fill(
      "A long release title about memory, quiet courage and the mysterious signal from a vanished ship",
    );
  const titleSize = await page
    .getByLabel("Title 1", { exact: true })
    .evaluate((el) => ({ scroll: el.scrollHeight, height: el.clientHeight }));
  assert(titleSize.scroll <= titleSize.height + 2);
  assert(titleSize.height > 48);
  await page
    .getByLabel("Description", { exact: true })
    .fill("A readable line of release copy. ".repeat(140));
  const descriptionSize = await page
    .getByLabel("Description", { exact: true })
    .evaluate((el) => ({
      height: el.getBoundingClientRect().height,
      scroll: el.scrollHeight,
    }));
  assert(descriptionSize.height <= 560);
  assert(descriptionSize.scroll > descriptionSize.height);
  await page.getByLabel("Description", { exact: true }).fill(description);
  await page
    .getByRole("combobox", { name: "Tone" })
    .selectOption("Anime-inspired");
  for (const width of [375, 768]) {
    await page.setViewportSize({ width, height: 1000 });
    assert(
      await page
        .getByRole("combobox", { name: "Tone" })
        .evaluate((el) => el.clientWidth >= 200),
    );
  }
  await page.getByRole("combobox", { name: "Tone" }).selectOption("Cinematic");
  assert.equal(
    await page
      .locator(".workspace")
      .evaluate((el) => getComputedStyle(el).alignItems),
    "start",
  );
  pass(
    "Long title wrapping, capped textarea growth, dropdown widths and grid alignment",
  );
  for (let i = 1; i <= 5; i++)
    await page
      .getByLabel("Title " + i, { exact: true })
      .fill(realTitles[i - 1]);
  await page.getByLabel("Select title 1", { exact: true }).check();
  await page.locator(".notice button").click();
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    const style = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth,
      bg: getComputedStyle(document.documentElement).backgroundColor,
      grid: getComputedStyle(document.querySelector(".workspace"))
        .gridTemplateColumns,
    }));
    assert(!style.overflow);
    assert.equal(style.bg, "rgb(16, 16, 19)");
    await page.screenshot({ path: `audit-${width}.png`, fullPage: true });
    pass("Computed dark styles and no overflow at " + width);
  }
  const original = await page
    .getByLabel("Title 1", { exact: true })
    .inputValue();
  await page.route("**/api/generate", (route) =>
    route.fulfill({
      status: 429,
      contentType: "application/json",
      body: JSON.stringify({ error: "Audit rate limit. Please retry." }),
    }),
  );
  await page.getByRole("button", { name: "Regenerate", exact: true }).click();
  await page
    .getByRole("alert")
    .filter({ hasText: "Audit rate limit" })
    .waitFor();
  assert.equal(
    await page.getByLabel("Title 1", { exact: true }).inputValue(),
    original,
  );
  pass("Simulated rate-limit error preserves existing output");
  await page.unroute("**/api/generate");
  await page.route("**/api/generate", (route) => route.abort("failed"));
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await page
    .getByRole("alert")
    .filter({ hasText: "Failed to fetch" })
    .waitFor();
  assert.equal(
    await page.getByLabel("Title 1", { exact: true }).inputValue(),
    original,
  );
  await page.unroute("**/api/generate");
  pass("Simulated network failure and retry preserve output");
  await page.getByRole("button", { name: "Music", exact: true }).click();
  await page.getByRole("combobox", { name: "Language" }).selectOption("Tamil");
  await page
    .getByRole("button", { name: "Try an example", exact: true })
    .click();
  await page.getByRole("button", { name: "Generate release kit", exact: true }).click();
  await page
    .getByRole("button", { name: "Crafting your release…" })
    .waitFor({ state: "hidden", timeout: 60000 });
  assert(
    !(await page.locator(".error").count()),
    await page.locator(".error").allTextContents(),
  );
  assert(
    /[\u0B80-\u0BFF]/.test(
      await page.getByLabel("Description", { exact: true }).inputValue(),
    ),
  );
  pass("Real Tamil music regeneration");
  const before = await page.evaluate(() =>
    localStorage.getItem("moondraft-history"),
  );
  await page.reload();
  assert.equal(
    await page.evaluate(() => localStorage.getItem("moondraft-history")),
    before,
  );
  await page.getByRole("button", { name: "History", exact: true }).click();
  await page
    .getByRole("button", { name: "Restore", exact: true })
    .first()
    .click();
  assert.equal(
    await page.getByRole("combobox", { name: "Language" }).inputValue(),
    "Tamil",
  );
  assert(await page.getByLabel("Title 1", { exact: true }).isVisible());
  pass("History persists after refresh and restores Tamil kit");
  await fs.writeFile("audit-results.json", JSON.stringify(checks, null, 2));
} finally {
  await browser.close();
}
