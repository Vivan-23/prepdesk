/* Shared date and weekly-quota scheduling for Home and Engineer OS. */
(() => {
  "use strict";
  const DAY=86400000;
  const defaultTargets={dsa:5,vocab:5,deep:5,design:2,blog:2,paper:1,lab:1,outage:1,review:1};
  const labels={dsa:"DSA practice",vocab:"Technical vocabulary",deep:"Infrastructure deep dive",design:"System design",blog:"Engineering blog",paper:"Research paper",lab:"Engineering lab",outage:"Outage analysis",review:"Weekly review"};
  const order=Object.keys(defaultTargets);
  const dateKey=(date=new Date(),zone="Asia/Kolkata")=>new Intl.DateTimeFormat("en-CA",{timeZone:zone,year:"numeric",month:"2-digit",day:"2-digit"}).format(date);
  const addDays=(key,n)=>new Date(Date.parse(`${key}T12:00:00Z`)+n*DAY).toISOString().slice(0,10);
  const diff=(a,b)=>Math.round((Date.parse(`${a}T12:00:00Z`)-Date.parse(`${b}T12:00:00Z`))/DAY);
  const weekday=key=>(new Date(`${key}T12:00:00Z`).getUTCDay()+6)%7;
  const weekStart=key=>addDays(key,-weekday(key));
  function spreadDays(count,allowed,weekIndex=0,salt=0){
    const days=[...allowed].sort((a,b)=>a-b),n=Math.min(days.length,Math.max(0,Math.round(Number(count)||0)));
    if(!n)return[];
    const rotation=((weekIndex+salt)%days.length+days.length)%days.length;
    return Array.from({length:n},(_,i)=>days[(Math.floor((i+.5)*days.length/n)+rotation)%days.length]).sort((a,b)=>a-b);
  }
  function engineerTasks(key,settings={}){
    const start=settings.start||"2026-12-03";
    if(diff(key,start)<0||diff(key,start)>=180)return[];
    const week=Math.floor(diff(weekStart(key),weekStart(start))/7),challengeWeek=Math.floor(diff(key,start)/7)+1;
    const targets={...defaultTargets,...(settings.weeklyTargets||{})};
    if(settings.onboarding==="gradual"){
      if(challengeWeek===1)for(const id of ["design","blog","paper","lab","outage","review"])targets[id]=0;
      if(challengeWeek===2)for(const id of ["design","paper","outage","review"])targets[id]=0;
      if(challengeWeek===3)for(const id of ["paper","review"])targets[id]=0;
    }
    return order.filter((id,index)=>spreadDays(targets[id], [0,1,2,3,4,5,6],week,index*2).includes(weekday(key)))
      .map(id=>({id,title:labels[id],minutes:Number(settings.durations?.[id])||25,required:true,module:"engineer"}));
  }
  window.JourneySchedule={dateKey,addDays,diff,weekday,weekStart,spreadDays,engineerTasks,defaultTargets,labels};
})();
