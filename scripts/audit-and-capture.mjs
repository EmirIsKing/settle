import { chromium } from "playwright-core";
import { writeFileSync, copyFileSync, mkdirSync } from "fs";
import { resolve } from "path";

const ARTIFACT_DIR = "C:/Users/emirs/.gemini/antigravity/brain/1d023441-3f9b-4e17-a61a-97910f0c0d05";
const EDGE_PATH = "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe";

const ROUTES = [
  { name: "landing", path: "/" },
  { name: "dashboard", path: "/app" },
  { name: "payment", path: "/invoice/inv_1793908554081_f228b7" }
];

const VIEWPORTS = [
  { width: 390, height: 844, name: "390" },
  { width: 768, height: 1024, name: "768" },
  { width: 1440, height: 900, name: "1440" }
];

async function main() {
  const browser = await chromium.launch({
    executablePath: EDGE_PATH,
    headless: true
  });

  const overflowResults = [];

  for (const vp of VIEWPORTS) {
    const page = await browser.newPage({
      viewport: { width: vp.width, height: vp.height },
      deviceScaleFactor: 1
    });

    for (const route of ROUTES) {
      const url = `http://localhost:3000${route.path}`;
      await page.goto(url, { waitUntil: "networkidle" });
      await page.waitForTimeout(600); // allow font & css settle

      // Measure overflow
      const metrics = await page.evaluate(() => {
        const docEl = document.documentElement;
        const body = document.body;
        return {
          windowInnerWidth: window.innerWidth,
          docScrollWidth: docEl.scrollWidth,
          bodyScrollWidth: body ? body.scrollWidth : 0,
          docClientWidth: docEl.clientWidth
        };
      });

      const maxScrollWidth = Math.max(metrics.docScrollWidth, metrics.bodyScrollWidth);
      const overflows = maxScrollWidth > metrics.windowInnerWidth;

      overflowResults.push({
        route: route.path,
        viewport: vp.width,
        windowWidth: metrics.windowInnerWidth,
        maxScrollWidth,
        overflows
      });

      // Capture screenshots for 1440 and 390
      if (vp.width === 1440 || vp.width === 390) {
        const screenshotFileName = `${route.name}-${vp.name}.png`;
        const localPath = resolve(`public/${screenshotFileName}`);
        const artifactPath = `${ARTIFACT_DIR}/${screenshotFileName}`;

        await page.screenshot({ path: localPath, fullPage: true });
        copyFileSync(localPath, artifactPath);
        console.log(`Captured: ${screenshotFileName} (fullPage at ${vp.width}px)`);
      }
    }

    await page.close();
  }

  await browser.close();

  console.log("\n--- OVERFLOW AUDIT RESULTS ---");
  let hasFailure = false;
  for (const res of overflowResults) {
    const status = res.overflows ? "FAIL (OVERFLOW)" : "PASS (NO OVERFLOW)";
    console.log(`[${status}] Route: ${res.route.padEnd(38)} Width: ${res.viewport}px | scrollWidth: ${res.maxScrollWidth}px | window: ${res.windowWidth}px`);
    if (res.overflows) hasFailure = true;
  }

  if (hasFailure) {
    process.exit(1);
  } else {
    console.log("\nAll routes verified: ZERO horizontal overflow across 390px, 768px, and 1440px.");
  }
}

main().catch(err => {
  console.error("Error running audit:", err);
  process.exit(1);
});

