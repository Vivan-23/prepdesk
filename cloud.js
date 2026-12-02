(() => {
 'use strict';
 const config=window.PathCloudConfig, KEY='path-cloud-session', account=document.getElementById('cloud-account');
 const E=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 let session=null, busy=false, message='', refreshPromise,refreshSession,gymRequest=0;
 try{session=JSON.parse(localStorage.getItem(KEY)||'null');}catch{}
 const remember=value=>{if(session?.user?.id!==value?.user?.id){gymRequest++;window.JourneyData?.setCloudGym(value?.user?.id||null);}session=value;if(value)localStorage.setItem(KEY,JSON.stringify(value));else localStorage.removeItem(KEY);};
 async function raw(path,body,token,method='POST'){
  const response=await fetch(config.url+path,{method,headers:{apikey:config.key,...(token?{Authorization:`Bearer ${token}`} : {}),'Content-Type':'application/json',...(path.includes('on_conflict=')?{Prefer:'resolution=merge-duplicates'}:{})},...(body===undefined?{}:{body:JSON.stringify(body)})});
  const result=await response.json().catch(()=>null);
  if(!response.ok)throw Error(result?.msg||result?.message||result?.error_description||`Connection failed (${response.status})`);
  return result;
 }
 async function token(){
  if(!session)throw Error('Sign in to your Cloud account first.');
  if(session.expires_at*1000>Date.now()+60000)return session.access_token;
  const current=session;
  if(!refreshPromise||refreshSession!==current.refresh_token){
   refreshSession=current.refresh_token;
   const refreshing=raw('/auth/v1/token?grant_type=refresh_token',{refresh_token:current.refresh_token}).then(s=>{
    if(session?.user?.id!==current.user.id||session?.refresh_token!==current.refresh_token)throw Error('Account changed. Please try again.');
    remember({...s,expires_at:Math.floor(Date.now()/1000)+s.expires_in});return s.access_token;
   }).catch(e=>{if(session?.user?.id===current.user.id&&session?.refresh_token===current.refresh_token&&/invalid|expired|refresh token/i.test(e.message))remember(null);throw e;}).finally(()=>{if(refreshPromise===refreshing)refreshPromise=null;});
   refreshPromise=refreshing;
  }
  return refreshPromise;
 }
 async function api(path,body,method='GET'){
  return raw('/rest/v1/'+path,body,await token(),method);
 }
 function googleSignIn(){
  // Google returns to Supabase's /auth/v1/callback; Supabase then returns here.
  const params=new URLSearchParams({provider:'google',redirect_to:location.origin+'/cloud.html',prompt:'select_account'});
  location.assign(config.url+'/auth/v1/authorize?'+params);
 }
 async function refreshGym(){
  const request=++gymRequest,userId=session?.user?.id,D=window.JourneyData;
  if(!D)return;
  if(D.gymCloudState().userId!==userId)D.setCloudGym(userId||null);
  if(!userId)return;
  try{
   const rows=[],pageSize=1000;
   for(let offset=0;;offset+=pageSize){
    const page=await api('path_activities?select=user_id,source,external_id,date,module,title,status,minutes,details,updated_at&user_id=eq.'+encodeURIComponent(userId)+'&source=eq.instincts&module=eq.gym&order=date.desc,external_id.asc&limit='+pageSize+'&offset='+offset);
    if(request!==gymRequest||session?.user?.id!==userId)return;
    rows.push(...page);if(page.length<pageSize)break;
   }
   D.setCloudGym(userId,rows);
  }catch(error){if(request===gymRequest&&session?.user?.id===userId)D.setCloudGym(userId,D.gymCloudState().rows,'Instincts progress could not be refreshed: '+error.message);}
 }
 function show(){
  const name=document.getElementById('home-user-name'),detail=document.getElementById('home-user-detail'),initial=document.getElementById('home-user-initial');
  if(name&&detail&&initial){
   const user=session?.user,display=user?.user_metadata?.full_name||user?.user_metadata?.name||user?.email;
   name.textContent=display||'Sign in';detail.textContent=user?'Manage account & sync':'Save your progress online';initial.textContent=display?display[0].toUpperCase():'↗';
   name.title=user?.email||'Sign in to The Path';
  }
  if(!account)return;
  account.innerHTML=`<div role="status">${E(message)}</div>${session?`<p>Signed in as <strong>${E(session.user?.email||'your account')}</strong></p><p class="small muted">Account ID: ${E(session.user.id)}</p><p>Sync sends your daily activity records to your private cloud history. Download a backup before switching devices.</p><div class="vocab-actions"><button class="button" data-cloud="sync">Sync activities</button><button class="button outline" data-cloud="backup">Back up browser records</button><button class="button outline" data-cloud="download">Download latest cloud backup</button><button class="button outline" data-cloud="auto">${localStorage.getItem("path-cloud-auto:"+session.user.id)==="yes"?"Pause automatic sync":"Enable automatic sync"}</button><button class="text-button" data-cloud="out">Sign out</button></div>`:`<button type="button" class="button" data-cloud="google">Continue with Google</button><p class="small muted">Use the same Google email as your existing account to access your records. No sign-in email needed.</p><details><summary>Or sign in with an email link</summary><form id="cloud-login"><div class="field"><label for="cloud-email">Email</label><input type="email" id="cloud-email" name="email" autocomplete="email" required></div><button class="button">Send sign-in link</button><p class="small muted">Open the email link on this device to sign in. Records upload when you choose Sync or Back up.</p></form></details>`}`;
  account.querySelectorAll('button').forEach(b=>b.disabled=busy);
 }
 function collect(hub,engineer,prep){
  const rows=new Map(),date=x=>String(x||'').slice(0,10);
  const add=(id,day,module,title,status='logged',details={},minutes=0)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(day))return;rows.set(id,{source:'website',external_id:id,date:day,module,title:String(title).slice(0,500),status,minutes:Math.max(0,Math.min(1440,Number(minutes)||0)),details,updated_at:new Date().toISOString()});};
  for(const [key,r] of Object.entries(hub?.checks||{})){const [day,id]=key.split('|');const engineering=id.startsWith('engineer:');add('check:'+key,day,engineering?'engineering':id.startsWith('habit:')?'habits':id,engineering?id.slice(9):id,r.status,r,r.minutes);}
  for(const x of hub?.gym?.logs||[])add('gym:'+x.id,x.date,'gym',x.exercise,'logged',x);
  for(const x of hub?.conversation?.logs||[])add('conversation:'+x.id,x.date,'conversation',x.type,'logged',x);
  for(const [day,value] of Object.entries(engineer?.days||{}))for(const [id,r] of Object.entries(value.tasks||{}))add('engineering:'+day+':'+id,day,'engineering',window.JourneySchedule?.labels[id]||id,r.status,r,r.minutes);
  for(const x of prep?.sessions||[])add('session:'+x.id,date(x.finishedAt||x.completedAt||x.startedAt),'aptitude','Practice session',x.status==='completed'?'completed':'logged',x);
  for(const x of prep?.attempts||[])add('attempt:'+x.id,date(x.answeredAt),'aptitude','Question '+x.questionId,'logged',x);
  for(const [kind,items] of [['interview',prep?.interviewRecords],['reading',prep?.readingRecords]])for(const x of items||[])add(kind+':'+x.id,date(x.createdAt||x.date),'conversation',x.articleTitle||x.title||kind,'logged',x);
  const allowed=['aptitude','engineering','gym','habits','conversation'];return [...rows.values()].filter(x=>allowed.includes(x.module)&&['pending','in-progress','completed','partial','skipped','logged'].includes(x.status));
 }
 async function readPractice(){
  if(window.JourneyData?.prepdeskRecords)return window.JourneyData.prepdeskRecords();
  if(typeof indexedDB==='undefined')return {};
  return new Promise((resolve,reject)=>{
   const req=indexedDB.open('prepdesk-local');let absent=false;
   req.onupgradeneeded=()=>{absent=true;req.transaction.abort();};
   req.onerror=()=>absent?resolve({}):reject(Error('Could not read practice records for cloud sync.'));
   req.onsuccess=async()=>{const db=req.result;try{
    const read=name=>new Promise((done,fail)=>{if(!db.objectStoreNames.contains(name))return done([]);const r=db.transaction(name).objectStore(name).getAll();r.onsuccess=()=>done(r.result);r.onerror=()=>fail(Error('Practice records could not be read.'));});
    const [attempts,sessions,plans,settings]=await Promise.all(['attempts','sessions','plans','settings'].map(read));
    const map=Object.fromEntries(settings.map(x=>[x.key,x.value]));resolve({attempts,sessions,plans,interviewRecords:map.interviewRecords||[],readingRecords:map.readingRecords||[]});
   }catch(e){reject(e);}finally{db.close();}};
  });
 }
 async function snapshot(){
  const local={};for(const key of ['journey-hub-v1','engineer-os-v1']){const value=localStorage.getItem(key);if(value)local[key]=JSON.parse(value);}
  const prep=await readPractice();
  return {version:1,createdAt:new Date().toISOString(),local,practice:prep};
 }
 async function sync(){
  const payload=await snapshot(),rows=collect(payload.local['journey-hub-v1']||window.JourneyData?.data||{},payload.local['engineer-os-v1'],payload.practice);
  for(let i=0;i<rows.length;i+=100)await api('path_activities?on_conflict=user_id,source,external_id',rows.slice(i,i+100).map(r=>({...r,user_id:session.user.id})),'POST');
  return rows.length;
 }
 async function feed(){
  const el=document.getElementById('cloud-feed');if(!el)return;
  el.innerHTML='<h2>Shared activity history</h2><p>Sign in from <a href="cloud.html">Cloud account</a> to see synced and WhatsApp activity here.</p>';
  if(!session)return;
  try{const rows=await api('path_activities?select=date,module,title,status,minutes,source&order=date.desc,updated_at.desc&limit=100');
   el.innerHTML=`<h2>Shared activity history</h2><p class="small muted">Latest 100 entries · <a href="cloud.html">Cloud account</a></p>${rows.map(x=>`<div class="list-row"><div><strong>${E(x.title)}</strong><small>${E(x.date)} · ${E(x.module)} · ${E(x.source)}</small></div><span>${E(x.status)}${x.minutes?' · '+E(x.minutes)+' min':''}</span></div>`).join('')||'<p>No cloud activities yet. Sync your browser records or connect Instincts.</p>'}`;
  }catch(e){el.innerHTML=`<h2>Shared activity history</h2><p>${E(e.message)}. Check database setup in <a href="cloud.html">Cloud account</a>.</p>`;}
 }
 async function act(action){if(busy)return;busy=true;message='Connecting…';show();try{
  if(action==='google'){message='Opening Google sign-in…';show();googleSignIn();return;}
  if(action==='auto'){const key='path-cloud-auto:'+session.user.id;localStorage.setItem(key,localStorage.getItem(key)==='yes'?'no':'yes');message=localStorage.getItem(key)==='yes'?'Automatic activity sync enabled.':'Automatic activity sync paused.';}if(action==='sync'){message=`Synced ${await sync()} activity records.`;await refreshGym();await feed();}
  if(action==='backup'){await api('path_backups',{user_id:session.user.id,payload:await snapshot()},'POST');message='Browser backup saved to your account.';}
  if(action==='download'){const rows=await api('path_backups?select=payload&order=created_at.desc&limit=1');if(!rows.length)throw Error('No cloud backup exists yet');const url=URL.createObjectURL(new Blob([JSON.stringify(rows[0].payload,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='the-path-cloud-backup.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);message='Backup downloaded. This does not replace your current browser records.';}
  if(action==='out'){try{await raw('/auth/v1/logout',{},await token());}finally{remember(null);await refreshGym();}message='Signed out.';await feed();}
 }catch(e){message=e.message;}finally{busy=false;show();}}
 if(account){account.addEventListener('click',e=>{const b=e.target.closest('[data-cloud]');if(b)act(b.dataset.cloud);});account.addEventListener('submit',async e=>{if(e.target.id!=='cloud-login')return;e.preventDefault();const email=new FormData(e.target).get('email');busy=true;message='Sending…';show();try{await raw('/auth/v1/otp?redirect_to='+encodeURIComponent(location.origin+'/cloud.html'),{email,create_user:true});message='Check your email for the sign-in link.';}catch(e){message=e.message;}busy=false;show();});}
 async function init(){
  const hash=new URLSearchParams(location.hash.slice(1));
  if(hash.has('access_token')){
   const access=hash.get('access_token'),refresh=hash.get('refresh_token');history.replaceState(null,'',location.pathname);
   try{if(!access||!refresh)throw Error('Sign-in was incomplete. Please try Continue with Google again.');const user=await raw('/auth/v1/user',undefined,access,'GET');remember({access_token:access,refresh_token:refresh,expires_at:Math.floor(Date.now()/1000)+Number(hash.get('expires_in')||3600),user});message='Signed in. Your cloud progress is ready.';}catch(e){message=e.message;}
  }else if(hash.has('error_description')||hash.has('error')){message='Sign-in could not be completed: '+(hash.get('error_description')||hash.get('error'));history.replaceState(null,'',location.pathname);}
  show();await refreshGym();await feed();
 }
  window.PathCloud={collect,sync,refreshGym};window.PathCloud.ready=init();
 window.addEventListener?.('storage',event=>{if(event.key===KEY){try{session=JSON.parse(event.newValue||'null');}catch{session=null;}show();refreshGym();}});
setInterval(async()=>{if(!session||busy||document.hidden||localStorage.getItem('path-cloud-auto:'+session.user.id)!=='yes')return;busy=true;try{await sync();message='Activities synced at '+new Date().toLocaleTimeString();await feed();}catch(e){message='Sync needs attention: '+e.message;}finally{busy=false;show();}},60000);
})();
