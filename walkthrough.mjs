import { chromium } from "@playwright/test";
import { execFileSync } from "node:child_process";
import ffmpeg from "@ffmpeg-installer/ffmpeg";
const browser = await chromium.launch({ channel: "msedge" });
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 960 },
  });
  await page.goto("http://127.0.0.1:5173");
  await page.getByText("Welcome back, Aarav").waitFor();
  await page.evaluate(() => document.fonts.ready);
  let i = 0;
  const show = async (caption) => {
    await page.mouse.move(0, 0);
    await page.evaluate((t) => {
      const el = document.createElement("aside");
      el.style.cssText =
        "position:fixed;bottom:0;left:0;width:100%;text-align:center;background:#211547;color:white;padding:23px;font-size:22px;z-index:100";
      el.textContent = t;
      document.body.appendChild(el);
    }, caption);
    await page.screenshot({ path: "test-results/frame" + i++ + ".png" });
    await page.locator("aside").evaluate((e) => e.remove());
  };
  const click = (name) =>
    page.getByRole("button", { name, exact: true }).first().click();
  await show(
    "Aarav wants to lower his card balance. How much can he pay without missing a bill?",
  );
  await click("Edit profile");
  await show(
    "He enters ₹63,000 in card debt, a ₹1,50,000 limit and ₹39,000 after essentials.",
  );
  await click("Close");
  await click("Payments");
  await show(
    "Three bills need ₹20,000. That leaves ₹19,000 for extra payments.",
  );
  await click("Action plan");
  await show(
    "Kreddo calculates the payment needed for an example utilisation goal of 30%.",
  );
  await click("Payday planner");
  await show(
    "Only ₹13,000 is available today. One ₹8,500 bill lands before payday.",
  );
  await show(
    "Keeping ₹1,000 aside leaves ₹3,500 today and ₹14,500 after payday.",
  );
  await click("Close");
  await click("Ask Kreddo");
  await click("How much can I repay?");
  await page.locator(".coach article").waitFor({ timeout: 90000 });
  await show(
    "MiniLM matches questions locally. The budget engine supplies the figures.",
  );
  await click("Close");
  await click("Simulator");
  await show(
    "Paying ₹18,000 lowers utilisation from 42% to 30% and leaves ₹1,000.",
  );
  const num = page.locator("input[type=number]");
  await num.first().fill("30000");
  await show(
    "Paying ₹30,000 lowers utilisation further but leaves an ₹11,000 shortfall.",
  );
  await num.first().fill("18000");
  await num.last().fill("5000");
  await show(
    "With a new ₹5,000 EMI, even the original plan falls short by ₹4,000.",
  );
  await page.getByText("Use available cash").click();
  await show(
    "The budget allows ₹14,000. Aarav can compare that option before deciding.",
  );
  await num.nth(1).fill("50000");
  await show(
    "Closing a paid-off card reduces the total limit and raises projected utilisation.",
  );
  await click("Payments");
  await click("Mark paid");
  await page.getByText("Undo").waitFor();
  await show(
    "Once a bill is paid, it stays in the budget so the same money cannot be spent twice.",
  );
  await click("Action plan");
  await page.getByText("Review your credit report").click();
  await show(
    "Aarav can also check his report against statements and flag discrepancies to his lender.",
  );
  await click("Close");
  await click("Overview");
  await show(
    "Kreddo tracks user-entered scores. Simulations never change a reported score.",
  );
} finally {
  await browser.close();
}
execFileSync(ffmpeg.path, [
  "-loglevel",
  "error",
  "-y",
  "-framerate",
  "1/8",
  "-i",
  "test-results/frame%d.png",
  "-r",
  "12",
  "-pix_fmt",
  "yuv420p",
  "-c:v",
  "libx264",
  "-preset",
  "veryfast",
  "-movflags",
  "+faststart",
  "Kreddo.mp4",
]);
