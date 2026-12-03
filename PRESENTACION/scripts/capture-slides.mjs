/**
 * Captura todas las diapositivas en 1920×1080 y 1280×720.
 * Uso: node scripts/capture-slides.mjs [before|after] [baseUrl]
 */
import { chromium } from "playwright";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "..");
const phase = process.argv[2] || "before";
const baseUrl = process.argv[3] || "http://127.0.0.1:4173";
const sizes = [
  { name: "1920x1080", width: 1920, height: 1080 },
  { name: "1280x720", width: 1280, height: 720 },
];

async function countSlides(page, mode) {
  await page.goto(`${baseUrl}/?mode=${mode}&slide=1`, { waitUntil: "domcontentloaded" });
  await page.waitForSelector(".slide-canvas", { timeout: 15000 });
  await page.waitForTimeout(200);
  // Contar desde el indicador Mxx / Axx o el chrome oculto vía evaluate
  const total = await page.evaluate(() => {
    const deck = document.querySelector(".deck");
    const attr = deck?.getAttribute("data-deck-total");
    if (attr) return Number(attr);
    const el = document.querySelector(".deck-count");
    const match = el?.textContent?.match(/\/\s*(\d+)/);
    return match ? Number(match[1]) : 0;
  });
  if (!total) throw new Error(`No se pudo contar diapositivas en mode=${mode}`);
  return total;
}

async function captureSize(browser, size) {
  const outDir = path.join(root, "audit", phase, size.name);
  await mkdir(outDir, { recursive: true });
  const context = await browser.newContext({
    viewport: { width: size.width, height: size.height },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  const inventory = [];

  for (const mode of ["main", "annex"]) {
    const total = await countSlides(page, mode);
    for (let i = 1; i <= total; i++) {
      const url = `${baseUrl}/?mode=${mode}&slide=${i}`;
      await page.goto(url, { waitUntil: "domcontentloaded" });
      await page.waitForSelector(".slide-canvas", { timeout: 15000 });
      await page.waitForTimeout(180);
      // Ocultar chrome para capturas de exposición
      await page.evaluate(() => {
        document.querySelector(".deck")?.classList.remove("show-chrome", "show-chrome-hover");
      });
      const title =
        (await page
          .locator(".slide-title, .cover-hero, .chapter-layout .slide-title, h1")
          .first()
          .textContent()
          .catch(() => null)) || `slide-${i}`;
      const safe = String(i).padStart(2, "0");
      const file = `${mode}-${safe}.png`;
      const filePath = path.join(outDir, file);
      await page.screenshot({ path: filePath, fullPage: false });
      inventory.push({ mode, index: i, title: title.trim(), file, url });
      console.log(`[${size.name}] ${mode} ${i}/${total} → ${file}`);
    }
  }

  await writeFile(path.join(outDir, "inventory.json"), JSON.stringify(inventory, null, 2));
  await context.close();
  return inventory;
}

async function contactSheet(inventory, sizeName) {
  // Contact sheet generado después con un HTML estático simple
  const sheetDir = path.join(root, "audit", phase, "contact-sheets");
  await mkdir(sheetDir, { recursive: true });
  const items = inventory
    .map(
      (item) => `
      <figure>
        <img src="../${sizeName}/${item.file}" alt="${item.mode} ${item.index}" />
        <figcaption>${item.mode} ${String(item.index).padStart(2, "0")} · ${item.title}</figcaption>
      </figure>`,
    )
    .join("\n");
  const html = `<!doctype html>
<html lang="es">
<head>
  <meta charset="utf-8" />
  <title>Contact sheet ${phase} ${sizeName}</title>
  <style>
    body { margin: 24px; font: 14px/1.4 system-ui, sans-serif; background: #111; color: #eee; }
    h1 { font-size: 20px; margin-bottom: 16px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 16px; }
    figure { margin: 0; background: #1a1a1a; border: 1px solid #333; }
    img { width: 100%; display: block; aspect-ratio: 16/9; object-fit: cover; background: #000; }
    figcaption { padding: 8px 10px; font-size: 12px; color: #bbb; }
  </style>
</head>
<body>
  <h1>Auditoría ${phase} · ${sizeName}</h1>
  <div class="grid">${items}</div>
</body>
</html>`;
  await writeFile(path.join(sheetDir, `${sizeName}.html`), html);
}

const browser = await chromium.launch({ headless: true });
try {
  for (const size of sizes) {
    const inventory = await captureSize(browser, size);
    await contactSheet(inventory, size.name);
  }
  console.log("Captura completada:", phase);
} finally {
  await browser.close();
}
