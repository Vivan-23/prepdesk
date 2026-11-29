const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
test('cloud activity collection separates sources, drops unknown modules, and clamps duration',()=>{
 const c={window:null,document:{getElementById:()=>null},localStorage:{getItem:()=>null},location:{hash:''},URLSearchParams,Date,JSON,console,setInterval:()=>{}};c.window=c;c.PathCloudConfig={};vm.createContext(c);vm.runInContext(fs.readFileSync('cloud.js','utf8'),c);
 const rows=c.PathCloud.collect({checks:{'2026-11-29|aptitude':{status:'completed',minutes:9000},'2026-11-29|unknown':{status:'completed'}},gym:{logs:[{id:'a',date:'2026-11-29',exercise:'Bench press',weight:40}]}},null,{});
 assert.equal(rows.length,2);assert.equal(rows[0].minutes,1440);assert.equal(rows[1].source,'website');assert.equal(rows[1].details.weight,40);
});
test('sheet payload validation fixes ownership and rejects malformed data',()=>{
 const c={console,Date};vm.createContext(c);vm.runInContext(fs.readFileSync('supabase/AccountabilitySync.gs','utf8'),c);
 const row={row_id:'m1-gym',date:'2026-11-29',activity:'Bench press',status:'completed',weight_kg:'40',sets:'3',reps:'10'};
 const a=c.pathPayload('Gym Log',row,'owner');assert.equal(a.user_id,'owner');assert.equal(a.external_id,'Gym Log:m1-gym');assert.equal(a.details.weight_kg,40);assert.equal(a.source,'instincts');
 assert.throws(()=>c.pathPayload('Gym Log',{...row,date:'2026-02-30'},'owner'));
 assert.throws(()=>c.pathPayload('Gym Log',{...row,row_id:''},'owner'));
 assert.throws(()=>c.pathPayload('Gym Log',{...row,minutes:-2},'owner'));
 assert.throws(()=>c.pathPayload('Weekly Scoreboard',{row_id:'w1',week_start:'2026-11-29',module:'all',planned:3,completed:2},'owner'));
});
