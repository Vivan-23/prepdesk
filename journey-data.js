/* Browser-local personal activity records. Module records stay in their original stores. */
(() => {
  "use strict";
  const KEY="journey-hub-v1";
  const S=window.JourneySchedule;
  const modules={aptitude:"Aptitude",gym:"Gym",conversation:"Conversation skills"};
  const standardEquipment=["Dumbbells","Bench","Cable machine","Smith machine","Lat pulldown","Seated row","Chest press","Leg press","Leg curl","Leg extension","Calf raise","Shoulder press","Barbell","Pull-up bar"];
  const seed=()=>({version:1,config:{aptitude:{frequency:4,minutes:30,allowed:[0,1,2,3,4,5,6]},gym:{frequency:4,minutes:60,allowed:[1,2,3,4,5,6]},conversation:{frequency:3,minutes:15,allowed:[0,1,2,3,4,5,6]}},checks:{},habits:[],gym:{equipment:standardEquipment.map(name=>({name})),equipmentConfigured:true,goal:"",avoid:"",logs:[],plans:[],bodyweight:[]},conversation:{logs:[]}});
  function load(){try{const saved=JSON.parse(localStorage.getItem(KEY)||"null");if(!saved)return seed();if(!valid(saved))throw Error("invalid data structure");if(!saved.gym.equipmentConfigured){if(!saved.gym.equipment.length&&!saved.gym.logs.length)saved.gym.equipment=standardEquipment.map(name=>({name}));saved.gym.equipmentConfigured=true;localStorage.setItem(KEY,JSON.stringify(saved));}return saved;}catch(error){throw Error(`Could not read your Home data: ${error.message}. Export or inspect it before clearing browser storage.`);}}
  function valid(x){return x?.version===1&&x.config&&x.checks&&typeof x.checks==="object"&&Array.isArray(x.habits)&&x.gym&&Array.isArray(x.gym.logs)&&Array.isArray(x.gym.equipment)&&x.conversation&&Array.isArray(x.conversation.logs);}
  let data=load();
  // Cloud rows stay separate from editable browser records and are never uploaded again.
  let gymCloud={userId:null,rows:[],error:""};
  function setCloudGym(userId,rows=[],error=""){
    const unique=new Map();
    for(const row of rows)if(row.user_id===userId&&row.source==="instincts"&&row.module==="gym"&&/^\d{4}-\d{2}-\d{2}$/.test(row.date)&&row.external_id)unique.set(row.external_id,row);
    gymCloud={userId,rows:userId?[...unique.values()]:[],error};
    window.dispatchEvent?.(new Event("path-gym-updated"));
  }
  const gymCloudState=()=>gymCloud;
  function gymSessions(){
    const days=new Map(),text=x=>String(x??"").trim(),number=x=>x!==null&&x!==undefined&&x!==""&&Number.isFinite(Number(x))&&Number(x)>=0?Number(x):null;
    const day=date=>{if(!days.has(date))days.set(date,{date,title:"Training session",duration:null,completed:false,sources:[],exercises:[],names:[]});return days.get(date);};
    function add(date,source,details,status,title=""){
      const s=day(date),name=text(details.session_name),duration=number(details.duration_minutes);
      if(!s.sources.includes(source))s.sources.push(source);
      if(name&&!s.names.includes(name))s.names.push(name);
      if(duration!==null)s.duration=Math.max(s.duration??0,duration);
      if(status==="completed")s.completed=true;
      const exercise=text(details.exercise)||(!name&&!/^(gym|training session|workout)$/i.test(text(title))?text(title):"");
      if(!exercise)return;
      const weight=number(details.weight_kg??details.weight),performance=text(details.performance)||(details.sets!=null&&details.reps!=null?`${text(details.sets)} × ${text(details.reps)}`:"");
      const signature=JSON.stringify([exercise.toLowerCase(),weight,performance.toLowerCase().replace(/\s/g,"").replace(/x/g,"×")]);
      // Merge the same exercise reported by both channels; retain distinct loads/rep schemes.
      const duplicate=s.exercises.find(x=>x.signature===signature&&!x.sources.includes(source));
      if(duplicate){duplicate.sources.push(source);return;}
      s.exercises.push({exercise,weight,performance,sources:[source],signature,status});
    }
    for(const x of data.gym.logs)add(x.date,"website",x,"completed");
    for(const x of gymCloud.rows){const d=x.details&&typeof x.details==="object"&&!Array.isArray(x.details)?x.details:{};add(x.date,"instincts",{...d,duration_minutes:d.duration_minutes??(Number(x.minutes)>0?x.minutes:null)},x.status,x.title);}
    return [...days.values()].map(s=>({...s,title:s.names.join(" · ")||s.title})).sort((a,b)=>b.date.localeCompare(a.date));
  }
  const save=()=>localStorage.setItem(KEY,JSON.stringify(data));
  const taskKey=(date,id)=>`${date}|${id}`;
  function engineerData(){try{return JSON.parse(localStorage.getItem("engineer-os-v1")||"null");}catch{return null;}}
  function engineerSettings(){return engineerData()?.settings||{start:"2026-12-03",durations:{dsa:25,vocab:10,deep:45,design:45,blog:30,paper:45,lab:150,outage:45,review:15}};}
  function tasks(date){
    const week=Math.floor(S.diff(S.weekStart(date),S.weekStart("2026-11-30"))/7),day=S.weekday(date);
    const scheduled=Object.entries(data.config).filter(([,c])=>S.spreadDays(c.frequency,c.allowed,week,2).includes(day)).map(([id,c])=>({id,module:id,title:modules[id],minutes:c.minutes,link:`${id}.html`,required:true}));
    const habits=data.habits.filter(h=>h.active!==false&&(h.days||[0,1,2,3,4,5,6]).includes(day)).map(h=>({id:`habit:${h.id}`,module:"habit",title:h.name,minutes:Number(h.minutes)||5,link:"habits.html",required:true}));
    const engineer=S.engineerTasks(date,engineerSettings()).map(x=>({...x,link:"engineer.html"}));
    return [...scheduled,...habits,...engineer];
  }
  function record(date,id){if(id==="gym"){const session=gymSessions().find(x=>x.date===date&&x.completed);if(session)return {...(data.checks[taskKey(date,id)]||{}),status:"completed",minutes:session.duration??data.checks[taskKey(date,id)]?.minutes??0};}if(S.defaultTargets[id]!==undefined){const r=engineerData()?.days?.[date]?.tasks?.[id]||data.checks[taskKey(date,`engineer:${id}`)];return r||{status:"pending",minutes:0};}return data.checks[taskKey(date,id)]||{status:"pending",minutes:0};}
  function setRecord(date,id,patch){if(S.defaultTargets[id]!==undefined){const e=engineerData();if(e){e.days[date]??={tasks:{},mode:"normal",notes:"",order:[],rescheduled:[]};e.days[date].tasks[id]={...(e.days[date].tasks[id]||{status:"pending",minutes:0}),...patch};localStorage.setItem("engineer-os-v1",JSON.stringify(e));return;}id=`engineer:${id}`;}const key=taskKey(date,id);data.checks[key]={...(data.checks[key]||{status:"pending",minutes:0}),...patch};save();}
  function addHabit(h){const id=crypto.randomUUID?.()||`habit-${Date.now()}`;data.habits.push({id,active:true,...h});save();return id;}
  function updateHabit(id,patch){const h=data.habits.find(x=>x.id===id);if(h){Object.assign(h,patch);save();}}
  function putGymLog(entry){const id=entry.id||crypto.randomUUID?.()||`gym-${Date.now()}`;const i=data.gym.logs.findIndex(x=>x.id===id);const value={...entry,id};if(i<0)data.gym.logs.unshift(value);else data.gym.logs[i]=value;setRecord(entry.date,"gym",{status:"completed"});save();return value;}
  function putConversation(entry){const id=entry.id||crypto.randomUUID?.()||`talk-${Date.now()}`;const i=data.conversation.logs.findIndex(x=>x.id===id);const value={...entry,id};if(i<0)data.conversation.logs.unshift(value);else data.conversation.logs[i]=value;setRecord(entry.date,"conversation",{status:"completed"});save();return value;}
  function savePlan(plan){data.gym.plans.unshift({...plan,id:crypto.randomUUID?.()||`plan-${Date.now()}`,createdAt:new Date().toISOString()});save();}
  async function prepdeskRecords(){
    if(typeof indexedDB==="undefined")return{attempts:[],sessions:[],plans:[],interviewRecords:[],readingRecords:[]};
    return new Promise(resolve=>{
      const empty={attempts:[],sessions:[],plans:[],interviewRecords:[],readingRecords:[]};
      const req=indexedDB.open("prepdesk-local");req.onupgradeneeded=()=>req.transaction.abort();req.onerror=()=>resolve(empty);
      req.onsuccess=async()=>{const db=req.result;try{const getAll=name=>new Promise(done=>{if(!db.objectStoreNames.contains(name))return done([]);const r=db.transaction(name,"readonly").objectStore(name).getAll();r.onsuccess=()=>done(r.result||[]);r.onerror=()=>done([]);});const [attempts,sessions,plans,settings]=await Promise.all([getAll("attempts"),getAll("sessions"),getAll("plans"),getAll("settings")]);const map=Object.fromEntries(settings.map(x=>[x.key,x.value]));resolve({attempts,sessions,plans,interviewRecords:map.interviewRecords||[],readingRecords:map.readingRecords||[]});}catch{resolve(empty);}finally{db.close();}};
    });
  }
  async function groqSettings(){if(typeof indexedDB==="undefined")return{};return new Promise(resolve=>{const req=indexedDB.open("prepdesk-local");req.onupgradeneeded=()=>req.transaction.abort();req.onerror=()=>resolve({});req.onsuccess=()=>{const db=req.result;if(!db.objectStoreNames.contains("settings")){db.close();resolve({});return;}const r=db.transaction("settings","readonly").objectStore("settings").getAll();r.onsuccess=()=>{db.close();const settings=Object.fromEntries((r.result||[]).map(x=>[x.key,x.value]));resolve({key:settings.groqApiKey,model:settings.groqModel||"llama-3.3-70b-versatile"});};r.onerror=()=>{db.close();resolve({});};};});}
  window.JourneyData={data,save,valid,setCloudGym,gymCloudState,gymSessions,tasks,record,setRecord,addHabit,updateHabit,putGymLog,putConversation,savePlan,engineerData,engineerSettings,prepdeskRecords,groqSettings,taskKey};
})();
