const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    for (const [id,width] of [['pcp_001_otitis',1287],['pcp_002_strep',390]]) {
      const page = await browser.newPage({viewport:{width,height:776}});
      page.setDefaultTimeout(7000);
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      const click = name => page.getByRole('button',{name,exact:true}).first().click();
      const coach = page.locator('.chen-coach');
      const next = name => coach.getByRole('button',{name,exact:true}).click();
      const record = () => page.getByRole('button',{name:/Record to Case Notes/}).first().click();
      await page.addInitScript(() => {
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function(...args) {
          if (this.buffer?.getChannelData(0).some(x => Math.abs(x) > .005)) window.heardSpeech = true;
          return start.apply(this,args);
        };
      });
      await page.goto('http://127.0.0.1:5195/');
      await page.getByLabel('Switch clinical case').first().waitFor();
      await page.evaluate(() => {
        const key = 'the_rounds_player_state_v1';
        const state = JSON.parse(localStorage.getItem(key));
        for (const tool of ['vitals_temp','otoscope','inspection_general','rapid_strep']) {
          Object.assign(state.skills[tool] ??= {}, {level:2,effective_level:2,rationale_passes:0,
            refresher_reason: tool === 'vitals_temp' ? 'Review temperature' : null});
        }
        localStorage.setItem(key, JSON.stringify(state));
      });
      await page.reload();
      await page.getByLabel('Switch clinical case').first().selectOption(id);
      await click('Enter 3D room');
      await click('Back to room');
      await coach.waitFor();
      if (width === 1287) await page.waitForFunction(() => window.heardSpeech, null, {timeout:20000});
      await next('Mute Dr. Chen');
      const fits = () => coach.evaluate(el => el.scrollWidth <= el.clientWidth && el.getBoundingClientRect().right <= innerWidth);
      assert.ok(await fits());
      if (width === 1287) {
        await next('Minimize guidance');
        await click('Dr. Chen · Help');
      }
      if (width === 390) {
        assert.doesNotMatch(await coach.innerText(), /swallowing/);
        await next('Show hint');
        assert.match(await coach.innerText(), /swallowing/);
        await next('Skip');
        await next('Skip');
        await next('Skip');
        await next('Show hint');
        await next('Inspect throat');
        assert.ok(await fits());
        await click('Check neck nodes before recording');
        await click('Palpate below the jaw on both sides');
        await record();
        await next('Show hint');
        await next('Rapid strep');
        await record();
        await coach.getByText(/swab was positive/).waitFor();
        await page.getByLabel('Dr. Chen guidance level').selectOption('On request');
        await click('Dr. Chen · Help');
        await next('Why?');
      } else {
        await next('Talk to patient');
        await page.locator('#unified-chat-input').fill('When did the ear pain start?');
        await page.locator('#unified-chat-input').press('Enter');
        await next('Medical records');
        await click('Write Note in Your Own Words');
        await page.getByPlaceholder(/Write a symptom/).fill('Pain in the right ear');
        await page.getByPlaceholder(/Write a symptom/).press('Enter');
        await next('Get thermometer');
        await click('Mouth');
        await click('Mouth');
        await coach.getByText(/That’s a fever/).waitFor();
        assert.equal(await page.locator('.inline-gate-card:visible').count(),0);
        await next('Open otoscope');
        await record();
        await click('Back to patient');
        await next('Possibilities');
        for (const idea of ['Middle ear infection','Outer ear infection']) {
          await page.getByPlaceholder(/Write a possibility/).fill(idea);
          await page.getByPlaceholder(/Write a possibility/).press('Enter');
        }
        await page.getByTitle('Rule out with reason').last().click();
        await page.getByPlaceholder('Why is this ruled out?').fill('Bulging right eardrum');
        await click('Rule Out');
        await next('Treatment plan');
        await page.locator('#action-plan-cat').selectOption('medication');
        await page.locator('.pane-slot--notes input[type=checkbox]').first().check();
        await coach.getByText(/address the cause/).waitFor();
        await page.locator('.pane-slot--notes input[type=checkbox]').nth(1).check();
        await next('Finish visit');
        await page.locator('dialog[open] .debrief-content-pane').waitFor();
        await page.getByText(/Skills practiced/).click();
        await page.getByText(/With step-by-step guidance/).first().waitFor();
      }
      assert.deepEqual(errors,[]);
      console.log(id,'passed');
      await page.close();
    }
  } finally { await browser.close(); }
})();
