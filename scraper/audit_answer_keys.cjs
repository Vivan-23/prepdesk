/* Independent stem-based checks. Unsupported items remain explicitly unverified. */
const fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..');
function numeric(s){const t=String(s).trim().replace(/,/g,'');return /^[+-]?\d+(?:\.\d+)?$/.test(t)?Number(t):null;}
function expression(s){
 s=s.replace(/√\s*\((\d+(?:\.\d+)?)\)/g,(_,n)=>String(Math.sqrt(+n))).replace(/√\s*(\d+(?:\.\d+)?)/g,(_,n)=>String(Math.sqrt(+n))).replace(/[×]/g,'*').replace(/[÷]/g,'/').replace(/[−–]/g,'-');
 // Reject flattened exponents/implicit multiplication: their source formatting is ambiguous.
 if(!/^[\d.\s()+*/-]+$/.test(s)||/[0-9)]\s*\(/.test(s)||/\)\s*\d/.test(s))return null;
 try{const v=Function('"use strict";return ('+s+')')();return Number.isFinite(v)?v:null;}catch{return null;}
}
function solve(q){
 const t=q.question.replace(/\s+/g,' ').trim();let m;
 if(m=t.match(/^A workshop completes (\d+) units.*What is (\d+)%/))return {value:+m[1]*+m[2]/100,method:'percentage'};
 if(m=t.match(/^Two teams share (\d+) supplies in the ratio (\d+):(\d+)/))return {value:+m[1]*+m[2]/(+m[2]+ +m[3]),method:'ratio'};
 if(m=t.match(/^The average of (\d+) readings is (\d+)\. One more reading of (\d+)/))return {value:(+m[1]*+m[2]+ +m[3])/(+m[1]+1),method:'weighted average'};
 if(q.id.startsWith('original-')&&q.topic==='number-series'){
  const a=t.split(':')[1].split(',').map(x=>numeric(x.trim())).filter(x=>x!==null),d=a.slice(1).map((x,i)=>x-a[i]),dd=d.slice(1).map((x,i)=>x-d[i]);
  if(d.every(x=>x===d[0]))return {value:a.at(-1)+d[0],method:'constant first difference'};
  if(dd.every(x=>x===dd[0]))return {value:a.at(-1)+d.at(-1)+dd[0],method:'constant second difference'};
 }
 if(m=t.match(/^In a code, each letter moves (\d+) positions? forward.*How is ([A-Z]+) written/))return {value:[...m[2]].map(c=>String.fromCharCode((c.charCodeAt(0)-65+ +m[1])%26+65)).join(''),method:'alphabet shift'};
 if(m=t.match(/^From a starting point, Mira walks (\d+) km (north|east|south|west), turns (left|right), then walks (\d+) km/)){
  const dirs=['north','east','south','west'],i=dirs.indexOf(m[2]),j=(i+(m[3]==='right'?1:3))%4;
  const vectors=[[0,1],[1,0],[0,-1],[-1,0]],x=+m[1]*vectors[i][0]+ +m[4]*vectors[j][0],y=+m[1]*vectors[i][1]+ +m[4]*vectors[j][1];
  return {value:`${Math.abs(x)} ${x<0?'west':'east'} and ${Math.abs(y)} ${y<0?'south':'north'}`,method:'coordinate addition'};
 }
 if(m=t.match(/^What is the sum of the first (\d+) (natural|even|odd|prime) numbers\?$/i)){
  const n=+m[1],kind=m[2].toLowerCase();let value;
  if(kind==='natural')value=n*(n+1)/2;if(kind==='even')value=n*(n+1);if(kind==='odd')value=n*n;
  if(kind==='prime'){let primes=[];for(let i=2;primes.length<n;i++)if(!primes.some(p=>p<=Math.sqrt(i)&&i%p===0))primes.push(i);value=primes.reduce((a,b)=>a+b,0);}
  return {value,method:`sum of first ${n} ${kind} numbers`};
 }
 if(m=t.match(/^What is the sum of the first (\d+) multiples of (\d+)\?$/i))return {value:+m[2]*+m[1]*(+m[1]+1)/2,method:'arithmetic progression'};
 if(m=t.match(/^What is the (square root|cube root|square|cube) of (\d+)\?$/i))return {value:({'square root':Math.sqrt,'cube root':Math.cbrt,square:x=>x*x,cube:x=>x*x*x})[m[1].toLowerCase()](+m[2]),method:m[1]};
 if(m=t.match(/^What is the difference between the squares of (\d+) and (\d+)\?$/i))return {value:(+m[1])**2-(+m[2])**2,method:'difference of squares'};
 if(m=t.match(/^What is the product of (\d+) and (\d+)\?$/i))return {value:+m[1]*+m[2],method:'multiplication'};
 if(m=t.match(/^What is the (?:result of adding|sum of) (\d+) (?:and|to) (\d+)(.*)\?$/i)){
  let value=+m[1]+ +m[2],tail=m[3].replace(/and then /g,'');const terms=[...tail.matchAll(/(?:and )?(adding|subtracting) (\d+)/g)];
  if(tail.replace(/(?:and )?(adding|subtracting) (\d+)/g,'').trim())return null;
  for(const [,op,n] of terms)value+=op==='adding'?+n:-n;return {value,method:'addition/subtraction from stem'};
 }
 if(m=t.match(/^What is the difference between (\d+) and (\d+)\?$/i))return {value:+m[1]- +m[2],method:'subtraction'};
 if(m=t.match(/^What is the result of subtracting (\d+) from (\d+)\?$/i))return {value:+m[2]- +m[1],method:'subtraction'};
 if(m=t.match(/^What is the (?:value|result) of (\d+) (plus|minus) (\d+)\?$/i))return {value:+m[1]+(m[2]==='plus'?+m[3]:-m[3]),method:'addition/subtraction'};
 if(m=t.match(/^What is the value of (\d+(?:\.\d+)?)% of (\d+(?:\.\d+)?)\?$/i))return {value:+m[1]*+m[2]/100,method:'percentage'};
 if(m=t.match(/^What is the (approximate )?value of (.+?)\?$/i)){
  let expr=m[2],rounded=expr.match(/(.+) rounded off to (one decimal place|two decimal places|the nearest whole number)$/i);
  if(rounded)expr=rounded[1];const value=expression(expr);if(value===null)return null;
  if(rounded)return {value:Number(value.toFixed(rounded[2].startsWith('one')?1:rounded[2].startsWith('two')?2:0)),method:'calculation and requested rounding'};
  if(m[1]){
   const opts=q.options.map(numeric);if(opts.some(x=>x===null))return null;
   const diffs=opts.map(x=>Math.abs(x-value)),min=Math.min(...diffs);
   if(diffs.filter(x=>Math.abs(x-min)<1e-8).length!==1)return null;
   // Loose approximation wording doesn't justify a far-away answer: quarantine grossly missing options.
   if(min>Math.max(1,Math.abs(value)*.05))return {value,method:'approximation: no reasonably close option',noMatch:true};
   return {value:opts[diffs.indexOf(min)],method:`nearest listed approximation to ${value}`};
  }
  return {value,method:'explicit arithmetic expression'};
 }
 if(t.startsWith('Simplify:') && !/\b\d+[234]\b|\)\s*\d/.test(t)){
  const value=expression(t.slice(9));if(value!==null)return {value,method:'order of operations'};
 }
 return null;
}
function audit(){
 const files=['quant','reasoning','verbal','original'],rows=[],fixes=[],quarantine=[];
 for(const file of files)for(const q of JSON.parse(fs.readFileSync(path.join(root,'data',file+'.json'),'utf8'))){
  const structural=Number.isInteger(q.answer)&&q.answer>=0&&q.answer<q.options.length&&new Set(q.options.map(x=>String(x).trim().toLowerCase())).size===q.options.length;
  const solved=solve(q),match=solved&&!solved.noMatch?q.options.findIndex(x=>typeof solved.value==='number'?numeric(x)!==null&&Math.abs(numeric(x)-solved.value)<1e-7:String(x)===solved.value):-1;
  let status=!structural?'invalid structure':solved?(match<0?'no correct option':match!==q.answer?'wrong key':'independently verified'):'needs subject review';
  if(q.source==='quantitative-aptitude-ebook'&&!solved)status='quarantined: unreliable source, not independently verified';
  const row={id:q.id,file,source:q.source,status,question:q.question,options:q.options,key:q.answer,marked:q.options[q.answer],...(solved?{expected:solved.value,method:solved.method}:{}),explanation:q.explanation};rows.push(row);
  if(status==='wrong key')fixes.push({...row,answer:match});
  if(status==='no correct option'||status==='invalid structure'||status.startsWith('quarantined'))quarantine.push(row);
 }
 return {rows,fixes,quarantine};
}
if(require.main===module){const report=audit(),counts={};for(const r of report.rows)counts[r.status]=(counts[r.status]||0)+1;
 fs.writeFileSync(path.join(root,'data/answer-key-audit-current.json'),JSON.stringify({date:'2026-12-01',counts,...report},null,2)+'\n');console.log(JSON.stringify(counts,null,2));console.log('Full current results: data/answer-key-audit-current.json (original findings retained separately)');}
module.exports={solve,audit,numeric};
