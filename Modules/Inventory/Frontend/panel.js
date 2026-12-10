import {api,page,table,column,blood,pill,metrics,button,edit,mutate,field,groupField,today} from '/shared/Utilities/ui.js';
export async function render(root,ctx){
 const rows=await api('/inventory'),canEdit=ctx.user.role==='STAFF';
 const fields=[groupField(),field('expiry_date','Expiry date',{type:'date',min:today()})];
 const add=[...fields,field('quantity','Number of units',{type:'number',min:1,max:100,value:1})];
 const target=page(root,canEdit?'Blood stock':'Hospital stock',canEdit?'Manage your hospital stock. Donor records are separate.':'Read-only stock from all hospitals.',canEdit?{label:'+ Add stock',action:()=>edit('Add blood stock',add,{},v=>api('/inventory','POST',v),ctx.refresh)}:undefined);
 target.innerHTML=metrics([['Available','AVAILABLE'],['Issued','ISSUED'],['Expired','EXPIRED']].map(([label,status])=>[label,rows.filter(r=>r.display_status===status).length]))+'<div id="inventory-table"></div>';
 if(!canEdit){
  const totals=new Map();for(const r of rows){const key=`${r.hospital_id}|${r.blood_group}`;if(!totals.has(key))totals.set(key,{hospital:r.hospital,blood_group:r.blood_group,AVAILABLE:0,ISSUED:0,EXPIRED:0});totals.get(key)[r.display_status]++;}
  table(target.querySelector('#inventory-table'),[...totals.values()].sort((a,b)=>a.hospital.localeCompare(b.hospital)||a.blood_group.localeCompare(b.blood_group)),[column('Hospital','hospital'),column('Group','blood_group',blood),column('Available','AVAILABLE'),column('Issued','ISSUED'),column('Expired','EXPIRED')]);return;
 }
 table(target.querySelector('#inventory-table'),rows,[column('Unit ID','id'),column('Group','blood_group',blood),column('Hospital','hospital'),column('Expiry date','expiry_date'),column('Status','display_status',pill),column('Request ID','request_id')],r=>canEdit&&r.status==='AVAILABLE'?[...(r.display_status==='AVAILABLE'?[button('Edit',()=>edit('Edit blood unit',fields,r,v=>api('/inventory/'+r.id,'PUT',v),ctx.refresh))]:[]),button('Remove',()=>mutate('/inventory/'+r.id,'DELETE',{},'Remove this unissued unit?',ctx.refresh),'danger')]:[]);
}
