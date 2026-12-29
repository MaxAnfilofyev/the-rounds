const {chromium}=require('playwright-core');
const assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
 try{
  const p=await browser.newPage({viewport:{width:1287,height:776}});
  p.setDefaultTimeout(25000);
  const click=name=>p.getByRole('button',{name,exact:true}).first().click();
  const url='http://127.0.0.1:5195/';
  await p.goto(url);
  await p.getByText('Medical student',{exact:true}).filter({visible:true}).first().click();
  assert.ok(await p.getByRole('button',{name:/Wheezing.*Clinical trainee/}).isDisabled());
  const ids=require('fs').readdirSync('src/data/cases').map(f=>f.replace('.json',''));
  for(const [n,rank] of [[2,'Clinical trainee'],[4,'Resident'],[7,'Attending']]){
    await p.evaluate(ids=>{
      const won=ids.map(case_id=>({case_id,completed_at:new Date().toISOString(),diagnosis_matched:true,planMatched:true,missed_checks:[],minutes_used:10,practice:[{id:'exam',skill:'Examination',done:true,assisted:false}]}));
      localStorage.setItem('the_rounds_player_state_v1',JSON.stringify({completed_cases:[...won,...won]}));
    },ids.slice(0,n));
    await p.reload();
    await p.getByText(rank,{exact:true}).filter({visible:true}).first().waitFor();
  }
  await p.getByLabel('Switch clinical case').first().selectOption('pcp_003_asthma');
  await click('Enter 3D room');
  await click('Back to room');
  await click('Talk');
  await click('Dr. Noor');
  await click('Show me the science');
  await p.getByText('Try it · Change the airway').first().click();
  const slider=p.getByRole('slider',{name:/Airway diameter/}).first();
  await slider.press('Home');
  await click('Listen to airflow');
  await click('Try bronchodilator');
  await p.getByText(/77%/).first().waitFor();
  await click('Stop sound');
  assert.equal(await slider.inputValue(),'35');
  console.log('Career ranks and airway experiment passed');
 }finally{await browser.close()}
})();
