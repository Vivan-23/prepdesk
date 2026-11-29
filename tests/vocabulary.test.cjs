const test=require('node:test'), assert=require('node:assert/strict'), fs=require('node:fs'), vm=require('node:vm'), path=require('node:path');
function boot(){
  const events={},root={innerHTML:'',addEventListener:(t,f)=>events[t]=f},results={innerHTML:''},logs=[];
  const data={conversation:{}};let saves=0;
  const c={window:null,document:{getElementById:id=>id==='vocabulary'?root:results},console,Math};c.window=c;
  c.JourneyData={data,save:()=>saves++,putConversation:x=>logs.push(x)};c.JourneySchedule={dateKey:()=> '2026-11-29'};
  vm.createContext(c);for(const f of ['vocabulary-bank.js','vocabulary.js'])vm.runInContext(fs.readFileSync(path.join(__dirname,'..',f),'utf8'),c);
  const click=(action,word)=>events.click({target:{closest:()=>({dataset:{vocab:action,word},disabled:false})}});
  return {c,root,results,logs,click,data,saves:()=>saves};
}
test('vocabulary bank contains 500 unique words and complete meanings',()=>{
  const {c}=boot(),b=c.VocabularyBank;assert.equal(b.length,500);assert.equal(new Set(b.map(w=>w.word)).size,500);for(const w of b)assert.ok(w.word&&w.meaning.length>8);
});
test('answers save once, missed words enter review, completed rounds reach Chronicle',()=>{
  const b=boot();b.click('start');
  const heading=()=>b.root.innerHTML.match(/class="vocab-question">([^<]+)/)[1];
  const correct=()=>b.c.VocabularyBank.find(w=>w.word===heading()||w.meaning===heading()||w.sentence===heading()).word;
  const first=correct();b.click('answer','wrong');b.click('answer',first);assert.equal(b.data.conversation.vocabulary.answered,1);assert.equal(b.data.conversation.vocabulary.words[first].missed,true);
  b.click('next');for(let i=1;i<10;i++){b.click('answer',correct());b.click('next');}
  assert.equal(b.logs.length,1);assert.match(b.logs[0].reflection,/9\/10/);assert.equal(b.saves(),10);
  b.click('review');assert.equal(correct(),first);b.click('answer',first);b.click('next');assert.equal(b.data.conversation.vocabulary.words[first].missed,false);assert.equal(b.logs.length,2);
});
