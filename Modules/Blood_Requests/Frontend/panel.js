import {api,page,table,column,blood,pill,button,edit,mutate,field,groupField} from '/shared/Utilities/ui.js';
export async function render(root,ctx){
 const rows=await api('/requests'),hospital=ctx.user.role==='STAFF';
 const form=[field('patient_name','Demo patient reference',{maxlength:100,wide:true}),groupField(),field('units_needed','Units needed',{type:'number',min:1,max:20,value:1}),field('urgency','Urgency',{options:['NORMAL','EMERGENCY']})];
 const target=page(root,'Blood requests',hospital?'View network requests and supply matching blood from your own stock.':'View hospital requests and supply history.',hospital?{label:'+ New request',action:()=>edit('New request',form,{},v=>api('/requests','POST',v),ctx.refresh)}:undefined);
 const cols=[column('ID','id'),column('Hospital','hospital'),column('Demo ref.','patient_name'),column('Phone','hospital_phone'),column('Group','blood_group',blood),column('Units','units_needed'),column('Urgency','urgency',pill),column('Status','status',pill),column('Supplied by','supplied_by')];
 if(hospital)cols.push(column('Your stock','available_units',(v,r)=>r.status==='PENDING'?String(v):'—'));
 table(target,rows,cols,r=>{const actions=[],own=Number(r.hospital_id)===Number(ctx.user.hospital_id);if(!hospital)return actions;
 if(r.status==='PENDING'){
  if(own)actions.push(button('Edit',()=>edit('Edit request',form,r,v=>api('/requests/'+r.id,'PUT',v),ctx.refresh)));
  const accept=button(own?'Use own stock':'Accept & supply',()=>mutate('/requests/'+r.id+'/fulfill','POST',{},'Allocate the full requested quantity from your stock? This is a demo allocation.',ctx.refresh));
  if(Number(r.available_units)<Number(r.units_needed))accept.disabledReason='Insufficient matching stock';actions.push(accept);
  if(own)actions.push(button('Cancel',()=>mutate('/requests/'+r.id+'/cancel','POST',{},'Cancel this request?',ctx.refresh),'danger'));
 }
 if(own&&r.status!=='FULFILLED')actions.push(button('Delete',()=>mutate('/requests/'+r.id,'DELETE',{},'Delete this unfulfilled request?',ctx.refresh),'danger'));return actions;});
}
