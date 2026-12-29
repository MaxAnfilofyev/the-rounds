const { chromium } = require('playwright-core');
const assert = require('node:assert/strict');
(async () => {
  const b = await chromium.launch({
    channel: 'chrome',
    args: ['--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'],
  });
  try {
    for (const file of require('fs')
      .readdirSync('src/data/cases')
      .filter((f) => f.endsWith('.json'))) {
      const d = require('../src/data/cases/' + file);
      const p = await b.newPage({ viewport: { width: 920, height: 670 } });
      p.setDefaultTimeout(30000);
      const c = (name) => p.getByRole('button', { name, exact: true }).first().click();
      await p.addInitScript(() => {
        window.audioStarts = 0;
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function (...args) {
          window.audioStarts++;
          return start.apply(this, args);
        };
      });
      await p.goto(process.env.HANNAH_URL || 'http://127.0.0.1:5195/?voice=phonon');
      await p.getByLabel('Switch clinical case').first().selectOption(d.case_id);
      await c('Enter 3D room');
      const intake = d.contacts.find(contact => contact.availability === 'notes_only');
      const note = p.locator('.static-note-card:visible');
      await note.waitFor();
      assert.ok((await note.textContent()).includes(intake.static_note));
      await c('Back to room');
      await p.locator('.clinic nav button:enabled').first().waitFor();
      assert.equal(await p.locator('.exam-guide').count(), 0);
      if (d.case_id === 'pcp_005_uti') {
        await p.setViewportSize({ width: 390, height: 844 });
        await c('Room 6');
        await c('Room 6');
        await c('Dr. Chen');
        await c('Back to room');
        for (const [name, section] of [
          ['Medical records', 'story'],
          ['Findings', 'checks'],
          ['Differential diagnosis', 'possibilities'],
          ['Treatment plan', 'plan'],
        ]) {
          await c('Tablet');
          await c(name);
          await p.locator('#notes-' + section + '-title').waitFor();
          await c('Back to room');
        }
        await p.setViewportSize({ width: 920, height: 670 });
      }
      await c('Talk');
      await c(d.patient.name.split(' ')[0]);
      await p.waitForFunction(() => window.audioStarts > 0);
      await c('Back to room');
      await c('Talk');
      await c('Dr. Noor');
      const tutor = p.locator('.science-tutor-shell:visible').first();
      await tutor.getByRole('button', { name: 'Explore topics' }).click();
      if (d.case_id !== 'pcp_001_otitis') {
        assert.ok((await tutor.innerText()).includes(d.patient.name.split(' ')[0]));
        const field = tutor.locator('#science-tutor-input');
        await field.fill('Why does pressure change?');
        await field.press('Enter');
        await tutor.locator('.science-msg--tutor').nth(1).waitFor();
        assert.doesNotMatch(await tutor.innerText(), /middle ear|Leah’s|Eustachian/i);
      }
      console.log(await tutor.locator('.science-prompt-chip').allTextContents());
      await c('Back to room');
      await c('Tools');
      await c('Thermometer');
      await c('Mouth');
      assert.ok(
        (await p.locator('.exam-guide').innerText()).includes(d.patient.vitals.temp.split(' ')[0]),
      );
      if (d.case_id === 'pcp_004_cellulitis') {
        await c('Views');
        await c('Legs');
        await c('Left shin');
        assert.match(await p.locator('.exam-guide').innerText(), /No visible redness/);
        await c('Right shin');
        assert.match(await p.locator('.exam-guide').innerText(), /tender/);
        await c('Tablet');
        await c('Visit timeline');
        assert.match(await p.locator('.clinic-menu').innerText(), /Lower leg and skin exam/);
      }
      console.log('PASS', d.case_id);
      await p.close();
    }
  } finally {
    await b.close();
  }
})();
