/* Reproducible, original practice items with worked answers. No scraped text. */
const fs=require('node:fs');
const path=require('node:path');
const questions=[];
let seed=20261129;
const random=()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
const pick=a=>a[Math.floor(random()*a.length)];
const shuffle=a=>a.map(x=>({x,r:random()})).sort((a,b)=>a.r-b.r).map(y=>y.x);
function put(category,topic,question,answer,distractors,explanation){
  const unique=[String(answer),...distractors.map(String)].filter((x,i,a)=>a.indexOf(x)===i);
  if(unique.length<4&&typeof answer==='number'){for(let k=1;unique.length<4;k++)if(!unique.includes(String(answer+k)))unique.push(String(answer+k));}
  const values=shuffle(unique.slice(0,4));
  if(values.length!==4||!values.includes(String(answer)))throw Error(`Invalid choices: ${question}`);
  questions.push({id:`original-${String(questions.length+1).padStart(4,'0')}`,category,topic,source_topic:topic,difficulty:'practice',question,passage:null,options:values,answer:values.indexOf(String(answer)),explanation,images:[],source:'Original · The Path',url:null});
}
for(let i=0;i<100;i++){
  const base=80+i*3,rate=[5,10,15,20,25,30,40,50][i%8],result=base*rate/100;
  const prompt=`A workshop completes ${base} units in a week. What is ${rate}% of that weekly output?`;
  put('quant','percentages',prompt,result,[result+base/20,result+rate/2,Math.max(0,result-base/10)],`${rate}% means ${rate}/100. ${base} × ${rate}/100 = ${result} units.`);
}
for(let i=0;i<100;i++){
  const a=2+i%9,b=3+Math.floor(i/9)%8,total=(a+b)*(8+i%13),first=total*a/(a+b);
  put('quant','ratio-proportion',`Two teams share ${total} supplies in the ratio ${a}:${b}. How many supplies go to the first team?`,first,[first+1,first+2,first+3],`The ratio has ${a+b} parts. One part is ${total}/${a+b} = ${total/(a+b)}, so the first team gets ${a} × ${total/(a+b)} = ${first}.`);
}
for(let i=0;i<100;i++){
  const n=3+i%7,avg=12+i,extra=avg+(n+1)*(1+i%4),newAvg=(n*avg+extra)/(n+1);
  put('quant','averages',`The average of ${n} readings is ${avg}. One more reading of ${extra} is added. What is the new average?`,newAvg,[avg,extra,newAvg+1,newAvg-1].slice(0,3),`The original total is ${n} × ${avg} = ${n*avg}. After adding ${extra}, divide ${n*avg+extra} by ${n+1}: ${newAvg}.`);
}
for(let i=0;i<150;i++){
  const a=3+i,d=2+i%13,n=6+i%4,series=Array.from({length:n},(_,k)=>a+k*d),answer=a+n*d;
  put('reasoning','number-series',`Find the next number in the sequence: ${series.join(', ')}, ?`,answer,[answer+d,answer-d,answer+2*d],`Each term increases by ${d}. ${series.at(-1)} + ${d} = ${answer}.`);
}
for(let i=0;i<100;i++){
  const a=2+i%11,d=1+Math.floor(i/11),n=5+i%3,series=Array.from({length:n},(_,k)=>a+k*k*d),answer=a+n*n*d;
  put('reasoning','number-series',`Complete the square-step pattern: ${series.join(', ')}, ?`,answer,[answer+d,answer-n*d,answer+2*d],`The terms follow ${a} + ${d} × n², starting with n = 0. For n = ${n}, the next term is ${a} + ${d} × ${n*n} = ${answer}.`);
}
const directions=['north','east','south','west'];
for(let i=0;i<100;i++){
  const start=i%4,first=1+i%7,second=2+Math.floor(i/4)%9,turn=i%2?'left':'right',newDir=(start+(turn==='right'?1:3))%4;
  const signed=[[0,1],[1,0],[0,-1],[-1,0]],x=first*signed[start][0]+second*signed[newDir][0],y=first*signed[start][1]+second*signed[newDir][1];
  const answer=`${Math.abs(x)} east and ${Math.abs(y)} north`.replace(`${Math.abs(x)} east`,x<0?`${Math.abs(x)} west`:`${Math.abs(x)} east`).replace(`${Math.abs(y)} north`,y<0?`${Math.abs(y)} south`:`${Math.abs(y)} north`);
  const alternatives=[`${Math.abs(y)} east and ${Math.abs(x)} north`,`${first+second} ${directions[start]}`,`${second} ${directions[newDir]}`];
  if(new Set([answer,...alternatives]).size!==4){alternatives[0]=`0 east and 0 north`;}
  put('reasoning','direction-sense',`From a starting point, Mira walks ${first} km ${directions[start]}, turns ${turn}, then walks ${second} km. What is her position relative to the start?`,answer,alternatives,`The first leg contributes (${first*signed[start][0]} east, ${first*signed[start][1]} north). The second contributes (${second*signed[newDir][0]} east, ${second*signed[newDir][1]} north). Combined, the position is ${answer}.`);
}
const words=['BRIDGE','CLOUD','ROUTE','SERVER','CACHE','PACKET','THREAD','QUERY','SCHEMA','OBJECT','SIGNAL','STREAM','MEMORY','BINARY','DOMAIN','VECTOR','MARKET','PLANET','GARDEN','MIRROR','SILVER','CANDLE','FOREST','CASTLE','HARBOR','RIVER','MONDAY','WINTER','SUMMER','SPRING'];
const shift=(word,n)=>[...word].map(c=>String.fromCharCode(65+(c.charCodeAt(0)-65+n)%26)).join('');
for(let i=0;i<150;i++){
  const word=words[i%words.length],n=1+Math.floor(i/words.length),answer=shift(word,n);
  put('reasoning','coding-decoding',`In a code, each letter moves ${n} position${n===1?'':'s'} forward in the alphabet, wrapping after Z. How is ${word} written?`,answer,[shift(word,n+1),shift(word,n+2),shift(word,n+3)],`Move every letter of ${word} forward ${n} place${n===1?'':'s'}, wrapping Z to A. This gives ${answer}.`);
}
const vocabulary=[
  ['abundant','plentiful','scarce'],['accurate','precise','inexact'],['adaptable','flexible','rigid'],['ambiguous','unclear','explicit'],['anxious','uneasy','calm'],['apparent','obvious','hidden'],['arduous','difficult','easy'],['benevolent','kind','cruel'],['brief','concise','lengthy'],['candid','frank','evasive'],
  ['cautious','careful','reckless'],['coherent','logical','confused'],['compassionate','sympathetic','indifferent'],['complex','intricate','simple'],['conspicuous','noticeable','inconspicuous'],['credible','believable','implausible'],['deliberate','intentional','accidental'],['diligent','hardworking','lazy'],['diverse','varied','uniform'],['eager','keen','reluctant'],
  ['efficient','productive','wasteful'],['elaborate','detailed','simple'],['eminent','distinguished','obscure'],['enduring','lasting','temporary'],['essential','vital','optional'],['explicit','clear','vague'],['feasible','practical','impossible'],['fragile','delicate','sturdy'],['frequent','common','rare'],['genuine','authentic','fake'],
  ['hostile','unfriendly','friendly'],['imminent','approaching','distant'],['impartial','neutral','biased'],['innovative','inventive','conventional'],['integral','essential','peripheral'],['lucid','clear','confusing'],['meticulous','thorough','careless'],['modest','humble','arrogant'],['obsolete','outdated','current'],['optimistic','hopeful','pessimistic'],
  ['persistent','tenacious','temporary'],['plausible','believable','unlikely'],['prudent','wise','rash'],['resilient','robust','fragile'],['scarce','limited','abundant'],['skeptical','doubtful','trusting'],['subtle','delicate','obvious'],['substantial','significant','minor'],['tentative','provisional','definite'],['transparent','open','opaque'],
  ['vigilant','watchful','careless'],['vivid','bright','dull'],['volatile','unstable','steady'],['wary','cautious','trusting'],['zealous','enthusiastic','apathetic'],['tranquil','peaceful','turbulent'],['terse','brief','verbose'],['robust','strong','fragile'],['novel','new','familiar'],['nimble','agile','clumsy']
];
for(let i=0;i<vocabulary.length;i++){
  const [word,syn,ant]=vocabulary[i],others=vocabulary.filter((_,j)=>j!==i);
  const wrongSyn=shuffle(others.map(x=>x[1]).filter(x=>x!==syn&&x!==word)).slice(0,3);
  const wrongAnt=shuffle(others.map(x=>x[2]).filter(x=>x!==ant&&x!==word&&x!==syn)).slice(0,3);
  put('verbal','synonyms',`Choose the closest meaning of “${word}”.`,syn,wrongSyn,`“${word}” means “${syn}”. Its opposite is “${ant}”.`);
  put('verbal','antonyms',`Choose the opposite meaning of “${word}”.`,ant,wrongAnt,`The opposite of “${word}” is “${ant}”. A close meaning is “${syn}”.`);
}
const out=path.join(__dirname,'../data/original.json');fs.writeFileSync(out,JSON.stringify(questions,null,2)+'\n');console.log(`Wrote ${questions.length} original questions to ${out}`);
