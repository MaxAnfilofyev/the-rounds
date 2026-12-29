const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']});
  try {
      const p = await browser.newPage({viewport:{width:1287,height:776}});
      p.setDefaultTimeout(30000);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      await p.addInitScript(()=>localStorage.setItem('rounds.chenMuted','1'));
      const click = name => p.getByRole('button',{name,exact:true}).first().click();
      const enter = async id => {
        await p.getByLabel('Switch clinical case').first().selectOption(id);
        await click('Enter 3D room');
        await click('Back to room');
      };
    for(const file of require('fs').readdirSync('src/data/cases')){
      const {care,case_id}=require('../src/data/cases/'+file);
      if(care.deferred || care.effect==='inhaler') continue;
      await p.goto('http://127.0.0.1:5195/');
      await enter(case_id);
      await click('Tools');
      await click(care.label);
      await click(care.action);
      if(case_id==='pcp_001_otitis'){
        const canvas = p.locator('canvas[data-backend]').first();
        const original = await canvas.elementHandle();
        await original.evaluate(c=>c.dispatchEvent(new Event('webglcontextlost')));
        await p.waitForFunction(c=>!c.isConnected,original);
        await p.locator('canvas[data-backend="webgl2"]').waitFor();
        await p.locator('.clinic-load').waitFor({state:'hidden'});
      }
      await p.waitForTimeout(1400);
      if(process.env.CARE_SHOTS) await p.screenshot({path:process.env.CARE_SHOTS+'/'+care.effect+'.png'});
      await click('Advance '+care.minutes+' minutes');
      assert.ok((await p.locator('.bedside-care').innerText()).includes(care.response));
      await click('Done');
      await click('Tools');
      await click('Review '+care.label);
      await p.getByText(care.recheck,{exact:false}).first().waitFor();
      assert.equal(await p.getByRole('button',{name:care.action,exact:true}).count(),0);
      assert.deepEqual(errors,[]);
      console.log(case_id,'passed');
      await p.evaluate(()=>localStorage.clear());
    }
  }finally{await browser.close()}
})();
