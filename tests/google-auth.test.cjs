const test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
function boot({hash='',fetcher=async()=>{throw Error('Unexpected request');}}={}){
 const storage=new Map(),handlers={},redirects=[],cleaned=[],account={innerHTML:'',querySelectorAll:()=>[],addEventListener:(type,fn)=>handlers[type]=fn};
 const c={window:null,document:{getElementById:id=>id==='cloud-account'?account:null},PathCloudConfig:{url:'https://project.supabase.co',key:'publishable'},localStorage:{getItem:k=>storage.get(k)||null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},location:{origin:'https://vivanshah.netlify.app',pathname:'/cloud.html',hash,assign:url=>redirects.push(url)},history:{replaceState:(...args)=>cleaned.push(args)},fetch:fetcher,URLSearchParams,Date,JSON,setInterval(){}};c.window=c;vm.createContext(c);vm.runInContext(fs.readFileSync('cloud.js','utf8'),c);
 return {c,storage,account,redirects,cleaned,click:action=>handlers.click({target:{closest:()=>({dataset:{cloud:action}})}})};
}
const response=(data,ok=true)=>({ok,json:async()=>data});

test('Google button opens Supabase OAuth with the website callback, without sending an email',async()=>{
 let requests=0;const b=boot({fetcher:async()=>{requests++;throw Error('Unexpected request');}});await b.c.PathCloud.ready;
 assert.match(b.account.innerHTML,/Continue with Google/);assert.match(b.account.innerHTML,/Or sign in with an email link/);
 b.click('google');const u=new URL(b.redirects[0]);
 assert.equal(u.origin,'https://project.supabase.co');assert.equal(u.pathname,'/auth/v1/authorize');assert.equal(u.searchParams.get('provider'),'google');assert.equal(u.searchParams.get('redirect_to'),'https://vivanshah.netlify.app/cloud.html');assert.equal(u.searchParams.get('prompt'),'select_account');assert.equal(requests,0);
});

test('Google callback validates the user, saves the Supabase session, and strips tokens from the URL',async()=>{
 const calls=[];const b=boot({hash:'#access_token=supabase-token&refresh_token=supabase-refresh&expires_in=3600&provider_token=google-token',fetcher:async(url,options)=>{calls.push([url,options]);return response({id:'existing-user-id',email:'owner@example.com'});}});await b.c.PathCloud.ready;
 assert.equal(calls[0][0],'https://project.supabase.co/auth/v1/user');assert.equal(calls[0][1].headers.Authorization,'Bearer supabase-token');
 const session=JSON.parse(b.storage.get('path-cloud-session'));assert.equal(session.user.id,'existing-user-id');assert.equal(session.refresh_token,'supabase-refresh');assert.equal(session.provider_token,undefined);assert.ok(session.expires_at>Date.now()/1000);
 assert.equal(b.cleaned[0][2],'/cloud.html');assert.match(b.account.innerHTML,/owner@example.com/);assert.match(b.account.innerHTML,/Your cloud progress is ready/);
});

test('denied or incomplete callbacks show a retryable error and do not save a session',async()=>{
 for(const hash of ['#error=access_denied&error_description=User+cancelled','#access_token=only-access']){
  const b=boot({hash});await b.c.PathCloud.ready;
  assert.equal(b.storage.has('path-cloud-session'),false);assert.equal(b.cleaned[0][2],'/cloud.html');assert.match(b.account.innerHTML,/Continue with Google/);assert.match(b.account.innerHTML,/could not be completed|incomplete/);
 }
});

test('a rejected callback token cannot establish a session',async()=>{
 const b=boot({hash:'#access_token=invalid&refresh_token=invalid',fetcher:async()=>response({message:'Invalid token'},false)});await b.c.PathCloud.ready;assert.equal(b.storage.has('path-cloud-session'),false);assert.match(b.account.innerHTML,/Invalid token/);
});
