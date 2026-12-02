const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const read=file=>fs.readFileSync(file,'utf8');
const row=(id,details={},extra={})=>({user_id:'owner',source:'instincts',external_id:id,date:'2026-12-02',module:'gym',title:'Gym',status:'completed',minutes:0,details,...extra});
const account=id=>({user:{id,email:id+'@example.com'},access_token:'token-'+id,refresh_token:'refresh-'+id,expires_at:Date.now()/1000+3600});
function boot({signedIn=false,fetcher,hash='',page='gym'}={}){
 const storage=new Map(),listeners={},root={innerHTML:'',addEventListener(){}};
 if(signedIn)storage.set('path-cloud-session',JSON.stringify(account('owner')));
 const c={window:null,document:{body:{dataset:{page}},getElementById:id=>id==='journey-app'?root:null},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},navigator:{},location:{hash,pathname:'/'+page+'.html'},history:{replaceState(){}},crypto:{randomUUID:()=>String(Math.random())},URLSearchParams,Date,Math,Intl,Event,console,setInterval(){},fetch:fetcher,PathCloudConfig:{url:'https://example.supabase.co',key:'public-key'},addEventListener:(name,fn)=>(listeners[name]??=[]).push(fn),dispatchEvent:event=>(listeners[event.type]||[]).forEach(fn=>fn(event))};
 c.window=c;vm.createContext(c);
 for(const file of ['schedule-core.js','journey-data.js','gym-view.js','journey.js']){vm.runInContext(read(file),c);if(file==='schedule-core.js')c.JourneySchedule.dateKey=()=>'2026-12-02';}
 return {c,D:c.JourneyData,root,storage,start(){vm.runInContext(read('cloud.js'),c);return c.PathCloud.ready;},changeAccount(id){storage.set('path-cloud-session',JSON.stringify(account(id)));for(const fn of listeners.storage||[])fn({key:'path-cloud-session',newValue:JSON.stringify(account(id))});}};
}
const response=data=>({ok:true,json:async()=>data});

test('load fetches only the owner’s Instincts gym rows and renders one dated session in both views',async()=>{
 const requests=[];
 const b=boot({signedIn:true,fetcher:async(url,opts)=>{requests.push([url,opts]);return response([
  row('summary',{session_name:'Push day',duration_minutes:55}),
  row('bench',{exercise:'Bench press',weight_kg:40,sets:3,reps:10}),
  row('curl',{exercise:'Cable curl',weight_kg:15,sets:2,reps:12}),
  row('wrong-user',{exercise:'Private exercise'},{user_id:'someone-else'}),
  row('wrong-module',{},{module:'aptitude'}),row('wrong-source',{},{source:'website'}),
 ]);}});
 await b.start();
 const [url,opts]=requests[0];assert.equal(requests.length,1);
 const q=new URL(url).searchParams;
 assert.equal(q.get('user_id'),'eq.owner');assert.equal(q.get('source'),'eq.instincts');assert.equal(q.get('module'),'eq.gym');
 assert.equal(opts.headers.Authorization,'Bearer token-owner');
 const [session]=b.D.gymSessions();assert.equal(b.D.gymSessions().length,1);assert.equal(session.title,'Push day');assert.equal(session.duration,55);assert.equal(session.exercises.length,2);
 assert.equal(b.D.record('2026-12-02','gym').status,'completed');
 assert.equal(b.D.data.checks['2026-12-02|gym'],undefined);
 assert.equal(b.D.data.gym.logs.length,0);
 assert.equal((b.root.innerHTML.match(/Bench press/g)||[]).length,2);
 assert.equal((b.root.innerHTML.match(/55 min/g)||[]).length,2);
 assert.match(b.root.innerHTML,/40 kg · 3 × 10/);assert.match(b.root.innerHTML,/1 sessions/);assert.match(b.root.innerHTML,/Instincts/);
 assert.doesNotMatch(b.root.innerHTML,/Private exercise/);
 await b.c.PathCloud.refreshGym();assert.equal(b.D.gymSessions().length,1);
 assert.equal(b.c.PathCloud.collect(b.D.data,null,{}).filter(x=>x.module==='gym').length,0);
});

test('website and import reports share a session and identical exercises, retaining both source labels',()=>{
 const {D,root,c}=boot();
 D.putGymLog({id:'local',date:'2026-12-02',exercise:'Bench press',weight:40,performance:'3 x 10'});
 const imported=row('bench',{exercise:'Bench press',weight_kg:'40',sets:'3',reps:'10',session_name:'Push',duration_minutes:50});
 D.setCloudGym('owner',[imported,imported,row('other-load',{exercise:'Bench press',weight_kg:45,sets:3,reps:8})]);
 const [s]=D.gymSessions();assert.equal(s.exercises.length,2);assert.equal(s.duration,50);
 assert.deepEqual(Array.from(s.exercises[0].sources),['website','instincts']);
 assert.equal(D.gymSessions().length,1);assert.match(root.innerHTML,/Website \+ Instincts/);
 assert.equal(c.JourneyData.data.gym.logs.length,1);
 D.setCloudGym(null);assert.equal(D.record('2026-12-02','gym').status,'completed');
 assert.equal(D.gymSessions()[0].exercises.length,1);
});

test('only completed imports complete tasks; summary-only rows, missing details, and HTML remain safe',()=>{
 const {D,root}=boot();
 D.setCloudGym('owner',[row('pending',{exercise:'<img src=x>',weight_kg:0,sets:3,reps:10},{status:'pending'}),row('partial',null,{date:'2026-12-01',status:'partial'}),row('summary',{session_name:'Leg day',duration_minutes:45},{date:'2026-11-30'})]);
 assert.equal(D.record('2026-12-02','gym').status,'pending');
 assert.equal(D.record('2026-12-01','gym').status,'pending');
 assert.equal(D.record('2026-11-30','gym').status,'completed');
 assert.equal(D.gymSessions().find(s=>s.date==='2026-11-30').exercises.length,0);
 assert.match(root.innerHTML,/Leg day/);assert.match(root.innerHTML,/0 kg/);
 assert.doesNotMatch(root.innerHTML,/<img src=x>/);assert.match(root.innerHTML,/&lt;img src=x&gt;/);
 D.setCloudGym(null);assert.equal(D.record('2026-11-30','gym').status,'pending');
});

test('cloud sign-in and account changes fetch fresh records; a stale request cannot expose the prior account',async()=>{
 let resolveOld;
 const b=boot({hash:'#access_token=token-owner&refresh_token=refresh-owner',fetcher:async(url)=>{
  if(url.includes('/auth/v1/user'))return response(account('owner').user);
  if(new URL(url).searchParams.get('user_id')==='eq.owner')return new Promise(resolve=>resolveOld=resolve);
  return response([row('new',{session_name:'New account'},{user_id:'new-owner'})]);
 }});
 const initial=b.start();await new Promise(resolve=>setImmediate(resolve));assert.ok(resolveOld);
 b.changeAccount('new-owner');await new Promise(resolve=>setImmediate(resolve));
 resolveOld(response([row('old',{session_name:'Old account'})]));await initial;
 assert.equal(b.D.gymCloudState().userId,'new-owner');assert.equal(b.D.gymSessions()[0].title,'New account');assert.doesNotMatch(b.root.innerHTML,/Old account/);
 // A sign-out in another tab removes imported data and its derived completion.
 b.c.dispatchEvent({type:'storage',key:'path-cloud-session',newValue:null});
 assert.equal(b.D.gymSessions().length,0);assert.equal(b.D.record('2026-12-02','gym').status,'pending');
});

test('pagination loads all rows and a refresh failure preserves records with a visible message',async()=>{
 let fail=false;const requests=[];
 const b=boot({signedIn:true,fetcher:async url=>{requests.push(url);if(fail)throw Error('Offline');const offset=Number(new URL(url).searchParams.get('offset'));return response(offset===0?Array.from({length:1000},(_,i)=>row('r'+i,{exercise:'Move '+i})): [row('last',{exercise:'Last move'})]);}});
 await b.start();assert.equal(requests.length,2);assert.equal(b.D.gymSessions()[0].exercises.length,1001);
 fail=true;await b.c.PathCloud.refreshGym();assert.equal(b.D.gymSessions()[0].exercises.length,1001);assert.match(b.root.innerHTML,/Offline/);
});

test('daily task UI refreshes on imported completion and clears on sign-out',async()=>{
 const b=boot({signedIn:true,page:'today',fetcher:async()=>response([row('done',{})])});
 // Ensure this fixture is a scheduled gym day without depending on quota rotation.
 b.D.data.config.gym.frequency=6;
 await b.start();
 assert.match(b.root.innerHTML,/<select data-task="gym"[\s\S]*?<option value="completed" selected>/);
 b.c.dispatchEvent({type:'storage',key:'path-cloud-session',newValue:null});
 assert.match(b.root.innerHTML,/<select data-task="gym"[\s\S]*?<option value="pending" selected>/);
});

test('an old token refresh cannot restore the previous account after switching users',async()=>{
 let finishRefresh;
 const b=boot({signedIn:true,fetcher:async url=>url.includes('/auth/v1/token')?new Promise(resolve=>finishRefresh=resolve):response([row('new',{session_name:'New owner'},{user_id:'new-owner'})])});
 b.storage.set('path-cloud-session',JSON.stringify({...account('owner'),expires_at:0}));
 const initial=b.start();await new Promise(resolve=>setImmediate(resolve));assert.ok(finishRefresh);
 b.changeAccount('new-owner');await new Promise(resolve=>setImmediate(resolve));
 finishRefresh(response({...account('owner'),expires_in:3600}));await initial;
 assert.equal(JSON.parse(b.storage.get('path-cloud-session')).user.id,'new-owner');
 assert.equal(b.D.gymCloudState().userId,'new-owner');assert.equal(b.D.gymSessions()[0].title,'New owner');
});
