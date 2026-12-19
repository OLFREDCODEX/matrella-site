// Caricare come modulo su bandi.html al posto del riquadro Blogtrottr, dopo la verifica del dominio.
const box=document.querySelector('.bandi-alert');
const en=document.documentElement.lang==='en';
const t=(i,e)=>en?e:i;
const endpoint=document.querySelector('meta[name="bandi-newsletter"]').content;
const match=(window.bandiAction||location.hash).match(/^#(confirm|stop)=([a-f0-9.-]+)$/);
delete window.bandiAction;
const action=match?.[1]||'subscribe';
const title=action==='stop'?t('Cancella iscrizione','Unsubscribe'):action==='confirm'?t('Conferma iscrizione','Confirm subscription'):t('Ricevi i nuovi bandi via email','Get new calls by email');
const form=document.createElement('form');
function group(name,id,label){
  const field=document.createElement('fieldset');
  const legend=document.createElement('legend');
  legend.textContent=label;
  field.append(legend);
  for(const opt of Array.from(document.getElementById(id).options).slice(1)){
    const row=document.createElement('label'),check=document.createElement('input');
    check.type='checkbox';check.name=name;check.checked=true;
    check.value=name==='tipi'?['Contratto di ricerca','Incarico di ricerca','Incarico post-doc','RTD-A','RTD-B','RTD-PNRR','RTT'][opt.index-1]:opt.value;
    row.append(check,' '+opt.textContent);row.style.display='inline-block';row.style.marginRight='1em';field.append(row);
  }
  form.append(field);
}
if(!match){
  form.innerHTML='<h2>'+title+'</h2><p>'+t('Una sola email se ci sono novità. Nessuna pubblicità.','One email only when there are new calls. No advertising.')+'</p><label>Email <input type="email" name="email" required autocomplete="email" maxlength="254"></label>';
  form.insertAdjacentHTML('beforeend','<input name="website" hidden autocomplete="off">');
  group('settori','bandi-sector',t('Settori di interesse','Fields'));
  group('tipi','bandi-type',t('Tipologie','Types'));
  form.insertAdjacentHTML('beforeend','<label>'+t('Frequenza','Frequency')+' <select name="frequenza"><option value="daily">'+t('Giornaliera','Daily')+'</option><option value="weekly">'+t('Settimanale, il lunedì','Weekly, on Mondays')+'</option></select></label><p><label><input required type="checkbox" name="consenso" value="yes"> '+t('Acconsento a ricevere gli avvisi selezionati. Posso cancellarmi da ogni email.','I agree to receive these alerts. I can unsubscribe from any email.')+'</label> <a href="'+t('/trasparenza.html','/en/transparency.html')+'">'+t('Informativa','Privacy')+'</a></p>');
}
const button=document.createElement('button'),status=document.createElement('p');
button.className='btn primary';button.textContent=match?title:t('Iscrivimi','Subscribe');
status.setAttribute('role','status');form.append(button,status);
form.onsubmit=async e=>{
  e.preventDefault();
  const data=new URLSearchParams(new FormData(form));
  if(!match&&(!data.has('settori')||!data.has('tipi'))){status.textContent=t('Scegli almeno un settore e una tipologia.','Choose at least one field and type.');return}
  button.disabled=true;
  data.set('action',action);data.set('lang',en?'en':'it');data.set('token',match?.[2]||'');
  try{
    const r=await fetch(endpoint,{method:'POST',body:data,credentials:'omit',referrerPolicy:'no-referrer'});
    if(!r.ok)throw Error();
    status.textContent=action==='stop'?t('Iscrizione cancellata.','Unsubscribed.'):action==='confirm'?t('Iscrizione confermata.','Subscription confirmed.'):t('Se non sei già iscritto, controlla la posta e conferma entro 24 ore.','If you are not already subscribed, check your inbox and confirm within 24 hours.');
    if(match)history.replaceState(null,'',location.pathname+location.search);
    form.replaceChildren(status);
  }catch{button.disabled=false;status.textContent=t('Operazione non riuscita. Controlla il link o riprova più tardi.','Unable to complete. Check your link or try again later.')}
};
if(match){
  box.replaceChildren(form);
  button.focus();
}else{
  const details=document.createElement('details'),summary=document.createElement('summary');
  summary.textContent=t('Iscriviti via email · Scegli settori e frequenza','Get email alerts · Choose fields and frequency');
  details.append(summary,form);
  box.replaceChildren(details);
}
