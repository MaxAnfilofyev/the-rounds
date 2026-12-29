const { chromium } = require('playwright-core');
const fs = require('node:fs');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
  try {
    const files = fs.readdirSync('src/data/cases').filter(f=>f.endsWith('.json'));
    for (const file of files) {
      const id = file.slice(0,-5);
      if (process.argv.length > 2 && !process.argv.includes(id.slice(4,7))) continue;
      const p = await browser.newPage({viewport:{width:850,height:650}});
      p.setDefaultTimeout(9000);
      const errors = [];
      p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(()=>localStorage.setItem('rounds.chenMuted','1'));
      const click = name => p.getByRole('button',{name,exact:true}).first().click();
      await p.goto('http://127.0.0.1:5195/');
      await p.getByLabel('Switch clinical case').first().selectOption(id);
      await click('Enter 3D room');
      await click('Back to room');
      await p.locator('.clinic nav button:enabled').first().waitFor();
      const view = ['Face','Face','Chest','Legs','Abdomen','Face','Room','Legs','Room'][files.indexOf(file)];
      if (view !== 'Room') {await click('Views'); await click(view);}
      await p.waitForTimeout(1550);
      const minimize = p.getByLabel('Minimize guidance');
      if (await minimize.isVisible()) await minimize.click();
      fs.mkdirSync('adult.local',{recursive:true});
      await p.screenshot({path:'adult.local/model-'+id.slice(4,7)+'.jpg',quality:93,clip:{x:192,y:42,width:466,height:520}});
      assert.deepEqual(errors,[]);
      console.log(id);
      await p.close();
    }
  } finally { await browser.close(); }
})();