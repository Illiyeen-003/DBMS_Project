import {api,field,fieldsHtml,formValues} from '/shared/Utilities/ui.js';
const form=document.getElementById('auth-form'), error=document.getElementById('auth-error');
const fields=[field('email','Email',{type:'email',maxlength:190}),field('password','Password',{type:'password',maxlength:128})];
form.innerHTML=fieldsHtml(fields)+'<button type="submit">Sign in</button>';
form.onsubmit=async e=>{
 e.preventDefault();const b=form.querySelector('button');b.disabled=true;error.textContent='';
 try{await api('/auth/login','POST',formValues(form,fields));location.replace('/app.html');}
 catch(err){error.textContent=err.message;}finally{b.disabled=false;}
};
api('/auth/me').then(()=>location.replace('/app.html')).catch(()=>{});
