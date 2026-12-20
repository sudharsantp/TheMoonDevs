import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch();
const page = await browser.newPage();
try {
  await page.goto(process.env.AUDIT_BASE_URL || "http://localhost:3000");
  await page
    .getByRole("button", { name: "Try an example", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Generate release kit", exact: true })
    .click();
  await page.getByLabel("Title 1", { exact: true }).waitFor({ timeout: 60000 });
  const real = await page.evaluate(
    () => JSON.parse(localStorage.getItem("moondraft-history"))[0],
  );
  for (const width of [375, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const name of ["About", "History"]) {
      if (width < 768) await page.getByRole("button", {name: "Open navigation", exact: true}).click();
      await page.evaluate(() => window.scrollTo(0, 500));
      const scroll = await page.evaluate(() => scrollY);
      // Trigger without scrolling navigation into view, to exercise scrolled-page opening.
      await page.getByRole("button", { name, exact: true }).evaluate((el) => {
        el.focus({ preventScroll: true });
        el.click();
      });
      const dialog = page.getByRole("dialog");
      await dialog.waitFor();
      await page.waitForTimeout(250);
      const box = await dialog.boundingBox();
      if (name === "About") {
        assert(Math.abs(box.x + box.width / 2 - width / 2) < 2);
        assert(Math.abs(box.y + box.height / 2 - 450) < 2);
      } else {
        assert(Math.abs(box.x + box.width - width) < 2);
        assert.equal(box.y, 0);
        assert.equal(box.height, 900);
        assert.equal(box.width, Math.min(width, 460));
      }
      assert.equal(
        await page.evaluate(() => getComputedStyle(document.body).position),
        "fixed",
      );
      await page.keyboard.press("Shift+Tab");
      assert(
        await dialog.evaluate((el) => el.contains(document.activeElement)),
      );
      await page.keyboard.press("Tab");
      assert(
        await dialog.evaluate((el) => el.contains(document.activeElement)),
      );
      await page.screenshot({
        path: `audit-${name.toLowerCase()}-${width}.png`,
      });
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "detached" });
      assert.equal(await page.evaluate(() => scrollY), scroll);
      assert.equal(
        await page.evaluate(() => document.activeElement.getAttribute("aria-label") || document.activeElement.textContent.trim()),
        width < 768 ? "Open navigation" : name,
      );
      console.log(
        "PASS " +
          name +
          " geometry, scrolled opening, Escape, trap and focus restore at " +
          width,
      );
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  for (const name of ["About", "History"]) {
    await page.getByRole("button", { name, exact: true }).click();
    await page.waitForTimeout(250);
    await page.mouse.click(10, 400);
    await page.getByRole("dialog").waitFor({ state: "detached" });
    await page.getByRole("button", { name, exact: true }).click();
    await page.getByRole("button", { name: "Close dialog" }).click();
    await page.getByRole("dialog").waitFor({ state: "detached" });
  }
  console.log("PASS backdrop and close-button dismissal");
  await page.evaluate(
    (entry) =>
      localStorage.setItem(
        "moondraft-history",
        JSON.stringify(
          Array.from({ length: 20 }, (_, i) => ({ ...entry, id: String(i) })),
        ),
      ),
    real,
  );
  await page.reload();
  await page.getByRole("button", { name: "History", exact: true }).click();
  await page
    .locator(".overlay-body")
    .evaluate((el) => (el.scrollTop = el.scrollHeight));
  assert(await page.getByRole("button", { name: "Close dialog" }).isVisible());
  assert.equal((await page.locator(".overlay-header").boundingBox()).y, 0);
  await page
    .getByRole("button", { name: "Delete", exact: true })
    .last()
    .click();
  assert.equal(await page.locator("dialog article").count(), 19);
  await page
    .getByRole("button", { name: "Restore", exact: true })
    .first()
    .click();
  assert.equal(
    await page.getByLabel("Title 1", { exact: true }).inputValue(),
    real.kit.titles[0],
  );
  await page.getByRole("button", { name: "History", exact: true }).click();
  page.once("dialog", (d) => d.dismiss());
  await page
    .getByRole("button", { name: "Clear history", exact: true })
    .click();
  assert.equal(await page.locator("dialog article").count(), 19);
  page.once("dialog", (d) => d.accept());
  await page
    .getByRole("button", { name: "Clear history", exact: true })
    .click();
  assert.equal(await page.locator("dialog article").count(), 0);
  console.log(
    "PASS scrollable history, fixed header, delete, restore, clear cancellation and confirmation",
  );
  await page.keyboard.press("Escape");
  await page
    .getByRole("combobox", { name: "Tone" })
    .selectOption("Anime-inspired");
  assert.equal(
    await page.getByRole("combobox", { name: "Tone" }).inputValue(),
    "Anime-inspired",
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "History", exact: true }).click();
  assert.equal(
    await page
      .getByRole("dialog")
      .evaluate((el) => getComputedStyle(el).animationName),
    "none",
  );
  console.log("PASS dropdown selection and reduced motion");
} finally {
  await browser.close();
}
