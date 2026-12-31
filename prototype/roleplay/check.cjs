// Run after node prototype/roleplay/pack.cjs. This check uses only the offline prototype.
const { chromium } = require('@playwright/test');
const { pathToFileURL } = require('node:url');
const { resolve } = require('node:path');
const assert = require('node:assert/strict');

async function check(browser, width, height) {
  const page = await browser.newPage({
    viewport: { width, height }, hasTouch: width < 721, isMobile: width < 721,
    reducedMotion: 'reduce',
  });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(4000);
  const url = pathToFileURL(resolve(__dirname, '../exports/kbs-nhap-vai.html'));
  await page.goto(url.href + '#ghep-keo');
  const action = command => page.locator('[data-do="' + command + '"]:visible').first().click();
  for (const city of [0, 1, 2, 3]) {
    await action('city');
    await action('place:' + city);
    const pictures = await page.locator('.gameArt img').evaluateAll(async images => {
      await Promise.all(images.map(img => img.decode()));
      return images.map(img => ({
        rendered: img.clientWidth / img.clientHeight,
        natural: img.naturalWidth / img.naturalHeight,
        fits: img.clientWidth >= img.parentElement.clientWidth - 1 && img.clientHeight >= img.parentElement.clientHeight - 1,
      }));
    });
    if (!city) assert.equal(pictures.length, 6);
    for (const img of pictures) {
      assert.ok(img.fits && Math.abs(img.rendered / img.natural - 1) < .006, JSON.stringify(img));
    }
    assert.equal(await page.locator('.scroll').evaluate(el => el.scrollWidth), width);
  }
  await action('city');
  await action('place:0');
  await action('sorting:1');
  assert.equal(await page.locator('.tear small').first().innerText(), 'Thiếu 1 người');
  await action('branch:1');
  await page.selectOption('#storyFilter', '3');
  await action('newgame');
  assert.equal(await page.locator('#gameForm [name=place]').inputValue(), '1');
  assert.equal(await page.locator('#gameForm [name=story]').inputValue(), '3');
  await action('close');
  await page.locator('.gameTitle').first().click();
  await action('chapter:2');
  await page.locator('.hostActions button:last-child').first().click();
  assert.equal(await page.locator('#demoBooking [name=dm]').inputValue(), '1');
  await action('close');
  assert.deepEqual(errors, []);
  console.log('OK', width, height);
  await page.close();
}

(async () => {
  const browser = await chromium.launch();
  try {
    for (const [w, h] of [[320,580],[375,667],[390,844],[768,1024],[1024,768],[1440,900]]) {
      await check(browser,w,h);
    }
  } finally {
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });

