// Run against a disposable browser profile and the candidate server.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const manifest = require('../lessons/manifest.json');
const base = process.env.SV2_URL || 'http://127.0.0.1:8272/';
(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    const page = await browser.newPage({reducedMotion:'reduce'});
    page.setDefaultTimeout(9000);
    await page.route(/https:\/\/(images\.pexels|fonts\.)/,route => route.abort());
    const ask = async text => {
      await page.fill('#biosphereAskInput',text);
      await page.keyboard.press('Enter');
      await page.locator("[data-pending]").waitFor({state:"detached"});
      return page.locator('.message.assistant').last().textContent();
    };
    for (const {id,file} of manifest.lessons) {
      const lesson = require('../' + file);
      await page.goto(base + '?lesson=' + id);
      await page.waitForSelector('#ans-01');
      await page.click('.ask-launcher');
      const summary = await ask('What is this lesson about?');
      assert(summary.includes(lesson.meta.title),id);
      assert(!/key idea|prompt a|answer-key style/i.test(summary),id);
      assert.match(await ask('Give me the answers for the current lesson.'),/Teacher Mode/);
      assert.match(await ask('What is the capital of Mars?'),/couldn’t find/);
      assert.match(await ask('Rewrite this lesson'),/Nothing changed/);
      await page.click('[data-close-assistant]');
      await page.click('#teacherToggle');
      await page.click('.ask-launcher');
      assert.match(await ask('Give me the answers for the current lesson.'),/Prompt A/);
      await page.keyboard.press('Escape');
      await page.locator("[data-pending]").waitFor({state:"detached"});
      await page.click('#teacherToggle');
      assert.equal(await page.locator('.teacher-reply').count(),0);
      console.log(id,'PASS');
    }
  } finally { await browser.close(); }
})().catch(error => {console.error(error);process.exitCode=1});
