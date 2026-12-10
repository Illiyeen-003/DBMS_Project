import {api,page,table,column,blood,pill,button,edit,mutate,field,groupField,availability} from '/shared/Utilities/ui.js';
export function deletionReason(donor){
 return [donor.user_id?'Linked user account':'',Number(donor.donation_count)>0?'Donation history':''].filter(Boolean).join(' / ');
}
export async function render(root,ctx){const rows=await api('/donors'),admin=ctx.user.role==='ADMIN';
 const form=[field('full_name','Full name',{maxlength:100,wide:true}),groupField(),field('district','District',{maxlength:50}),field('phone','Phone',{maxlength:20}),availability()];
 const target=page(root,'Donors','Manage donor details and availability.',{label:'+ Add donor',action:()=>edit('Add donor',form,{},v=>api('/donors','POST',v),ctx.refresh)});
 table(target,rows,[column('ID','id'),column('Name','full_name'),column('Group','blood_group',blood),column('District','district'),column('Phone','phone'),column('Available','available',v=>pill(v?'Yes':'No')),column('Eligible now','eligible',v=>pill(v?'Yes':'No')),column('Last donation','last_donation')],r=>[button('Edit',()=>edit('Edit donor',form.map(f=>f.name==='blood_group'&&Number(r.donation_count)>0?{...f,readonly:true}:f),r,v=>api('/donors/'+r.id,'PUT',v),ctx.refresh)),...(admin&&!r.user_id?[button('Create account',()=>edit('Create donor account',[field('email','Login email',{type:'email',maxlength:190}),field('password','Password',{type:'password',minlength:8,maxlength:128})],{},v=>api('/donors/'+r.id+'/account','POST',v),ctx.refresh))]:[]),...(admin?[{...button('Delete',()=>mutate('/donors/'+r.id,'DELETE',{},'Delete this donor? Linked records will prevent deletion.',ctx.refresh),'danger'),disabledReason:deletionReason(r)}]:[])]);
}
