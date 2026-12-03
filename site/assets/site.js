/* THE NIA CLUB — site behaviour. No dependencies. */
(function(){
'use strict';
var d=document, html=d.documentElement, LANG=html.lang||'en';
html.classList.remove('no-js');
var CFG=window.NIA||{};

/* ---------- analytics hook (funnel) ----------
   Pushes to dataLayer (GTM/GA4) and Plausible if either is installed. Nothing is sent otherwise. */
function track(name,props){
  props=props||{}; props.lang=LANG; props.page=location.pathname;
  try{(window.dataLayer=window.dataLayer||[]).push(Object.assign({event:name},props))}catch(e){}
  try{if(window.plausible)window.plausible(name,{props:props})}catch(e){}
}
window.niaTrack=track;
d.addEventListener('click',function(e){
  var a=e.target.closest('[data-track]'); if(a) track(a.getAttribute('data-track'),{label:(a.textContent||'').trim().slice(0,60)});
});

/* ---------- header ---------- */
var head=d.querySelector('.site-head');
if(head){
  var onScroll=function(){head.classList.toggle('solid',window.scrollY>40)};
  onScroll(); window.addEventListener('scroll',onScroll,{passive:true});
}

/* ---------- full-screen menu ---------- */
var menu=d.getElementById('menu'), opener=d.querySelector('.menu-btn'), lastFocus=null;
function openMenu(){ if(!menu)return; lastFocus=d.activeElement; menu.classList.add('open'); menu.removeAttribute('inert'); menu.setAttribute('aria-hidden','false'); opener&&opener.setAttribute('aria-expanded','true'); d.body.classList.add('locked'); setTimeout(function(){var f=menu.querySelector('.menu-close');f&&f.focus()},50); track('menu_open'); }
function closeMenu(){ if(!menu)return; menu.classList.remove('open'); menu.setAttribute('inert',''); menu.setAttribute('aria-hidden','true'); opener&&opener.setAttribute('aria-expanded','false'); d.body.classList.remove('locked'); lastFocus&&lastFocus.focus&&lastFocus.focus(); }
opener&&opener.addEventListener('click',openMenu);
d.querySelectorAll('.tb-menu').forEach(function(b){b.addEventListener('click',openMenu)});
/* tab bar: Train goes to the member area once she has signed in; NIA AI opens the assistant */
try{if(localStorage.getItem('nia_club_t'))d.querySelectorAll('.tb-train[data-members]').forEach(function(a){a.href=a.getAttribute('data-members')})}catch(e){}
d.querySelectorAll('.tb-nia').forEach(function(b){b.addEventListener('click',function(){var f=d.querySelector('.an-fab');if(f)f.click();else location.href=b.getAttribute('data-fallback')})});
d.querySelectorAll('.menu-close').forEach(function(b){b.addEventListener('click',closeMenu)});
d.addEventListener('keydown',function(e){
  if(!menu||!menu.classList.contains('open'))return;
  if(e.key==='Escape'){closeMenu();return}
  if(e.key==='Tab'){
    var f=menu.querySelectorAll('a[href],button:not([disabled])'); if(!f.length)return;
    var first=f[0], last=f[f.length-1];
    if(e.shiftKey&&d.activeElement===first){e.preventDefault();last.focus()}
    else if(!e.shiftKey&&d.activeElement===last){e.preventDefault();first.focus()}
  }
});

/* ---------- reveal on scroll ---------- */
var rvs=d.querySelectorAll('.rv,.rv-img');
if('IntersectionObserver' in window){
  var io=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add('in');io.unobserve(en.target)}})},{rootMargin:'0px 0px -8% 0px',threshold:.08});
  rvs.forEach(function(el){io.observe(el)});
}else rvs.forEach(function(el){el.classList.add('in')});

/* ---------- indicative currency ---------- */
var RATES=CFG.rates||{EUR:1}, SYM={EUR:'€',CZK:'Kč',USD:'$',GBP:'£'};
function fmt(eur,cur){
  var v=eur*(RATES[cur]||1), loc=LANG==='sk'?'sk-SK':'en-GB';
  if(cur==='CZK') v=Math.round(v/10)*10; else if(cur!=='EUR') v=Math.round(v);
  var dec=(cur==='EUR'&&v%1)?2:0; var n=new Intl.NumberFormat(loc,{minimumFractionDigits:dec,maximumFractionDigits:dec}).format(v);
  if(cur==='USD'||cur==='GBP') return SYM[cur]+n;
  return n+' '+SYM[cur];
}
function setCur(cur){
  d.querySelectorAll('[data-eur]').forEach(function(el){
    var e=parseFloat(el.getAttribute('data-eur')), pre=el.getAttribute('data-pre')||'';
    el.textContent=((cur==='EUR'||el.closest('.per'))?'':'≈ ')+pre+fmt(e,cur);
  });
  d.querySelectorAll('.cur-note').forEach(function(n){n.hidden=cur==='EUR'});
  d.querySelectorAll('select.cur-sel').forEach(function(s){s.value=cur});
  try{localStorage.setItem('nia-cur',cur)}catch(e){}
}
var curSel=d.querySelectorAll('select.cur-sel');
if(curSel.length){
  var saved='EUR'; try{saved=localStorage.getItem('nia-cur')||'EUR'}catch(e){}
  if(!RATES[saved]) saved='EUR';
  curSel.forEach(function(s){s.addEventListener('change',function(){setCur(s.value);track('currency_change',{currency:s.value})})});
  setCur(saved);
}

/* ---------- forms (Netlify Forms in production; inert in preview) ---------- */
var LIVE=/(^|\.)theniaclub\.(com|sk)$|\.netlify\.app$/.test(location.hostname);
/* Netlify strips data-netlify on deploy, so match by the hidden form-name field */
Array.prototype.filter.call(d.querySelectorAll('form'),function(f){return f.hasAttribute('data-netlify')||f.querySelector('input[name="form-name"]')}).forEach(function(f){
  f.addEventListener('submit',function(e){
    e.preventDefault();
    var note=f.querySelector('.form-note'), btn=f.querySelector('[type=submit]');
    if(!f.checkValidity()){f.reportValidity();return}
    var data=new FormData(f), body=new URLSearchParams();
    data.forEach(function(v,k){
      var s=f.querySelector('select[name="'+k+'"]');
      if(s&&s.selectedIndex>=0) v=s.options[s.selectedIndex].text; /* send readable choice, not the code */
      var rb=f.querySelector('input[type=radio][name="'+k+'"]:checked'); if(rb) v=rb.parentNode.textContent.trim();
      body.append(k,v)});
    /* readable e-mail subject: who and what, so every submission lands as its own e-mail */
    var subj=f.getAttribute('data-subject');
    if(subj){
      var who=(body.get('name')||'').trim()||(body.get('email')||'').trim()||'?', xk=f.getAttribute('data-subject-x'), x=xk?(body.get(xk)||'').trim():'';
      subj=subj.replace('{name}',who).replace(' · {x}',x?' · '+x:'').replace(/\s+/g,' ').slice(0,180);
      body.set('subject',subj);
    }
    var name=f.getAttribute('name'), ps=f.querySelector('[data-pay-select]'), payKey=ps?ps.value:'';
    var codeNote=f.querySelector('input[name=poznamka]'), hasCode=!!(codeNote&&/[A-Za-z]{4,}\s*-?\d{2}/.test(codeNote.value));
    if(hasCode){ payKey=''; f.setAttribute('data-ok-msg', /^en/.test(d.documentElement.lang)?'Thank you. Your application and code are with Nikol. She will email you the discounted price, so don’t pay anything yet.':'Ďakujem. Prihláška aj kód sú u mňa. Cenu so zľavou ti pošlem e-mailom, dovtedy nič neplať.'); }
    if(f.getAttribute('data-shop')){ shopSubmit(f,body,note,btn,name); return; }
    if(!LIVE){
      note.textContent=f.getAttribute('data-preview-msg'); note.className='form-note show'; track('form_preview_submit',{form:name}); showPay(f,payKey); return;
    }
    btn&&(btn.disabled=true);
    fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body.toString()})
      .then(function(r){ if(!r.ok) throw new Error(r.status);
        note.textContent=f.getAttribute('data-ok-msg'); note.className='form-note show ok'; f.reset(); track('form_submit',{form:name}); showPay(f,payKey); })
      .catch(function(){ note.textContent=f.getAttribute('data-err-msg'); note.className='form-note show'; btn&&(btn.disabled=false); track('form_error',{form:name}); });
  });
  var started=false;
  f.addEventListener('input',function(){ if(!started){started=true;track('form_start',{form:f.getAttribute('name')})} });
});

/* ---------- Find Your Coaching Match ---------- */
var qz=d.getElementById('quiz');
if(qz&&CFG.quiz){
  var Q=CFG.quiz, ans={}, step=0, bar=qz.querySelector('.progress i'), body=qz.querySelector('.qbody'), back=qz.querySelector('.back');
  function render(){
    bar.style.width=(step/Q.questions.length*100)+'%';
    if(step>=Q.questions.length){ return result(); }
    var q=Q.questions[step];
    body.innerHTML='';
    var n=d.createElement('p'); n.className='qn'; n.textContent=Q.labels.step.replace('{n}',step+1).replace('{t}',Q.questions.length);
    var h=d.createElement('h3'); h.textContent=q.q; h.tabIndex=-1;
    var o=d.createElement('div'); o.className='opts'; o.setAttribute('role','group'); o.setAttribute('aria-label',q.q);
    q.o.forEach(function(op){
      var b=d.createElement('button'); b.type='button'; b.className='opt'; b.setAttribute('aria-pressed',ans[q.id]===op.v?'true':'false');
      b.textContent=op.t; if(op.s){var s=d.createElement('small');s.textContent=op.s;b.appendChild(s)}
      b.addEventListener('click',function(){ans[q.id]=op.v; if(step===0)track('quiz_start'); step++; render();});
      o.appendChild(b);
    });
    body.appendChild(n); body.appendChild(h); body.appendChild(o);
    back.hidden=step===0;
    if(step>0) h.focus();
  }
  function result(){
    var r=decide(ans), L=Q.labels;
    back.hidden=false;
    body.innerHTML='';
    var w=d.createElement('div'); w.className='result';
    w.innerHTML='<p class="qn"></p><h3 class="h-m"></h3><p class="lead"></p><div class="rec"><div><p class="qn"></p><b></b></div><span class="small muted"></span></div><div class="btns"><a class="btn" data-track="quiz_apply"><span></span><span class="ar">→</span></a><button type="button" class="btn ghost redo"><span></span></button></div>';
    w.querySelectorAll('.qn')[0].textContent=L.result;
    w.querySelector('h3').textContent=r.title;
    w.querySelector('.lead').textContent=r.why;
    w.querySelectorAll('.qn')[1].textContent=L.from;
    w.querySelector('.rec b').textContent=r.price;
    w.querySelector('.rec .small').textContent=r.note||'';
    var a=w.querySelector('a.btn'); a.href='#apply'; a.querySelector('span').textContent=L.apply;
    a.addEventListener('click',function(){
      var sel=d.querySelector('#apply-form select[name=program]'); if(sel) sel.value=r.key;
      var hid=d.querySelector('#apply-form .quiz-field'); if(hid) hid.value=r.title+' ('+Q.questions.map(function(q){var o=q.o.filter(function(x){return x.v===ans[q.id]})[0];return o?o.t:''}).filter(Boolean).join(' · ')+')';
    });
    if(r.pay){var pb=d.createElement('a');pb.className='btn champ';pb.href=r.pay;pb.rel='noopener';pb.setAttribute('data-track','quiz_pay');
      pb.innerHTML='<span></span><span class="ar">→</span>';pb.querySelector('span').textContent=L.pay;
      a.parentNode.insertBefore(pb,a);a.className='btn ghost';}
    w.querySelector('.redo span').textContent=L.redo;
    w.querySelector('.redo').addEventListener('click',function(){ans={};step=0;render();});
    body.appendChild(w);
    var h=w.querySelector('h3'); h.tabIndex=-1; h.focus();
    track('quiz_complete',{match:r.key});
    try{sessionStorage.setItem('nia-match',r.key)}catch(e){}
  }
  function decide(a){
    var R=Q.results, k;
    if(a.where==='bratislava' && a.support==='live') k='personal';
    else if(a.support==='plan') k=(a.goal==='glutes'?'plan_glute':'plan_full');
    else if(a.goal==='mind') k='mindset';
    else if(a.support==='live') k='online_session';
    else k='coaching_'+(a.time||'4');
    var r=Object.assign({key:k},R[k]);
    if(a.goal==='mum' && k.indexOf('coaching')===0) r.note=Q.labels.mumNote;
    return r;
  }
  back.addEventListener('click',function(){ if(step>0){step--; render();} });
  render();
}
/* from an advent door: /sk/apply/?kod=MIKULAS20 puts the code into the note */
(function(){ var n=d.querySelector('#apply-form input[name=poznamka]'), k=new URLSearchParams(location.search).get('kod'); if(n&&k&&!n.value) n.value=k.slice(0,30).toUpperCase(); })();
/* pre-select program from ?p= or a previous match */
var ps=d.querySelector('#apply-form select[name=program]');
if(ps){
  var p=new URLSearchParams(location.search).get('p'); var m=null; try{m=sessionStorage.getItem('nia-match')}catch(e){}
  var v=p||m; if(v && ps.querySelector('option[value="'+v+'"]')) ps.value=v;
  /* came from a product button (?p=): she already chose, so skip the quiz and go straight to the form */
  if(p && ps.value===p && !location.hash){ var q=d.getElementById('match'); if(q) q.hidden=true;
    setTimeout(function(){ var a=d.getElementById('apply'); a&&a.scrollIntoView({block:'start'}); },60); }
}
/* ---------- shop orders: create the order (number + personal QR), then notify Nikol via Netlify Forms ---------- */
function shopSubmit(f,body,note,btn,name){
  var lang=f.getAttribute('data-lang')||'sk', EN=lang==='en';
  var fill=function(r){
    var pay=document.getElementById((f.id||'').replace(/-form$/,'-pay')); if(!pay) return;
    var vs=r.pay.vs, amt=r.pay.amount, q=pay.querySelector('[data-qr]');
    var fig=pay.querySelector('[data-qr-fig]');
    if(q&&r.pay.qr){ var w=document.createElement('div'); w.innerHTML=r.pay.qr; var svg=w.querySelector('svg'); if(svg){ svg.setAttribute('width','240'); svg.setAttribute('height','240'); svg.setAttribute('role','img'); svg.setAttribute('aria-label',q.getAttribute('alt')); q.replaceWith(svg); if(fig) fig.hidden=false; } }
    else if(fig&&!pay.querySelector('[data-qr-fig] svg')) fig.hidden=true; /* no order-specific QR: never show a generic one */
    var row=pay.querySelector('[data-vs-row]'); if(row){ row.hidden=false; row.querySelector('[data-vs]').textContent=vs; row.querySelector('.eb-copy').setAttribute('data-copy',vs); }
    var n=pay.querySelector('[data-note]'); if(n) n.textContent=r.pay.note;
    if(amt) Array.prototype.forEach.call(pay.querySelectorAll('dt'),function(dt){ if(!/^(Suma|Amount)$/.test(dt.textContent.trim())||!dt.nextElementSibling) return;
      var dd=dt.nextElementSibling, txt=EN?'€'+amt:String(amt).replace('.',',')+'\u00a0€', sp=dd.querySelector('[data-amt]'), cb=dd.querySelector('[data-amt-copy]');
      if(sp){ sp.textContent=txt; if(cb) cb.setAttribute('data-copy',EN?String(amt):String(amt).replace('.',',')); } else dd.textContent=txt; });
    var ol=pay.querySelector('[data-order-link]'); if(ol&&r.url){ ol.hidden=false; ol.querySelector('a').href=r.url; }
  };
  var meta=function(r){
    var price=r?r.order.amount.replace('.',',')+' €':''; /* notification is for Nikol: always Slovak format */
    body.set('cislo_objednavky',r?r.order.vs:'(nevytvorené)'); body.set('cena',price);
    body.set('sposob_platby',EN?'Bankový prevod (QR) · EN':'Bankový prevod (QR)'); body.set('stav_uhrady','Čaká na platbu');
    var sub=(body.get('subject')||'').replace(/ – [^·]*€/,''); if(r) sub+=' · '+price+' · č. '+r.order.vs; body.set('subject',sub.slice(0,190));
  };
  var ok=function(r){ note.textContent=f.getAttribute('data-ok-msg'); note.className='form-note show ok'; track('form_submit',{form:name}); if(r) fill(r); f.reset(); f._cpnClear&&f._cpnClear(); showPay(f,''); };
  /* discount code: the one confirmed with "Uplatniť", or whatever is typed (the server checks it either way) */
  var cin=f.querySelector('.cpn input'), coupon=f._cpn?f._cpn.code:(cin?cin.value.trim():'');
  if(coupon) body.set('zlavovy_kod',coupon);
  var reject=function(r){ return r.json().then(function(j){ return Promise.reject({status:r.status,j:j}); },function(){ return Promise.reject(r.status); }); };
  var couponErr=function(e){ if(!(e&&e.j&&e.j.error==='coupon')) return false;
    f._cpnShow&&f._cpnShow(e.j.coupon); note.textContent=EN?'Please check the discount code.':'Skontroluj prosím zľavový kód.'; note.className='form-note show'; btn&&(btn.disabled=false); return true; };
  if(!LIVE){ /* preview: show how it will look, with a sample order */
    note.textContent=f.getAttribute('data-preview-msg'); note.className='form-note show'; track('form_preview_submit',{form:name});
    fill({pay:{vs:'26004821',note:({'glute-architecture':'Glute Architecture','umenie-vianoce':'Umenie vychutnať si Vianoce'}[f.getAttribute('data-shop')]||'Booty plán')+' 26004821'},url:''}); f.hidden=true; showPay(f,''); return;
  }
  btn&&(btn.disabled=true);
  var card=f.querySelector('input[name="platba"][value="card"]:checked');
  body.delete('platba');
  if(card){ /* card / Apple Pay / Google Pay through Stripe Checkout; any failure falls back to the QR transfer below */
    var co={action:'checkout',coupon:coupon,product:f.getAttribute('data-shop'),lang:lang,name:body.get('name')||'',email:body.get('email')||'',instagram:body.get('instagram')||'',note:body.get('note')||'',terms:true,website:body.get('bot-field')||''};
    note.textContent=EN?'Taking you to secure card payment…':'Presmerúvam ťa na bezpečnú platbu kartou…'; note.className='form-note show ok';
    fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(co)})
      .then(function(r){ return r.ok?r.json():reject(r); })
      .then(function(r){ if(!r.redirect) throw 0;
        var price=String(r.order.amount).replace('.',',')+' €';
        body.set('cislo_objednavky',r.order.id); body.set('cena',price);
        body.set('sposob_platby',EN?'Karta / Apple Pay / Google Pay (Stripe) · EN':'Karta / Apple Pay / Google Pay (Stripe)');
        body.set('stav_uhrady','Presmerovaná na platbu kartou – potvrdenie príde zo Stripe');
        body.set('subject',((body.get('subject')||'').replace(/ – [^·]*€/,'')+' · '+price+' · karta').slice(0,190));
        track('checkout_start',{form:name});
        var go=function(){ location.href=r.redirect; };
        fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body.toString()}).then(go,go); })
      .catch(function(e){ if(couponErr(e)) return; note.textContent=EN?'Card payment is not available right now, here is the bank transfer instead.':'Platba kartou teraz nejde, tu je platba prevodom.'; transfer(); });
    return;
  }
  transfer();
  function transfer(){
  var o={action:'order',coupon:coupon,product:f.getAttribute('data-shop'),lang:lang,name:body.get('name')||'',email:body.get('email')||'',instagram:body.get('instagram')||'',note:body.get('note')||'',terms:true,website:body.get('bot-field')||''};
  var netlify=function(){ return fetch('/',{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body:body.toString()}); };
  fetch('/api/shop',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(o)})
    .then(function(r){ return r.ok?r.json():reject(r); })
    .then(function(r){ meta(r); return netlify().catch(function(){}).then(function(){ ok(r); }); },
          function(e){ if(couponErr(e)) return;
            /* with a discount the fixed payment details would show the full price, so ask her to try again */
            if(coupon) throw 0;
            /* order system unavailable: fall back to the plain form + fixed payment details */
            meta(null); return netlify().then(function(r){ if(!r.ok) throw 0; ok(null); }); })
    .catch(function(){ note.textContent=f.getAttribute('data-err-msg'); note.className='form-note show'; btn&&(btn.disabled=false); track('form_error',{form:name}); });
  }
}
/* payment choice on shop forms: shown only when card payment is switched on server-side */
var shopForms=d.querySelectorAll('form[data-shop]');
if(shopForms.length){
  var addChoice=function(){ Array.prototype.forEach.call(shopForms,function(f){
    if(f.querySelector('.pay-choice')) return;
    var EN=f.getAttribute('data-lang')==='en', fs=d.createElement('fieldset'); fs.className='pay-choice full';
    fs.innerHTML='<legend></legend><label><input type="radio" name="platba" value="card" checked><span><b></b><small></small></span></label><label><input type="radio" name="platba" value="transfer"><span><b></b><small></small></span></label>';
    fs.querySelector('legend').textContent=EN?'How do you want to pay?':'Ako chceš zaplatiť?';
    var b=fs.querySelectorAll('b'), sm=fs.querySelectorAll('small');
    b[0].textContent=EN?'Card · Apple Pay · Google Pay':'Kartou · Apple Pay · Google Pay'; sm[0].textContent=EN?'Instant access right after payment':'Prístup hneď po zaplatení';
    b[1].textContent=EN?'Bank transfer (QR)':'Bankový prevod (QR)'; sm[1].textContent=EN?'Access once the payment arrives':'Prístup, keď príde platba';
    var c=f.querySelector('label.check'); f.insertBefore(fs,c);
  }); };
  /* "Máš zľavový kód?" — checked by the server, the price is never trusted from the page */
  Array.prototype.forEach.call(shopForms,function(f){
    var EN=f.getAttribute('data-lang')==='en', product=f.getAttribute('data-shop');
    var T=EN?{q:'Have a discount code?',ph:'e.g. VIANOCE15',apply:'Apply',remove:'Remove',price:'Price',disc:'Discount',total:'Total to pay',checking:'Checking…',
              empty:'Type the code first.',used:'You have already used code {c} with this email. Each code works once.',hint:'One code per order · each code works once per email · no club membership needed.',unknown:'We don’t know this code. Check it’s written exactly as in your advent door.',expired:'This code expired on {d}.',product:'Code {c} is only for {p}, not for this product.',net:'The code could not be checked right now. Try again in a moment.',ok:'Code {c} applied: −{x}.'}
           :{q:'Máš zľavový kód?',ph:'napr. VIANOCE15',apply:'Uplatniť',remove:'Odstrániť',price:'Cena',disc:'Zľava',total:'Spolu na úhradu',checking:'Overujem…',
              empty:'Najprv napíš kód.',used:'Kód {c} si už s týmto e-mailom použila. Každý kód platí raz.',hint:'Jeden kód na objednávku · každý kód raz na jeden e-mail · členstvo v klube netreba.',unknown:'Tento kód nepoznáme. Skontroluj, či je napísaný presne ako v adventnom okienku.',expired:'Platnosť kódu skončila {d}.',product:'Kód {c} platí len na {p}, nie na tento produkt.',net:'Kód sa teraz nepodarilo overiť. Skús to o chvíľu znova.',ok:'Kód {c} je uplatnený: −{x}.'};
    var eur=function(a){ return EN?'€'+a:String(a).replace('.',',')+' €'; };
    var dmy=function(s){ var p=String(s).split('-'); return EN?p[2]+' '+['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][+p[1]-1]+' '+p[0]:(+p[2])+'. '+(+p[1])+'. '+p[0]; };
    var box=d.createElement('div'); box.className='cpn full';
    box.innerHTML='<label for="cpn-'+product+'"></label><div class="cpn-row"><input id="cpn-'+product+'" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="30"><button type="button" class="cpn-go"></button></div><p class="cpn-hint"></p><p class="cpn-msg" role="status" aria-live="polite"></p><dl class="cpn-sum" hidden><div><dt></dt><dd data-l></dd></div><div class="cpn-d"><dt></dt><dd data-d></dd></div><div class="cpn-t"><dt></dt><dd data-t></dd></div></dl>';
    var lab=box.querySelector('label'), inp=box.querySelector('input'), go=box.querySelector('.cpn-go'), msg=box.querySelector('.cpn-msg'), sum=box.querySelector('.cpn-sum'), dts=sum.querySelectorAll('dt');
    box.querySelector('.cpn-hint').textContent=T.hint;
    lab.textContent=T.q; inp.placeholder=T.ph; go.textContent=T.apply; dts[0].textContent=T.price; dts[2].textContent=T.total;
    var set=function(c){ f._cpn=c&&c.ok?c:null; inp.readOnly=!!f._cpn; go.textContent=f._cpn?T.remove:T.apply; go.classList.toggle('rm',!!f._cpn);
      sum.hidden=!f._cpn; if(f._cpn){ sum.querySelector('[data-l]').textContent=eur(c.list); dts[1].textContent=T.disc+' '+c.code+' (−'+c.percent+' %)'; sum.querySelector('[data-d]').textContent='−'+eur(c.discount); sum.querySelector('[data-t]').textContent=eur(c.total); } };
    var show=function(c){ set(c); if(!c){ msg.textContent=''; msg.className='cpn-msg'; return; }
      msg.className='cpn-msg '+(c.ok?'ok':'err');
      msg.textContent=c.ok?T.ok.replace('{c}',c.code).replace('{x}',eur(c.discount)):c.error==='net'?T.net:c.error==='expired'?T.expired.replace('{d}',dmy(c.until)):c.error==='product'?T.product.replace('{c}',c.code).replace('{p}',(c.products||[]).join(', ')):c.error==='empty'?T.empty:c.error==='used'?T.used.replace('{c}',c.code):T.unknown; };
    f._cpnShow=show; f._cpnClear=function(){ inp.value=''; show(null); };
    go.addEventListener('click',function(){
      if(f._cpn){ inp.value=''; show(null); inp.focus(); track('coupon_remove',{product:product}); return; }
      var v=inp.value.trim(); if(!v){ show({error:'empty'}); inp.focus(); return; }
      go.disabled=true; msg.className='cpn-msg'; msg.textContent=T.checking;
      var em=f.querySelector('input[name=email]'); em=em&&em.validity.valid?em.value.trim():'';
      fetch('/api/shop?coupon='+encodeURIComponent(v)+'&product='+encodeURIComponent(product)+'&lang='+(EN?'en':'sk')+(em?'&email='+encodeURIComponent(em):'')).then(function(r){ if(!r.ok) throw 0; return r.json(); })
        .then(function(c){ show(c); track(c.ok?'coupon_ok':'coupon_error',{product:product,reason:c.error||''}); }, function(){ show({error:'net'}); })
        .then(function(){ go.disabled=false; });
    });
    inp.addEventListener('keydown',function(e){ if(e.key==='Enter'){ e.preventDefault(); go.click(); } });
    inp.addEventListener('input',function(){ if(msg.classList.contains('err')){ msg.textContent=''; msg.className='cpn-msg'; } });
    f.insertBefore(box,f.querySelector('label.check'));
    /* from an advent door: /sk/booty-plan/?kod=VIANOCE15#order fills and checks the code */
    var pre=new URLSearchParams(location.search).get('kod'); if(pre){ inp.value=pre.slice(0,30); go.click(); }
  });
  if(!LIVE) addChoice();
  else fetch('/api/shop?config=1').then(function(r){return r.ok?r.json():{}}).then(function(j){ if(j&&j.stripe) addChoice(); }).catch(function(){});
}
})();
/* reviews marquee: tap to pause on touch devices */
document.querySelectorAll('.rmarquee').forEach(function(m){m.addEventListener('click',function(){m.classList.toggle('paused')})});
/* v4: before/after sliders */
document.querySelectorAll('.ba input[type=range]').forEach(function(r){
  var f=r.closest('.ba'), used=false;
  r.addEventListener('input',function(){f.style.setProperty('--p',r.value+'%'); if(!used){used=true; window.niaTrack&&window.niaTrack('ba_compare');}});
});
/* v4: THE NIA METHOD tabs */
(function(){
  var tl=document.querySelector('.nm-tabs'); if(!tl) return;
  var tabs=[].slice.call(tl.querySelectorAll('[role=tab]'));
  function sel(t,focus){tabs.forEach(function(x){var on=x===t;x.setAttribute('aria-selected',on);x.tabIndex=on?0:-1;var p=document.getElementById(x.getAttribute('aria-controls'));if(p)p.hidden=!on});if(focus)t.focus();window.niaTrack&&window.niaTrack('method_tab',{tab:t.id});}
  tabs.forEach(function(t,i){t.addEventListener('click',function(){sel(t)});t.addEventListener('keydown',function(e){var k=e.key,n=null;if(k==='ArrowRight'||k==='ArrowDown')n=tabs[(i+1)%tabs.length];if(k==='ArrowLeft'||k==='ArrowUp')n=tabs[(i-1+tabs.length)%tabs.length];if(k==='Home')n=tabs[0];if(k==='End')n=tabs[tabs.length-1];if(n){e.preventDefault();sel(n,true)}})});
})();
/* v4: scroll progress */
(function(){
  var b=document.createElement('div'); b.className='progress-top'; b.setAttribute('aria-hidden','true'); document.body.appendChild(b);
  var tick=false; function u(){var h=document.documentElement; var m=h.scrollHeight-h.clientHeight; b.style.setProperty('--sp', m>0?(h.scrollTop/m).toFixed(4):0); tick=false;}
  window.addEventListener('scroll',function(){if(!tick){tick=true;requestAnimationFrame(u)}},{passive:true}); u();
})();
/* v7: app mode — service worker + "add to home screen" bubble */
(function(){
  var d=document, w=window;
  var LIVE=/(^|\.)theniaclub\.(com|sk)$|\.netlify\.app$/.test(location.hostname);
  if(LIVE && 'serviceWorker' in navigator){ w.addEventListener('load',function(){ navigator.serviceWorker.register('/sw.js').catch(function(){}); }); }
  var standalone=(w.matchMedia&&w.matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
  if(standalone){ d.documentElement.classList.add('is-app'); return; }
  var KEY='nia_a2hs_off';
  function off(){ try{ var t=+localStorage.getItem(KEY); return t && Date.now()-t < 1000*60*60*24*21; }catch(e){ return false; } }
  function setOff(){ try{ localStorage.setItem(KEY, String(Date.now())); }catch(e){} }
  var sk=(d.documentElement.lang||'').indexOf('sk')===0;
  var ua=navigator.userAgent||'';
  var ios=/iphone|ipad|ipod/i.test(ua)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
  var deferred=null, shown=false;
  var share='<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="M8 7l4-4 4 4"/><path d="M6 11H5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-1"/></svg>';
  function show(){
    if(shown||off()) return; shown=true;
    var b=d.createElement('div'); b.className='a2hs'; b.setAttribute('role','dialog'); b.setAttribute('aria-label', sk?'Pridaj si THE NIA CLUB na plochu':'Add THE NIA CLUB to your home screen');
    var how = ios
      ? (sk?'Ťukni na '+share+' <b>Zdieľať</b> a potom <b>Pridať na plochu</b>.':'Tap '+share+' <b>Share</b>, then <b>Add to Home Screen</b>.')
      : (sk?'Otvára sa ako appka — na celú obrazovku, rýchlo a jedným ťuknutím.':'Opens like an app — full screen, fast, one tap away.');
    b.innerHTML='<img src="'+(d.querySelector('link[rel=apple-touch-icon]')||{}).href+'" alt="" width="52" height="52">'+
      '<div class="a2hs-t"><strong>'+(sk?'Pridaj si THE NIA CLUB na plochu':'Add THE NIA CLUB to your home screen')+'</strong><span>'+how+'</span>'+
      (deferred?'<button type="button" class="a2hs-go">'+(sk?'Inštalovať':'Install')+'</button>':'')+'</div>'+
      '<button type="button" class="a2hs-x" aria-label="'+(sk?'Zavrieť':'Close')+'">×</button>';
    d.body.appendChild(b);
    requestAnimationFrame(function(){ b.classList.add('on'); });
    function close(){ setOff(); b.classList.remove('on'); setTimeout(function(){ b.remove(); },400); }
    b.querySelector('.a2hs-x').addEventListener('click',close);
    var go=b.querySelector('.a2hs-go');
    if(go) go.addEventListener('click',function(){ deferred.prompt(); deferred.userChoice.then(function(){ deferred=null; close(); }); });
    if(w.gtag) try{ gtag('event','a2hs_shown'); }catch(e){}
  }
  w.addEventListener('beforeinstallprompt',function(e){ e.preventDefault(); deferred=e; setTimeout(show,6000); });
  w.addEventListener('appinstalled',function(){ setOff(); });
  var mobile=w.matchMedia&&w.matchMedia('(max-width:760px)').matches;
  if(ios && mobile) setTimeout(show,6000);
})();

function showPay(f,key){
  var pay=document.getElementById((f.id||'').replace(/-form$/,'-pay')); if(!pay) return;
  var opts=pay.querySelectorAll('[data-pay]');
  if(opts.length){ /* several products: show only the chosen one; none matches (e.g. coaching) -> keep the normal thank-you */
    var hit=null; Array.prototype.forEach.call(opts,function(o){ var on=o.getAttribute('data-pay')===key || o.getAttribute('data-pay')==='gift_'+key; o.hidden=!on; if(on) hit=o; });
    if(!hit) return;
  }
  f.hidden=true; pay.hidden=false; try{pay.focus({preventScroll:true})}catch(e){} pay.scrollIntoView({behavior:'smooth',block:'start'});
}
document.addEventListener('click',function(e){
  var b=e.target.closest&&e.target.closest('.eb-copy'); if(!b) return;
  var v=b.getAttribute('data-copy'), lbl=b.textContent;
  var done=function(){ b.textContent=b.getAttribute('data-done'); setTimeout(function(){b.textContent=lbl},2000); };
  if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(v).then(done,function(){}); }
  else { var t=document.createElement('textarea'); t.value=v; document.body.appendChild(t); t.select(); try{document.execCommand('copy');done()}catch(_){} t.remove(); }
});
