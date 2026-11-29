/* Paste into a private Google Apps Script project. No public web deployment needed.
 * Script Properties: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, PATH_USER_ID.
 * setupPathSheet() creates/reuses the workbook; installPathSync() installs its trigger.
 */
const PATH_TABS = {
 'Aptitude Log':['row_id','date','activity','status','minutes','questions','correct','notes','sync_status','synced_at'],
 'Gym Log':['row_id','date','activity','status','minutes','exercise','weight_kg','sets','reps','notes','sync_status','synced_at'],
 'Conversation Log':['row_id','date','activity','status','minutes','practice_type','score','notes','sync_status','synced_at'],
 'Habits Log':['row_id','date','activity','status','minutes','habit_id','notes','sync_status','synced_at'],
 'Weekly Scoreboard':['row_id','week_start','module','planned','completed','notes','sync_status','synced_at']
};
function setupPathSheet(){
 const props=PropertiesService.getScriptProperties();
 const id=props.getProperty('PATH_SHEET_ID');
 const book=id?SpreadsheetApp.openById(id):SpreadsheetApp.create('The Path - Accountability Log');
 book.setSpreadsheetTimeZone('Asia/Kolkata');
 props.setProperty('PATH_SHEET_ID',book.getId());
 Object.keys(PATH_TABS).forEach(name=>{
  const sheet=book.getSheetByName(name)||book.insertSheet(name), headers=PATH_TABS[name];
  if(sheet.getLastRow() && sheet.getRange(1,1,1,headers.length).getDisplayValues()[0].join('|')!==headers.join('|'))throw Error('Unexpected existing headers in '+name);
  sheet.getRange(1,1,1,headers.length).setValues([headers]).setBackground('#173034').setFontColor('#edf0e8').setFontWeight('bold');
  sheet.setFrozenRows(1);sheet.setColumnWidths(1,headers.length,145);
  sheet.getRange(2,1,sheet.getMaxRows()-1,headers.length-2).setNumberFormat('@');
  if(headers.includes('status'))sheet.getRange(2,headers.indexOf('status')+1,sheet.getMaxRows()-1).setDataValidation(SpreadsheetApp.newDataValidation().requireValueInList(['pending','in-progress','completed','partial','skipped','logged'],true).setAllowInvalid(false).build());
 });
 console.log('Workbook: '+book.getUrl());
 return book.getUrl();
}
function installPathSync(){
 const props=PropertiesService.getScriptProperties();
 ['PATH_SHEET_ID','SUPABASE_URL','SUPABASE_SERVICE_ROLE_KEY','PATH_USER_ID'].forEach(k=>{if(!props.getProperty(k))throw Error('Set Script Property '+k);});
 ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='syncPathLog').forEach(t=>ScriptApp.deleteTrigger(t));
 ScriptApp.newTrigger('syncPathLog').timeBased().everyMinutes(5).create();
}
function pathNumber(value,name){
 if(value===''||value==null)return 0;
 const n=Number(value);if(!Number.isFinite(n)||n<0)throw Error('Invalid '+name);return n;
}
function pathDate(value){
 const text=value instanceof Date?Utilities.formatDate(value,'Asia/Kolkata','yyyy-MM-dd'):String(value).trim();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(text)||new Date(text+'T00:00:00Z').toISOString().slice(0,10)!==text)throw Error('Use a real YYYY-MM-DD date');return text;
}
function pathPayload(name,row,owner){
 const id=String(row.row_id||'').trim();if(!id||id.length>200)throw Error('row_id required (max 200 characters)');
 if(name==='Weekly Scoreboard'){
  const start=pathDate(row.week_start);if(new Date(start+'T00:00:00Z').getUTCDay()!==1)throw Error('week_start must be Monday');
  if(!['aptitude','engineering','gym','habits','conversation','all'].includes(row.module))throw Error('Invalid module');
  const planned=pathNumber(row.planned,'planned'),completed=pathNumber(row.completed,'completed');if(!Number.isInteger(planned)||!Number.isInteger(completed))throw Error('Counts must be whole numbers');
  return {user_id:owner,row_id:id,week_start:start,module:row.module,planned,completed,notes:String(row.notes||''),updated_at:new Date().toISOString()};
 }
 const module={'Aptitude Log':'aptitude','Gym Log':'gym','Conversation Log':'conversation','Habits Log':'habits'}[name];
 if(!row.activity||String(row.activity).length>500)throw Error('activity required (max 500 characters)');
 if(!['pending','in-progress','completed','partial','skipped','logged'].includes(row.status))throw Error('Valid status required');
 const minutes=pathNumber(row.minutes,'minutes');if(minutes>1440)throw Error('minutes exceeds one day');
 const details={sheet_tab:name};
 for(const key of ['exercise','practice_type','notes','habit_id'])if(row[key])details[key]=String(row[key]);
 for(const key of ['questions','correct','weight_kg','sets','reps','score'])if(row[key]!==undefined&&row[key]!=='')details[key]=pathNumber(row[key],key);
 return {user_id:owner,source:'instincts',external_id:name+':'+id,date:pathDate(row.date),module,title:String(row.activity),status:row.status,minutes,details,updated_at:new Date().toISOString()};
}
function syncPathLog(){
 const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
 try{
  const props=PropertiesService.getScriptProperties(),url=props.getProperty('SUPABASE_URL'),key=props.getProperty('SUPABASE_SERVICE_ROLE_KEY'),owner=props.getProperty('PATH_USER_ID');
  if(!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(url||'')||!key||!/^[0-9a-f-]{36}$/i.test(owner||''))throw Error('Check private Script Properties');
  const book=SpreadsheetApp.openById(props.getProperty('PATH_SHEET_ID'));
  Object.keys(PATH_TABS).forEach(name=>{
   const sheet=book.getSheetByName(name);if(!sheet||sheet.getLastRow()<2)return;
   const headers=PATH_TABS[name];if(sheet.getRange(1,1,1,headers.length).getDisplayValues()[0].join('|')!==headers.join('|'))throw Error('Headers changed in '+name);
   const values=sheet.getRange(2,1,sheet.getLastRow()-1,headers.length).getValues(),counts={};
   values.forEach(v=>{if(v[0])counts[String(v[0]).trim()]=(counts[String(v[0]).trim()]||0)+1;});
   values.forEach((values,index)=>{
    if(values.slice(0,-2).every(v=>v===''))return;
    const row=Object.fromEntries(headers.map((h,i)=>[h,values[i]]));
    try{
     if(counts[String(row.row_id).trim()]>1)throw Error('Duplicate row_id in this tab');
     const payload=pathPayload(name,row,owner);
     // Fingerprint excludes updated_at: changed rows are re-imported, unchanged rows skipped.
     const canonical={...payload};delete canonical.updated_at;
     const hash=Utilities.base64EncodeWebSafe(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,JSON.stringify(canonical)));
     if(row.sync_status==='synced:'+hash)return;
     const table=name==='Weekly Scoreboard'?'path_weekly_scoreboard':'path_activities';
     const conflict=name==='Weekly Scoreboard'?'user_id,row_id':'user_id,source,external_id';
     const response=UrlFetchApp.fetch(url+'/rest/v1/'+table+'?on_conflict='+conflict,{method:'post',contentType:'application/json',headers:{apikey:key,Authorization:'Bearer '+key,Prefer:'resolution=merge-duplicates'},payload:JSON.stringify(payload),muteHttpExceptions:true});
     if(response.getResponseCode()<200||response.getResponseCode()>299)throw Error('Database rejected row (HTTP '+response.getResponseCode()+')');
     sheet.getRange(index+2,headers.length-1,1,2).setValues([['synced:'+hash,new Date().toISOString()]]);
    }catch(error){sheet.getRange(index+2,headers.length-1).setValue('error: '+error.message);}
   });
  });
 }finally{lock.releaseLock();}
}
