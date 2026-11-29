(() => {
 'use strict';
 const cache=new Map();let active;
 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-pronounce]');if(!button)return;
  const word=button.dataset.pronounce;
  if(!window.VocabularyBank?.some(entry=>entry.word===word))return;
  const guide=button.parentElement.querySelector('.pronunciation-guide');
  if(!guide)return;
  const hasSpeech='speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  if(hasSpeech){
   speechSynthesis.cancel();active=new SpeechSynthesisUtterance(word);active.lang='en-US';active.rate=.8;
   const voice=speechSynthesis.getVoices().find(v=>v.lang==='en-US')||speechSynthesis.getVoices().find(v=>v.lang.startsWith('en'));
   if(voice)active.voice=voice;
   active.onerror=()=>{if(guide.isConnected)guide.textContent='Audio unavailable. Read the phonetic guide or try again.';};
   speechSynthesis.speak(active);
  }
  guide.textContent=hasSpeech?'Loading phonetic guide…':'Loading phonetic guide (audio unavailable in this browser)…';
  try{
   if(!cache.has(word)){
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),6000);
    try{const response=await fetch('https://api.dictionaryapi.dev/api/v2/entries/en/'+encodeURIComponent(word),{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer'});
     if(!response.ok)throw Error('No pronunciation');
     const entries=await response.json();
     const phonetic=entries.flatMap(e=>[e.phonetic,...(e.phonetics||[]).map(p=>p.text)]).find(x=>typeof x==='string'&&x.trim());
     if(!phonetic)throw Error('No phonetic guide');cache.set(word,phonetic);
    }finally{clearTimeout(timeout);}
   }
   if(guide.isConnected)guide.textContent=cache.get(word)+' · ˈ marks the stressed syllable';
  }catch{if(guide.isConnected)guide.textContent=hasSpeech?'Listen to the spoken pronunciation. Phonetic spelling is unavailable right now.':'Pronunciation unavailable. Check your connection and try again.';}
 });
})();
