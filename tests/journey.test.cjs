const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const read=file=>fs.readFileSync(path.join(__dirname,'..',file),'utf8');

function boot(page='gym'){
  const storage=new Map(),events={},root={innerHTML:'',addEventListener:(type,fn)=>events[type]=fn},recordsList={innerHTML:'',addEventListener(){}},timeline={innerHTML:''};
  const context={window:null,document:{body:{dataset:{page}},getElementById:id=>id==='journey-app'?root:id==='records-list'?recordsList:id==='timeline'?timeline:null},localStorage:{getItem:key=>storage.get(key)||null,setItem:(key,value)=>storage.set(key,value)},navigator:{},location:{pathname:`/${page}.html`},crypto:{randomUUID:()=>String(Math.random())},Intl,Date,Math,URL,Blob,console};
  context.window=context;
  vm.createContext(context);
  vm.runInContext(read('schedule-core.js'),context);
  vm.runInContext(read('journey-data.js'),context);
  vm.runInContext(read('gym-view.js'),context);
  vm.runInContext(read('journey.js').replace(/\}\)\(\);\s*$/,'globalThis.journeyTest={makePlan};})();'),context);
  return {context,storage,root,recordsList,events};
}

test('weekly quotas include weekends and gym never schedules Monday',()=>{
  const {context}=boot('today'),S=context.JourneySchedule,D=context.JourneyData;
  const week=Array.from({length:7},(_,i)=>S.addDays('2026-12-07',i));
  assert.equal(week.filter(d=>D.tasks(d).some(t=>t.id==='dsa')).length,5);
  assert.ok(week.slice(5).some(d=>D.tasks(d).some(t=>t.id==='dsa')));
  assert.equal(week.filter(d=>D.tasks(d).some(t=>t.id==='gym')).length,4);
  assert.equal(D.tasks('2026-12-07').some(t=>t.id==='gym'),false);
});

test('Home check-ins persist and gym plans use only recorded equipment',()=>{
  const {context,storage}=boot(),D=context.JourneyData;
  D.setRecord('2026-12-08','gym',{status:'completed'});
  assert.equal(D.record('2026-12-08','gym').status,'completed');
  assert.ok(storage.get('journey-hub-v1'));
  assert.ok(D.data.gym.equipment.some(x=>x.name==='Smith machine'));
  D.data.gym.equipment=[];
  let plan=context.journeyTest.makePlan('triceps');
  assert.equal(plan.exercises.length,0);
  D.data.gym.equipment.push({name:'Dumbbells'});
  plan=context.journeyTest.makePlan('triceps');
  assert.ok(plan.exercises.every(x=>x.equipment==='Dumbbells'));
  assert.ok(plan.missing.includes('medial head'));
  D.data.gym.equipment.push({name:'Cable machine'});
  plan=context.journeyTest.makePlan('triceps');
  assert.equal(plan.missing.length,0);
  assert.equal(plan.exercises.length,3);
});

test('every chapter renders its main controls',()=>{
  for(const page of ['home','today','gym','habits','conversation','settings']){
    const {root}=boot(page);
    assert.ok(root.innerHTML.length>300,page);
    assert.ok(root.innerHTML.includes('The Path'),page);
  }
});

test('Conversation offers both speaking modes and Gym keeps equipment setup collapsed',()=>{
  const conversation=boot('conversation').root.innerHTML;
  assert.match(conversation,/conversation-practice\.html\?view=interview/);
  assert.match(conversation,/conversation-practice\.html\?view=reading/);
  const gym=boot('gym').root.innerHTML;
  assert.match(gym,/<details class="panel gym-details"><summary><span><strong>Equipment & machines/);
  assert.match(gym,/Smith machine/);
});

test('Chronicle renders combined schedule summary and timeline',async()=>{
  const {root,recordsList}=boot('records');
  await new Promise(resolve=>setImmediate(resolve));
  assert.match(root.innerHTML,/last 7 days/);
  assert.match(root.innerHTML,/records-list/);
  assert.match(recordsList.innerHTML,/timeline/);
});
