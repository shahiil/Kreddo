import { chromium, expect } from "@playwright/test";
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage({ viewport: { width: 390, height: 840 } });
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.log(m.text().slice(0, 300));
  });
  p.on("response", (r) => {
    if (r.status() >= 400)
      console.log(r.url().split("?")[0].slice(0, 120), r.status());
  });
  await p.goto(process.argv[2] || "http://127.0.0.1:5173");
  const click = (name) =>
    p
      .getByRole("button", { name, exact: true })
      .first()
      .click({ timeout: 6000 });
  await click("Payday planner");
  await expect(p.locator("article h1")).toHaveText("₹3,500");
  await click("+3 days");
  await expect(p.locator("article h1")).toHaveText("₹0");
  await expect(p.locator(".planner article")).toContainText("₹3,700");
  await expect(p.locator(".stress")).toContainText("Car loan EMI");
  await click("On time");
  await click("Simulate today’s payment");
  await expect(p.locator("input[type=number]").first()).toHaveValue("3500");
  await click("Ask Kreddo");
  for (const [q, t] of [
    ["How much can I repay?", "Room for extra repayments"],
    ["What is due next on my bills?", "Payment schedule"],
    ["How can I reduce utilisation?", "Card utilisation"],
    ["How do I bake a chocolate cake?", "couldn’t match"],
  ]) {
    await p.getByLabel("Credit question").fill(q);
    await p
      .getByRole("dialog")
      .getByRole("button", { name: "Ask Kreddo", exact: true })
      .click();
    await expect(p.locator(".coach")).toContainText(t, { timeout: 60000 });
    console.log(q, t);
  }
} finally {
  await b.close();
}
