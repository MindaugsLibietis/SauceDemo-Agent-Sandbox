// Renders assets/og-card.html to assets/og-image.png (1200x627, LinkedIn's recommended size).
// Run locally after editing the card, then commit the PNG:  node utils/render-og-image.js
const path = require('path');
const { chromium } = require('@playwright/test');

(async () => {
  const assets = path.join(__dirname, '..', 'assets');
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 627 } });
  await page.goto('file://' + path.join(assets, 'og-card.html'));
  await page.screenshot({ path: path.join(assets, 'og-image.png') });
  await browser.close();
  console.log('Wrote assets/og-image.png');
})();
