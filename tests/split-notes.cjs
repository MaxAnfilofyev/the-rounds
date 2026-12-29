const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    for (const width of [1287,390]) {
      const page = await browser.newPage({viewport:{width,height:776}});
      page.setDefaultTimeout(6500);
      const click = name => page.getByRole('button',{name,exact:true}).first().click();
      await page.addInitScript(() => localStorage.setItem('rounds.chenMuted','1'));
      await page.goto('http://127.0.0.1:5195/');
      await page.getByLabel('Switch clinical case').first().selectOption('pcp_001_otitis');
      await click('Enter 3D room');
      await click('Back to room');
      await click('Tablet');
      await click('Medical records');
      const draft = page.getByPlaceholder(/Write a possibility/);
      await draft.fill('Keep this draft');
      const top = () => draft.evaluate(el => el.getBoundingClientRect().top);
      await page.waitForTimeout(1400);
      const before = await top();
      const head = await page.locator('.clinic-stage canvas').evaluate(el => {
        const b = el.getBoundingClientRect();
        for(let y=70;y<b.height*.65;y+=4) for(let x=Math.round(b.width/2);x<b.width*.62;x+=4) {
          el.dispatchEvent(new PointerEvent('pointermove',{clientX:x,clientY:y,pointerType:'mouse'}));
          if(el.dataset.region==='Head' && document.elementFromPoint(x,y)===el) return [x,y];
        }
      });
      assert.ok(head, 'Head must be clickable');
      await page.mouse.click(...head);
      await click('Ears');
      await click('View left ear');
      await click('Otoscope');
      await page.getByRole('button',{name:'Left Ear (Baseline)',exact:true}).waitFor();
      assert.equal(await page.getByRole('button',{name:'Left Ear (Baseline)',exact:true}).getAttribute('aria-pressed'),'true');
      await click('Right Ear (Sore)');
      await page.getByRole('button',{name:/Record to Case Notes/}).first().click();
      assert.equal(await draft.inputValue(),'Keep this draft');
      assert.ok(Math.abs(await top()-before)<50, 'Preserve notes scroll');
      await click('Back to patient');
      await click('Room');
      await click('Tools');
      await click('Thermometer');
      await click('Mouth');
      await click('Mouth');
      await click('Done');
      await click('Views');
      assert.equal(await draft.inputValue(),'Keep this draft');
      await click('Talk');
      await click('Dr. Chen');
      const chat = page.locator('#unified-chat-input:visible');
      await chat.fill('My unsent question');
      async function scope() {
        await click('Tools');
        await click('Otoscope');
        await click('Right Ear (Sore)');
        await click('Back to patient');
      }
      await scope();
      assert.equal(await chat.inputValue(),'My unsent question');
      await click('Tablet');
      await click('Lab orders & medications');
      const search = page.locator('#catalog-chest-search:visible');
      await search.fill('strep');
      await scope();
      assert.equal(await search.inputValue(),'strep');
      await click('Back to tablet');
      await click('Visit timeline');
      await scope();
      assert.match(await page.locator('.room-workspace').innerText(),/Recorded findings/);
      await click('Back to tablet');
      await click('Science diagrams');
      await scope();
      await page.locator('.science-workspace-scroll:visible').waitFor();
      console.log(width,'passed');
      await page.close();
    }
  } finally { await browser.close(); }
})();