// Run with playwright-core available and the adult Vite server on port 5195.
const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });
  try {
    const p = await b.newPage({ viewport: { width: 1100, height: 740 } });
    const errors = [];
    p.on('pageerror', (e) => errors.push(e.message));
    await p.addInitScript(() => {
      window.audioStarts = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        window.audioStarts++;
        return start.apply(this, args);
      };
    });
    p.setDefaultTimeout(15000);
    const click = (name) => p.getByRole('button', { name, exact: true }).first().click();
    const position = async (name) => {
      await click('Examine');
      await click(/^Position/);
      await click(name);
      await p.waitForTimeout(1100);
    };
    const tool = async (name) => {
      await click(['Thermometer', 'BP cuff', 'Stethoscope'].includes(name) ? 'Tools' : 'Examine');
      await click(name);
      await p.waitForTimeout(1000);
    };
    await p.goto(process.env.HANNAH_URL || 'http://127.0.0.1:5195/?voice=phonon');
    await p.getByLabel('Switch clinical case').first().selectOption('pcp_005_uti');
    await click('Enter 3D room');
    await click('Back to room');
    await p.locator('.clinic nav button:enabled').first().waitFor();
    async function ask(text) {
      await click('Talk');
      await click('Hannah');
      await p.locator('textarea:visible,input:visible').first().fill(text);
      await click('Send');
    }
    await ask('Hannah, would it be okay if I examined your abdomen?');
    await p.getByText("Yeah, that's fine.", { exact: false }).first().waitFor();
    await p.waitForFunction(() => window.audioStarts > 0);
    await click('Back to room');
    await ask('Please lie down');
    await click('Back to room');
    await click('Examine');
    await p.getByRole('button', { name: /Position · Lie on back/ }).waitFor();
    async function hands() {
      await click('Tools');
      await click('Hands');
    }
    async function check(site, match) {
      await click(site);
      assert.match(await p.locator('.exam-guide').innerText(), match);
    }
    async function chart() {
      await click('Tablet');
      await click('Visit timeline');
      return p.locator('.clinic-menu').innerText();
    }
    await hands();
    await check('Upper right abdomen', /That's fine/);
    const partial = await chart();
    assert.match(partial, /Upper right abdomen/);
    assert.doesNotMatch(partial, /suprapubic|flank/i);
    await hands();
    await check('Upper left abdomen', /no tenderness/);
    await check('Lower abdomen', /where I feel that pressure/);
    await position('Lie on stomach');
    await hands();
    await check('Right flank', /doesn't hurt/);
    await check('Left flank', /No tenderness/);
    await check('Left flank', /No tenderness/);
    const result = await chart();
    console.log(result);
    assert.equal(result.match(/Left flank/g)?.length, 1);
    assert.match(result, /costovertebral/);
    assert.deepEqual(errors, []);
    console.log('PASS reactions');
  } finally {
    await b.close();
  }
})();
