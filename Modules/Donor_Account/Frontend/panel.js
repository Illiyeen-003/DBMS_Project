import {api,page,table,column,blood,pill,edit,field,availability,esc} from '/shared/Utilities/ui.js';
export async function render(root,ctx){
 const {donor,history,requests}=await api('/donor_account');
 const fields=[field('district','District',{maxlength:50}),field('phone','Phone',{maxlength:20}),availability()];
 const target=page(root,'My donor account','',{label:'Edit donor details',action:()=>edit('Edit donor details',fields,donor,v=>api('/donor_account','PUT',v),ctx.refresh)});
 target.innerHTML=`<section class="card"><h2>${esc(donor.full_name)} ${blood(donor.blood_group)}</h2><p>District: ${esc(donor.district)} · Phone: ${esc(donor.phone)}</p><p>Available: ${pill(donor.available?'Yes':'No')} · Eligible under demo rule: ${pill(donor.eligible?'Yes':'No')}</p></section><h2>Matching hospital requests</h2><p class="muted">Contact the hospital directly if you wish to donate. Clinical screening is required.</p><div id="matching"></div><h2>My donation history</h2><div id="history"></div>`;
 table(target.querySelector('#matching'),requests,[column('Hospital','hospital'),column('District','district'),column('Blood group','blood_group',blood),column('Units','units_needed'),column('Urgency','urgency',pill),column('Phone','phone')],()=>[],{search:false});
 table(target.querySelector('#history'),history,[column('Date','donation_date'),column('Hospital','hospital')],()=>[],{search:false});
}
