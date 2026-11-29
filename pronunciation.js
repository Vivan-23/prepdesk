(() => {
 'use strict';
 const cache=new Map();let active,recording;
 document.addEventListener('click',async event=>{
  const button=event.target.closest('[data-pronounce]');if(!button)return;
  const word=button.dataset.pronounce;
  if(!window.VocabularyBank?.some(entry=>entry.word===word))return;
  const guide=button.parentElement.querySelector('.pronunciation-guide');
  if(!guide)return;
  let speechFailed=false,played=false;
  const playRecording=()=>{const audio=cache.get(word)?.audio;if(!audio||played||!guide.isConnected)return;played=true;if(recording)recording.pause();recording=new Audio(audio);recording.play().catch(()=>{if(guide.isConnected)guide.textContent=cache.get(word).phonetic+' · Tap Listen again to play audio.';});};
  const hasSpeech='speechSynthesis' in window && 'SpeechSynthesisUtterance' in window;
  if(hasSpeech){
   speechSynthesis.cancel();active=new SpeechSynthesisUtterance(word);active.lang='en-US';active.rate=.8;
   const voice=speechSynthesis.getVoices().find(v=>v.lang==='en-US')||speechSynthesis.getVoices().find(v=>v.lang.startsWith('en'));
   if(voice)active.voice=voice;
   active.onerror=()=>{speechFailed=true;playRecording();};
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
     const audio=entries.flatMap(e=>(e.phonetics||[]).map(p=>p.audio)).find(x=>typeof x==='string'&&x.startsWith('https://'));
     if(!phonetic)throw Error('No phonetic guide');cache.set(word,{phonetic,audio});
    }finally{clearTimeout(timeout);}
   }
   if(guide.isConnected)guide.textContent=cache.get(word).phonetic+' · ˈ marks the stressed syllable';
   if(speechFailed||!hasSpeech)playRecording();
  }catch{if(guide.isConnected)guide.textContent=hasSpeech?'Listen to the spoken pronunciation. Phonetic spelling is unavailable right now.':'Pronunciation unavailable. Check your connection and try again.';}
 });
})();
