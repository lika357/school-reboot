'use strict';
const publicKey='MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEArcb/2iBn2HrZTUTIYHKhzzbVFj79s9AbUUETi8xQ6kA29ogTPkvBuURF2IcJ6DChszNmVTeNeZa4QgYyzmVUyorSMDxL6x149y79InVNwkG/dXw6/WEiYqk0Qpg0xLlOUns9UBDUBcHlZqgKyu+C6sp9Nmm9+9z4QotZZBPDazM5gTPZVgzmSBM2qeZrAj3u+n45caKFcQc/G+CEqlZIGgJKz1tJg6yZ7Rmt3Z83d8Zhf13QITqCEEyjETVeN4QL5j0RL957xq2Cd1yudSNSoiknf0gHz9wQUEH5UDoPynLXWwrVZBp+uyDTtDTN9d32bksRXnyEHuXhh++ru2FJfkcO7W2nGUsF7xJZqh/ayjG75FR66SrRq/sYRlV8Ug3QYY5msSjdN+xIPdtsiJCYvypY8WGkLFefADrvpPHAecHVfGn8VYsrji5MjeOPl+lsTgTffZIY4ictwDwXWA3l0jSaNFfAOcNmUIXPpwCJtZFYu8gfiIl6mKgYGgGRyCkhAgMBAAE=';
const form=document.querySelector('#key-form'),input=document.querySelector('#key'),code=document.querySelector('#code'),status=document.querySelector('#status'),result=document.querySelector('#result');
form.addEventListener('submit',async e=>{
 e.preventDefault();const button=form.querySelector('button');button.disabled=true;result.hidden=true;code.value='';status.textContent='Шифруем ключ в браузере…';
 try{
  const value=input.value.trim();if(!value)throw Error('Введите Authorization Key.');
  const raw=new TextEncoder().encode(value);
  if(raw.length>318)throw Error('Ключ слишком длинный. Проверьте, что это Authorization Key.');
  const key=await crypto.subtle.importKey('spki',Uint8Array.from(atob(publicKey),c=>c.charCodeAt(0)),{name:'RSA-OAEP',hash:'SHA-256'},false,['encrypt']);
  const encrypted=new Uint8Array(await crypto.subtle.encrypt({name:'RSA-OAEP'},key,raw));
  raw.fill(0);input.value='';code.value='GC35:'+btoa(String.fromCharCode(...encrypted));result.hidden=false;status.textContent='Код подготовлен. Ключ не отправлен на сервер.';
 }catch(error){status.textContent=error.message==='Введите Authorization Key.'||error.message.includes('Ключ слишком')?error.message:'Не удалось зашифровать ключ. Откройте страницу в современном браузере по HTTPS.';}
 finally{button.disabled=false;}
});
document.querySelector('#copy').addEventListener('click',async()=>{try{await navigator.clipboard.writeText(code.value);status.textContent='Зашифрованный код скопирован.';}catch{code.focus();code.select();status.textContent='Выделите и скопируйте код.';}});
