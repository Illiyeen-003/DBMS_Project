export const groups=['O-','O+','A-','A+','B-','B+','AB-','AB+'];
export const esc=v=>String(v??'—').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const blood=v=>`<span class="blood">${esc(v)}</span>`;
export function pill(v){const c=['AVAILABLE','FULFILLED','Yes','Active'].includes(v)?'green':['EXPIRED','CANCELLED','EMERGENCY','No','Disabled'].includes(v)?'red':['PENDING'].includes(v)?'gold':'';return `<span class="pill ${c}">${esc(v)}</span>`;}
export function today(){const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Dhaka',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return `${p.year}-${p.month}-${p.day}`;}
export async function api(path,method='GET',data){
 const response=await fetch('/api'+path,{method,headers:{'Content-Type':'application/json'},...(method==='GET'?{}:{body:JSON.stringify(data??{})})});
 const result=await response.json().catch(()=>({error:'Unexpected server response'}));
 if(!response.ok){if(response.status===401&&location.pathname==='/app.html') location.replace('/');throw new Error(result.error||'Request failed');}return result;
}
let timer;
export function toast(message,error=false){const t=document.getElementById('toast');if(!t)return;clearTimeout(timer);t.textContent=message;t.className=error?'error':'';t.hidden=false;timer=setTimeout(()=>t.hidden=true,4500);}
export const field=(name,label,opts={})=>({name,label,...opts});
export const groupField=(name='blood_group',label='Blood group')=>field(name,label,{options:groups,placeholder:'Select a blood group'});
export const availability=()=>field('available','Availability',{options:[['true','Available'],['false','Unavailable']],type:'boolean',value:true});
export function fieldsHtml(fields,record={}){return fields.map(f=>{
 const raw=record[f.name]??f.value??'', value=f.type==='boolean'?String(raw===true||raw===1||raw==='true'):String(raw);
 const hasOption=f.options?.some(opt=>String(Array.isArray(opt)?opt[0]:opt)===value);
 const attrs=`name="${esc(f.name)}" ${f.required===false?'':'required'} ${f.readonly?'disabled':''}`;
 let control;
 if(f.options){control=`<select ${attrs}>${f.placeholder||!f.options.length?`<option value="" ${!hasOption?'selected':''} disabled>${esc(f.options.length?f.placeholder:'No records available')}</option>`:''}${f.options.map(opt=>{const [v,label]=Array.isArray(opt)?opt:[opt,opt];return `<option value="${esc(v)}" ${String(v)===value?'selected':''}>${esc(label)}</option>`;}).join('')}</select>`;}
 else control=`<input ${attrs} type="${esc(f.type||'text')}" value="${esc(value)}" ${f.maxlength?`maxlength="${f.maxlength}"`:''} ${f.min?`min="${esc(f.min)}"`:''} ${f.max?`max="${esc(f.max)}"`:''} ${f.minlength?`minlength="${f.minlength}"`:''} ${f.type==='password'?'autocomplete="new-password"':''}>`;
 return `<label class="field ${f.wide?'wide':''}">${esc(f.label)}${control}</label>`;
 }).join('');}
export function formValues(form,fields,record={}){const values=Object.fromEntries(new FormData(form));for(const f of fields){if(f.readonly)values[f.name]=record[f.name]??f.value; if(f.type==='boolean')values[f.name]=values[f.name]===true||values[f.name]===1||values[f.name]==='true';}return values;}
export function button(label,action,style='secondary'){return {label,action,style};}
export function column(label,key,format=esc){return {label,render:r=>format(r[key],r)};}
export function normalizeSearch(value) { return String(value??'').normalize('NFKC').toLowerCase().replace(/[−–]/g,'-').trim(); }
export function matchesSearch(text,query) { return normalizeSearch(query).split(/\s+/).filter(Boolean).every(word=>normalizeSearch(text).includes(word)); }
export function searchText(values) {
 const decoder=document.createElement('div');
 decoder.innerHTML=values.join(' ');
 return decoder.textContent;
}
export function table(target,rows,columns,actions=()=>[],options={}){
 const actionLists=rows.map(actions), showActions=actionLists.some(a=>a.length);
 target.innerHTML=`<section class="card table-card"><div class="table-tools"><strong id="row-count">${rows.length} records</strong>${options.search===false?'':'<input type="search" placeholder="Search records…" aria-label="Search records">'}</div><div class="table-scroll"><table><thead><tr>${columns.map(c=>`<th>${esc(c.label)}</th>`).join('')}${showActions?'<th>Actions</th>':''}</tr></thead><tbody></tbody></table></div></section>`;
 const body=target.querySelector('tbody'), search=target.querySelector('input');
 function render(){const q=search?.value||'';let count=0;body.innerHTML=rows.map((r,i)=>{const values=columns.map(c=>c.render(r));const text=searchText(values);if(!matchesSearch(text,q))return '';count++;return `<tr>${values.map(v=>`<td>${v}</td>`).join('')}${showActions?`<td><div class="actions">${actionLists[i].map((a,j)=>`<button class="${esc(a.style)}" data-row="${i}" data-action="${j}"${a.disabledReason?` disabled aria-describedby="action-reason-${i}-${j}"`:""}>${esc(a.label)}</button>`).join('')}</div>${actionLists[i].map((a,j)=>a.disabledReason?`<div class="action-reason" id="action-reason-${i}-${j}">${esc(a.disabledReason)}</div>`:'').join('')}</td>`:''}</tr>`;}).join('')||`<tr><td class="empty" colspan="${columns.length+(showActions?1:0)}">${esc(options.empty||'No records found')}</td></tr>`;target.querySelector('#row-count').textContent=`${count} records`;}
 search?.addEventListener('input',render);body.addEventListener('click',async e=>{const b=e.target.closest('button[data-row]');if(!b||b.disabled)return; b.disabled=true;try{await actionLists[Number(b.dataset.row)][Number(b.dataset.action)].action();}catch(err){toast(err.message,true);}finally{b.disabled=false;}});render();
}
export function page(root,title,description,action){root.innerHTML=`<div class="page-head"><div><h1>${esc(title)}</h1>${description?`<p>${esc(description)}</p>`:''}</div><div class="toolbar"><button class="secondary" id="refresh">Refresh</button>${action?`<button id="add">${esc(action.label)}</button>`:''}</div></div><div id="page-body"></div>`;if(action)root.querySelector('#add').onclick=action.action;return root.querySelector('#page-body');}
export function edit(title,fields,record,save,refresh){const d=document.getElementById('dialog'),form=document.getElementById('dialog-form'),submit=document.getElementById('dialog-save');document.getElementById('dialog-title').textContent=title;document.getElementById('dialog-fields').innerHTML=fieldsHtml(fields,record);const error=document.getElementById('dialog-error');error.textContent='';submit.disabled=false;form.onsubmit=async e=>{e.preventDefault();if(submit.disabled)return;submit.disabled=true;document.getElementById('close-dialog').disabled=true;document.getElementById('cancel-dialog').disabled=true;error.textContent='';try{const result=await save(formValues(form,fields,record));d.close();toast(result.message||'Saved');await refresh();}catch(err){error.textContent=err.message;if(!d.open)toast(err.message,true);}finally{submit.disabled=false;document.getElementById('close-dialog').disabled=false;document.getElementById('cancel-dialog').disabled=false;}};d.showModal();}
export async function mutate(path,method,data,question,refresh){if(question&&!confirm(question))return;const result=await api(path,method,data);toast(result.message);await refresh();}
export async function hospitalField(user){const rows=await api('/hospitals');return field('hospital_id','Hospital',{options:rows.map(h=>[h.id,`${h.name} · ${h.district}`]),readonly:user.role==='STAFF',value:user.hospital_id??'',placeholder:'Select a hospital'});}
export function metrics(items){return `<div class="metrics">${items.map(([label,value])=>`<div class="metric"><span>${esc(label)}</span><strong>${esc(value)}</strong></div>`).join('')}</div>`;}
