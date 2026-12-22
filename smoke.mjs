import { chromium, expect } from "@playwright/test";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const home = "http://127.0.0.1:5173";
  const page = await browser.newPage({
    viewport: { width: 1350, height: 950 },
    deviceScaleFactor: 0.65,
  });
  page.on("pageerror", console.error);
  await page.goto(home);
  const see = (t) =>
    expect(page.getByText(t, { exact: false }).first()).toBeVisible();
  const click = (name) =>
    page
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 3500 });
  await see("Welcome back");
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: "test-results/dashboard.png", fullPage: true });
  await page.setViewportSize({ width: 390, height: 850 });
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
  await click("Try simulator");
  await see("42% → 30%");
  await page.locator("input[type=number]").first().fill("50000");
  await see("shortfall");
  await click("Payments");
  await click("Mark paid");
  await see("Undo");
  await click("Edit profile");
  await page.locator("[name=name]").fill("Tester");
  await click("Save profile");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.reload();
  await see("Welcome back, Tester");
  const second = await browser.newPage();
  await second.goto(home);
  await expect(second.getByText("Welcome back, Aarav")).toBeVisible();
  console.log("Browser checks passed");
} finally {
  await browser.close();
}
