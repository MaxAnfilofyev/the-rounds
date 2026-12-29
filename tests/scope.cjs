const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] });
  try {
    for (const file of require('fs').readdirSync('src/data/cases').filter(f => f.endsWith('.json'))) {
      const p = await browser.newPage();
      p.setDefaultTimeout(15000);
      await p.addInitScript(() => {
        const start = OscillatorNode.prototype.start;
        window.beats = [];
        OscillatorNode.prototype.start = function (time) {
          window.beats.push(time);
          return start.call(this, time);
        };
        const connect = AudioNode.prototype.connect;
        AudioNode.prototype.connect = function (dest, ...args) {
          if (dest === this.context.destination && this instanceof AudioBufferSourceNode && this.loop) {
            const meter = this.context.createAnalyser();
            connect.call(this, meter);
            window.scope = { meter, source: this };
          }
          return connect.call(this, dest, ...args);
        };
      });
      if (file.includes('asthma')) await p.setViewportSize({width:390,height:776});
      const click = name => p.getByRole('button', { name, exact: true }).first().click();
      const d = require('../src/data/cases/' + file);
      await p.goto('http://127.0.0.1:5195/?voice=phonon');
      await p.getByLabel('Switch clinical case').first().selectOption(d.case_id);
      await click('Enter 3D room');
      await click('Back to room');
      await p.locator('.clinic nav button:enabled').first().waitFor();
      await click('Tools');
      await click('Stethoscope');
      const sites = ['Left lung', 'Right lung'];
      if (d.case_id.includes('pneumonia')) sites.push('Left lower back', 'Right lower back');
      for (const site of sites) {
        await p.evaluate(() => window.scope = null);
        await click(site);
        await p.waitForFunction(() => {
          if (!window.scope) return false;
          const data = new Float32Array(2048);
          window.scope.meter.getFloatTimeDomainData(data);
          return data.some(v => Math.abs(v) > 0.015);
        });
        const result = await p.evaluate(async () => {
          const { source } = window.scope;
          const buffer = source.buffer;
          const x = buffer.getChannelData(0);
          const n = buffer.length / 3;
          const late = x.slice(Math.floor(n * 0.84), Math.floor(n * 0.9));
          return {
            peak: x.reduce((max, v) => Math.max(max, Math.abs(v)), 0),
            rate: Math.round(180 / buffer.duration),
            late: Math.sqrt(late.reduce((sum, v) => sum + v*v, 0) / late.length),
          };
        });
        assert.equal(result.rate, parseInt(d.patient.vitals.rr));
        const wheeze = d.case_id.includes('asthma');
        assert.equal(result.late > 0.01, wheeze);
        assert.equal(result.peak > 0.4, site === 'Right lower back');
        const group = p.getByRole('group', { name: 'Compare sounds' });
        const sample = name => group.getByRole('button', { name, exact: true });
        await sample('Normal').click();
        assert.equal(await sample('Normal').getAttribute('aria-pressed'), 'true');
        assert.ok(Math.abs(await p.evaluate(() => window.scope.source.buffer.duration) - 10.2) < 0.01);
        await sample('Patient').click();
        assert.equal(await sample('Patient').getAttribute('aria-pressed'), 'true');
        assert.equal(await p.evaluate(() => Math.round(180 / window.scope.source.buffer.duration)), result.rate);
        await sample('Patient').click();
        assert.equal(await sample('Patient').getAttribute('aria-pressed'), 'false');
      }
      await p.evaluate(() => window.beats = []);
      await click('Heart');
      await p.waitForFunction(() => window.beats.length >= 4);
      const interval = await p.evaluate(() => window.beats[2] - window.beats[0]);
      assert.ok(Math.abs(interval - 60 / parseInt(d.patient.vitals.hr)) < 0.15, String(interval));
      await p.getByRole('button', {name:'Normal',exact:true}).click();
      await p.getByText('What to listen for').click();
      assert.match(await p.locator('.listen-compare').innerText(), /85 beats/);
      await click('Done');
      assert.equal(await p.locator('.listen-compare').count(), 0);
      await p.close();
      console.log(d.case_id, 'passed');
    }
  } finally {
    await browser.close();
  }
})();
