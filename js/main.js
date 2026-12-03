(function(){
"use strict";
var CONFIG={leadEmail:"hello@nbfcexpert.in",formEndpoint:""};
var reduce=window.matchMedia("(prefers-reduced-motion: reduce)").matches;
var $=function(s,c){return (c||document).querySelector(s)};
var $$=function(s,c){return Array.prototype.slice.call((c||document).querySelectorAll(s))};

/* theme */
var root=document.documentElement;
try{
  var saved=localStorage.getItem("nbfc-theme");
  if(saved) root.setAttribute("data-theme",saved);
  else if(window.matchMedia("(prefers-color-scheme: dark)").matches) root.setAttribute("data-theme","dark");
}catch(e){}
function syncThemeBtn(){
  $$("[data-theme-toggle]").forEach(function(b){
    var dark=root.getAttribute("data-theme")==="dark";
    b.textContent=dark?"☀️":"🌙"; b.setAttribute("aria-label",dark?"Switch to light theme":"Switch to dark theme");
  });
}
$$("[data-theme-toggle]").forEach(function(b){
  b.addEventListener("click",function(){
    var next=root.getAttribute("data-theme")==="dark"?"light":"dark";
    root.setAttribute("data-theme",next);
    try{localStorage.setItem("nbfc-theme",next)}catch(e){}
    syncThemeBtn(); toast(next==="dark"?"Dark theme on":"Light theme on");
  });
});
syncThemeBtn();

/* year */
$$("[data-year]").forEach(function(n){n.textContent=String(new Date().getFullYear())});

/* visitor tracking + lead storage — feeds the /admin/ dashboard on this device */
(function trackVisit(){
  try{
    var sid=sessionStorage.getItem("nbfc_sid");
    if(!sid){sid=Date.now().toString(36)+Math.random().toString(36).slice(2,8);sessionStorage.setItem("nbfc_sid",sid)}
    var ua=navigator.userAgent||"";
    var device=/iPad|Tablet/i.test(ua)?"Tablet":(/Mobi|Android|iPhone/i.test(ua)?"Mobile":"Desktop");
    var browser=/Edg\//.test(ua)?"Edge":(/Firefox\//.test(ua)?"Firefox":(/Chrome\//.test(ua)?"Chrome":(/Safari\//.test(ua)?"Safari":"Other")));
    var ref="Direct";
    if(document.referrer){try{var h=new URL(document.referrer).hostname;ref=/google/.test(h)?"Google Search":(/linkedin/.test(h)?"LinkedIn":(/bing/.test(h)?"Bing":(h||"Direct")))}catch(e){}}
    var visits=[]; try{visits=JSON.parse(localStorage.getItem("nbfc_visits_v1")||"[]")}catch(e){}
    if(!Array.isArray(visits))visits=[];
    visits.push({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),ts:Date.now(),page:location.pathname||"/",title:(document.title||"Page").split("—")[0].trim(),referrer:ref,device:device,browser:browser,sessionId:sid,source:"Live"});
    if(visits.length>500)visits=visits.slice(-500);
    localStorage.setItem("nbfc_visits_v1",JSON.stringify(visits));
  }catch(e){}
})();
function makeTicket(){
  var d=new Date(),p=function(n){return String(n).padStart(2,"0")};
  var chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789",rand="";
  for(var i=0;i<6;i++)rand+=chars[Math.floor(Math.random()*chars.length)];
  return "NBFC-"+d.getFullYear()+p(d.getMonth()+1)+p(d.getDate())+"-"+rand;
}
function saveLead(d){
  try{
    var list=[]; try{list=JSON.parse(localStorage.getItem("nbfc_enquiries_v1")||"[]")}catch(e){}
    if(!Array.isArray(list))list=[];
    list.unshift({id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),ticketId:d.ticket||"",createdAt:Date.now(),name:d.name,email:d.email,phone:d.phone,organisation:d.organisation,orgType:d.org_type,city:d.city,service:d.service,volume:d.volume,message:d.message,status:"New",priority:"Medium",note:"",source:"Live",read:false});
    if(list.length>300)list=list.slice(0,300);
    localStorage.setItem("nbfc_enquiries_v1",JSON.stringify(list));
  }catch(e){}
}

/* header, progress, backtop */
var header=$(".site-header"), prog=$("[data-progress]"), back=$("[data-backtop]");
function onScroll(){
  var y=window.scrollY||0;
  if(header) header.classList.toggle("scrolled",y>8);
  if(back) back.classList.toggle("show",y>600);
  if(prog){
    var h=document.documentElement.scrollHeight-window.innerHeight;
    prog.style.width=(h>0?Math.min(100,y/h*100):0)+"%";
  }
  spy();
}
window.addEventListener("scroll",onScroll,{passive:true});
if(back) back.addEventListener("click",function(){window.scrollTo({top:0,behavior:reduce?"auto":"smooth"})});

/* mobile nav */
var toggle=$(".nav-toggle"), nav=$(".site-nav");
if(toggle&&nav){
  toggle.addEventListener("click",function(){
    var open=nav.classList.toggle("is-open");
    toggle.setAttribute("aria-expanded",open?"true":"false");
    toggle.textContent=open?"✕":"☰";
  });
  $$("a",nav).forEach(function(a){a.addEventListener("click",function(){nav.classList.remove("is-open");toggle.setAttribute("aria-expanded","false");toggle.textContent="☰"})});
  document.addEventListener("keydown",function(e){if(e.key==="Escape"){nav.classList.remove("is-open");toggle.setAttribute("aria-expanded","false");toggle.textContent="☰"}});
  document.addEventListener("click",function(e){if(nav.classList.contains("is-open")&&!nav.contains(e.target)&&e.target!==toggle){nav.classList.remove("is-open");toggle.setAttribute("aria-expanded","false");toggle.textContent="☰"}});
}

/* active nav spy */
var spyLinks=$$(".site-nav a[href*='#']");
var spySections=[];
spyLinks.forEach(function(a){
  var id=a.getAttribute("href").split("#")[1];
  var el=id&&document.getElementById(id);
  if(el) spySections.push({a:a,el:el});
});
function spy(){
  if(!spySections.length) return;
  var y=window.scrollY+140, cur=null;
  spySections.forEach(function(s){if(s.el.offsetTop<=y) cur=s});
  spyLinks.forEach(function(a){a.classList.remove("active")});
  if(cur) cur.a.classList.add("active");
}

/* reveal */
var revealEls=$$(".reveal");
if("IntersectionObserver" in window&&!reduce){
  var ro=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){en.target.classList.add("in");ro.unobserve(en.target)}})},{threshold:.12});
  revealEls.forEach(function(el){ro.observe(el)});
}else revealEls.forEach(function(el){el.classList.add("in")});

/* counters */
function animateCount(el){
  var target=parseFloat(el.getAttribute("data-count")), dec=el.getAttribute("data-decimals")?parseInt(el.getAttribute("data-decimals"),10):0, suf=el.getAttribute("data-suffix")||"";
  if(reduce){el.textContent=target.toFixed(dec)+suf;return}
  var start=null;
  function tick(ts){if(!start)start=ts;var p=Math.min(1,(ts-start)/1400);var v=target*(1-Math.pow(1-p,3));el.textContent=v.toFixed(dec)+suf;if(p<1)requestAnimationFrame(tick)}
  requestAnimationFrame(tick);
}
var counters=$$("[data-count]");
if("IntersectionObserver" in window){
  var co=new IntersectionObserver(function(es){es.forEach(function(en){if(en.isIntersecting){animateCount(en.target);co.unobserve(en.target)}})},{threshold:.5});
  counters.forEach(function(c){co.observe(c)});
}else counters.forEach(animateCount);

/* hero console */
var rows=$$(".con-row"), ri=0;
if(rows.length&&!reduce){
  setInterval(function(){rows.forEach(function(r){r.classList.remove("hl")});rows[ri%rows.length].classList.add("hl");ri++},2100);
  rows[0].classList.add("hl");
}
$$(".bar i").forEach(function(b){var w=b.getAttribute("data-w")||"86";setTimeout(function(){b.style.width=w+"%"},350)});
$$(".bars i").forEach(function(b){var h=b.getAttribute("data-h")||"50";setTimeout(function(){b.style.height=h+"%"},400)});

/* hero parallax orbs */
var orbs=$$(".orb");
if(orbs.length&&!reduce&&window.matchMedia("(pointer:fine)").matches){
  document.addEventListener("mousemove",function(e){
    var x=(e.clientX/window.innerWidth-.5)*24, y=(e.clientY/window.innerHeight-.5)*18;
    orbs.forEach(function(o,i){o.style.transform="translate("+(x*(i+1))+"px,"+(y*(i+1))+"px)"});
  },{passive:true});
}

/* tilt */
if(!reduce&&window.matchMedia("(pointer:fine)").matches){
  $$("[data-tilt]").forEach(function(card){
    card.addEventListener("mousemove",function(e){
      var r=card.getBoundingClientRect(), x=(e.clientX-r.left)/r.width-.5, y=(e.clientY-r.top)/r.height-.5;
      card.style.transform="perspective(800px) rotateY("+(x*5)+"deg) rotateX("+(-y*5)+"deg) translateY(-5px)";
    });
    card.addEventListener("mouseleave",function(){card.style.transform=""});
  });
}

/* service tabs */
var tabBtns=$$("[data-tab]"), tabPanels=$$("[data-panel]");
function activateTab(btn,focus){
  tabBtns.forEach(function(b){b.setAttribute("aria-selected",b===btn?"true":"false")});
  var id=btn.getAttribute("data-tab");
  tabPanels.forEach(function(p){p.hidden=p.getAttribute("data-panel")!==id});
  if(focus){var p=$("[data-panel='"+id+"']");if(p){p.setAttribute("tabindex","-1");p.focus({preventScroll:true})}}
}
tabBtns.forEach(function(b,i){
  b.addEventListener("click",function(){activateTab(b,false)});
  b.addEventListener("keydown",function(e){
    var idx=null;
    if(e.key==="ArrowDown"||e.key==="ArrowRight") idx=(i+1)%tabBtns.length;
    if(e.key==="ArrowUp"||e.key==="ArrowLeft") idx=(i-1+tabBtns.length)%tabBtns.length;
    if(idx!==null){e.preventDefault();tabBtns[idx].focus();activateTab(tabBtns[idx],false)}
  });
});

/* steps */
var steps=$$("[data-step]"), stepDetail=$("[data-step-detail]");
var stepTexts=[
  "<b>Scope — what you get:</b> a short call note naming your entity type, SBR layer, products, volumes and the one queue we will fix first.",
  "<b>Map — what you get:</b> a filing calendar, maker-checker map, file formats and the exact member codes / logins you already hold. No new membership needed.",
  "<b>Run — what you get:</b> filings, uploads and submissions on the agreed cycle, plus a live rejection queue worked until it closes.",
  "<b>Review — what you get:</b> an exception log and a one-page monthly note your compliance officer can take to the board or an inspector."
];
steps.forEach(function(s,i){
  s.addEventListener("click",function(){
    steps.forEach(function(x){x.classList.remove("active");x.setAttribute("aria-pressed","false")});
    s.classList.add("active"); s.setAttribute("aria-pressed","true");
    if(stepDetail) stepDetail.innerHTML=stepTexts[i]||"";
  });
});

/* FAQ accordion */
$$(".faq-item").forEach(function(item){
  var q=$(".faq-q",item), a=$(".faq-a",item);
  q.addEventListener("click",function(){
    var open=item.classList.contains("open");
    $$(".faq-item.open").forEach(function(o){o.classList.remove("open");$(".faq-a",o).style.maxHeight="0";$(".faq-q",o).setAttribute("aria-expanded","false")});
    if(!open){item.classList.add("open");a.style.maxHeight=a.scrollHeight+"px";q.setAttribute("aria-expanded","true")}
  });
});

/* finder quiz */
var finder=$("[data-finder]");
if(finder){
  var out=$("[data-finder-result]",finder), title=$("[data-finder-title]",finder), desc=$("[data-finder-desc]",finder), cta=$("[data-finder-cta]",finder);
  var map={
    "rbi":"RBI & NBFC compliance","bureau":"Credit bureau reporting","cersai":"CERSAI","ckyc":"CKYC","documents":"Loan documentation","mis":"MIS and Excel"
  };
  function runFinder(){
    var pain=$("[name=finder_pain]",finder).value, type=$("[name=finder_type]",finder).value;
    if(!pain){out.hidden=true;return}
    var key=pain;
    title.textContent="Start with: "+(map[key]||key);
    desc.textContent=(type?type+" · ":"")+"We will scope this desk first on a 30-minute call, map your calendar and logins, then run it on an agreed cycle. No customer files needed yet.";
    cta.href="contact.html?service="+encodeURIComponent(map[key]||key);
    out.hidden=false;
  }
  $$("select",finder).forEach(function(s){s.addEventListener("change",runFinder)});
}

/* services search */
var search=$("[data-service-search]");
if(search){
  var allServices=$$(".service[data-search]"), noRes=$("[data-no-results]");
  search.addEventListener("input",function(){
    var q=search.value.trim().toLowerCase(), visible=0;
    allServices.forEach(function(s){
      var hit=!q||s.getAttribute("data-search").toLowerCase().indexOf(q)>-1||s.textContent.toLowerCase().indexOf(q)>-1;
      s.classList.toggle("hidden-by-search",!hit); if(hit)visible++;
    });
    if(noRes) noRes.hidden=visible!==0;
  });
  var clear=$("[data-clear-search]");
  if(clear) clear.addEventListener("click",function(){search.value="";search.dispatchEvent(new Event("input"));search.focus()});
}
/* subnav spy on services */
var subLinks=$$(".subnav a");
if(subLinks.length){
  var subSecs=subLinks.map(function(a){var id=a.getAttribute("href").slice(1);return{a:a,el:document.getElementById(id)}}).filter(function(x){return x.el});
  window.addEventListener("scroll",function(){
    var y=window.scrollY+170,cur=null;
    subSecs.forEach(function(s){if(s.el.offsetTop<=y)cur=s});
    subLinks.forEach(function(a){a.classList.remove("active")});
    if(cur)cur.a.classList.add("active");
  },{passive:true});
}

/* toast */
var toastEl=null;
function toast(msg){
  if(!toastEl){toastEl=document.createElement("div");toastEl.className="toast";toastEl.setAttribute("role","status");document.body.appendChild(toastEl)}
  toastEl.textContent="✓  "+msg; toastEl.classList.add("show");
  clearTimeout(toastEl._t); toastEl._t=setTimeout(function(){toastEl.classList.remove("show")},2800);
}

/* prefill service from URL */
var params=new URLSearchParams(location.search);
var preService=params.get("service");

/* lead forms */
$$("form.lead-form").forEach(bindForm);
function bindForm(form){
  if(preService){
    var svc=form.elements.service;
    if(svc){for(var i=0;i<svc.options.length;i++){if(svc.options[i].text===preService||svc.options[i].value===preService){svc.selectedIndex=i;break}}}
  }
  var progressBar=$("[data-form-bar]",form), progressLabel=$("[data-form-pct]",form);
  var required=["name","email","phone","organisation","org_type","service"];
  function updateProgress(){
    var filled=0;
    required.forEach(function(n){var f=form.elements[n];if(f&&String(f.value||"").trim())filled++});
    if(form.elements.consent&&form.elements.consent.checked)filled++;
    var total=required.length+1, pct=Math.round(filled/total*100);
    if(progressBar)progressBar.style.width=pct+"%";
    if(progressLabel)progressLabel.textContent=pct+"% complete";
  }
  form.addEventListener("input",updateProgress); form.addEventListener("change",updateProgress); updateProgress();

  /* live validation */
  $$("input,select,textarea",form).forEach(function(f){
    f.addEventListener("blur",function(){
      var wrap=f.closest(".field"); if(!wrap)return;
      clearFieldError(wrap);
      var data=readForm(form), errs=validate(data), name=f.name;
      if(errs[name]) showFieldError(form,name,errs[name]); else if(String(f.value||"").trim()) wrap.classList.add("ok");
    });
    f.addEventListener("input",function(){var wrap=f.closest(".field");if(wrap)wrap.classList.remove("ok")});
  });
  var msg=form.elements.message, cc=$("[data-char-count]",form);
  if(msg&&cc){var upd=function(){cc.textContent=msg.value.length+" / "+(msg.getAttribute("maxlength")||1200)};msg.addEventListener("input",upd);upd()}

  form.addEventListener("submit",function(e){
    e.preventDefault(); clearErrors(form);
    var data=readForm(form);
    if(data.fax){showSuccess(form,data,"silent");return}
    var errors=validate(data), names=Object.keys(errors);
    if(names.length){names.forEach(function(n){showFieldError(form,n,errors[n])});var first=form.elements[names[0]];if(first)first.focus();toast("Please fix "+names.length+" field"+(names.length>1?"s":""));return}
    data.ticket=makeTicket();
    saveLead(data);
    var endpoint=form.getAttribute("data-endpoint")||CONFIG.formEndpoint;
    var submit=$("[type=submit]",form), orig=submit.innerHTML;
    submit.disabled=true; submit.innerHTML="Sending…";
    if(endpoint){
      var isAppsScript=/script\.google\.com|script\.googleusercontent\.com/.test(endpoint);
      fetch(endpoint,{method:"POST",headers:{Accept:"application/json","Content-Type":isAppsScript?"text/plain;charset=utf-8":"application/json"},body:JSON.stringify(payload(data))})
      .then(function(r){if(!r.ok)throw new Error("fail");showSuccess(form,data,"endpoint")})
      .catch(function(){showFormError(form,"We could not send that just now. Write to "+CONFIG.leadEmail+" and we will take it from there.")})
      .then(function(){submit.disabled=false;submit.innerHTML=orig});
      return;
    }
    openMail(data); showSuccess(form,data,"mail"); submit.disabled=false; submit.innerHTML=orig;
  });
}
function readForm(form){
  var fields=["name","email","phone","organisation","org_type","city","service","volume","message","fax"], data={};
  fields.forEach(function(n){var f=form.elements[n];data[n]=f?String(f.value||"").trim():""});
  data.consent=Boolean(form.elements.consent&&form.elements.consent.checked); return data;
}
function validate(d){
  var e={};
  if(d.name.length<2)e.name="Enter your full name.";
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(d.email))e.email="Enter a valid work email, e.g. you@company.in";
  var dig=d.phone.replace(/\D/g,"");
  if(dig.length<10||dig.length>13)e.phone="Enter a 10-digit mobile we can call.";
  if(d.organisation.length<2)e.organisation="Enter your organisation name.";
  if(!d.org_type)e.org_type="Select your organisation type.";
  if(!d.service)e.service="Select what you need help with.";
  if(!d.consent)e.consent="Please confirm we may contact you about this enquiry.";
  return e;
}
function showFieldError(form,name,msg){
  var f=form.elements[name]; if(!f)return;
  var wrap=f.closest(".field, .check"); if(!wrap)return;
  clearFieldError(wrap); wrap.classList.add("has-error"); wrap.classList.remove("ok");
  if(f.setAttribute)f.setAttribute("aria-invalid","true");
  var hint=document.createElement("p"); hint.className="field-error"; hint.textContent=msg; wrap.appendChild(hint);
}
function clearFieldError(wrap){wrap.classList.remove("has-error");var h=$(".field-error",wrap);if(h)h.remove()}
function clearErrors(form){$$(".has-error",form).forEach(function(w){w.classList.remove("has-error")});$$(".field-error",form).forEach(function(h){h.remove()});$$("[aria-invalid]",form).forEach(function(n){n.removeAttribute("aria-invalid")});var s=$(".form-status",form);if(s){s.hidden=true;s.textContent=""}}
function showFormError(form,m){var s=$(".form-status",form);if(s){s.hidden=false;s.textContent=m}}
function payload(d){return{action:"enquiry",ticket_id:d.ticket||"",name:d.name,email:d.email,phone:d.phone,organisation:d.organisation,org_type:d.org_type,city:d.city,service:d.service,volume:d.volume,message:d.message,send_confirmation:true,_replyto:d.email,_subject:"["+(d.ticket||"NBFCEXPERT")+"] Enquiry from "+oneLine(d.organisation)}}
function confirmationText(d){
  return ["Dear "+d.name+",","","Thank you for contacting NBFCEXPERT. Your enquiry has been received.","","Ticket No: "+(d.ticket||""),"Service: "+d.service,"Organisation: "+d.organisation,"","","Please quote this Ticket No in every email, call or WhatsApp message about this enquiry. We will update you on this email as your enquiry progresses.","","— Team NBFCEXPERT","hello@nbfcexpert.in"].join("\n");
}
function briefText(d){
  var lines=["NBFCEXPERT enquiry","Ticket No: "+(d.ticket||""),"","Name: "+d.name,"Work email: "+d.email,"Mobile: "+d.phone,"Organisation: "+d.organisation,"Type: "+d.org_type];
  if(d.city)lines.push("City: "+d.city); lines.push("Need: "+d.service);
  if(d.volume)lines.push("Monthly volume: "+d.volume);
  if(d.message)lines.push("","Note:",d.message); return lines.join("\n");
}
function mailtoUrl(d){return "mailto:"+CONFIG.leadEmail+"?subject="+encodeURIComponent("["+(d.ticket||"NBFCEXPERT")+"] Enquiry from "+oneLine(d.organisation))+"&body="+encodeURIComponent(briefText(d))}
function confirmationMailto(d){return "mailto:"+encodeURIComponent(d.email||"")+"?subject="+encodeURIComponent("NBFCEXPERT — Enquiry confirmed ["+(d.ticket||"")+"]")+"&body="+encodeURIComponent(confirmationText(d))}
function openMail(d){var a=document.createElement("a");a.href=mailtoUrl(d);a.rel="nofollow";document.body.appendChild(a);a.click();a.remove()}
function oneLine(v){return String(v||"").replace(/[\r\n]+/g," ").trim()}
function showSuccess(form,data,mode){
  var success=$(".form-success",form), copy=$(".success-copy",success), pre=$(".brief-copy",success), mail=$("[data-mail]",success), btn=$("[data-copy]",success);
  pre.textContent=briefText(data); mail.href=mailtoUrl(data);
  var ticketEl=$("[data-ticket]",success), ticketVal=$("[data-ticket] b",success), confBtn=$("[data-confirm-mail]",success);
  if(ticketEl&&data.ticket){ticketEl.hidden=false;if(ticketVal)ticketVal.textContent=data.ticket}
  if(confBtn){confBtn.href=confirmationMailto(data);confBtn.hidden=mode==="silent"}
  if(mode==="endpoint"){copy.innerHTML="Sent ✓ A confirmation email with your ticket number has been sent to <b>"+data.email+"</b>. We will update you on the same email as your enquiry progresses.";mail.hidden=true}
  else if(mode==="silent"){copy.textContent="Received. If this was a real enquiry, write to "+CONFIG.leadEmail+".";mail.hidden=true}
  else{copy.innerHTML="Your email draft to "+CONFIG.leadEmail+" should be open — send it to complete your enquiry. Your <b>Ticket No. is above</b>: quote it in every follow-up. Tap <b>“Email my confirmation”</b> to also get this confirmation in your own inbox (automatic confirmation email starts once the mail backend is connected — see Admin → Settings).";mail.hidden=false}
  btn.textContent="Copy the brief";
  btn.onclick=function(){
    var t=briefText(data);
    if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(t).then(function(){btn.textContent="✓ Copied";toast("Brief copied — paste it in any email")},function(){btn.textContent="Select the brief above and copy it"})}
    else btn.textContent="Select the brief above and copy it";
  };
  $(".form-fields",form).hidden=true; success.hidden=false;
  success.scrollIntoView({behavior:reduce?"auto":"smooth",block:"center"});
  toast("Brief ready — check your email draft");
}
/* compliance calendar */
var calGrid=$("[data-cal-grid]");
if(calGrid){
  var CAL_COLORS={rbi:"#0b4fd8",bureau:"#0ea5a4",cersai:"#7c5cff",ckyc:"#f59e0b",docs:"#ef4444",mis:"#22c55e"};
  var CAL_LABELS={rbi:"RBI / DNBS",bureau:"Credit Bureau",cersai:"CERSAI",ckyc:"CKYC",docs:"Documents",mis:"MIS"};
  var CAL_EVENTS=[
    {day:3,svc:"bureau",title:"Bureau data freeze",desc:"Loan-book snapshot frozen; validation checks run before submission."},
    {day:5,svc:"ckyc",title:"CKYC upload batch",desc:"New KYC records uploaded; KIN download and pending queue review."},
    {day:7,svc:"bureau",title:"Bureau submission",desc:"Submissions to CIBIL, CRIF High Mark, Equifax & Experian; rejects logged."},
    {day:10,svc:"cersai",title:"CERSAI registrations",desc:"New security-interest charges registered; modification requests filed."},
    {day:12,svc:"bureau",title:"Bureau rejection queue",desc:"Rejects and disputes worked with the lending team until closure."},
    {day:14,svc:"ckyc",title:"CKYC reconciliation",desc:"KIN vs core-system match; unmatched records cleaned up."},
    {day:15,svc:"cersai",title:"CERSAI satisfactions",desc:"Satisfaction filings for closed loans; central register review."},
    {day:18,svc:"docs",title:"Documentation cycle",desc:"Agreements, ICD papers and board-resolution formats issued/refreshed."},
    {day:20,svc:"rbi",title:"RBI data pack",desc:"Return data compiled and maker-checker validation for DNBS filings."},
    {day:22,svc:"mis",title:"Portfolio MIS build",desc:"Delinquency, collection and portfolio cuts prepared from core exports."},
    {day:25,svc:"mis",title:"MIS dashboard release",desc:"Monthly compliance & portfolio dashboard shared with management."},
    {day:27,svc:"docs",title:"Policy & format check",desc:"Fair Practice Code, outsourcing and internal-policy documents checked."},
    {day:28,svc:"rbi",title:"Month-end compliance review",desc:"Exception log closed, next month's filing list and board note prepared."}
  ];
  var CAL_QUARTERLY=[
    {day:15,svc:"rbi",title:"DNBS quarterly filing window",desc:"Quarterly RBI/DNBS return filed in the applicable window for your layer. Indicative — confirm your entity's due date."},
    {day:16,svc:"cersai",title:"Quarterly register reconciliation",desc:"Book vs bureau vs CERSAI/CKYC three-way reconciliation for the quarter."}
  ];
  var calState={cursor:new Date(),selected:new Date(),filter:"all"};
  calState.cursor.setDate(1);
  function calEventsFor(year,month,day){
    var list=CAL_EVENTS.filter(function(e){return e.day===day});
    var qMonths=[0,3,6,9]; // Jan, Apr, Jul, Oct
    if(qMonths.indexOf(month)>-1) list=list.concat(CAL_QUARTERLY.filter(function(e){return e.day===day}));
    if(month===3&&day===5) list.push({svc:"rbi",title:"Annual calendar rebuild",desc:"New financial-year filing calendar, policy reviews and audit plan set up. Indicative."});
    return list;
  }
  function renderCal(){
    var y=calState.cursor.getFullYear(), m=calState.cursor.getMonth();
    $("[data-cal-title]").textContent=calState.cursor.toLocaleDateString("en-IN",{month:"long",year:"numeric"});
    var first=new Date(y,m,1), startOffset=(first.getDay()+6)%7, days=new Date(y,m+1,0).getDate();
    var today=new Date(), html="";
    for(var i=0;i<startOffset;i++) html+='<div class="cal-day empty"></div>';
    for(var d=1;d<=days;d++){
      var evs=calEventsFor(y,m,d).filter(function(e){return calState.filter==="all"||e.svc===calState.filter});
      var allEvs=calEventsFor(y,m,d);
      var isToday=today.getFullYear()===y&&today.getMonth()===m&&today.getDate()===d;
      var isSel=calState.selected&&calState.selected.getFullYear()===y&&calState.selected.getMonth()===m&&calState.selected.getDate()===d;
      var dim=calState.filter!=="all"&&allEvs.length&&!evs.length;
      html+='<button type="button" class="cal-day'+(isToday?" today":"")+(isSel?" selected":"")+(dim?" dim":"")+'" data-cal-day="'+d+'"><span class="dnum">'+d+(isToday?'<span class="today-tag">Today</span>':"")+'</span><span class="cal-dots">'+allEvs.map(function(e){return '<i style="background:'+CAL_COLORS[e.svc]+'"></i>'}).join("")+"</span>"+evs.slice(0,2).map(function(e){return '<span class="cal-ev" style="background:'+CAL_COLORS[e.svc]+'">'+e.title+"</span>"}).join("")+"</button>";
    }
    calGrid.innerHTML=html;
    $$("[data-cal-day]",calGrid).forEach(function(btn){
      btn.addEventListener("click",function(){
        calState.selected=new Date(y,m,parseInt(btn.getAttribute("data-cal-day"),10));
        renderCal();
      });
    });
    var sel=calState.selected, listEl=$("[data-cal-day-list]"), titleEl=$("[data-cal-day-title]");
    if(sel){
      var sev=calEventsFor(sel.getFullYear(),sel.getMonth(),sel.getDate()).filter(function(e){return calState.filter==="all"||e.svc===calState.filter});
      titleEl.textContent=sel.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"});
      listEl.innerHTML=sev.length?sev.map(function(e){return '<div class="cal-task" style="border-left-color:'+CAL_COLORS[e.svc]+'"><b>'+e.title+' · <span style="color:'+CAL_COLORS[e.svc]+'">'+CAL_LABELS[e.svc]+"</span></b><p>"+e.desc+"</p></div>"}).join(""):'<p style="color:var(--muted)">No fixed filing this day — used for catch-up, exception queues and data preparation.</p>';
    }
  }
  $("[data-cal-prev]").addEventListener("click",function(){calState.cursor.setMonth(calState.cursor.getMonth()-1);renderCal()});
  $("[data-cal-next]").addEventListener("click",function(){calState.cursor.setMonth(calState.cursor.getMonth()+1);renderCal()});
  $("[data-cal-today]").addEventListener("click",function(){calState.cursor=new Date();calState.cursor.setDate(1);calState.selected=new Date();renderCal()});
  $$("[data-cal-filter]").forEach(function(chip){
    chip.addEventListener("click",function(){
      $$("[data-cal-filter]").forEach(function(c){c.classList.remove("active")});
      chip.classList.add("active"); calState.filter=chip.getAttribute("data-cal-filter"); renderCal();
    });
  });
  renderCal();
}
onScroll();
})();
