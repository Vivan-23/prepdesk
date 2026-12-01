const fs=require('node:fs'),path=require('node:path');
const {audit,solve}=require('./audit_answer_keys.cjs');
const root=path.resolve(__dirname,'..'),report=audit(),quarantine=new Map(report.quarantine.map(x=>[x.id,x]));
const savedOverrides=path.join(root,'data/answer-key-overrides.json');
if(fs.existsSync(savedOverrides)){
 const overrides=JSON.parse(fs.readFileSync(savedOverrides,'utf8'));
 for(const file of ['quant','reasoning','verbal','original']){const target=path.join(root,'data',file+'.json');const bank=JSON.parse(fs.readFileSync(target,'utf8'));for(const q of bank)if(overrides[q.id])Object.assign(q,overrides[q.id]);fs.writeFileSync(target,JSON.stringify(bank,null,2)+'\n');}
 console.log('Reapplied committed answer corrections; original audit evidence preserved.');process.exit(0);
}
for(const file of ['quant','reasoning','verbal','original']){
 const target=path.join(root,'data',file+'.json'),bank=JSON.parse(fs.readFileSync(target,'utf8'));
 for(const q of bank){
  const held=quarantine.get(q.id);
  if(held){q.auditStatus='quarantined';q.auditReason=held.status;continue;}
  const result=solve(q);if(q.source!=='quantitative-aptitude-ebook'||!result)continue;
  const row=report.rows.find(x=>x.id===q.id);if(!['wrong key','independently verified'].includes(row.status))continue;
  q.answer=q.options.findIndex(x=>typeof result.value==='number'?Math.abs(Number(x)-result.value)<1e-7:x===result.value);
  q.auditStatus='verified';q.explanation=`Independent calculation: ${result.method}. The result is ${result.value}. The correct option is ${q.options[q.answer]}.`;
 }
 fs.writeFileSync(target,JSON.stringify(bank,null,2)+'\n');
}
fs.writeFileSync(path.join(root,'data/answer-key-audit.json'),JSON.stringify({date:'2026-12-01',summary:{total:report.rows.length,corrected:report.fixes.length,quarantined:report.quarantine.length,independentlyChecked:report.rows.filter(x=>x.expected!==undefined).length},...report},null,2)+'\n');
console.log(JSON.stringify({corrected:report.fixes.length,quarantined:report.quarantine.length,active:report.rows.length-report.quarantine.length}));
