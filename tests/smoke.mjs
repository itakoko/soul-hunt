import { chromium } from "playwright";

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox"] });
const failures = [];

async function checkRole(role) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.on("pageerror", error => failures.push(`${role}: ${error.message}`));
  await page.goto("http://127.0.0.1:4173/index.html", { waitUntil: "domcontentloaded" });
  await page.waitForSelector("#sh-home-menu");
  await page.click("#sh-menu-demo");
  await page.waitForSelector("#hunterSelect");
  await page.click(role === "hunter" ? "#roleHunter" : "#roleSurvivor");
  if (role === "survivor") await page.click("#pickItako");
  await page.click("#pickFlab");
  await page.waitForFunction(expected => document.body.classList.contains(expected), `${role}-player`);
  await page.waitForFunction(() => typeof window.__shOpenPersonality === "function");
  await page.waitForFunction(() => typeof window.updateSecondSurvivorAI === "function");
  await page.waitForFunction(() => typeof window.__shUpdateSecondSurvivorAIImpl === "function");
  for (const side of ["survivor", "hunter"]) {
    await page.evaluate(value => window.__shOpenPersonality(value), side);
    await page.waitForSelector("#sh-persona-overlay");
    const result = await page.evaluate(() => ({
      visible: getComputedStyle(document.querySelector("#sh-persona-overlay")).display !== "none",
      nodes: document.querySelectorAll("#sp-wheel .sp-node").length,
      renderError: !!document.querySelector("#sp-render-error")
    }));
    if (!result.visible || result.nodes !== 32 || result.renderError) {
      throw new Error(`${role} game: ${side} personality wheel invalid: ${JSON.stringify(result)}`);
    }
  }
  await page.waitForTimeout(5000);
  await page.close();
}

try {
  await checkRole("survivor");
  await checkRole("hunter");
  if (failures.length) throw new Error("Browser runtime errors:\\n" + failures.join("\\n"));
  console.log("PASS: survivor and hunter matches start in Chromium.");
  console.log("PASS: both 8-direction personality wheels render all 32 nodes.");
  console.log("PASS: no uncaught browser runtime exceptions.");
} finally {
  await browser.close();
}
