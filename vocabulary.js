(() => {
  'use strict';
  const root=document.getElementById('vocabulary'), D=window.JourneyData, bank=window.VocabularyBank;
  if(!root || !bank) return;
  const E=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pronounce=word=>`<span class="pronunciation"><button type="button" data-pronounce="${E(word)}" aria-label="Pronounce ${E(word)}" title="Hear pronunciation">◖ Listen</button><span class="pronunciation-guide" role="status"></span></span>`;
  const state=D.data.conversation.vocabulary ??= {words:{},answered:0,correct:0};
  let round=null, query='', page=0, message='';
  const shuffle=a=>a.map(value=>({value,key:Math.random()})).sort((a,b)=>a.key-b.key).map(x=>x.value);
  const missed=()=>bank.filter(w=>state.words[w.word]?.missed);
  function start(review=false){
    const pool=review?missed():bank;
    if(!pool.length){message='No missed words waiting for review.';render();return;}
    const ordered=review?shuffle(pool):shuffle(pool).sort((a,b)=>(state.words[a.word]?.attempts||0)-(state.words[b.word]?.attempts||0));
    const contexts=review?[]:ordered.filter(w=>w.sentence).slice(0,2);
    round={words:shuffle([...contexts,...ordered.filter(w=>!contexts.includes(w)).slice(0,10-contexts.length)]),index:0,score:0,answer:null,options:[],review};
    prepare();render();
  }
  function prepare(){
    const word=round.words[round.index];
    round.reverse=Boolean(word.sentence)||round.index%2===1;
    round.options=shuffle([word,...shuffle(bank.filter(w=>w.word!==word.word && w.meaning!==word.meaning)).slice(0,3)]);
    round.answer=null;
  }
  function answer(word){
    if(!round || round.answer!==null) return;
    const current=round.words[round.index], correct=word===current.word;
    const old=JSON.stringify(state);
    state.answered++;state.correct+=Number(correct);
    const progress=state.words[current.word]??={attempts:0,correct:0,missed:false};
    progress.attempts++;progress.correct+=Number(correct);progress.missed=!correct;
    try{D.save();}catch{Object.assign(state,JSON.parse(old));message='Could not save your answer. Please free browser storage and try again.';render();return;}
    round.answer=word;round.score+=Number(correct);message='';render();
  }
  function next(){
    if(!round || round.answer===null)return;
    if(round.index+1===round.words.length){
      try{D.putConversation({date:window.JourneySchedule.dateKey(),type:'Vocabulary practice',reflection:`${round.score}/${round.words.length} correct · ${round.words.map(w=>w.word).join(', ')}`,next:missed().length?`${missed().length} words waiting for review`:''});}
      catch{message='Could not save the completed round. Try again.';render();return;}
      round.finished=true;
    }else{round.index++;prepare();}
    render();
  }
  function exercise(){
    if(!round)return `<p>Build precision with 500 intermediate academic words, useful for GRE-style verbal practice and everyday expression.</p><div class="vocab-actions"><button class="button" data-vocab="start">Start 10 questions</button><button class="button outline" data-vocab="review" ${missed().length?'':'disabled'}>Review missed words (${missed().length})</button></div><p class="small muted">Choose meanings, match words, and complete sentences. New and less-practised words come first.</p>`;
    if(round.finished)return `<h3>Round complete · ${round.score}/${round.words.length}</h3><p>Saved to your Chronicle. ${missed().length} words are waiting for another attempt.</p><div class="vocab-actions"><button class="button" data-vocab="start">Another round</button><button class="button outline" data-vocab="review" ${missed().length?'':'disabled'}>Review mistakes</button></div>`;
    const word=round.words[round.index], answered=round.answer!==null;
    return `<div class="vocab-round-head"><span class="eyebrow">Question ${round.index+1} of ${round.words.length} · ${word.sentence?'Complete the sentence':round.reverse?'Find the word':'Find the meaning'}</span><button class="text-button" data-vocab="exit">End round</button></div><h3 class="vocab-question">${word.sentence?E(word.sentence):round.reverse?E(word.meaning):E(word.word)}</h3>${!round.reverse?pronounce(word.word):""}<p class="muted">${word.sentence?'Choose the word that best fits the blank.':round.reverse?'Which word matches this definition?':'Which meaning best matches this word?'}</p><div class="vocab-options">${round.options.map(w=>`<button class="vocab-option ${answered&&w.word===word.word?'correct':''} ${answered&&w.word===round.answer&&w.word!==word.word?'incorrect':''}" data-vocab="answer" data-word="${E(w.word)}" ${answered?'disabled':''}>${E(round.reverse?w.word:w.meaning)}</button>`).join('')}</div>${answered?`<div class="vocab-feedback" role="status"><strong>${round.answer===word.word?'Correct':'Not quite'} · ${E(word.word)}</strong>${pronounce(word.word)}<p>${E(word.meaning)}.</p></div><button class="button" data-vocab="next">${round.index+1===round.words.length?'Finish round':'Next question'} →</button>`:''}`;
  }
  function render(){
    const seen=Object.keys(state.words).length;
    root.innerHTML=`<section class="panel vocab-panel"><span class="eyebrow">Words with purpose</span><h2>Vocabulary practice</h2><div class="vocab-stats"><span>${seen}/500 words practised</span><span>${state.answered?Math.round(state.correct/state.answered*100):0}% accuracy</span><span>${missed().length} to review</span></div><div role="status" class="vocab-message">${E(message)}</div>${exercise()}</section><details class="panel vocab-library"><summary>Explore the 500-word library</summary><div class="field"><label for="vocab-search">Search words or meanings</label><input id="vocab-search" type="search" value="${E(query)}" placeholder="Try ‘resilient’ or ‘clear’"></div><div id="vocab-results"></div></details>`;
    renderBank();
  }
  function renderBank(){
    const words=bank.filter(w=>`${w.word} ${w.meaning}`.toLowerCase().includes(query.toLowerCase()));
    const pages=Math.max(1,Math.ceil(words.length/25));page=Math.min(page,pages-1);
    document.getElementById('vocab-results').innerHTML=`<p class="small muted">${words.length} words · Page ${page+1} of ${pages}</p><div class="vocab-word-list">${words.slice(page*25,page*25+25).map(w=>`<div><strong>${E(w.word)}</strong>${pronounce(w.word)}<p>${E(w.meaning)}</p>${state.words[w.word]?.missed?'<small>Needs review</small>':''}</div>`).join('')||'<p>No matching words.</p>'}</div><div class="vocab-actions"><button class="button outline" data-vocab="previous" ${page===0?'disabled':''}>Previous</button><button class="button outline" data-vocab="more" ${page+1>=pages?'disabled':''}>Next 25</button></div>`;
  }
  root.addEventListener('click',e=>{const button=e.target.closest('[data-vocab]');if(!button||button.disabled)return;switch(button.dataset.vocab){case 'start':start();break;case 'review':start(true);break;case 'answer':answer(button.dataset.word);break;case 'next':next();break;case 'exit':round=null;message='Your answered questions are saved. Complete a round to add it to the Chronicle.';render();break;case 'previous':page--;renderBank();break;case 'more':page++;renderBank();break;}});
  root.addEventListener('input',e=>{if(e.target.id==='vocab-search'){query=e.target.value;page=0;renderBank();}});
  render();
})();
