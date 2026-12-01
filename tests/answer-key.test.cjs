const fs=require('node:fs'),test=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm');
const {solve,numeric}=require('../scraper/audit_answer_keys.cjs');
const bank=['quant','reasoning','verbal','original'].flatMap(f=>JSON.parse(fs.readFileSync('data/'+f+'.json')));
test('all active independently solvable questions have the calculated answer',()=>{
 for(const q of bank){if(q.auditStatus==='quarantined')continue;const s=solve(q);if(!s)continue;assert.equal(s.noMatch,undefined,q.id);const a=q.options[q.answer];if(typeof s.value==='number')assert.ok(numeric(a)!==null&&Math.abs(numeric(a)-s.value)<1e-7,q.id);else assert.equal(a,s.value,q.id);}
 assert.equal(bank.find(q=>q.id==='quantitative-ebook-p031-q41').options[bank.find(q=>q.id==='quantitative-ebook-p031-q41').answer],'55');
});
test('independent solvers cover arithmetic and reject unsupported expressions',()=>{
 const q=question=>({id:'test',question,options:['1','2','3','4']});
 assert.equal(solve(q('What is the sum of the first 20 natural numbers?')).value,210);
 assert.equal(solve(q('What is the product of 26 and 31?')).value,806);
 assert.equal(solve(q('What is the sum of 9 and 8 and then subtracting 7 and adding 6?')).value,16);
 assert.equal(solve(q('What is the square root of 196?')).value,14);
 assert.equal(solve(q('What is the value of process.exit()?')),null);
});
test('saved grading is corrected, excluded records retained, and migration is idempotent',()=>{
 let source=fs.readFileSync('app.js','utf8').replace(/\binit\(\);\s*\}\)\(\);\s*$/,'globalThis.keyTest={repairedHistory};})();');
 const c={document:{addEventListener(){}},crypto:{randomUUID:()=> 'test'}};vm.createContext(c);vm.runInContext(source,c);
 const repair=c.keyTest.repairedHistory,id='quantitative-ebook-p031-q41',bad=bank.find(q=>q.auditStatus==='quarantined').id;
 const attempts=[{id:'a',questionId:id,choice:2,correct:false,answeredAt:1000},{id:'b',questionId:bad,choice:0,correct:false,answeredAt:2000}];
 const reviews=[{questionId:id,lapses:1,intervalIndex:0,repetitions:1,dueAt:1000},{questionId:bad}];
 const sessions=[{id:'s',status:'completed',questionIds:[id,bad],answers:attempts,answered:2,correct:0}];
 const fixed=repair(bank,attempts,reviews,sessions);
 assert.equal(fixed.attempts[0].correct,true);assert.equal(fixed.attempts[1].auditExcluded,true);
 assert.equal(fixed.reviews[0].lapses,0);assert.equal(fixed.reviews[0].lastCorrect,true);assert.ok(fixed.reviews[0].dueAt>1000);
 assert.equal(fixed.sessions[0].correct,1);assert.equal(fixed.sessions[0].answered,1);assert.equal(fixed.sessions[0].auditExcludedAnswers.length,1);
 assert.equal(JSON.stringify(repair(bank,fixed.attempts,fixed.reviews,fixed.sessions)),JSON.stringify(fixed));
 assert.equal(attempts[0].correct,false);
 const falsePositive=repair(bank,[{id:'c',questionId:id,choice:0,correct:true,answeredAt:1000}],[],[]);assert.equal(falsePositive.attempts[0].correct,false);
});
