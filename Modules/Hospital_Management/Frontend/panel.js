import {api,page,table,column} from '/shared/Utilities/ui.js';
export async function render(root){const rows=await api('/hospitals');table(page(root,'Hospitals',''),rows,[column('Hospital','name'),column('District','district'),column('Phone','phone')]);}
