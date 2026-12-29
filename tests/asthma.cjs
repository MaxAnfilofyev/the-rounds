const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({channel:'chrome', args:['--enable-unsafe-swiftshader']});
  try {
    const p = await browser.newPage({viewport:{width:1287,height:776}});
    p.setDefaultTimeout(10000);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    await p.addInitScript(()=>localStorage.setItem('rounds.chenMuted','1'));
    const click = name => p.getByRole('button',{name,exact:true}).first().click();
    const enter = async id => {
      await p.getByLabel('Switch clinical case').first().selectOption(id);
      await click('Enter 3D room');
      await click('Back to room');
    };
    await p.addInitScript(()=>{
      window.samples=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.buffer?.getChannelData(0).some(v=>Math.abs(v)>.001))
          window.samples.push({loop:this.loop,seconds:this.buffer.duration});
        return start.apply(this,args);
      };
    });
    await p.goto('http://127.0.0.1:5195/');
    await enter('pcp_003_asthma');
    await click('Tools');
    await click('Albuterol + spacer');
    await click('Try rest alone · 6 min');
    await p.getByText(/Dana is struggling/).first().waitFor();
    await click('Administer albuterol');
    await click('Check at 3 minutes');
    await p.getByText(/deeper breath/).first().waitFor();
    await p.waitForTimeout(1100);
    await p.evaluate(()=>window.samples=[]);
    await click('Check at 15 minutes');
    await p.getByText(/15 minutes later/).first().waitFor();
    await p.waitForFunction(()=>window.samples.some(s=>!s.loop),null,{timeout:45000});
    await click('▶ Before');
    await p.waitForTimeout(400);
    await click('▶ Now');
    await p.waitForTimeout(400);
    await click('Check oxygen');
    const loops=await p.evaluate(()=>window.samples.filter(s=>s.loop).map(s=>s.seconds));
    console.log('Breath sample lengths',loops);
    assert.ok(loops.length>=2 && loops[0]<loops[1]);
    await p.locator('.exam-sites button').first().click();
    assert.match(await p.locator('.exam-guide').innerText(),/97%/);
    await click('Done');
    await click('Tools');
    await click('Stethoscope');
    await click('Left lung');
    assert.match(await p.locator('.exam-guide').textContent(),/Faint wheezing/);
    await click('Right lung');
    await click('Heart');
    assert.match(await p.locator('.exam-guide').textContent(),/104 bpm/);
    assert.deepEqual(errors,[]);
    console.log('Treatment and oxygen recheck passed');
  } finally {await browser.close()}
})();
