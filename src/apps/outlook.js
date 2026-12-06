import { h, btn, fileBar, download, pickFile, toast } from '../core/ui.js';
import { parseICS, buildICS } from '../core/calendar.js';

const uid = () => crypto.randomUUID?.() || String(Date.now()) + Math.random();
const dtLocal = (d = new Date()) => { const x = new Date(d.getTime() - d.getTimezoneOffset() * 60000); return x.toISOString().slice(0,16); };
const fresh = () => ({ schema: 1, events: [], contacts: [], tasks: [] });
export async function mount(view, params) {
  let name='My calendar'; let data=fresh(); let tab='calendar'; let selected=null;
  const fb=fileBar('outlook',{getName:()=>name,setName:n=>name=n,serialize:()=>structuredClone(data),deserialize:d=>{data=d?.schema===1?d:fresh(); render();},newDoc:()=>{data=fresh();render();}});
  const panel=h('div',{class:'outlook-shell'}); const nav=h('div',{class:'outlook-nav'});
  const content=h('section',{class:'outlook-content'});
  const tabs=[['calendar','Calendar'],['tasks','Tasks'],['contacts','Contacts'],['compose','Compose email']];
  const switchTab=t=>{tab=t;selected=null;render();};
  function renderNav(){nav.innerHTML='';for(const [id,label] of tabs)nav.append(h('button',{class:'outlook-tab'+(tab===id?' on':''),onclick:()=>switchTab(id)},label));}
  function renderCalendar(){
    content.append(h('div',{class:'outlook-head'},h('div',{},h('h2',{},'Calendar'),h('small',{class:'muted'},'Events are stored on this device. Export an .ics file to share or sync with another calendar.'))),
      btn('Import .ics',async()=>{const f=await pickFile('.ics,.ical','text');if(!f)return;try{const events=parseICS(f.data);data.events.push(...events);render();await fb.save(true);toast('Imported '+events.length+' event(s)');}catch(e){toast('Could not import calendar: '+e.message);}}),
      btn('Export .ics',()=>download((name||'calendar')+'.ics',buildICS(data.events,name),'text/calendar')));
    const form=h('div',{class:'outlook-form'});
    const title=h('input',{placeholder:'Event title',value:''}), start=h('input',{type:'datetime-local',value:dtLocal()}), end=h('input',{type:'datetime-local',value:dtLocal(new Date(Date.now()+3600000))}), loc=h('input',{placeholder:'Location'}), notes=h('textarea',{rows:2,placeholder:'Notes'});
    const save=async()=>{if(!title.value.trim())return toast('Enter an event title');if(!start.value||!end.value||new Date(end.value)<new Date(start.value))return toast('Check the event start and end times');const e={id:selected||uid(),title:title.value.trim(),start:new Date(start.value).toISOString(),end:new Date(end.value).toISOString(),location:loc.value.trim(),notes:notes.value.trim()};const i=data.events.findIndex(x=>x.id===e.id);if(i<0)data.events.push(e);else data.events[i]=e;selected=null;render();await fb.save(true);toast('Event saved locally');};
    form.append(h('b',{},selected?'Edit event':'New event'),title,h('div',{class:'row'},h('label',{},'Start',start),h('label',{},'End',end)),loc,notes,btn(selected?'Update event':'Add event',save));
    if(selected){const e=data.events.find(x=>x.id===selected);if(e){title.value=e.title;start.value=dtLocal(new Date(e.start));end.value=dtLocal(new Date(e.end||e.start));loc.value=e.location||'';notes.value=e.notes||'';}form.append(btn('Cancel edit',()=>{selected=null;render();}));}
    const events=h('div',{class:'outlook-events'});
    const sorted=[...data.events].sort((a,b)=>new Date(a.start)-new Date(b.start));
    if(!sorted.length)events.append(h('p',{class:'muted'},'No events yet. Add your first event above or import an .ics calendar.'));
    for(const e of sorted){const row=h('article',{class:'outlook-event'},h('div',{},h('b',{},e.title),h('small',{},new Date(e.start).toLocaleString()+' – '+new Date(e.end||e.start).toLocaleTimeString()),e.location?h('small',{},e.location):'',e.notes?h('p',{},e.notes):''),h('div',{class:'row'},btn('Edit',()=>{selected=e.id;render();}),btn('Delete',async()=>{if(!confirm('Delete this event?'))return;data.events=data.events.filter(x=>x.id!==e.id);render();await fb.save(true);},'Delete event','danger')));events.append(row);}
    content.append(form,events);
  }
  function renderTasks(){
    content.append(h('div',{class:'outlook-head'},h('div',{},h('h2',{},'Tasks'),h('small',{class:'muted'},'Personal task list stored locally'))));
    const input=h('input',{placeholder:'Add a task…'});const add=async()=>{if(!input.value.trim())return;data.tasks.push({id:uid(),title:input.value.trim(),done:false,created:Date.now()});input.value='';render();await fb.save(true);};
    content.append(h('div',{class:'row'},input,btn('Add task',add)));
    for(const task of data.tasks){const check=h('input',{type:'checkbox',checked:task.done,onchange:async e=>{task.done=e.target.checked;await fb.save(true);render();}});content.append(h('div',{class:'outlook-task'},check,h('span',{class:task.done?'done':''},task.title),btn('Delete',async()=>{data.tasks=data.tasks.filter(x=>x.id!==task.id);render();await fb.save(true);},'Delete task','danger')));}
  }
  function renderContacts(){
    content.append(h('div',{class:'outlook-head'},h('div',{},h('h2',{},'Contacts'),h('small',{class:'muted'},'Local address book; no contact data is uploaded'))));
    const nm=h('input',{placeholder:'Name'}),email=h('input',{type:'email',placeholder:'Email address'}),phone=h('input',{placeholder:'Phone (optional)'});
    content.append(h('div',{class:'outlook-form'},nm,email,phone,btn('Add contact',async()=>{if(!nm.value.trim()||!email.value.includes('@'))return toast('Enter a name and valid email');data.contacts.push({id:uid(),name:nm.value.trim(),email:email.value.trim(),phone:phone.value.trim()});render();await fb.save(true);toast('Contact saved');})));
    for(const c of data.contacts)content.append(h('div',{class:'outlook-event'},h('div',{},h('b',{},c.name),h('small',{},c.email),h('small',{},c.phone||'')),h('div',{class:'row'},btn('Compose',()=>{tab='compose';composeTo.value=c.email;render();}),btn('Delete',async()=>{data.contacts=data.contacts.filter(x=>x.id!==c.id);render();await fb.save(true);},'Delete contact','danger'))));
  }
  const composeTo=h('input',{type:'email',placeholder:'Recipient email'}),subject=h('input',{placeholder:'Subject'}),message=h('textarea',{rows:10,placeholder:'Write your email…'});
  function renderCompose(){
    content.append(h('div',{class:'outlook-head'},h('div',{},h('h2',{},'Compose email'),h('small',{class:'muted'},'Opens your installed email app. RRR Office does not store mail passwords or send mail itself.'))));
    content.append(h('div',{class:'outlook-form'},composeTo,subject,message,btn('Open in email app',()=>{if(!composeTo.value.includes('@'))return toast('Enter a recipient email');location.href='mailto:'+encodeURIComponent(composeTo.value)+'?subject='+encodeURIComponent(subject.value)+'&body='+encodeURIComponent(message.value);}),btn('Clear draft',()=>{composeTo.value='';subject.value='';message.value='';})));
  }
  function render(){renderNav();content.innerHTML='';if(tab==='calendar')renderCalendar();if(tab==='tasks')renderTasks();if(tab==='contacts')renderContacts();if(tab==='compose')renderCompose();}
  panel.append(nav,content);view.append(fb.bar,panel);render();if(params.get('id'))await fb.openId(params.get('id'));
  return()=>fb.bar._cleanup();
}
