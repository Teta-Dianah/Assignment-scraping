// scraper.js
import { Builder, By } from "selenium-webdriver";
import fs from "fs";
import chrome from "selenium-webdriver/chrome.js";
import config from "./config.js";

function calculateRemaining(dueDateText) {
  if (!dueDateText) return "N/A";

  const now = new Date();
  const dueDate = new Date(dueDateText);
  if (isNaN(dueDate)) return "Invalid date";

  const diffMs = dueDate - now;
  if (diffMs <= 0) return "Past due";

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / (24 * 3600));
  const hours = Math.floor((totalSeconds % (24 * 3600)) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);

  return `${days}d ${hours}h ${minutes}m remaining`;
}

async function main() {
  console.log("Starting Scraper...");

  const options = new chrome.Options();
  options.addArguments(
    "--disable-gpu",
    "--disable-software-rasterizer",
    "--disable-dev-shm-usage",
    "--no-sandbox",
    "--disable-extensions"
  );

  options.setChromeBinaryPath(
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe"
);

  // ✅ CREATE THE BUILDER
  const builder = new Builder()
    .forBrowser("chrome")
    .setChromeOptions(options);

  // ✅ OPTIONAL: set chromedriver path
  if (config.chromedriverPath) {
    const service = new chrome.ServiceBuilder(config.chromedriverPath);
    builder.setChromeService(service);
  }

  // ✅ BUILD DRIVER ONCE
  const driver = await builder.build();

  try {
    console.log("Launching browser...");
    await driver.get(config.baseUrl);

    await driver.wait(async () => {
      const items = await driver.findElements(
        By.css(config.selectors.assignmentItem)
      );
      return items.length > 0;
    }, 60000);

    const assignmentElements = await driver.findElements(
      By.css(config.selectors.assignmentItem)
    );

    const results = [];

    for (const el of assignmentElements) {
      const name = await safeGetText(el, config.selectors.name);
      const grade = await safeGetText(el, config.selectors.grade);
      const dueDateText = await safeGetText(el, config.selectors.dueDate);

      results.push({
        name,
        grade: grade || "Not graded",
        dueDate: dueDateText,
        remaining: calculateRemaining(dueDateText),
      });
    }

    fs.writeFileSync(config.outputFile, JSON.stringify(results, null, 2));
    console.log("Scraping complete.");
  } catch (err) {
    console.error("Fatal error:", err);
  } finally {
    // await driver.quit();
  }
}


async function safeGetText(parent, selector) {
  try {
    const el = await parent.findElement(By.css(selector));
    return await el.getText();
  } catch {
    return null;
  }
}

main();
